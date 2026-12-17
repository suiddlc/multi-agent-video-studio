"""Worker 02_arte: genera los visuales 1080x1920 que falten en proyectos/{id}/assets."""
import os
import sys
import time
import zlib
from urllib.parse import quote

import httpx

from comun import RAIZ_PROYECTOS, cargar_guion, ejecutar, ejecutar_etapa, ffprobe, sin_secretos

EXTENSIONES = (".png", ".jpg", ".jpeg", ".mp4")
COMFY = "http://127.0.0.1:8188"
HF_URL = "https://router.huggingface.co/hf-inference/models/black-forest-labs/FLUX.1-schnell"
NEGATIVO = "text, watermark, logo, blurry, deformed, low quality"


def construir_prompt(biblia, escena):
    partes = [str(escena.get("prompt_imagen") or "").strip()]
    if not partes[0]:
        raise ValueError(f"escena {escena.get('numero')} sin prompt_imagen")
    if isinstance(biblia, dict):
        partes += [f"{k}: {v}" for k, v in biblia.items() if v]
    elif biblia:
        partes.append(str(biblia))
    return ". ".join(partes + ["vertical 9:16 composition, no text"])


def validar_media(ruta):
    """Existe, no está vacío y ffmpeg puede decodificarlo."""
    if not ruta.is_file() or ruta.stat().st_size == 0:
        raise RuntimeError(f"{ruta.name} no existe o está vacío")
    video = [s for s in ffprobe(ruta)["streams"] if s["codec_type"] == "video"]
    if not video or not video[0].get("width"):
        raise RuntimeError(f"{ruta.name} no es una imagen/video legible")
    ejecutar(["ffmpeg", "-v", "error", "-xerror", "-i", ruta, "-frames:v", "30", "-f", "null", "-"])


def desde_comfyui(prompt, semilla):
    with httpx.Client(base_url=COMFY, timeout=30, trust_env=False) as c:
        info = c.get("/object_info/CheckpointLoaderSimple").raise_for_status().json()
        modelos = info["CheckpointLoaderSimple"]["input"]["required"]["ckpt_name"][0]
        if not modelos:
            raise RuntimeError("ComfyUI no tiene checkpoints")
        flujo = {
            "1": {"class_type": "CheckpointLoaderSimple", "inputs": {"ckpt_name": os.getenv("COMFY_CHECKPOINT", modelos[0])}},
            "2": {"class_type": "CLIPTextEncode", "inputs": {"text": prompt, "clip": ["1", 1]}},
            "3": {"class_type": "CLIPTextEncode", "inputs": {"text": NEGATIVO, "clip": ["1", 1]}},
            "4": {"class_type": "EmptyLatentImage", "inputs": {"width": 768, "height": 1344, "batch_size": 1}},
            "5": {"class_type": "KSampler", "inputs": {
                "model": ["1", 0], "positive": ["2", 0], "negative": ["3", 0], "latent_image": ["4", 0],
                "seed": semilla, "steps": 25, "cfg": 7, "sampler_name": "euler", "scheduler": "normal", "denoise": 1}},
            "6": {"class_type": "VAEDecode", "inputs": {"samples": ["5", 0], "vae": ["1", 2]}},
            "7": {"class_type": "SaveImage", "inputs": {"images": ["6", 0], "filename_prefix": "arte"}},
        }
        pid = c.post("/prompt", json={"prompt": flujo}).raise_for_status().json()["prompt_id"]
        limite = time.monotonic() + 600
        while time.monotonic() < limite:
            historial = c.get(f"/history/{pid}").raise_for_status().json().get(pid)
            if historial:
                imagen = historial["outputs"]["7"]["images"][0]
                return c.get("/view", params=imagen).raise_for_status().content
            time.sleep(2)
        raise RuntimeError("ComfyUI no terminó en 600 s")


def desde_huggingface(prompt, semilla):
    r = httpx.post(
        HF_URL,
        headers={"Authorization": f"Bearer {os.environ['HF_TOKEN']}", "Accept": "image/png"},
        json={"inputs": prompt, "parameters": {"width": 768, "height": 1344, "seed": semilla}},
        timeout=180,
    )
    return r.raise_for_status().content


def desde_pollinations(prompt, semilla):
    url = f"https://image.pollinations.ai/prompt/{quote(prompt, safe='')}"
    params = {"width": 1080, "height": 1920, "seed": semilla, "nologo": "true"}
    for intento in range(5):
        try:
            r = httpx.get(url, params=params, timeout=180, follow_redirects=True).raise_for_status()
            return r.content
        except httpx.HTTPError as exc:
            if intento == 4:
                # el mensaje de httpx incluye la URL con el prompt entero
                codigo = getattr(getattr(exc, "response", None), "status_code", type(exc).__name__)
                raise RuntimeError(f"Pollinations falló: {codigo}") from None
            time.sleep(15 * (intento + 1))


def proveedores():
    try:
        httpx.get(f"{COMFY}/system_stats", timeout=2, trust_env=False).raise_for_status()
        yield "comfyui", desde_comfyui
    except httpx.HTTPError:
        pass
    if os.getenv("HF_TOKEN"):
        yield "huggingface", desde_huggingface
    yield "pollinations", desde_pollinations


def generar(prompt, semilla, destino):
    """Prueba cada proveedor en orden y deja en destino un PNG 1080x1920 validado."""
    bruto, tmp = destino.with_suffix(".descarga"), destino.with_suffix(".tmp.png")
    errores = []
    try:
        for nombre, fuente in proveedores():
            try:
                bruto.write_bytes(fuente(prompt, semilla))
                ejecutar(["ffmpeg", "-v", "error", "-y", "-i", bruto, "-vf",
                          "scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920",
                          "-frames:v", "1", tmp])
                validar_media(tmp)
                tmp.replace(destino)
                return nombre
            except Exception as exc:
                errores.append(f"{nombre}: {sin_secretos(exc)[:200]}")
                print(f"  aviso, {errores[-1]}", file=sys.stderr)
    finally:
        bruto.unlink(missing_ok=True)
        tmp.unlink(missing_ok=True)
    raise RuntimeError(f"sin imagen para {destino.name}: " + " | ".join(errores))


def procesar(proyecto):
    guion = cargar_guion(proyecto)
    base = RAIZ_PROYECTOS / str(proyecto["id"])
    for sub in ("assets", "audio", "render"):
        (base / sub).mkdir(parents=True, exist_ok=True)

    escenas = guion["escenas"]
    nuevos = respetados = 0
    for escena in escenas:
        numero = int(escena["numero"])
        nombre = f"escena_{numero:02d}"
        existentes = [r for r in (base / "assets").iterdir()
                      if r.stem.lower() == nombre and r.suffix.lower() in EXTENSIONES]
        if existentes:
            for ruta in existentes:
                validar_media(ruta)
            respetados += 1
            print(f"  {nombre}: ya existe, se respeta")
            continue
        prompt = construir_prompt(guion.get("biblia_visual"), escena)
        semilla = zlib.crc32(f"{proyecto['id']}-{numero}".encode()) % 1_000_000
        usado = generar(prompt, semilla, base / "assets" / f"{nombre}.png")
        nuevos += 1
        print(f"  {nombre}: generado con {usado}")
    return f"{nuevos} visuales generados, {respetados} respetados"


if __name__ == "__main__":
    sys.exit(ejecutar_etapa("02_arte", "guionado", "ilustrado", procesar))

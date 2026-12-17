"""Worker 05_auditoria: valida video_final.mp4 (ffprobe y, opcionalmente, Gemini)."""
import base64
import json
import os
import sys
import tempfile
from pathlib import Path

import httpx

from comun import RAIZ_PROYECTOS, cargar_guion, ejecutar, ejecutar_etapa, ffprobe


def validar_tecnica(video):
    if not video.is_file() or video.stat().st_size == 0:
        raise RuntimeError("video_final.mp4 no existe o está vacío")
    info = ffprobe(video)
    pistas = {s["codec_type"]: s for s in info["streams"]}
    v, a = pistas.get("video"), pistas.get("audio")
    if not v or not a:
        raise RuntimeError("falta la pista de video o de audio")
    duracion = float(info["format"].get("duration", 0))
    esperado = {
        "resolución": ((v["width"], v["height"]), (1080, 1920)),
        "codec de video": (v["codec_name"], "h264"),
        "formato de píxel": (v["pix_fmt"], "yuv420p"),
        "fps": (v["avg_frame_rate"], "30/1"),
        "codec de audio": (a["codec_name"], "aac"),
    }
    fallos = [f"{k}: {real} (esperado {ideal})" for k, (real, ideal) in esperado.items() if real != ideal]
    if duracion <= 0:
        fallos.append("duración 0")
    if fallos:
        raise RuntimeError("; ".join(fallos))
    ejecutar(["ffmpeg", "-v", "error", "-xerror", "-i", video, "-f", "null", "-"])
    return duracion


def auditar_gemini(video, guion):
    """Envía una copia ligera del video y el guion; lanza si Gemini no lo aprueba."""
    with tempfile.TemporaryDirectory() as tmp:
        copia = Path(tmp) / "copia.mp4"
        ejecutar(["ffmpeg", "-v", "error", "-y", "-i", video, "-vf", "scale=360:640,fps=10",
                  "-c:v", "libx264", "-b:v", "250k", "-c:a", "aac", "-b:a", "48k", "-ac", "1", copia])
        datos = copia.read_bytes()
    if len(datos) > 14_000_000:
        raise RuntimeError("el video es demasiado largo para enviarlo a Gemini en línea")
    instrucciones = (
        "Audita este video vertical antes de publicarlo. Comprueba que las imágenes, la narración y los "
        "subtítulos correspondan al guion, que los subtítulos se lean y que no haya contenido inapropiado "
        "ni pantallas rotas o negras. Rechaza solo por defectos claros. Responde JSON "
        '{"aprobado": true|false, "motivo": "..."}.\nGuion:\n' + json.dumps(guion, ensure_ascii=False)
    )
    modelo = os.getenv("GEMINI_MODEL", "gemini-flash-latest")
    r = httpx.post(
        f"https://generativelanguage.googleapis.com/v1beta/models/{modelo}:generateContent",
        headers={"x-goog-api-key": os.environ["GEMINI_API_KEY"]},
        json={
            "contents": [{"parts": [
                {"inline_data": {"mime_type": "video/mp4", "data": base64.b64encode(datos).decode()}},
                {"text": instrucciones},
            ]}],
            "generationConfig": {"responseMimeType": "application/json"},
        },
        timeout=600,
    )
    if r.status_code >= 400:
        raise RuntimeError(f"Gemini HTTP {r.status_code}: {r.text[:300]}")
    try:
        veredicto = json.loads(r.json()["candidates"][0]["content"]["parts"][0]["text"])
        aprobado, motivo = veredicto["aprobado"], str(veredicto.get("motivo", ""))[:500]
    except (KeyError, IndexError, TypeError, ValueError) as exc:
        raise RuntimeError("Gemini devolvió una respuesta sin veredicto") from exc
    if aprobado is not True:
        raise RuntimeError(f"Gemini rechazó el video: {motivo}")
    return motivo


def procesar(proyecto):
    video = RAIZ_PROYECTOS / str(proyecto["id"]) / "render" / "video_final.mp4"
    duracion = validar_tecnica(video)
    resumen = f"ffprobe OK: 1080x1920 h264/aac, {duracion:.2f} s, {video.stat().st_size / 1e6:.1f} MB"
    if not os.getenv("GEMINI_API_KEY"):
        return resumen + " (sin GEMINI_API_KEY: no hubo auditoría de contenido)"
    return resumen + "; Gemini aprobó: " + auditar_gemini(video, cargar_guion(proyecto))


if __name__ == "__main__":
    sys.exit(ejecutar_etapa("05_auditoria", "renderizado", "auditado", procesar))

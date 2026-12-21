"""Copia un proyecto a remotion_studio/public y genera props_proyecto_{id}.json para VideoExplainer."""
import argparse
import importlib
import json
import math
import shutil
import sys

from comun import RAIZ, RAIZ_PROYECTOS

FPS = 30
STUDIO = RAIZ / "remotion_studio"
MUSICA = RAIZ / "assets_globales" / "musica"
EXT_AUDIO = (".mp3", ".wav", ".m4a", ".aac", ".ogg")
buscar_visual = importlib.import_module("04_montaje").buscar_visual  # mismo criterio que 04


def bloques(palabras, maximo=4, pausa_ms=350):
    """Divide en bloques de 3-4 palabras (menos solo si una frase es más corta)."""
    frases = [[]]
    for p in palabras:
        previa = frases[-1][-1] if frases[-1] else None
        if previa and p["inicio_ms"] - previa["inicio_ms"] - previa["duracion_ms"] > pausa_ms:
            frases.append([])
        frases[-1].append(p)
    for frase in filter(None, frases):
        cantidad = math.ceil(len(frase) / maximo)
        for i in range(cantidad):
            yield frase[i * len(frase) // cantidad:(i + 1) * len(frase) // cantidad]


def preparar(pid):
    base = RAIZ_PROYECTOS / str(pid)
    manifiesto = json.loads((base / "audio" / "manifiesto_audio.json").read_text(encoding="utf-8"))
    relativo = f"proyectos/{pid}"
    destino = STUDIO / "public" / "proyectos" / str(pid)
    shutil.rmtree(destino, ignore_errors=True)  # carpeta generada por este script
    for sub in ("audio", "assets"):
        (destino / sub).mkdir(parents=True)
    shutil.copy2(base / "audio" / "manifiesto_audio.json", destino / "audio")

    escenas = []
    total_ms = frames_previos = 0
    for escena in manifiesto["escenas"]:
        total_ms += escena["duracion_ms"]
        frames = round(total_ms * FPS / 1000) - frames_previos
        visual = buscar_visual(base / "assets", escena["numero"])
        shutil.copy2(visual, destino / "assets")
        for nombre in (escena["archivo"], escena["words"]):
            shutil.copy2(base / "audio" / nombre, destino / "audio")
        palabras = json.loads((base / "audio" / escena["words"]).read_text(encoding="utf-8"))
        escenas.append({
            "numero": escena["numero"],
            "desde": frames_previos,
            "frames": frames,
            "audio": f"{relativo}/audio/{escena['archivo']}",
            "visual": f"{relativo}/assets/{visual.name}",
            "bloques": [
                [{"texto": p["palabra"], "inicioMs": p["inicio_ms"], "finMs": p["inicio_ms"] + p["duracion_ms"]}
                 for p in bloque]
                for bloque in bloques(palabras)
            ],
        })
        frames_previos += frames

    musica = None
    pistas = sorted(p for p in MUSICA.glob("*") if p.suffix.lower() in EXT_AUDIO)
    if pistas:
        (STUDIO / "public" / "musica").mkdir(exist_ok=True)
        shutil.copy2(pistas[0], STUDIO / "public" / "musica")
        musica = f"musica/{pistas[0].name}"

    props = {"titulo": manifiesto["titulo"], "durationInFrames": frames_previos,
             "musica": musica, "escenas": escenas}
    ruta = STUDIO / f"props_proyecto_{pid}.json"
    ruta.write_text(json.dumps(props, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"{ruta.name}: {len(escenas)} escenas, {frames_previos} fotogramas, música: {musica or 'ninguna'}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--id", type=int, required=True)
    pid = parser.parse_args().id
    try:
        preparar(pid)
    except (OSError, KeyError, ValueError) as exc:
        print(f"[ERROR] proyecto {pid}: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())

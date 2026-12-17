"""Worker 03_audio: voz con Kokoro TTS y tiempos por palabra con faster-whisper."""
import argparse
import difflib
import json
import os
import sys
import tempfile
import unicodedata
from datetime import datetime, timezone
from functools import lru_cache
from pathlib import Path

import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel
from kokoro_onnx import Kokoro

from cliente_debian import ClienteDebian, ErrorCliente
from comun import cargar_env, ejecutar, ffprobe

VOZ_POR_DEFECTO = "em_alex"
RAIZ = Path(__file__).resolve().parent
RAIZ_PROYECTOS = RAIZ / "proyectos"
MODELOS = RAIZ / "modelos_tts"


def voz():
    return os.getenv("KOKORO_VOICE") or VOZ_POR_DEFECTO


@lru_cache(maxsize=None)
def modelo_voz():
    return Kokoro(str(MODELOS / "kokoro-v1.0.onnx"), str(MODELOS / "voices-v1.0.bin"))


@lru_cache(maxsize=None)
def modelo_whisper():
    return WhisperModel("small", device="cpu", compute_type="int8")


def cargar_escenas(proyecto):
    guion = proyecto.get("guion_json")
    if not guion:
        raise ValueError("el proyecto no tiene guion_json")
    if isinstance(guion, str):
        try:
            guion = json.loads(guion)
        except json.JSONDecodeError as exc:
            raise ValueError(f"guion_json inválido: {exc}") from exc
    escenas = guion.get("escenas") if isinstance(guion, dict) else None
    if not isinstance(escenas, list) or not escenas:
        raise ValueError("guion_json no contiene una lista de escenas")
    resultado = []
    for i, escena in enumerate(escenas, 1):
        try:
            numero = int(escena["numero"])
        except (KeyError, TypeError, ValueError) as exc:
            raise ValueError(f"escena {i} sin número válido") from exc
        texto = str(escena.get("narracion") or "").strip()
        if not texto:
            raise ValueError(f"escena {numero} sin narración")
        resultado.append((numero, texto))
    return resultado


def normalizar(palabra):
    texto = unicodedata.normalize("NFD", palabra.lower())
    return "".join(c for c in texto if c.isalnum())


def alinear(texto, oidas):
    """Pone los tiempos de whisper [(palabra, inicio_s, fin_s)] sobre las palabras del guion.

    Así los subtítulos muestran el texto exacto del guion aunque whisper escriba otra cosa.
    """
    guion = [p.strip(".,;:¡!¿?\"'“”‘’«»()…—-") for p in texto.split()]
    guion = [p for p in guion if normalizar(p)]
    if not guion or not oidas:
        raise RuntimeError("faster-whisper no devolvió palabras")
    tiempos = [None] * len(guion)
    comparador = difflib.SequenceMatcher(
        a=[normalizar(p) for p in guion], b=[normalizar(o[0]) for o in oidas], autojunk=False
    )
    for tipo, a1, a2, b1, b2 in comparador.get_opcodes():
        if tipo == "equal":
            for i, j in zip(range(a1, a2), range(b1, b2)):
                tiempos[i] = oidas[j][1:]
        elif a2 > a1:
            # Tramo distinto: se reparte su intervalo según la longitud de cada palabra.
            inicio = oidas[b1][1] if b1 < len(oidas) else oidas[-1][2]
            fin = oidas[b2 - 1][2] if b2 > b1 else (oidas[b2][1] if b2 < len(oidas) else oidas[-1][2])
            fin = max(fin, inicio + 0.08 * (a2 - a1))
            total = sum(len(p) for p in guion[a1:a2])
            for i in range(a1, a2):
                paso = (fin - inicio) * len(guion[i]) / total
                tiempos[i] = (inicio, inicio + paso)
                inicio += paso
    return [
        {"palabra": p, "inicio_ms": round(i * 1000), "duracion_ms": max(round((f - i) * 1000), 1)}
        for p, (i, f) in zip(guion, tiempos)
    ]


def sintetizar_escena(texto, ruta_mp3, ruta_words):
    muestras, frecuencia = modelo_voz().create(texto, voice=voz(), speed=0.95, lang="es")
    with tempfile.TemporaryDirectory(dir=ruta_mp3.parent) as tmp:
        wav, mp3 = Path(tmp) / "voz.wav", Path(tmp) / "voz.mp3"
        sf.write(wav, muestras, frecuencia)
        ejecutar(["ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-b:a", "128k", mp3])
        # Se decodifica con ffmpeg: el lector de faster-whisper (PyAV) falla con versiones nuevas de av.
        pcm = Path(tmp) / "voz.f32"
        ejecutar(["ffmpeg", "-v", "error", "-y", "-i", mp3, "-f", "f32le", "-ac", "1", "-ar", "16000", pcm])
        audio = np.fromfile(pcm, dtype=np.float32)
        segmentos, _ = modelo_whisper().transcribe(audio, language="es", word_timestamps=True)
        oidas = [(w.word.strip(), w.start, w.end) for s in segmentos for w in s.words]
        palabras = alinear(texto, oidas)
        mp3.replace(ruta_mp3)
    escribir_json(ruta_words, palabras)
    return palabras


def escribir_json(ruta, datos):
    tmp = ruta.with_suffix(ruta.suffix + ".tmp")
    try:
        tmp.write_text(json.dumps(datos, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tmp.replace(ruta)
    finally:
        tmp.unlink(missing_ok=True)


def medir_duracion_ms(ruta):
    duracion_ms = round(float(ffprobe(ruta)["format"]["duration"]) * 1000)
    if duracion_ms <= 0:
        raise RuntimeError(f"duración inválida para {ruta.name}: {duracion_ms} ms")
    return duracion_ms


def procesar_proyecto(proyecto, cliente, actualizar_estado):
    pid = proyecto["id"]
    titulo = proyecto.get("titulo", "")
    escenas = cargar_escenas(proyecto)
    base = RAIZ_PROYECTOS / str(pid)
    for sub in ("assets", "audio", "render"):
        (base / sub).mkdir(parents=True, exist_ok=True)
    audio_dir = base / "audio"

    print(f"[{pid}] {titulo} ({len(escenas)} escenas, voz {voz()})")
    resumen = []
    for indice, (numero, texto) in enumerate(escenas, 1):
        nombre = f"escena_{numero:02d}"
        ruta_mp3 = audio_dir / f"{nombre}.mp3"
        ruta_words = audio_dir / f"{nombre}_words.json"
        palabras = sintetizar_escena(texto, ruta_mp3, ruta_words)
        duracion_ms = medir_duracion_ms(ruta_mp3)
        resumen.append(
            {
                "numero": numero,
                "archivo": ruta_mp3.name,
                "words": ruta_words.name,
                "duracion_ms": duracion_ms,
                "palabras": len(palabras),
            }
        )
        print(f"  escena {indice}/{len(escenas)} ({nombre}): {duracion_ms} ms, {len(palabras)} palabras")

    manifiesto = {
        "proyecto_id": pid,
        "titulo": titulo,
        "voz": voz(),
        "generado_en": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "escenas": resumen,
        "duracion_total_ms": sum(e["duracion_ms"] for e in resumen),
    }
    ruta_manifiesto = audio_dir / "manifiesto_audio.json"
    escribir_json(ruta_manifiesto, manifiesto)

    if actualizar_estado:
        cliente.actualizar_proyecto(
            pid,
            estado="locutado",
            logs=f"03_audio: {len(resumen)} escenas locutadas, {manifiesto['duracion_total_ms']} ms totales",
        )
    print(f"[{pid}] manifiesto: {ruta_manifiesto} ({manifiesto['duracion_total_ms']} ms totales)")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Sintetiza el audio de proyectos ilustrados.")
    parser.add_argument("--id", type=int, help="Procesa solo ese proyecto sin cambiar su estado en Debian")
    args = parser.parse_args(argv)
    cargar_env()

    with ClienteDebian() as cliente:
        if args.id is not None:
            try:
                proyecto = cliente.obtener_proyecto(args.id)
                procesar_proyecto(proyecto, cliente, actualizar_estado=False)
            except Exception as exc:
                print(f"[ERROR] proyecto {args.id}: {exc}", file=sys.stderr)
                return 1
            return 0

        try:
            proyectos = cliente.listar_proyectos("ilustrado")
        except ErrorCliente as exc:
            print(f"[ERROR] {exc}", file=sys.stderr)
            return 1
        if not proyectos:
            print("No hay proyectos en estado 'ilustrado'.")
            return 0

        fallos = 0
        for proyecto in proyectos:
            pid = proyecto.get("id")
            try:
                proyecto = cliente.obtener_proyecto(pid)  # la lista no trae guion_json
                procesar_proyecto(proyecto, cliente, actualizar_estado=True)
            except Exception as exc:
                print(f"[ERROR] proyecto {pid}: {exc}", file=sys.stderr)
                try:
                    cliente.actualizar_proyecto(pid, estado="error", logs=f"03_audio: error: {exc}")
                except ErrorCliente as exc_error:
                    print(f"[ERROR] no se pudo marcar error en proyecto {pid}: {exc_error}", file=sys.stderr)
                fallos += 1
        return 1 if fallos else 0


if __name__ == "__main__":
    sys.exit(main())

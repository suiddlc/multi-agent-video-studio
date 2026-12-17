"""Audio del explainer 're4_intro': Kokoro (CPU) + faster-whisper (CPU) y props para Remotion.

Uso:  python proyectos/re4_intro/generar_audio.py
No habla con el backend Debian ni modifica los scripts del pipeline; reutiliza funciones de 03_audio.py.
"""
import importlib
import json
import math
import os
import shutil
import sys
import tempfile
from pathlib import Path

os.environ.setdefault("ONNX_PROVIDER", "CPUExecutionProvider")  # Kokoro siempre en CPU

import numpy as np
import soundfile as sf

BASE = Path(__file__).resolve().parent
RAIZ = BASE.parents[1]
sys.path.insert(0, str(RAIZ))
audio03 = importlib.import_module("03_audio")
from comun import ejecutar  # noqa: E402

FPS = 30
VELOCIDAD = 0.94
TITULO = "Resident Evil 4: la intro"
STUDIO = RAIZ / "remotion_studio"
PUBLICO = STUDIO / "public" / "proyectos" / "re4_intro"

# (id de la frase, texto exacto para subtítulos, pausa posterior en ms, texto para la voz si difiere)
ESCENAS = [
    [  # Archivo Raccoon City
        ("existe", "Raccoon City ya no existe.", 500, "Rácun Síti ya no existe."),
        ("borro", "El gobierno la borró del mapa.", 300, None),
        ("misil", "Con un misil.", 850, None),
    ],
    [  # El agente
        ("anos", "Seis años después,", 150, None),
        ("mision", "un agente recibe una misión:", 300, None),
        ("hija", "rescatar a la hija del presidente.", 500, None),
        ("solo", "Y lo envían solo.", 450, None),
        ("chaqueta", "Con una chaqueta marrón y una pistola.", 700, None),
    ],
    [  # Carretera y bosque
        ("pista", "La pista lleva a un rincón perdido de España.", 400, None),
        ("carretera", "Una carretera apartada.", 350, None),
        ("bosque", "Un bosque tragado por la niebla.", 450, None),
        ("pajaro", "Ni un solo pájaro.", 750, None),
    ],
    [  # El pueblo
        ("pueblo", "Y al final del camino, un pueblo.", 450, None),
        ("silencio", "En silencio absoluto.", 500, None),
        ("ninos", "Sin niños.", 200, None),
        ("musica", "Sin música.", 200, None),
        ("saludos", "Sin saludos.", 700, None),
    ],
    [  # Primera señal
        ("puerta", "Toca una puerta", 150, None),
        ("foto", "y enseña una foto.", 450, None),
        ("mira", "El aldeano la mira...", 700, None),
        ("hacha", "¡y agarra un hacha!", 500, None),
        ("reunen", "Afuera, los demás ya se están reuniendo.", 700, None),
    ],
    [  # La boca del lobo
        ("corriendo", "Cualquiera saldría corriendo.", 350, None),
        ("nopuede", "Él no puede.", 350, None),
        ("entrar", "Tiene que entrar.", 400, None),
        ("elsolo", "Él solo,", 250, None),
        ("lobo", "en la boca del lobo.", 1300, None),
    ],
]


def recortar(muestras, frecuencia):
    """Quita el silencio que Kokoro deja en los extremos para que las pausas sean las del guion."""
    fuerte = np.flatnonzero(np.abs(muestras) > 0.008)
    inicio = max(fuerte[0] - int(0.03 * frecuencia), 0)
    fin = min(fuerte[-1] + int(0.09 * frecuencia), len(muestras))
    return muestras[inicio:fin]


def tiempos_de_frase(texto, muestras, frecuencia, tmp):
    wav, pcm = tmp / "frase.wav", tmp / "frase.f32"
    silencio = np.zeros(int(0.25 * frecuencia), dtype=np.float32)
    sf.write(wav, np.concatenate([silencio, muestras, silencio]), frecuencia)
    ejecutar(["ffmpeg", "-v", "error", "-y", "-i", wav, "-f", "f32le", "-ac", "1", "-ar", "16000", pcm])
    segmentos, _ = audio03.modelo_whisper().transcribe(
        np.fromfile(pcm, dtype=np.float32), language="es", word_timestamps=True
    )
    largo = len(muestras) / frecuencia
    # Sin el acolchado de silencio y acotado a la frase real, antes de repartir tiempos.
    oidas = [
        (w.word.strip(), min(max(w.start - 0.25, 0), largo), min(max(w.end - 0.25, 0), largo))
        for s in segmentos for w in s.words
    ]
    palabras = audio03.alinear(texto, oidas)
    # alinear() quita la puntuación: se recupera el texto exacto del guion.
    originales = [t for t in texto.split() if audio03.normalizar(t)]
    largo_ms = round(largo * 1000)
    previo = 0
    for i, (palabra, original) in enumerate(zip(palabras, originales, strict=True)):
        # Cada palabra empieza al menos 90 ms después de la anterior y deja sitio a las siguientes.
        inicio = min(max(palabra["inicio_ms"], previo), largo_ms - 90 * (len(palabras) - i))
        fin = min(max(palabra["inicio_ms"] + palabra["duracion_ms"], inicio + 90), largo_ms)
        palabra.update(palabra=original, inicio_ms=inicio, duracion_ms=fin - inicio)
        previo = inicio + 90
    return palabras, " ".join(o[0] for o in oidas)


def trocear(palabras, maximo=4):
    """Bloques de subtítulo de 2 a 4 palabras dentro de una misma frase."""
    cantidad = math.ceil(len(palabras) / maximo)
    for i in range(cantidad):
        yield palabras[i * len(palabras) // cantidad:(i + 1) * len(palabras) // cantidad]


def main():
    audio_dir = BASE / "audio"
    for sub in (BASE / "assets", audio_dir, BASE / "render", PUBLICO):
        sub.mkdir(parents=True, exist_ok=True)

    voz, frecuencia = audio03.voz(), 24000
    pistas, marcas, bloques, resumen = [], {}, [], []
    total = 0  # en muestras
    with tempfile.TemporaryDirectory(dir=audio_dir) as tmp:
        tmp = Path(tmp)
        for numero, frases in enumerate(ESCENAS, 1):
            nombre = f"escena_{numero:02d}"
            trozos, palabras_escena = [], []
            inicio_escena = total
            for ident, texto, pausa_ms, hablado in frases:
                muestras, sr = audio03.modelo_voz().create(
                    hablado or texto, voice=voz, speed=VELOCIDAD, lang="es"
                )
                assert sr == frecuencia, f"frecuencia inesperada: {sr}"
                muestras = recortar(np.asarray(muestras, dtype=np.float32), frecuencia)
                palabras, oido = tiempos_de_frase(texto, muestras, frecuencia, tmp)
                base_ms = round(total * 1000 / frecuencia)
                largo_ms = round(len(muestras) * 1000 / frecuencia)
                marcas[ident] = {"inicioMs": base_ms, "finMs": base_ms + largo_ms}
                absolutas = [
                    {"texto": p["palabra"], "inicioMs": base_ms + p["inicio_ms"],
                     "finMs": base_ms + p["inicio_ms"] + p["duracion_ms"]}
                    for p in palabras
                ]
                bloques.extend(trocear(absolutas))
                desfase = round((total - inicio_escena) * 1000 / frecuencia)
                palabras_escena += [{**p, "inicio_ms": p["inicio_ms"] + desfase} for p in palabras]
                pausa = np.zeros(int(pausa_ms / 1000 * frecuencia), dtype=np.float32)
                trozos += [muestras, pausa]
                total += len(muestras) + len(pausa)
                print(f"  [{ident}] {largo_ms} ms | whisper oyó: {oido}")

            escena = np.concatenate(trozos)
            pistas.append(escena)
            wav, mp3 = tmp / "escena.wav", audio_dir / f"{nombre}.mp3"
            sf.write(wav, escena, frecuencia)
            ejecutar(["ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-b:a", "192k", mp3])
            audio03.escribir_json(audio_dir / f"{nombre}_words.json", palabras_escena)
            resumen.append({"numero": numero, "archivo": mp3.name, "words": f"{nombre}_words.json",
                            "duracion_ms": audio03.medir_duracion_ms(mp3), "palabras": len(palabras_escena)})

        # Pista continua, rellenada hasta un número exacto de fotogramas.
        fotogramas = math.ceil(total * FPS / frecuencia)
        completa = np.concatenate(pistas)
        completa = np.pad(completa, (0, fotogramas * frecuencia // FPS - len(completa)))
        crudo, narracion = tmp / "crudo.wav", audio_dir / "narracion.wav"
        sf.write(crudo, completa, frecuencia)
        ejecutar(["ffmpeg", "-v", "error", "-y", "-i", crudo, "-af", "loudnorm=I=-15:TP=-1.5:LRA=11",
                  "-ar", "48000", "-c:a", "pcm_s16le", narracion])

    audio03.escribir_json(audio_dir / "manifiesto_audio.json", {
        "proyecto_id": "re4_intro", "titulo": TITULO, "voz": voz, "velocidad": VELOCIDAD,
        "escenas": resumen, "duracion_total_ms": round(total * 1000 / frecuencia),
    })
    shutil.copy2(narracion, PUBLICO / "narracion.wav")
    props = {"durationInFrames": fotogramas, "audio": "proyectos/re4_intro/narracion.wav",
             "marcas": marcas, "bloques": bloques}
    (STUDIO / "props_re4_intro.json").write_text(
        json.dumps(props, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(f"{fotogramas} fotogramas ({fotogramas / FPS:.2f} s), {len(bloques)} bloques de subtítulo")


if __name__ == "__main__":
    sys.stdout.reconfigure(errors="replace")
    main()

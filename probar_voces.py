"""Genera una muestra de cada voz Kokoro en español en modelos_tts/muestras/."""
from pathlib import Path

import soundfile as sf
from kokoro_onnx import Kokoro

MODELOS = Path(__file__).resolve().parent / "modelos_tts"
FRASE = ("Te envían solo a un pueblo perdido en medio de la nada. "
         "Tu única misión es rescatar a la hija del presidente.")


def main():
    kokoro = Kokoro(str(MODELOS / "kokoro-v1.0.onnx"), str(MODELOS / "voices-v1.0.bin"))
    salida = MODELOS / "muestras"
    salida.mkdir(exist_ok=True)
    for voz in ("em_alex", "em_santa", "ef_dora"):
        muestras, frecuencia = kokoro.create(FRASE, voice=voz, speed=0.95, lang="es")
        ruta = salida / f"{voz}.wav"
        sf.write(ruta, muestras, frecuencia)
        print(f"{ruta.name}: {len(muestras) / frecuencia:.2f} s")


if __name__ == "__main__":
    main()

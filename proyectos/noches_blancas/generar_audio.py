"""Audio de 'noches_blancas': narración ElevenLabs (con caché), música, efectos y props de Remotion.

Uso:  python proyectos/noches_blancas/generar_audio.py
Solo llama a la API si falta una escena en audio/tomas/. El ritmo (pausas y velocidad) y la mezcla
se ajustan en local, así que repetir el script no gasta créditos.
"""
import base64
import hashlib
import json
import math
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from dotenv import load_dotenv
from elevenlabs import VoiceSettings
from elevenlabs.client import ElevenLabs

BASE = Path(__file__).resolve().parent
RAIZ = BASE.parents[1]
load_dotenv(RAIZ / ".env")

AUDIO = BASE / "audio"
STUDIO = RAIZ / "remotion_studio"
PUBLICO = STUDIO / "public" / "proyectos" / "noches_blancas"
SFX = RAIZ / ".claude" / "skills" / "sound-effects" / "sfx"

FPS = 30
SR = 48000
DURACION_OBJETIVO = 58.0  # s
TITULO = "Noches Blancas, de Dostoievski"
MODELO = "eleven_multilingual_v2"
VOZ = "JBFqnCBsd6RMkjVDRZzb"
FORMATO = "mp3_44100_128"
AJUSTES = {"stability": 0.30, "similarity_boost": 0.80, "style": 0.60}

ESCENAS = [
    "Imagina vivir veintiséis años en una ciudad entera... y no haber cruzado una sola palabra con una mujer.",
    "Es una noche blanca en San Petersburgo: el cielo nunca termina de oscurecer. "
    "Y junto al canal, sola... una joven llora. Se llama Nástenka.",
    "Un borracho la acosa, y tú la salvas. Se hacen amigos... pero ella te pone una sola condición: "
    "¡No te enamores de mí!",
    "Cuatro noches caminan y hablan sin parar. Tú le entregas toda tu soledad... "
    "y ella te confiesa que lleva un año esperando a su prometido.",
    "Cuando por fin cree que él no volverá, te dice que sí... que va a quererte. Y entonces... "
    "una sombra bajo la farola. Es él. Ella corre a sus brazos, sin mirar atrás.",
    "Al día siguiente llega una carta: te pide perdón y te agradece tu amistad. Vuelves a estar solo... "
    "pero bendices ese minuto de felicidad. Porque a veces... un minuto basta para toda una vida.",
]
SUBTITULO = {"veintiséis": "26"}  # palabra hablada -> palabra en pantalla


def escribir_json(ruta, datos):
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def decodificar(ruta, filtro=None):
    orden = ["ffmpeg", "-v", "error", "-i", str(ruta)] + (["-af", filtro] if filtro else [])
    pcm = subprocess.run([*orden, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(pcm, dtype=np.float32).copy()


def tomar(n):
    """Toma de la escena n: (ruta mp3, alignment). Llama a la API solo si no está en caché."""
    texto = ESCENAS[n]
    clave = hashlib.sha1(json.dumps([texto, MODELO, VOZ, FORMATO, AJUSTES], sort_keys=True).encode()).hexdigest()[:12]
    carpeta = AUDIO / "tomas"
    mp3, alin = carpeta / f"e{n + 1}_{clave}.mp3", carpeta / f"e{n + 1}_{clave}.json"
    if not (mp3.is_file() and alin.is_file()):
        llave = os.getenv("ELEVENLABS_API_KEY")
        if not llave:
            sys.exit("Falta ELEVENLABS_API_KEY en .env")
        r = ElevenLabs(api_key=llave).text_to_speech.convert_with_timestamps(
            VOZ, text=texto, model_id=MODELO, output_format=FORMATO, voice_settings=VoiceSettings(**AJUSTES),
            previous_text=ESCENAS[n - 1] if n else None,
            next_text=ESCENAS[n + 1] if n + 1 < len(ESCENAS) else None,
        )
        carpeta.mkdir(parents=True, exist_ok=True)
        mp3.write_bytes(base64.b64decode(r.audio_base_64))
        escribir_json(alin, {"caracteres": list(r.alignment.characters),
                             "inicios": list(r.alignment.character_start_times_seconds),
                             "fines": list(r.alignment.character_end_times_seconds)})
        print(f"  escena {n + 1}: generada en ElevenLabs ({len(texto)} caracteres)")
    return mp3, json.loads(alin.read_text(encoding="utf-8"))


def palabras_de(texto, alin):
    """[(palabra en pantalla, inicio_s, fin_s)]"""
    if len(alin["caracteres"]) != len(texto):
        raise ValueError(f"El alignment no coincide con el texto: {texto!r}")
    salida = []
    for m in re.finditer(r"\S+", texto):
        if not re.search(r"\w", m.group()):
            continue
        limpia = m.group().replace("...", "")
        nucleo = limpia.strip("¡!¿?.,:;")
        limpia = limpia.replace(nucleo, SUBTITULO.get(nucleo, nucleo))
        salida.append((limpia, alin["inicios"][m.start()], alin["fines"][m.end() - 1]))
    return salida


def apretar(muestras, palabras):
    """Recorta extremos y acorta las pausas largas entre palabras (sin pausas muertas)."""
    primero = max(palabras[0][1] - 0.04, 0)
    ultimo = min(palabras[-1][2] + 0.16, len(muestras) / SR)
    cortes = []  # (desde_s, hasta_s) que se eliminan
    for (texto, _, fin), (_, ini, _) in zip(palabras, palabras[1:]):
        maximo = 0.55 if texto.endswith((".", ":")) else 0.40
        if ini - fin > maximo:
            cortes.append((fin + maximo / 2, ini - maximo / 2))
    conservar = np.zeros(len(muestras), dtype=bool)
    conservar[int(primero * SR):int(ultimo * SR)] = True
    for a, b in cortes:
        conservar[int(a * SR):int(b * SR)] = False

    def mover(t):
        return max(t - primero - sum(min(t, b) - a for a, b in cortes if t > a), 0)

    return muestras[conservar], [(p, mover(i), mover(f)) for p, i, f in palabras]


def trocear(palabras):
    """Bloques de 2 a 4 palabras, cortando en la puntuación."""
    clausulas = [[]]
    for p in palabras:
        clausulas[-1].append(p)
        if re.search(r"[.,:!?]$", p["texto"]) and len(clausulas[-1]) >= 2:
            clausulas.append([])
    resto = clausulas.pop()
    if len(resto) == 1 and clausulas:
        clausulas[-1] += resto
    elif resto:
        clausulas.append(resto)
    bloques = []
    for c in clausulas:
        k = math.ceil(len(c) / 4)
        bloques += [c[i * len(c) // k:(i + 1) * len(c) // k] for i in range(k)]
    return bloques


# ---------- música y efectos ----------

def ruido(n, bajo, alto, semilla):
    """Ruido limitado en banda (FFT)."""
    esp = np.fft.rfft(np.random.default_rng(semilla).standard_normal(n))
    f = np.fft.rfftfreq(n, 1 / SR)
    esp[(f < bajo) | (f > alto)] = 0
    y = np.fft.irfft(esp, n)
    return (y / np.abs(y).max()).astype(np.float32)


def nota(midi, dur, ataque, caida, armonicos):
    t = np.arange(int(dur * SR)) / SR
    f = 440 * 2 ** ((midi - 69) / 12)
    y = sum(a * np.sin(2 * np.pi * f * k * t) for k, a in enumerate(armonicos, 1))
    env = np.minimum(t / ataque, 1) * np.exp(-t / caida) * np.minimum((dur - t) / 0.25, 1)
    return (y * env).astype(np.float32)


def sumar(pista, sonido, en_s, ganancia=1.0):
    i = max(int(en_s * SR), 0)
    trozo = sonido[:max(len(pista) - i, 0)]
    pista[i:i + len(trozo)] += trozo * ganancia


def musica(n):
    """Cama melancólica sintetizada: colchón de cuerdas y arpegio de piano en La menor."""
    pista, compas = np.zeros(n, dtype=np.float32), 3.6
    acordes = [(45, 57, 60, 64), (41, 57, 60, 65), (36, 55, 60, 64), (40, 56, 59, 64)]
    for c in range(int(n / SR / compas) + 1):
        acorde = acordes[c % 4]
        for m in acorde:
            sumar(pista, nota(m, compas + 0.8, 1.2, 9.0, (1, 0.25, 0.1)), c * compas, 0.16)
        for k, m in enumerate((acorde[1], acorde[2], acorde[3], acorde[2])):
            sumar(pista, nota(m + 12, 2.2, 0.008, 0.8, (1, 0.35, 0.12, 0.05)), c * compas + k * 0.9, 0.5)
    return pista


def paso(semilla):
    t = np.arange(int(0.16 * SR)) / SR
    return ruido(len(t), 120, 2400, semilla) * np.exp(-t / 0.028).astype(np.float32)


def papel():
    n = int(1.1 * SR)
    t = np.arange(n) / SR
    grano = np.repeat(np.random.default_rng(7).random(n // 960 + 1) ** 3, 960)[:n]
    return (ruido(n, 1500, 9000, 8) * grano * np.sin(np.pi * t / 1.1)).astype(np.float32)


def efectos(n, marcas, palabra):
    pista = np.zeros(n, dtype=np.float32)
    # agua del canal, con oleaje lento, desde que aparece San Petersburgo hasta la carta
    a, b = marcas["e2"]["inicioMs"] / 1000, marcas["e6"]["inicioMs"] / 1000
    largo = int((b - a) * SR)
    t = np.arange(largo) / SR
    oleaje = 0.55 + 0.3 * np.sin(2 * np.pi * 0.27 * t) + 0.15 * np.sin(2 * np.pi * 0.71 * t)
    bordes = np.minimum(np.minimum(t / 1.0, (b - a - t) / 1.0), 1)
    sumar(pista, (ruido(largo, 180, 1100, 1) * oleaje * bordes).astype(np.float32), a, 0.035)
    # pasos sobre piedra
    for ini, fin in [(0.2, 2.6), (a + 0.3, a + 3.0),
                     (marcas["e4"]["inicioMs"] / 1000, marcas["e4"]["inicioMs"] / 1000 + 3.5)]:
        for k, en in enumerate(np.arange(ini, fin, 0.52)):
            sumar(pista, paso(20 + k % 4), en, 0.11)
    whoosh = decodificar(SFX / "kit" / "whoosh.ogg")
    for k in range(2, 7):
        sumar(pista, whoosh, marcas[f"e{k}"]["inicioMs"] / 1000 - 0.2, 0.22)
    sombra = palabra("sombra")
    subida = decodificar(SFX / "kit" / "riser.ogg")
    sumar(pista, subida, sombra - len(subida) / SR, 0.22)
    sumar(pista, decodificar(SFX / "kit" / "impact.ogg"), sombra, 0.6)
    sumar(pista, papel(), palabra("carta") - 0.35, 0.16)
    return pista


def main():
    for carpeta in (BASE / "assets", AUDIO, BASE / "render", PUBLICO):
        carpeta.mkdir(parents=True, exist_ok=True)

    escenas = []
    for n, texto in enumerate(ESCENAS):
        mp3, alin = tomar(n)
        escenas.append((mp3, apretar(decodificar(mp3), palabras_de(texto, alin))))

    pausas = [0.45] * 4 + [0.6, 1.2]  # silencio tras cada escena
    voz_s = sum(len(m) / SR for _, (m, _) in escenas)
    factor = min(max(voz_s / (DURACION_OBJETIVO - sum(pausas)), 0.90), 1.20)
    print(f"voz {voz_s:.2f} s, factor de velocidad {factor:.3f}")

    pistas, marcas, bloques, resumen, total = [], {}, [], [], 0
    for n, (_, (muestras, palabras)) in enumerate(escenas, 1):
        nombre = f"escena_{n:02d}"
        wav, mp3 = AUDIO / "_tmp.wav", AUDIO / f"{nombre}.mp3"
        sf.write(wav, muestras, SR)
        muestras = decodificar(wav, f"atempo={factor:.4f}")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-af", f"atempo={factor:.4f}",
                        "-b:a", "192k", str(mp3)], check=True)
        wav.unlink()
        relativas = [{"palabra": p, "inicio_ms": round(i / factor * 1000),
                      "duracion_ms": max(round((f - i) / factor * 1000), 90)} for p, i, f in palabras]
        base_ms = round(total * 1000 / SR)
        marcas[f"e{n}"] = {"inicioMs": base_ms, "finMs": base_ms + round(len(muestras) * 1000 / SR)}
        bloques += trocear([{"texto": p["palabra"], "inicioMs": base_ms + p["inicio_ms"],
                             "finMs": base_ms + p["inicio_ms"] + p["duracion_ms"]} for p in relativas])
        escribir_json(AUDIO / f"{nombre}_words.json", relativas)
        resumen.append({"numero": n, "archivo": mp3.name, "words": f"{nombre}_words.json",
                        "duracion_ms": round(len(muestras) * 1000 / SR), "palabras": len(relativas)})
        trozo = np.concatenate([muestras, np.zeros(int(pausas[n - 1] * SR), dtype=np.float32)])
        pistas.append(trozo)
        total += len(trozo)

    fotogramas = math.ceil(total * FPS / SR)
    largo = fotogramas * SR // FPS
    voz = np.pad(np.concatenate(pistas), (0, largo - total))
    voz *= 0.11 / np.sqrt(np.mean(voz[np.abs(voz) > 0.01] ** 2))  # voz hablada a ~-19 dBFS RMS
    sf.write(AUDIO / "narracion.wav", voz, SR, subtype="FLOAT")

    def palabra(texto):
        return next(p["inicioMs"] for b in bloques for p in b if texto in p["texto"].lower()) / 1000

    # música: -30 dBFS RMS bajo la voz y -24 dBFS en los silencios
    cama = musica(largo)
    cama *= 10 ** (-24 / 20) / np.sqrt(np.mean(cama ** 2))
    hablando = np.zeros(largo, dtype=np.float32)
    for b in bloques:
        hablando[int((b[0]["inicioMs"] - 150) * SR / 1000):int((b[-1]["finMs"] + 150) * SR / 1000)] = 1
    suave = np.ones(int(0.3 * SR)) / int(0.3 * SR)
    n_fft = largo + len(suave)
    hablando = np.fft.irfft(np.fft.rfft(hablando, n_fft) * np.fft.rfft(suave, n_fft), n_fft)
    hablando = hablando[len(suave) // 2:len(suave) // 2 + largo]
    t = np.arange(largo) / SR
    cama *= (1 - 0.5 * np.clip(hablando, 0, 1)) * np.clip(np.minimum(t / 1.0, (largo / SR - t) / 1.5), 0, 1)

    mezcla = voz + cama.astype(np.float32) + efectos(largo, marcas, palabra)
    crudo = AUDIO / "_mezcla.wav"
    sf.write(crudo, mezcla, SR, subtype="FLOAT")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(crudo), "-af",
                    "loudnorm=I=-16:TP=-4:LRA=11,volume=-1.1dB", "-ar", str(SR), "-c:a", "pcm_s16le",
                    str(PUBLICO / "mezcla.wav")], check=True)
    crudo.unlink()

    escribir_json(AUDIO / "manifiesto_audio.json", {
        "proyecto_id": "noches_blancas", "titulo": TITULO, "voz": f"elevenlabs:{VOZ} ({MODELO})",
        "escenas": resumen, "duracion_total_ms": round(largo * 1000 / SR),
    })
    escribir_json(STUDIO / "props_noches_blancas.json", {
        "durationInFrames": fotogramas, "audio": "proyectos/noches_blancas/mezcla.wav",
        "marcas": marcas, "bloques": bloques,
    })
    total_palabras = sum(e["palabras"] for e in resumen)
    print(f"{fotogramas / FPS:.2f} s, {total_palabras} palabras "
          f"({total_palabras / (fotogramas / FPS) * 60:.0f}/min), {len(bloques)} bloques")


if __name__ == "__main__":
    sys.stdout.reconfigure(errors="replace")
    main()

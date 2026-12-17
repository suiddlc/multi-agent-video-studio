"""Audio de 're4_forastero': narración con la API de ElevenLabs y tiempos por carácter (alignment).

Uso:  python proyectos/re4_forastero/generar_audio.py
Requiere ELEVENLABS_API_KEY en .env (raíz del proyecto). Cada fragmento se guarda en audio/tomas/
y no vuelve a llamar a la API si su texto o ajustes no cambian (así no se gastan créditos de más).
"""
import base64
import hashlib
import json
import math
import os
import re
import shutil
import subprocess
import sys
import tempfile
import unicodedata
from pathlib import Path

import numpy as np
import soundfile as sf
from dotenv import load_dotenv
from elevenlabs import VoiceSettings
from elevenlabs.client import ElevenLabs

BASE = Path(__file__).resolve().parent
RAIZ = BASE.parents[1]
load_dotenv(RAIZ / ".env")

FPS = 30
FRECUENCIA = 24000  # frecuencia interna del montaje
TITULO = "Resident Evil 4: ¡Un forastero!"
STUDIO = RAIZ / "remotion_studio"
PUBLICO = STUDIO / "public" / "proyectos" / "re4_forastero"

MODELO = "eleven_multilingual_v2"
VOZ = "JBFqnCBsd6RMkjVDRZzb"
FORMATO = "mp3_44100_128"
AJUSTES = {"stability": 0.45, "similarity_boost": 0.75, "style": 0.35}

# Escenas de [(id, [(texto para la voz, texto del subtítulo, pausa posterior en ms)])]
# La puntuación expresiva (—, ...) solo va a la voz; los subtítulos muestran el texto limpio.
ESCENAS = [
    [  # Gancho
        ("nadie", [("Entras a un pueblo... donde nadie te dirige la palabra.",
                    "Entras a un pueblo donde nadie te dirige la palabra.", 450)]),
        ("grita", [("Hasta que uno te señala, y grita:", "Hasta que uno te señala y grita:", 350),
                   ("¡Un forastero! ¡Agárrenlo!", "¡Un forastero! ¡Agárrenlo!", 500)]),
    ],
    [  # La plaza
        ("plaza", [("Cruzas la plaza, con tu chaqueta marrón —", "Cruzas la plaza con tu chaqueta marrón,", 120),
                   ("sin hacer ruido.", "sin hacer ruido.", 250)]),
        ("casas", [("Casas de madera, un auto oxidado...", "Casas de madera, un auto oxidado", 120),
                   ("y ni una sola voz.", "y ni una sola voz.", 450)]),
    ],
    [  # La emboscada
        ("puertas", [("De golpe, el silencio se rompe —", "De golpe, el silencio se rompe", 120),
                     ("y se abren todas las puertas.", "y se abren todas las puertas.", 250)]),
        ("salen", [("Salen decenas de aldeanos,", "Salen decenas de aldeanos", 120),
                   ("con horcas, antorchas y hachas.", "con horcas, antorchas y hachas.", 300)]),
        ("cerco", [("En segundos, cierran cada salida.", "En segundos cierran cada salida.", 350),
                   ("Estás completamente rodeado.", "Estás completamente rodeado.", 450)]),
    ],
    [  # La casa
        ("casa", [("Te atrincheras en una casa de dos pisos,", "Te atrincheras en una casa de dos pisos", 120),
                  ("y bloqueas la puerta.", "y bloqueas la puerta.", 250)]),
        ("golpean", [("Pero ellos golpean, rompen las ventanas —", "Pero ellos golpean, rompen las ventanas", 120),
                     ("y trepan hasta arriba.", "y trepan hasta arriba.", 450)]),
    ],
    [  # Motosierra y campana
        ("sierra", [("Y entonces escuchas, lo que nadie quiere oír...",
                     "Y entonces escuchas lo que nadie quiere oír:", 400),
                    ("¡Una motosierra!", "una motosierra.", 450)]),
        ("campana", [("Hasta que suena la campana de la iglesia...",
                      "Hasta que suena la campana de la iglesia", 350),
                     ("y todo se detiene.", "y todo se detiene.", 450)]),
        ("marchan", [("Bajan las armas, dan media vuelta —", "Bajan las armas, dan media vuelta", 120),
                     ("y se marchan, en silencio.", "y se marchan en silencio.", 500)]),
    ],
    [  # Cierre
        ("cierre", [("No querían... matarte por accidente.", "No querían matarte por accidente.", 500)]),
        ("probando", [("Te estaban probando, desde el primer segundo.",
                       "Te estaban probando desde el primer segundo.", 800)]),
    ],
]


def llave():
    clave = os.getenv("ELEVENLABS_API_KEY")
    if not clave:
        sys.exit("Falta ELEVENLABS_API_KEY en .env")
    return ElevenLabs(api_key=clave)


def normalizar(palabra):
    """Minúsculas, sin tildes ni puntuación: solo letras y números."""
    base = unicodedata.normalize("NFKD", palabra.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in base if not unicodedata.combining(c)))


def ffmpeg(args):
    subprocess.run(["ffmpeg", "-v", "error", "-y", *args], check=True)


def sintetizar(cliente, ident, k, hablado, limpio):
    """Devuelve (muestras a FRECUENCIA, palabras con tiempos) de un fragmento. Usa caché si ya existe."""
    clave = hashlib.sha1(json.dumps([hablado, MODELO, VOZ, FORMATO, AJUSTES],
                                    ensure_ascii=False, sort_keys=True).encode()).hexdigest()[:12]
    carpeta = BASE / "audio" / "tomas"
    mp3, alin = carpeta / f"{ident}.{k}_{clave}.mp3", carpeta / f"{ident}.{k}_{clave}.json"
    if not (mp3.is_file() and alin.is_file()):
        respuesta = cliente.text_to_speech.convert_with_timestamps(
            VOZ, text=hablado, model_id=MODELO, output_format=FORMATO,
            voice_settings=VoiceSettings(**AJUSTES),
        )
        carpeta.mkdir(parents=True, exist_ok=True)
        mp3.write_bytes(base64.b64decode(respuesta.audio_base_64))
        a = respuesta.alignment
        alin.write_text(json.dumps({"caracteres": list(a.characters),
                                    "inicios": list(a.character_start_times_seconds),
                                    "fines": list(a.character_end_times_seconds)},
                                   ensure_ascii=False), encoding="utf-8")
    datos = json.loads(alin.read_text(encoding="utf-8"))
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", str(mp3), "-f", "f32le", "-ac", "1",
                          "-ar", str(FRECUENCIA), "-"], capture_output=True, check=True).stdout
    muestras = np.frombuffer(pcm, dtype=np.float32).copy()
    palabras = palabras_con_tiempo(hablado, limpio, datos["caracteres"], datos["inicios"], datos["fines"])
    return muestras, palabras


def palabras_con_tiempo(hablado, limpio, caracteres, inicios, fines):
    """Tiempos de cada palabra del subtítulo, tomados del alignment de la voz."""
    if len(caracteres) != len(hablado):
        raise ValueError(f"El alignment no coincide con el texto: {hablado!r}")
    habladas = []  # (inicio_s, fin_s) por palabra con contenido
    for m in re.finditer(r"\S+", hablado):
        if normalizar(m.group()):
            habladas.append((inicios[m.start()], fines[m.end() - 1]))
    originales = [t for t in limpio.split() if normalizar(t)]
    if len(habladas) != len(originales):
        raise ValueError(f"{len(habladas)} palabras habladas frente a {len(originales)} en el subtítulo: {limpio!r}")
    palabras, previo = [], 0
    for (ini, fin), original in zip(habladas, originales, strict=True):
        inicio = round(max(ini * 1000, previo))
        duracion = max(round(fin * 1000) - inicio, 90)
        palabras.append({"palabra": original, "inicio_ms": inicio, "duracion_ms": duracion})
        previo = inicio + duracion
    return palabras


def trocear(palabras, maximo=4):
    """Bloques de subtítulo de 2 a 4 palabras dentro de una misma frase."""
    cantidad = math.ceil(len(palabras) / maximo)
    for i in range(cantidad):
        yield palabras[i * len(palabras) // cantidad:(i + 1) * len(palabras) // cantidad]


def bloques_de(palabras):
    """Subtítulos de 2 a 4 palabras, cortando en la puntuación cuando se puede."""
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
    return [b for c in clausulas for b in trocear(c)]


def medir_duracion_ms(ruta):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "default=nw=1:nk=1", str(ruta)], capture_output=True, text=True, check=True)
    return round(float(r.stdout.strip()) * 1000)


def escribir_json(ruta, datos):
    ruta.write_text(json.dumps(datos, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


def masterizar(entrada, salida):
    """Limpieza suave: paso alto y loudnorm en dos pasadas."""
    def pasada(filtro, destino):
        r = subprocess.run(["ffmpeg", "-hide_banner", "-y", "-i", str(entrada), "-af", filtro, *destino],
                           capture_output=True, text=True, encoding="utf-8", errors="replace", check=True)
        return json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])

    base = "highpass=f=80,loudnorm=I={i:.2f}:TP=-1.5:LRA=20:print_format=json"
    m = pasada(base.format(i=-16), ["-f", "null", "-"])
    objetivo = -16.0  # si los picos no dejan subir en lineal, loudnorm ajusta suavemente
    final = pasada(
        base.format(i=objetivo) + f":linear=true:measured_I={m['input_i']}:measured_TP={m['input_tp']}"
        f":measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}",
        ["-ar", "48000", "-c:a", "pcm_s16le", str(salida)],
    )
    print(f"loudnorm: {final['normalization_type']}, {final['output_i']} LUFS, pico {final['output_tp']} dBTP")


def main():
    audio_dir = BASE / "audio"
    for sub in (BASE / "assets", audio_dir, BASE / "render", PUBLICO):
        sub.mkdir(parents=True, exist_ok=True)

    cliente = llave()
    pistas, marcas, bloques, resumen = [], {}, [], []
    total = 0  # muestras
    with tempfile.TemporaryDirectory(dir=audio_dir) as tmp:
        tmp = Path(tmp)
        for numero, frases in enumerate(ESCENAS, 1):
            nombre = f"escena_{numero:02d}"
            trozos, palabras_escena = [], []
            inicio_escena = total
            for ident, fragmentos in frases:
                palabras_marca = []
                for k, (hablado, limpio, pausa_ms) in enumerate(fragmentos):
                    muestras, palabras = sintetizar(cliente, ident, k, hablado, limpio)
                    base_ms = round(total * 1000 / FRECUENCIA)
                    fin_ms = base_ms + round(len(muestras) * 1000 / FRECUENCIA)
                    marcas.setdefault(ident, {"inicioMs": base_ms})["finMs"] = fin_ms
                    palabras_marca += [
                        {"texto": p["palabra"], "inicioMs": base_ms + p["inicio_ms"],
                         "finMs": base_ms + p["inicio_ms"] + p["duracion_ms"]}
                        for p in palabras
                    ]
                    desfase = round((total - inicio_escena) * 1000 / FRECUENCIA)
                    palabras_escena += [{**p, "inicio_ms": p["inicio_ms"] + desfase} for p in palabras]
                    pausa = np.zeros(int(pausa_ms / 1000 * FRECUENCIA), dtype=np.float32)
                    trozos += [muestras, pausa]
                    total += len(muestras) + len(pausa)
                bloques += bloques_de(palabras_marca)
            escena = np.concatenate(trozos)
            pistas.append(escena)
            wav, mp3 = tmp / "escena.wav", audio_dir / f"{nombre}.mp3"
            sf.write(wav, escena, FRECUENCIA)
            ffmpeg(["-i", str(wav), "-c:a", "libmp3lame", "-b:a", "192k", str(mp3)])
            escribir_json(audio_dir / f"{nombre}_words.json", palabras_escena)
            resumen.append({"numero": numero, "archivo": mp3.name, "words": f"{nombre}_words.json",
                            "duracion_ms": medir_duracion_ms(mp3), "palabras": len(palabras_escena)})
            print(f"  {nombre}: {len(palabras_escena)} palabras")

        fotogramas = math.ceil(total * FPS / FRECUENCIA)
        completa = np.concatenate(pistas)
        completa = np.pad(completa, (0, fotogramas * FRECUENCIA // FPS - len(completa)))
        crudo, narracion = tmp / "crudo.wav", audio_dir / "narracion.wav"
        sf.write(crudo, completa, FRECUENCIA)
        masterizar(crudo, narracion)

    escribir_json(audio_dir / "manifiesto_audio.json", {
        "proyecto_id": "re4_forastero", "titulo": TITULO, "voz": f"elevenlabs:{VOZ} ({MODELO})",
        "escenas": resumen, "duracion_total_ms": round(total * 1000 / FRECUENCIA),
    })
    shutil.copy2(narracion, PUBLICO / "narracion.wav")
    props = {"durationInFrames": fotogramas, "audio": "proyectos/re4_forastero/narracion.wav",
             "marcas": marcas, "bloques": bloques}
    (STUDIO / "props_re4_forastero.json").write_text(
        json.dumps(props, ensure_ascii=False, indent=1) + "\n", encoding="utf-8"
    )
    print(f"{fotogramas} fotogramas ({fotogramas / FPS:.2f} s), {len(bloques)} bloques de subtítulo")


if __name__ == "__main__":
    sys.stdout.reconfigure(errors="replace")
    main()

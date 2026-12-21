# -*- coding: utf-8 -*-
"""Narracion del episodio 'Nikola Tesla' (solo voz).

Una pasada a ElevenLabs con caché en disco (audio/tomas/). Los tiempos por
palabra salen del alignment de caracteres. El ajuste de ritmo (atempo) y las
pausas entre escenas se hacen en local, sin volver a llamar a la API.
"""
import base64
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

import httpx
import numpy as np
import soundfile as sf
from dotenv import load_dotenv

sys.stdout.reconfigure(encoding="utf-8")

PROY = Path(__file__).resolve().parent              # proyectos/nikola_tesla
BASE = PROY.parents[1]                              # raiz del proyecto
REMO = BASE / "remotion_studio"
load_dotenv(BASE / ".env")                          # no imprime valores
API_KEY = os.environ.get("ELEVENLABS_API_KEY", "")

BANCO = json.loads((BASE / "proyectos" / "banco_voces.json").read_text(encoding="utf-8"))
PERFIL = BANCO["perfiles"]["misterio_profundo"]
VOICE_ID = PERFIL["voice_id"]
MODEL = BANCO["modelo"]
SETTINGS = {k: PERFIL[k] for k in ("stability", "similarity_boost", "style")}
SETTINGS |= {"use_speaker_boost": True, "speed": 1.15}   # la voz es lenta de por sí
FORMAT = "mp3_44100_128"
SR = 48000
FPS = 30
INICIO = 0.30            # silencio inicial (s)
PAUSA = 0.55             # pausa dramatica entre escenas (s)
COLA = 1.10              # cola final (s)
MARGEN_IN = 0.03         # margen antes de la primera letra de cada escena (s)
MARGEN_OUT = 0.10        # margen despues de la ultima letra de cada escena (s)
OBJETIVO = 52.0          # duracion total buscada (s)
FACTOR_MIN, FACTOR_MAX = 0.90, 1.20
PAUSA_MAX = 0.32         # pausa interna maxima (s, antes de atempo)

ESCENAS = [
    "Horas después de morir en este cuarto de hotel, el gobierno de Estados Unidos confiscó todos sus secretos.",
    "Nikola Tesla estuvo a punto de darle energía inalámbrica gratuita al planeta entero con la torre Wardenclyffe... "
    "hasta que le cortaron los fondos y la derribaron.",
    "Arruinado y solo en la habitación treinta y tres veintisiete del Hotel New Yorker, cuidaba una paloma blanca "
    "mientras escribía fórmulas sobre un arma capaz de detener ejércitos.",
    "En enero de mil novecientos cuarenta y tres muere en silencio. De inmediato, agentes federales irrumpen "
    "y se llevan ochenta baúles bajo secreto de estado.",
    "Años después devolvieron algunas cajas... pero los documentos de su caja fuerte privada "
    "desaparecieron sin dejar rastro.",
    "Porque para los dueños del mundo, un genio que quería regalar la energía... era demasiado peligroso.",
]
TEXTO = " ".join(ESCENAS)          # texto grabado en la toma (no cambiar: es la clave de caché)

OMITIR = []                        # frases a recortar en local si la toma no cabe

# Carpetas del proyecto
for sub in ("assets", "audio", "audio/tomas", "render"):
    (PROY / sub).mkdir(parents=True, exist_ok=True)
TOMAS = PROY / "audio" / "tomas"

# Clave de caché: texto + modelo + voz + formato + ajustes
clave = {"texto": TEXTO, "modelo": MODEL, "voz": VOICE_ID, "formato": FORMAT, "ajustes": SETTINGS}
HASH = hashlib.sha256(json.dumps(clave, sort_keys=True, ensure_ascii=False).encode("utf-8")).hexdigest()[:16]
toma_mp3 = TOMAS / f"{HASH}.mp3"
toma_json = TOMAS / f"{HASH}.json"

if toma_mp3.exists() and toma_json.exists():
    print(f"Cache: toma {HASH} encontrada, no se llama a la API.")
    alineacion = json.loads(toma_json.read_text(encoding="utf-8"))["alignment"]
else:
    if not API_KEY:
        sys.exit("Falta ELEVENLABS_API_KEY en el .env de la raiz.")
    print(f"API: generando toma {HASH} (una sola pasada).")
    r = httpx.post(
        f"https://api.elevenlabs.io/v1/text-to-speech/{VOICE_ID}/with-timestamps",
        params={"output_format": FORMAT},
        headers={"xi-api-key": API_KEY, "Content-Type": "application/json"},
        json={"text": TEXTO, "model_id": MODEL, "voice_settings": SETTINGS},
        timeout=300,
    )
    if r.status_code != 200:
        sys.exit(f"ElevenLabs error {r.status_code}: {r.text[:300]}")
    data = r.json()
    toma_mp3.write_bytes(base64.b64decode(data["audio_base64"]))
    alineacion = data["alignment"]
    toma_json.write_text(json.dumps({"alignment": alineacion, "clave": clave}, ensure_ascii=False), encoding="utf-8")

chars = alineacion["characters"]
c_ini = alineacion["character_start_times_seconds"]
c_fin = alineacion["character_end_times_seconds"]
if "".join(chars) != TEXTO and len(chars) != len(TEXTO):
    sys.exit(f"El alignment no coincide con el texto ({len(chars)} vs {len(TEXTO)} caracteres).")

# Offsets de cada escena dentro de TEXTO
offsets = []
pos = 0
for esc in ESCENAS:
    offsets.append((pos, pos + len(esc)))
    pos += len(esc) + 1

palabras = []
for k, (cs, _) in enumerate(offsets):
    for m in re.finditer(r"\S+", ESCENAS[k]):
        a, b = cs + m.start(), cs + m.end() - 1
        palabras.append({"texto": m.group(), "ini": c_ini[a], "fin": c_fin[b], "escena": k})

# Marca las frases omitidas
omitidas = set()
for frase in OMITIR:
    k = next(i for i, esc in enumerate(ESCENAS) if frase in esc)
    ws = [i for i, p in enumerate(palabras) if p["escena"] == k]
    n = len(frase.split())
    j = next(j for j in ws if " ".join(x["texto"] for x in palabras[j:j + n]) == frase)
    omitidas.update(range(j, j + n))

# Tramos continuos: se corta al cambiar de escena, al omitir texto o en pausas largas
tramos, previo = [], None
for i, p in enumerate(palabras):
    if i in omitidas:
        continue
    q = palabras[previo] if previo is not None else None
    if q is None or i != previo + 1 or p["escena"] != q["escena"] or p["ini"] - q["fin"] > PAUSA_MAX:
        tramos.append([i])
    else:
        tramos[-1].append(i)
    previo = i

def limites(t):
    """Inicio y fin (s, toma original) de un tramo, sin invadir las palabras vecinas."""
    i, j = t[0], t[-1]
    a = palabras[i]["ini"] - MARGEN_IN
    b = palabras[j]["fin"] + MARGEN_OUT
    if i > 0:
        a = max(a, (palabras[i - 1]["fin"] + palabras[i]["ini"]) / 2)
    if j + 1 < len(palabras):
        b = min(b, (palabras[j]["fin"] + palabras[j + 1]["ini"]) / 2)
    return max(a, 0.0), b

huecos = []      # silencio antes de cada tramo (s, salida)
for n, t in enumerate(tramos):
    if n == 0:
        huecos.append(INICIO)
    elif palabras[t[0]]["escena"] != palabras[tramos[n - 1][-1]]["escena"]:
        huecos.append(PAUSA)
    else:
        huecos.append(0.14)
habla = sum(b - a for a, b in map(limites, tramos))
factor = min(FACTOR_MAX, max(FACTOR_MIN, habla / (OBJETIVO - sum(huecos) - COLA)))

# Decodificar a 48 kHz mono con atempo local
cmd = ["ffmpeg", "-v", "error", "-i", str(toma_mp3), "-af", f"atempo={factor:.4f}",
       "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"]
x = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype="<f4").astype(np.float64)

piezas, total = [], 0
for t, hueco in zip(tramos, huecos):
    a, b = limites(t)
    piezas.append(np.zeros(int(round(hueco * SR))))
    total += len(piezas[-1])
    seg = x[int(round(a / factor * SR)):int(round(b / factor * SR))].copy()
    f_n = min(int(0.012 * SR), len(seg) // 2)
    rampa = np.linspace(0, 1, f_n)
    seg[:f_n] *= rampa
    seg[-f_n:] *= rampa[::-1]
    for i in t:
        p = palabras[i]
        p["ini_ms"] = int(round((total / SR + (p["ini"] - a) / factor) * 1000))
        p["fin_ms"] = int(round((total / SR + (p["fin"] - a) / factor) * 1000))
    piezas.append(seg)
    total += len(seg)
piezas.append(np.zeros(int(COLA * SR)))
audio = np.concatenate(piezas)
palabras = [p for i, p in enumerate(palabras) if i not in omitidas]
total_s = len(audio) / SR
pico = float(np.max(np.abs(audio)))
audio = audio * (10 ** (-1 / 20) / pico)           # pico a -1 dBFS

narr = PROY / "audio" / "narracion.wav"
sf.write(str(narr), audio.astype(np.float32), SR, subtype="PCM_16")

marcas = {}
for k in range(6):
    ws = [p for p in palabras if p["escena"] == k]
    marcas[f"e{k + 1}"] = {"inicioMs": ws[0]["ini_ms"], "finMs": ws[-1]["fin_ms"]}

# Bloques de subtítulos: una cláusula (hasta signo de puntuación) partida en trozos de máx. 4 palabras
clausulas, cur = [], []
for p in palabras:
    cur.append(p)
    if re.search(r"[.,;:!?…]$", p["texto"]):
        clausulas.append(cur)
        cur = []
if cur:
    clausulas.append(cur)

bloques = []
for c in clausulas:
    k = -(-len(c) // 4)
    cortes = [i * len(c) // k for i in range(k + 1)]
    trozos = [c[i:j] for i, j in zip(cortes, cortes[1:])]
    for n in range(len(trozos) - 1):      # no separar "New Yorker"
        # tampoco partir un número ni dejar un nexo colgando
        while len(trozos[n]) > 1 and trozos[n][-1]["texto"] in ("New", "y", "la", "de", "un", "su", "con", "treinta", "cuarenta"):
            trozos[n + 1].insert(0, trozos[n].pop())
    bloques += trozos

def fila(p):
    return {"texto": p["texto"], "inicioMs": p["ini_ms"], "finMs": p["fin_ms"]}

props = {
    "durationInFrames": int(round(total_s * FPS)),
    "audio": "proyectos/nikola_tesla/mezcla.wav",
    "marcas": marcas,
    "bloques": [[fila(p) for p in b] for b in bloques],
}
(REMO / "public" / "proyectos" / "nikola_tesla").mkdir(parents=True, exist_ok=True)
shutil.copy(narr, REMO / "public" / "proyectos" / "nikola_tesla" / "narracion.wav")
(REMO / "props_nikola_tesla.json").write_text(json.dumps(props, ensure_ascii=False, indent=2), encoding="utf-8")

manifiesto = {
    "voice_id": VOICE_ID, "modelo": MODEL, "ajustes": SETTINGS, "formato_api": FORMAT,
    "cache": f"audio/tomas/{HASH}.mp3", "factor_atempo": round(factor, 4),
    "duracion_s": round(total_s, 3), "palabras": len(palabras),
    "escenas": [{"id": f"e{k + 1}", "texto": " ".join(p["texto"] for p in palabras if p["escena"] == k), "inicio_ms": marcas[f"e{k + 1}"]["inicioMs"],
                 "fin_ms": marcas[f"e{k + 1}"]["finMs"]} for k in range(6)],
    "narracion": "audio/narracion.wav", "props": "remotion_studio/props_nikola_tesla.json",
}
(PROY / "audio" / "manifiesto_audio.json").write_text(json.dumps(manifiesto, ensure_ascii=False, indent=2), encoding="utf-8")

print(f"Palabras: {len(palabras)} | Escenas: 6 | Factor atempo: {factor:.4f}")
print(f"Duracion total: {total_s:.2f} s | Frames: {props['durationInFrames']}")
print(f"Pico normalizado a -1 dBFS | Bloques: {len(bloques)}")
print(f"Salidas: {narr}, props, manifiesto")

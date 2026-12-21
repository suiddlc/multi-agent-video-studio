# -*- coding: utf-8 -*-
"""Mezcla de 'Bobby Fischer': voz + SFX breves sintetizados. SIN musica.

Los instantes salen de las mismas fuentes que la animacion:
props_bobby_fischer.json (palabras) y src/fischer/eventos.json (eventos).
"""
import json
import math
import re
import subprocess
from pathlib import Path

import numpy as np
import soundfile as sf

PROY = Path(__file__).resolve().parent
REMO = PROY.parents[1] / "remotion_studio"
PUB = REMO / "public" / "proyectos" / "bobby_fischer"
SR, FPS = 48000, 30

props = json.loads((REMO / "props_bobby_fischer.json").read_text(encoding="utf-8"))
ev = json.loads((REMO / "src" / "fischer" / "eventos.json").read_text(encoding="utf-8"))
palabras = [p for b in props["bloques"] for p in b]
marcas = props["marcas"]
rng = np.random.default_rng(1943)


def limpia(t):
    return re.sub(r"[.,;:!?…¿¡]", "", t.lower())


def frame_ms(ms):
    return math.floor(ms / 1000 * FPS + 0.5)  # igual que Math.round


def w(escena, palabra):
    desde = marcas[escena]["inicioMs"]
    return frame_ms(next(p["inicioMs"] for p in palabras if p["inicioMs"] >= desde and limpia(p["texto"]) == limpia(palabra)))


def cuando(e):
    return w(e["escena"], e["palabra"]) + e["offset"]


def corte(a, b):
    return frame_ms((marcas[a]["finMs"] + marcas[b]["inicioMs"]) / 2)


voz, sr = sf.read(str(PUB / "narracion.wav"), dtype="float64")
assert sr == SR and voz.ndim == 1
n = int(round(props["durationInFrames"] / FPS * SR))
voz = np.pad(voz, (0, max(0, n - len(voz))))[:n]
sfx = np.zeros(n)


def tt(seg):
    return np.arange(int(seg * SR)) / SR


def banda(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(X, len(x))


def norm(x, pico):
    return x / np.max(np.abs(x)) * pico


def pon(x, frame, ganancia=1.0):
    i = int(round(frame / FPS * SR))
    j = min(n, i + len(x))
    if j > i >= 0:
        x = x.copy()
        cola = min(len(x), int(0.01 * SR))
        x[-cola:] *= np.linspace(1, 0, cola)
        sfx[i:j] += x[: j - i] * ganancia


def madera(f0=190.0, pico=0.30):
    t = tt(0.22)
    cuerpo = np.sin(2 * np.pi * f0 * t) * np.exp(-t * 34) + 0.55 * np.sin(2 * np.pi * f0 * 2.76 * t) * np.exp(-t * 55)
    golpe = banda(rng.standard_normal(len(t)), 600, 4200) * np.exp(-t * 190)
    return norm(cuerpo + 0.9 * golpe / np.max(np.abs(golpe)), pico)


def clic(pico=0.22):
    t = tt(0.11)
    x = np.zeros(len(t))
    for retardo, fr, g in ((0.0, 3100, 1.0), (0.034, 2300, 0.6)):
        i = int(retardo * SR)
        u = t[: len(t) - i]
        x[i:] += g * (np.sin(2 * np.pi * fr * u) * np.exp(-u * 260) + 0.7 * banda(rng.standard_normal(len(u)), 1800, 9000) * np.exp(-u * 420))
    return norm(x, pico)


def metal(pico=0.26):
    t = tt(0.55)
    x = sum(g * np.sin(2 * np.pi * fr * t + rng.uniform(0, 6)) * np.exp(-t * d)
            for fr, g, d in ((830, 0.7, 11), (1377, 1.0, 9), (2210, 0.65, 12), (3355, 0.45, 16), (4810, 0.25, 22)))
    x += 1.5 * banda(rng.standard_normal(len(t)), 1500, 8000) * np.exp(-t * 130)
    return norm(x, pico)


# Escena 1: barrido de la mano, golpe de la pieza y rebote
golpe = cuando(ev["golpeRey"])
pon(madera(330, 0.20), golpe)
pon(madera(165, 0.42), golpe + ev["reyCaeFrames"])
pon(madera(210, 0.20), golpe + ev["reyCaeFrames"] + ev["reyRebote"])

# Escena 2: jugadas rapidas (pieza) y clic del reloj
J = ev["jugadas"]
for i in range(J["total"]):
    f = cuando(J) + i * J["cada"]
    if f < corte("e2", "e3") - 4:
        pon(madera(240 + 22 * (i % 3), 0.15), f)
        pon(clic(0.10), f + 4)

# Escena 3: golpes al reloj y seis piezas que caen
for e in ev["relojes"]:
    pon(clic(0.34), cuando(e))
    pon(madera(120, 0.30), cuando(e))
D = ev["derribos"]
for i in range(D["total"]):
    pon(madera(215 - 9 * i, 0.20 + 0.025 * i), cuando(D) + i * D["cada"] + D["caida"])

# Escena 4: corona metalica; mismos instantes de contacto que caidaCorona()
C = ev["corona"]
w0 = math.sqrt(C["rigidez"] / C["masa"])
z = C["amortiguacion"] / (2 * math.sqrt(C["rigidez"] * C["masa"]))
w1 = w0 * math.sqrt(1 - z * z)
for k, g in enumerate((0.36, 0.20, 0.11, 0.06)):
    t_hit = (math.pi - math.atan(w1 / (z * w0)) + k * math.pi) / w1
    pon(metal(g), cuando(C) + t_hit * FPS)

# Escena 5: lluvia suave solo en esta escena
ini = int(corte("e4", "e5") / FPS * SR)
fin = int(corte("e5", "e6") / FPS * SR)
m = fin - ini
lluvia = banda(rng.standard_normal(m), 700, 7000)
lluvia *= 0.013 / np.sqrt(np.mean(lluvia ** 2))
for p in rng.integers(0, m - 600, 420):  # gotas sueltas
    u = np.arange(600) / SR
    lluvia[p:p + 600] += rng.uniform(0.004, 0.022) * np.sin(2 * np.pi * rng.uniform(1800, 4200) * u) * np.exp(-u * 500)
env = np.ones(m)
a, b = int(0.35 * SR), int(0.5 * SR)
env[:a] = np.linspace(0, 1, a)
env[-b:] = np.linspace(1, 0, b)
sfx[ini:fin] += lluvia * env

mix = voz + sfx
crudo = PROY / "audio" / "mezcla_cruda.wav"
sf.write(str(crudo), mix.astype(np.float32), SR, subtype="FLOAT")
sf.write(str(PROY / "audio" / "sfx.wav"), sfx.astype(np.float32), SR, subtype="FLOAT")


def medir(extra):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(crudo), "-af", extra, "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", check=True)
    return json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])


# Ganancia lineal + limitador: el loudnorm dinamico subiria la lluvia en las pausas.
medida = medir("loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json")
salida = PUB / "mezcla.wav"
ganancia = -16.0 - float(medida["input_i"])
for _ in range(3):
    af = (f"volume={ganancia:.3f}dB,aresample=192000,alimiter=limit={10 ** (-2.0 / 20):.4f}:"
          f"attack=3:release=60:level=disabled,aresample={SR}")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(crudo), "-af", af, "-ac", "1", "-ar", str(SR),
                    "-c:a", "pcm_s16le", str(salida)], check=True)
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(salida), "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True, encoding="utf-8", errors="replace", check=True)
    resumen = r.stderr[r.stderr.rindex("Summary:"):]
    lufs = float(re.search(r"I:\s+(-?[\d.]+) LUFS", resumen).group(1))
    pico = float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", resumen).group(1))
    if abs(lufs + 16) <= 0.15:
        break
    ganancia += -16.0 - lufs
crudo.unlink()
print(f"mezcla.wav: {n / SR:.3f} s | {lufs:.1f} LUFS | pico {pico:.1f} dBTP | ganancia {ganancia:.2f} dB")

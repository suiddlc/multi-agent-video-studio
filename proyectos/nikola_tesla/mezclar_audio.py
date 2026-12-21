# -*- coding: utf-8 -*-
"""Musica y SFX originales del episodio 'Nikola Tesla' (sintetizados) + mezcla final.

La musica se agacha bajo la voz con sidechaincompress de FFmpeg y la mezcla sale
normalizada a -16 LUFS en remotion_studio/public/proyectos/nikola_tesla/mezcla.wav.
No llama a ninguna API: usa la narracion ya generada.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf

sys.stdout.reconfigure(encoding="utf-8")

PROY = Path(__file__).resolve().parent
REMO = PROY.parents[1] / "remotion_studio"
PUB = REMO / "public" / "proyectos" / "nikola_tesla"
AUDIO = PROY / "audio"
SR = 48000
FPS = 30

props = json.loads((REMO / "props_nikola_tesla.json").read_text(encoding="utf-8"))
N = int(round(props["durationInFrames"] / FPS * SR))
DUR = N / SR
marcas = {k: (v["inicioMs"] / 1000, v["finMs"] / 1000) for k, v in props["marcas"].items()}
PALABRAS = [w for b in props["bloques"] for w in b]
rng = np.random.default_rng(3327)


def palabra(prefijo, desde=0.0):
    for w in PALABRAS:
        if w["inicioMs"] >= desde * 1000 and w["texto"].lstrip("¿¡").lower().startswith(prefijo):
            return w["inicioMs"] / 1000
    raise SystemExit(f"Palabra no encontrada en las props: {prefijo}")


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def poner(pista, seg, en, gan=1.0, pan=0.0):
    """Suma un segmento mono en la pista estereo en el segundo 'en' (pan -1..1)."""
    i = max(0, int(en * SR))
    j = min(N, i + len(seg))
    if j <= i:
        return
    s = seg[: j - i] * gan
    pista[i:j, 0] += s * np.sqrt((1 - pan) / 2)
    pista[i:j, 1] += s * np.sqrt((1 + pan) / 2)


def filtro(x, lo=0.0, hi=SR / 2):
    """Paso banda suave por FFT."""
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    g = np.ones_like(f)
    if lo > 0:
        g *= 1 / (1 + (lo / np.maximum(f, 1e-3)) ** 4)
    if hi < SR / 2:
        g *= 1 / (1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))


def env(t, ataque, caida):
    return np.minimum(1, t / ataque) * np.exp(-t / caida)


def ruido(dur):
    return rng.standard_normal(int(dur * SR))


def nota(m):
    return 440 * 2 ** ((m - 69) / 12)


# ───────── MUSICA: dron electrico, reloj, secuenciador y theremin ─────────
musica = np.zeros((N, 2))
t = t_(DUR)[:N]


def puntos(pares):
    xs, ys = zip(*pares)
    return np.interp(t, xs, ys)


e1, e2, e3, e4, e5, e6 = (marcas[f"e{i}"][0] for i in range(1, 7))
derribo = palabra("derrib")

# dron: re grave + quinta, dos voces desafinadas con armonicos que respiran
for canal, desafine in ((0, -0.11), (1, 0.13)):
    dron = np.zeros(N)
    for midi, g in ((38, 1.0), (45, 0.55), (50, 0.3)):
        f = nota(midi) + desafine
        for k in range(1, 7):
            lfo = 0.6 + 0.4 * np.sin(2 * np.pi * (0.045 * k) * t + k + canal)
            dron += g / k ** 1.6 * lfo * np.sin(2 * np.pi * f * k * t + k * 1.7)
    musica[:, canal] += dron * puntos([(0, 0.1), (1.5, 0.16), (e2, 0.18), (derribo, 0.22), (e3, 0.15), (e6, 0.2), (DUR - 1.2, 0.18), (DUR, 0)])

PULSO = 60 / 84
# reloj: tic / tac de banda estrecha; se detiene al caer la torre
k = 0
while k * PULSO < DUR - 0.8:
    en = k * PULSO
    if not derribo - 0.1 < en < derribo + 2.6:
        tt = t_(0.09)
        f = 2300 if k % 2 == 0 else 1750
        tic = np.sin(2 * np.pi * f * tt) * env(tt, 0.001, 0.009) + 0.35 * filtro(ruido(0.09), 3000, 9000) * env(tt, 0.001, 0.006)
        poner(musica, tic, en, 0.22, -0.35 if k % 2 == 0 else 0.35)
    if k % 4 == 0:  # golpe grave
        tt = t_(0.5)
        poner(musica, np.sin(2 * np.pi * (46 + 30 * np.exp(-tt / 0.04)) * tt) * env(tt, 0.004, 0.14), en, 0.4)
    k += 1

# secuenciador en corcheas (re frigio), un patron por seccion
PATRONES = [
    (0.0, e2, [62, 69, 74, 69, 63, 69, 74, 70], 0.13),
    (e2, derribo, [62, 65, 69, 74, 75, 74, 69, 65], 0.17),
    (e3, e4, [62, 69, 74, 69, 63, 69, 74, 70], 0.11),
    (e4, e5, [50, 57, 58, 57, 50, 56, 58, 56], 0.14),
    (e5, e6, [62, 63, 62, 69, 62, 63, 62, 68], 0.12),
    (e6, DUR - 1.4, [62, 69, 74, 77, 75, 74, 70, 69], 0.18),
]
for a, b, notas, g in PATRONES:
    paso = 0
    while a + paso * PULSO / 2 < b:
        tt = t_(0.42)
        f = nota(notas[paso % len(notas)])
        v = sum(np.sin(2 * np.pi * f * n * tt) / n ** 2 * (-1) ** ((n - 1) // 2) for n in (1, 3, 5, 7))
        v *= env(tt, 0.004, 0.11)
        en = a + paso * PULSO / 2
        pan = 0.5 * np.sin(paso * 0.9)
        poner(musica, v, en, g, pan)
        poner(musica, v, en + PULSO * 0.75, g * 0.3, -pan)  # eco
        paso += 1


def theremin(inicio, notas, g):
    """notas: (midi, duracion). Senoide con portamento y vibrato."""
    total = sum(d for _, d in notas)
    tt = t_(total)
    f = np.concatenate([np.full(int(d * SR), nota(m)) for m, d in notas])
    f = np.pad(f, (0, max(0, len(tt) - len(f))), mode="edge")[: len(tt)]
    ancho = int(0.16 * SR)  # portamento
    f = np.convolve(np.pad(f, (ancho, ancho), mode="edge"), np.ones(ancho) / ancho, mode="same")[ancho:-ancho]
    f = f * (1 + 0.011 * np.sin(2 * np.pi * 5.6 * tt) * np.minimum(1, tt / 0.6))
    fase = 2 * np.pi * np.cumsum(f) / SR
    v = np.sin(fase) + 0.18 * np.sin(2 * fase) + 0.06 * np.sin(3 * fase)
    v *= np.minimum(1, tt / 0.35) * np.minimum(1, (total - tt) / 0.5)
    poner(musica, v, inicio, g, -0.15)
    poner(musica, v, inicio + 0.27, g * 0.35, 0.55)


theremin(0.2, [(74, 1.6), (75, 1.0), (69, 1.6)], 0.09)
theremin(marcas["e1"][1] - 0.4, [(69, 0.7), (74, 0.8), (77, 0.9)], 0.10)
theremin(marcas["e2"][1] - 1.0, [(75, 0.8), (74, 1.2)], 0.11)
theremin(marcas["e3"][1] - 1.6, [(70, 0.8), (69, 0.8), (63, 1.0)], 0.11)
theremin(marcas["e4"][1] - 0.5, [(65, 0.6), (64, 1.0)], 0.10)
theremin(e6, [(69, 1.2), (74, 1.2), (75, 1.0), (77, 1.0)], 0.09)
theremin(marcas["e6"][1] - 0.7, [(74, 0.6), (81, 1.2)], 0.12)
musica *= np.minimum(1, (DUR - t) / 0.9)[:, None]

# ───────── SFX ─────────
sfx = np.zeros((N, 2))


def grave(dur=1.6, f=38):
    tt = t_(dur)
    y = np.sin(2 * np.pi * (f + 45 * np.exp(-tt / 0.12)) * tt) * env(tt, 0.006, dur / 3.5)
    return y / np.max(np.abs(y))


def chispas(dur=0.6, densidad=70):
    tt = t_(dur)
    x = np.zeros_like(tt)
    for _ in range(int(densidad * dur)):
        i = rng.integers(0, len(tt) - 500)
        n = rng.integers(30, 420)
        x[i : i + n] += rng.standard_normal(n) * np.exp(-np.arange(n) / (n / 4)) * rng.uniform(0.3, 1)
    x = filtro(x, 1800, 11000)
    zumbido = np.sign(np.sin(2 * np.pi * 120 * tt)) * 0.12 * (0.5 + 0.5 * np.sin(2 * np.pi * 37 * tt))
    y = (x + filtro(zumbido, 100, 2500)) * env(tt, 0.005, dur / 2.2)
    return y / np.max(np.abs(y))


def clic(f=1400, dur=0.09):
    tt = t_(dur)
    y = sum(np.sin(2 * np.pi * f * r * tt) for r in (1, 1.53, 2.71)) * env(tt, 0.0005, 0.012)
    y = y + filtro(ruido(dur), 1500, 8000) * env(tt, 0.0005, 0.006)
    return y / np.max(np.abs(y))


def golpe_metal(dur, base, caida):
    tt = t_(dur)
    y = sum(np.sin(2 * np.pi * base * r * tt + r) * np.exp(-tt / (caida / (1 + 0.25 * i))) for i, r in enumerate((1, 1.47, 2.09, 2.56, 3.41, 4.72, 6.3)))
    y = y * np.minimum(1, tt / 0.002)
    return y / np.max(np.abs(y))


# chispas en los cambios de escena y en palabras clave
for en in (e2, e3, e4, e5, e6):
    poner(sfx, chispas(0.55), en - 0.27, 0.30)
poner(sfx, chispas(1.3, 80), 0.0, 0.42, -0.2)
poner(sfx, grave(1.8), 0.0, 0.45)  # impacto del gancho
for pref, desde, pan in (("confisc", 0, 0.5), ("energía", e2, -0.5), ("arma", e3, 0.3), ("energía", e6, 0.4)):
    poner(sfx, chispas(0.8), palabra(pref, desde), 0.22, pan)

# aleteo de la paloma
for i in range(9):
    tt = t_(0.09)
    ala = filtro(ruido(0.09), 500, 3500) * np.sin(np.pi * tt / 0.09) ** 2
    poner(sfx, ala / np.max(np.abs(ala)), palabra("paloma") - 0.2 + i * 0.085, 0.16 * (1 - i / 14), -0.7 + i * 0.05)

# derrumbe metalico de la torre
poner(sfx, grave(2.2), derribo, 0.55)
for i, (dt, base) in enumerate(((0.0, 210), (0.28, 163), (0.55, 305), (0.8, 121), (1.05, 248), (1.35, 92))):
    poner(sfx, golpe_metal(1.3, base, 0.3), derribo + dt, 0.30 - i * 0.02, (-1) ** i * 0.45)
tt = t_(2.4)
escombros = filtro(ruido(2.4), 60, 1800) * env(tt, 0.15, 0.7)
poner(sfx, escombros / np.max(np.abs(escombros)), derribo + 0.2, 0.34)

# baules que caen (misma ventana que la animacion: 48 fotogramas)
pila = palabra("ochenta", 30.0) - 8 / FPS
for i in range(14):
    tt = t_(0.22)
    y = grave(0.22, 70) + 0.5 * filtro(ruido(0.22), 200, 1600) * env(tt, 0.001, 0.03)
    poner(sfx, y / np.max(np.abs(y)), pila + i * (48 / FPS) / 14 + 0.12, 0.17, rng.uniform(-0.6, 0.6))

# caja fuerte: llegada, rueda, apertura y vacio
caja, vacia = palabra("caja", 40.5), palabra("desapare")
poner(sfx, golpe_metal(0.9, 140, 0.18), caja + 0.1, 0.30)
en = caja + 0.35
while en < vacia - 0.55:
    poner(sfx, clic(1200 + rng.uniform(-150, 150)), en, 0.24, 0.15)
    en += 0.11
for i in range(3):
    poner(sfx, clic(900 + 250 * i, 0.12), vacia - 0.62 + i * 0.09, 0.34)
poner(sfx, golpe_metal(1.0, 130, 0.22), vacia - 0.45, 0.34)
tt = t_(0.85)  # bisagra que cruje
f = 210 + 130 * tt + 18 * np.sin(2 * np.pi * 23 * tt)
cruje = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 31 * tt))
cruje = filtro(cruje, 350, 2600) * np.sin(np.pi * tt / 0.85)
poner(sfx, cruje / np.max(np.abs(cruje)), vacia - 0.45, 0.13, -0.4)
poner(sfx, grave(1.8, 34), vacia + 0.1, 0.40)
poner(sfx, grave(2.0), palabra("demasiado"), 0.40)

# ───────── NIVELES Y MEZCLA ─────────
musica *= 10 ** (-20 / 20) / np.sqrt(np.mean(musica ** 2))  # -20 dBFS RMS antes del ducking
musica = np.tanh(musica * 1.6) / 1.6
sfx *= 0.8

AUDIO.mkdir(parents=True, exist_ok=True)
PUB.mkdir(parents=True, exist_ok=True)
f_voz, f_mus, f_sfx = AUDIO / "narracion.wav", AUDIO / "musica.wav", AUDIO / "sfx.wav"
f_duck, f_pre, salida = AUDIO / "musica_ducked.wav", AUDIO / "premezcla.wav", PUB / "mezcla.wav"
sf.write(f_mus, musica.astype(np.float32), SR, subtype="FLOAT")
sf.write(f_sfx, sfx.astype(np.float32), SR, subtype="FLOAT")


def ffmpeg(*args):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-y", *map(str, args)], capture_output=True, text=True, encoding="utf-8", errors="replace")
    if r.returncode:
        sys.exit(r.stderr[-2000:])
    return r.stderr


estereo = f"aresample={SR},aformat=sample_fmts=fltp:channel_layouts=stereo"
ffmpeg(
    "-i", f_voz, "-i", f_mus, "-i", f_sfx, "-filter_complex",
    f"[0:a]{estereo},apad=whole_len={N},asplit=2[voz][llave];"
    "[1:a][llave]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=380:knee=4,asplit=2[duck][stem];"
    f"[voz][duck][2:a]amix=inputs=3:duration=first:normalize=0,atrim=end_sample={N}[mix]",
    "-map", "[mix]", "-c:a", "pcm_f32le", f_pre,
    "-map", "[stem]", "-c:a", "pcm_f32le", f_duck,
)


def medir(ruta):
    err = ffmpeg("-i", ruta, "-af", "loudnorm=I=-16:TP=-2:LRA=11:print_format=json", "-f", "null", "-")
    return json.loads(err[err.rindex("{") : err.rindex("}") + 1])


m = medir(f_pre)
ffmpeg(
    "-i", f_pre, "-af",
    f"loudnorm=I=-16:TP=-2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
    f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample={SR},atrim=end_sample={N}",
    "-c:a", "pcm_s16le", "-ar", SR, salida,
)

# comprobacion del ducking: nivel de la musica con voz frente a las pausas
duck, _ = sf.read(f_duck)
voz, _ = sf.read(f_voz)
v = int(0.05 * SR)
n = min(len(duck), len(voz)) // v
rv = np.array([np.sqrt(np.mean(voz[i * v : (i + 1) * v] ** 2)) for i in range(n)])
rm = np.array([np.sqrt(np.mean(duck[i * v : (i + 1) * v] ** 2)) for i in range(n)])
medio = lambda mask: 20 * np.log10(np.sqrt(np.mean(rm[mask] ** 2)))
quieto = np.convolve((rv < 0.005).astype(float), np.ones(11) / 11, mode="same") > 0.99
print(f"Musica con voz: {medio(rv > 0.03):.1f} dBFS | en pausas: {medio(quieto):.1f} dBFS")

fin = medir(salida)
print(f"Mezcla: {fin['input_i']} LUFS | pico real {fin['input_tp']} dBTP | {DUR:.2f} s -> {salida}")
for f in (f_pre, f_duck):
    f.unlink()

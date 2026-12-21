"""Worker 04_montaje: ensambla render/video_final.mp4 (1080x1920, 30 fps, H.264 + AAC)."""
import json
import sys
import tempfile
import unicodedata
from pathlib import Path

from comun import RAIZ, RAIZ_PROYECTOS, cargar_guion, ejecutar, ejecutar_etapa

FPS = 30
ZOOM = 0.12
VISUALES = (".png", ".jpg", ".jpeg", ".mp4")
MUSICA = RAIZ / "assets_globales" / "musica.mp3"

CABECERA_ASS = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Arial,84,&H00FFFFFF,&H00FFFFFF,&H00101010,&H80000000,-1,0,0,0,100,100,0,0,1,7,2,2,100,100,480,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""


def movimiento(descripcion):
    """Traduce movimiento_camara (texto libre) a un movimiento de cámara."""
    texto = unicodedata.normalize("NFD", str(descripcion or "").lower())
    texto = "".join(c for c in texto if not unicodedata.combining(c))
    reglas = (
        ("izquierda", ("derecha a izquierda", "hacia la izquierda")),
        ("derecha", ("izquierda a derecha", "hacia la derecha")),
        ("arriba", ("ascen", "subi", "hacia arriba")),
        ("abajo", ("descen", "bajada", "hacia abajo")),
        ("alejar", ("alej", "retroce", "hacia atras", "zoom out")),
        ("acercar", ("acerc", "adelante", "zoom")),
        ("derecha", ("paneo", "barrido", "lateral", "panoramic")),
    )
    for nombre, claves in reglas:
        if any(c in texto for c in claves):
            return nombre
    return "acercar"


def filtro_camara(tipo, frames):
    t = f"(on/{max(frames - 1, 1)})"
    centro_x, centro_y = "(iw-iw/zoom)/2", "(ih-ih/zoom)/2"
    z, x, y = f"{1 + ZOOM}", centro_x, centro_y
    if tipo == "acercar":
        z = f"1+{ZOOM}*{t}"
    elif tipo == "alejar":
        z = f"{1 + ZOOM}-{ZOOM}*{t}"
    elif tipo == "derecha":
        x = f"(iw-iw/zoom)*{t}"
    elif tipo == "izquierda":
        x = f"(iw-iw/zoom)*(1-{t})"
    elif tipo == "arriba":
        y = f"(ih-ih/zoom)*(1-{t})"
    elif tipo == "abajo":
        y = f"(ih-ih/zoom)*{t}"
    # Se escala a 2x antes de zoompan para evitar el temblor por redondeo de píxeles.
    return (f"fps={FPS},scale=2160:3840:force_original_aspect_ratio=increase:flags=lanczos,"
            f"crop=2160:3840,zoompan=z='{z}':x='{x}':y='{y}':d=1:s=1080x1920:fps={FPS},"
            "setsar=1,format=yuv420p")


def tiempo_ass(ms):
    cs = round(ms / 10)
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


def agrupar(palabras, max_palabras=4, max_letras=22, pausa_ms=450):
    grupo = []
    for p in palabras:
        if grupo:
            previa = grupo[-1]
            letras = sum(len(g["palabra"]) + 1 for g in grupo) + len(p["palabra"])
            pausa = p["inicio_ms"] - previa["inicio_ms"] - previa["duracion_ms"]
            if len(grupo) == max_palabras or letras > max_letras or pausa > pausa_ms:
                yield grupo
                grupo = []
        grupo.append(p)
    if grupo:
        yield grupo


def eventos_ass(palabras, inicio_escena, fin_escena):
    """Un evento por palabra: muestra su grupo con esa palabra resaltada."""
    grupos = list(agrupar(palabras))
    for i, grupo in enumerate(grupos):
        ultima = grupo[-1]
        fin_grupo = ultima["inicio_ms"] + ultima["duracion_ms"] + 250
        if i + 1 < len(grupos):
            fin_grupo = min(fin_grupo, grupos[i + 1][0]["inicio_ms"])
        textos = [p["palabra"].replace("\\", "").replace("{", "(").replace("}", ")") for p in grupo]
        for j, palabra in enumerate(grupo):
            fin = grupo[j + 1]["inicio_ms"] if j + 1 < len(grupo) else fin_grupo
            a = inicio_escena + palabra["inicio_ms"]
            b = min(inicio_escena + fin, fin_escena)
            if b <= a:
                continue
            linea = " ".join(
                f"{{\\c&H00E5FF&}}{t}{{\\c&HFFFFFF&}}" if k == j else t for k, t in enumerate(textos)
            )
            yield f"Dialogue: 0,{tiempo_ass(a)},{tiempo_ass(b)},Sub,,0,0,0,,{linea}\n"


def buscar_visual(assets, numero):
    nombre = f"escena_{numero:02d}"
    candidatos = [r for r in assets.glob(f"{nombre}.*") if r.suffix.lower() in VISUALES]
    if not candidatos:
        raise FileNotFoundError(f"falta el visual de {nombre} en {assets}")
    return max(candidatos, key=lambda r: r.stat().st_mtime)  # el colocado más recientemente


def procesar(proyecto):
    guion = cargar_guion(proyecto)
    base = RAIZ_PROYECTOS / str(proyecto["id"])
    audio, assets, render = base / "audio", base / "assets", base / "render"
    render.mkdir(parents=True, exist_ok=True)
    manifiesto = json.loads((audio / "manifiesto_audio.json").read_text(encoding="utf-8"))
    camaras = {int(e["numero"]): e.get("movimiento_camara") for e in guion["escenas"]}
    if sorted(camaras) != sorted(e["numero"] for e in manifiesto["escenas"]):
        raise ValueError("el manifiesto de audio no coincide con el guion; vuelve a ejecutar 03_audio")

    with tempfile.TemporaryDirectory(dir=render) as tmp:
        tmp = Path(tmp)
        segmentos, audios, filtros, eventos = [], [], [], []
        total_ms = frames_previos = 0
        for i, escena in enumerate(manifiesto["escenas"]):
            numero = escena["numero"]
            # Redondeo acumulado: el desfase nunca supera medio fotograma.
            total_ms += escena["duracion_ms"]
            frames = round(total_ms * FPS / 1000) - frames_previos
            inicio_ms = frames_previos * 1000 / FPS
            frames_previos += frames

            visual = buscar_visual(assets, numero)
            entrada = (["-stream_loop", "-1"] if visual.suffix.lower() == ".mp4"
                       else ["-loop", "1", "-framerate", str(FPS)])
            segmento = tmp / f"seg_{i:03d}.mp4"
            tipo = movimiento(camaras[numero])
            print(f"  escena_{numero:02d}: {visual.name}, {frames} fotogramas, cámara {tipo}")
            ejecutar(["ffmpeg", "-v", "error", "-y", *entrada, "-i", visual,
                      "-vf", filtro_camara(tipo, frames), "-frames:v", frames, "-an",
                      "-c:v", "libx264", "-preset", "veryfast", "-crf", "14", segmento])
            segmentos.append(f"file '{segmento.name}'\n")

            audios += ["-i", audio / escena["archivo"]]
            filtros.append(f"[{i + 1}:a]aresample=48000,aformat=channel_layouts=stereo,"
                           f"apad,atrim=end={frames / FPS:.6f},asetpts=PTS-STARTPTS[a{i}]")
            palabras = json.loads((audio / escena["words"]).read_text(encoding="utf-8"))
            eventos += eventos_ass(palabras, inicio_ms, frames_previos * 1000 / FPS)

        n = len(segmentos)
        duracion = frames_previos / FPS
        (tmp / "lista.txt").write_text("".join(segmentos), encoding="utf-8")
        (tmp / "subs.ass").write_text(CABECERA_ASS + "".join(eventos), encoding="utf-8-sig")
        filtros.append("".join(f"[a{i}]" for i in range(n)) + f"concat=n={n}:v=0:a=1[voz]")
        salida_audio = "[voz]"
        if MUSICA.is_file():
            audios += ["-stream_loop", "-1", "-i", MUSICA]
            filtros.append(f"[{n + 1}:a]aresample=48000,aformat=channel_layouts=stereo,volume=0.10[mus]")
            filtros.append("[voz][mus]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.95[mix]")
            salida_audio = "[mix]"
        filtros.append("[0:v]ass=subs.ass,format=yuv420p[v]")

        # cwd=tmp: rutas relativas para no tener que escapar "C:\..." dentro del filtro ass.
        ejecutar(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", "lista.txt",
                  *audios, "-filter_complex", ";".join(filtros), "-map", "[v]", "-map", salida_audio,
                  "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-r", FPS,
                  "-c:a", "aac", "-b:a", "192k", "-t", f"{duracion:.6f}",
                  "-movflags", "+faststart", "final.mp4"], cwd=tmp)
        (tmp / "subs.ass").replace(render / "subtitulos.ass")
        (tmp / "final.mp4").replace(render / "video_final.mp4")

    musica = " con música" if MUSICA.is_file() else ""
    return f"video_final.mp4 listo: {n} escenas, {duracion:.2f} s{musica}"


if __name__ == "__main__":
    sys.exit(ejecutar_etapa("04_montaje", "locutado", "renderizado", procesar))

"""Utilidades compartidas por los workers 02, 04 y 05."""
import argparse
import json
import os
import subprocess
import sys
from pathlib import Path

from cliente_debian import ClienteDebian, ErrorCliente

RAIZ = Path(__file__).resolve().parent
RAIZ_PROYECTOS = RAIZ / "proyectos"
SECRETOS = ("HF_TOKEN", "GEMINI_API_KEY")


def cargar_env():
    """Carga ./.env sin pisar variables ya definidas. Nunca imprime valores."""
    ruta = RAIZ / ".env"
    if not ruta.is_file():
        return
    for linea in ruta.read_text(encoding="utf-8-sig").splitlines():
        clave, sep, valor = linea.strip().partition("=")
        if sep and not clave.startswith("#"):
            os.environ.setdefault(clave.removeprefix("export ").strip(), valor.strip().strip("\"'"))


def sin_secretos(texto):
    texto = str(texto)
    for nombre in SECRETOS:
        if os.getenv(nombre):
            texto = texto.replace(os.environ[nombre], "***")
    return texto


def ejecutar(args, timeout=1800, cwd=None):
    try:
        r = subprocess.run(
            [str(a) for a in args], capture_output=True, text=True, encoding="utf-8",
            errors="replace", timeout=timeout, cwd=cwd,
        )
    except FileNotFoundError as exc:
        raise RuntimeError(f"{args[0]} no está en el PATH") from exc
    except subprocess.TimeoutExpired as exc:
        raise RuntimeError(f"{args[0]} superó {timeout} s") from exc
    if r.returncode:
        raise RuntimeError(f"{args[0]} falló: {r.stderr.strip()[-800:]}")
    return r.stdout


def ffprobe(ruta):
    return json.loads(ejecutar(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", ruta], timeout=60
    ))


def cargar_guion(proyecto):
    guion = proyecto.get("guion_json")
    if isinstance(guion, str):
        guion = json.loads(guion)
    if not isinstance(guion, dict) or not guion.get("escenas"):
        raise ValueError("guion_json no contiene una lista de escenas")
    return guion


def ejecutar_etapa(nombre, entrada, salida, procesar, argv=None):
    """Bucle común: procesar(proyecto) devuelve el texto de log o lanza una excepción."""
    for flujo in (sys.stdout, sys.stderr):
        flujo.reconfigure(errors="replace")
    parser = argparse.ArgumentParser(description=f"{nombre}: {entrada} -> {salida}")
    parser.add_argument("--id", type=int, help="Procesa solo ese proyecto sin cambiar su estado en Debian")
    args = parser.parse_args(argv)
    cargar_env()

    with ClienteDebian() as cliente:
        try:
            ids = [args.id] if args.id is not None else [p["id"] for p in cliente.listar_proyectos(entrada)]
        except ErrorCliente as exc:
            print(f"[ERROR] {exc}", file=sys.stderr)
            return 1
        if not ids:
            print(f"No hay proyectos en estado '{entrada}'.")
            return 0

        fallos = 0
        for pid in ids:
            try:
                log = procesar(cliente.obtener_proyecto(pid))
                print(f"[{pid}] {log}")
                if args.id is None:
                    cliente.actualizar_proyecto(pid, estado=salida, logs=f"{nombre}: {log}")
            except Exception as exc:
                fallos += 1
                detalle = sin_secretos(exc)
                print(f"[ERROR] proyecto {pid}: {detalle}", file=sys.stderr)
                # Un fallo de red contra Debian no es un fallo del proyecto.
                if args.id is None and not isinstance(exc, ErrorCliente):
                    try:
                        cliente.actualizar_proyecto(pid, estado="error", logs=f"{nombre}: error: {detalle}")
                    except ErrorCliente as exc_error:
                        print(f"[ERROR] no se pudo marcar error en {pid}: {exc_error}", file=sys.stderr)
        return 1 if fallos else 0

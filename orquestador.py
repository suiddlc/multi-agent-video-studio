"""Ejecuta el flujo completo: 02_arte -> 03_audio -> 04_montaje -> 05_auditoria."""
import argparse
import subprocess
import sys
from pathlib import Path

ETAPAS = ("02_arte.py", "03_audio.py", "04_montaje.py", "05_auditoria.py")


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--id", type=int, help="Procesa solo ese proyecto sin cambiar su estado en Debian")
    args = parser.parse_args(argv)
    extra = [] if args.id is None else ["--id", str(args.id)]

    fallo = 0
    for etapa in ETAPAS:
        print(f"== {etapa} ==", flush=True)
        codigo = subprocess.run([sys.executable, Path(__file__).with_name(etapa), *extra]).returncode
        if codigo:
            fallo = codigo
            # Con --id las etapas dependen entre sí; en modo cola, las demás siguen con sus proyectos.
            if args.id is not None:
                break
    return fallo


if __name__ == "__main__":
    sys.exit(main())

"""Descarga la prueba LCD solo del repositorio de Waveshare para la 7B."""
import json
from pathlib import Path, PurePosixPath
import re
import subprocess
import sys
import tempfile
from zipfile import ZipFile, BadZipFile

REPO = "waveshareteam/ESP32-S3-Touch-LCD-7B"
API = f"https://api.github.com/repos/{REPO}"
MAX_IMAGE = 16 * 1024 * 1024


def fetch(url, dest, limit, accept="application/vnd.github+json"):
    print(f"Consultando {url}", flush=True)
    subprocess.run([
        "curl", "--proto", "=https", "--proto-redir", "=https", "-fLsS",
        "--retry", "1", "--connect-timeout", "15", "--max-time", "180",
        "--max-filesize", str(limit), "-H", f"Accept: {accept}", url, "-o", str(dest)
    ], check=True)


def select(paths):
    bins = [p for p in paths if p.lower().endswith(".bin")]
    matches = [p for p in bins if PurePosixPath(p).name.lower() == "06_lcd.bin"]
    if len(matches) != 1:
        print("Binarios encontrados en el repositorio de la 7B:", *bins[:40], sep="\n")
        raise SystemExit("No se identifica una única prueba 06_LCD.bin. Grabación cancelada.")
    print("Prueba localizada en", matches[0], flush=True)
    return matches[0]


def download(dest):
    with tempfile.TemporaryDirectory() as temp:
        meta = Path(temp) / "tree.json"
        try:
            fetch(f"{API}/git/trees/HEAD?recursive=1", meta, 8 * 1024 * 1024)
            tree = json.loads(meta.read_bytes())
            if tree.get("truncated"):
                raise ValueError("Listado incompleto")
            entries = {e["path"]: e for e in tree["tree"] if e["type"] == "blob"}
            sha = entries[select(entries)]["sha"]
            if not re.fullmatch("[a-f0-9]{40}", sha):
                raise ValueError("Identificador de archivo inválido")
            fetch(f"{API}/git/blobs/{sha}", dest, MAX_IMAGE, "application/vnd.github.raw+json")
            if dest.read_bytes()[:1] == b"\xe9":
                return
        except (subprocess.CalledProcessError, ValueError, KeyError) as error:
            print("No se pudo obtener el binario mediante la API de GitHub.", error)
        archive = Path(temp) / "repo.zip"
        fetch(f"https://codeload.github.com/{REPO}/zip/HEAD", archive, 256 * 1024 * 1024)
        with ZipFile(archive) as source:
            entry = source.getinfo(select(source.namelist()))
            if entry.file_size > MAX_IMAGE:
                raise SystemExit("El archivo excede la capacidad de la placa.")
            dest.write_bytes(source.read(entry))


if __name__ == "__main__":
    try:
        download(Path(sys.argv[1]))
    except (subprocess.CalledProcessError, BadZipFile, OSError) as exc:
        raise SystemExit(f"No se pudo descargar la prueba. Grabación cancelada. {exc}") from exc

#!/usr/bin/env bash
set -euo pipefail

# Uso autónomo (sin argumentos):
#   ./scripts/default.sh
#
# También acepta opcionalmente una URL directa o un archivo local (.bin / .zip) y el puerto:
#   ./scripts/default.sh [url_o_archivo] [puerto]

WIKI_URL="https://www.waveshare.com/wiki/ESP32-S3-Touch-LCD-7B"
CHIP="esp32s3"
BAUD="${BAUD:-460800}"
INPUT_SRC="${1:-}"
PORT="${2:-}"
CACHE_VENV="${XDG_CACHE_HOME:-$HOME/.cache}/ws7b-esptool"
UA="Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36"

WORKDIR="$(mktemp -d -t ws7b-fw.XXXXXX)"
cleanup() { rm -rf "$WORKDIR"; }
trap cleanup EXIT

for cmd in python3 curl; do
  if ! command -v "$cmd" >/dev/null 2>&1; then
    echo "Error: falta '$cmd'. Instálalo antes de ejecutar el script."
    exit 1
  fi
done

# ------------------------------------------------------------------
# 1. Utilidades Python: buscar enlaces, validar descargas y leer .bin
# ------------------------------------------------------------------
ensure_esptool() {
  if python3 -m esptool version >/dev/null 2>&1; then
    ESPTOOL=(python3 -m esptool)
  elif command -v esptool.py >/dev/null 2>&1; then
    ESPTOOL=(esptool.py)
  elif command -v esptool >/dev/null 2>&1; then
    ESPTOOL=(esptool)
  elif [[ -x "$CACHE_VENV/bin/python" ]] && "$CACHE_VENV/bin/python" -m esptool version >/dev/null 2>&1; then
    ESPTOOL=("$CACHE_VENV/bin/python" -m esptool)
  else
    echo "No se encontró 'esptool'. Instalándolo en un entorno aislado ($CACHE_VENV)..."
    mkdir -p "$(dirname "$CACHE_VENV")"
    if ! python3 -m venv "$CACHE_VENV"; then
      echo "Error: no se pudo crear el entorno virtual (en Debian/Ubuntu instala: sudo apt install python3-venv)."
      exit 1
    fi
    "$CACHE_VENV/bin/pip" install --upgrade pip >/dev/null
    "$CACHE_VENV/bin/pip" install esptool
    ESPTOOL=("$CACHE_VENV/bin/python" -m esptool)
  fi

  local esp_help
  esp_help="$("${ESPTOOL[@]}" --help 2>&1 || true)"
  if printf '%s\n' "$esp_help" | grep -q 'write-flash'; then
    CMD_ERASE="erase-flash"
    CMD_WRITE="write-flash"
    AFTER_NO_RESET="no-reset"
  else
    CMD_ERASE="erase_flash"
    CMD_WRITE="write_flash"
    AFTER_NO_RESET="no_reset"
  fi
}

discover_links() {
  local html_file="$WORKDIR/wiki.html"
  local links_file="$WORKDIR/links.tsv"

  echo "Consultando enlaces oficiales en: $WIKI_URL"
  if ! curl -fsSL --max-time 30 -A "$UA" "$WIKI_URL" -o "$html_file"; then
    echo "Error: no se pudo descargar la página wiki (sin conexión o bloqueo anti-bots/Cloudflare)."
    echo "Si ocurre eso, descarga el .zip/.bin en tu navegador y pásalo como argumento:"
    echo "  $0 ruta/al/firmware_o_demo.zip"
    exit 1
  fi

  python3 - "$WIKI_URL" "$html_file" "$links_file" <<'PY'
import json
import re
import sys
import urllib.parse
import urllib.request
from html.parser import HTMLParser

wiki_url, html_path, out_path = sys.argv[1], sys.argv[2], sys.argv[3]

with open(html_path, "r", encoding="utf-8", errors="ignore") as f:
    html = f.read()

class LinkParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.items = []
        self._href = None
        self._text = []

    def handle_starttag(self, tag, attrs):
        if tag.lower() == "a":
            href = dict(attrs).get("href")
            if href:
                self._href = href.strip()
                self._text = []

    def handle_data(self, data):
        if self._href is not None:
            self._text.append(data)

    def handle_endtag(self, tag):
        if tag.lower() == "a" and self._href is not None:
            text = " ".join("".join(self._text).split())
            self.items.append((self._href, text))
            self._href = None
            self._text = []

parser = LinkParser()
parser.feed(html)

skip_words = (
    "schematic", "datasheet", "dimension", "gerber", "manual",
    "flash_download_tool", "ch343", "cp210", "usb_driver", "3d_", "3d-",
    "enclosure", "cad", "pcb"
)
archive_exts = (".bin", ".zip", ".7z", ".tar.gz", ".tgz")

candidates = {}
github_repos = set()

for href, text in parser.items:
    if href.startswith(("#", "javascript:", "mailto:")):
        continue
    full = urllib.parse.urljoin(wiki_url, href)
    parsed = urllib.parse.urlparse(full)
    clean_path = urllib.parse.quote(urllib.parse.unquote(parsed.path), safe="/:@!$&'()*+,;=-._~%")
    full = urllib.parse.urlunparse(parsed._replace(path=clean_path))
    low_path = parsed.path.lower()
    low_all = (full + " " + text).lower()

    if "github.com/waveshareteam/" in low_all:
        m = re.search(r"github\.com/(waveshareteam/[^/\"'?#]+)", full, re.I)
        if m:
            github_repos.add(m.group(1).rstrip("/"))

    ext_match = next((e for e in archive_exts if low_path.endswith(e)), None)
    if not ext_match:
        continue
    if any(w in low_all for w in skip_words):
        continue

    score = 0
    if ext_match == ".bin":
        score += 50
    elif ext_match == ".zip":
        score += 40
    else:
        score += 20

    if any(w in low_all for w in ("firmware", "factory", "flash")):
        score += 35
    if any(w in low_all for w in ("demo", "example")):
        score += 30
    if "7b" in low_all:
        score += 25
    if "files.waveshare.com" in low_all or "/w/upload/" in low_all:
        score += 15
    if re.search(r"lcd-7(?!b)", low_all):
        score -= 40

    label = text if text else parsed.path.rsplit("/", 1)[-1]
    prev = candidates.get(full)
    if prev is None or score > prev[0]:
        candidates[full] = (score, label)

# Si hay repositorios de GitHub de Waveshare, revisa si tienen assets en releases/latest
for repo in sorted(github_repos):
    api_url = f"https://api.github.com/repos/{repo}/releases/latest"
    try:
        req = urllib.request.Request(api_url, headers={"User-Agent": "ws7b-flasher"})
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8", errors="ignore"))
        for asset in data.get("assets", []):
            dl = asset.get("browser_download_url", "")
            name = asset.get("name", "")
            low = (dl + " " + name).lower()
            if not any(low.endswith(e) for e in archive_exts):
                continue
            score = 65 if low.endswith(".bin") else 50
            if "7b" in low:
                score += 25
            if any(w in low for w in ("firmware", "factory", "demo")):
                score += 30
            candidates[dl] = (score, f"GitHub release: {name}")
    except Exception:
        pass

ordered = sorted(candidates.items(), key=lambda kv: (-kv[1][0], kv[0]))
with open(out_path, "w", encoding="utf-8") as f:
    for url, (score, label) in ordered:
        f.write(f"{score}\t{url}\t{label}\n")
PY

  if [[ ! -s "$links_file" ]]; then
    echo "Error: no se encontraron enlaces .zip/.bin de firmware o demo en la página wiki."
    echo "Puede que la página use carga dinámica o bloqueo anti-bots. Descárgalo manualmente y ejecuta:"
    echo "  $0 ruta/al/firmware_o_demo.zip"
    exit 1
  fi
}

download_and_validate() {
  local url="$1"
  local url_no_q ext dest

  url_no_q="${url%%\?*}"
  url_no_q="${url_no_q%%#*}"
  ext="$(python3 -c 'import sys; p=sys.argv[1].lower(); print(next((e for e in (".tar.gz",".tgz",".zip",".7z",".bin") if p.endswith(e)), ".bin"))' "$url_no_q")"
  dest="$WORKDIR/downloaded$ext"

  echo "Descargando: $url" >&2
  if ! curl -fSL --progress-bar --max-time 300 -A "$UA" -e "$WIKI_URL" "$url" -o "$dest"; then
    echo "Error al descargar '$url'." >&2
    return 1
  fi

  if ! python3 - "$dest" "$ext" <<'PY'
import sys, tarfile, zipfile

path, ext = sys.argv[1], sys.argv[2]
with open(path, "rb") as f:
    head = f.read(16)

if len(head) == 0:
    print("Error: el archivo descargado está vacío.", file=sys.stderr)
    sys.exit(1)

if head.lstrip().startswith(b"<"):
    print("Error: el servidor devolvió una página HTML (bloqueo/error) en lugar de un archivo.", file=sys.stderr)
    sys.exit(1)

if ext == ".zip" and not zipfile.is_zipfile(path):
    print("Error: el archivo descargado no es un .zip válido.", file=sys.stderr)
    sys.exit(1)
elif ext in (".tar.gz", ".tgz") and not tarfile.is_tarfile(path):
    print("Error: el archivo descargado no es un .tar.gz/.tgz válido.", file=sys.stderr)
    sys.exit(1)
elif ext == ".7z" and not head.startswith(b"7z\xbc\xaf\x27\x1c"):
    print("Error: el archivo descargado no es un .7z válido.", file=sys.stderr)
    sys.exit(1)
PY
  then
    return 1
  fi

  printf '%s\n' "$dest"
}

extract_if_needed() {
  local src="$1"
  local outdir="$WORKDIR/extracted"
  local low
  low="$(python3 -c 'import sys; print(sys.argv[1].lower())' "$src")"

  rm -rf "$outdir"
  mkdir -p "$outdir"

  case "$low" in
    *.bin)
      cp "$src" "$outdir/"
      ;;
    *.zip)
      echo "Descomprimiendo archivo ZIP..." >&2
      python3 - "$src" "$outdir" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1], "r") as z:
    z.extractall(sys.argv[2])
PY
      ;;
    *.tar.gz|*.tgz)
      echo "Descomprimiendo archivo TAR..." >&2
      tar -xzf "$src" -C "$outdir"
      ;;
    *.7z)
      if command -v 7z >/dev/null 2>&1; then
        echo "Descomprimiendo archivo 7z..." >&2
        7z x -y "-o$outdir" "$src" >/dev/null
      elif command -v bsdtar >/dev/null 2>&1; then
        bsdtar -xf "$src" -C "$outdir"
      else
        echo "Error: el paquete es .7z y no tienes '7z' instalado." >&2
        echo "Instálalo con: sudo apt install p7zip-full (o: brew install p7zip)" >&2
        return 1
      fi
      ;;
    *)
      echo "Formato no soportado: $src" >&2
      return 1
      ;;
  esac

  printf '%s\n' "$outdir"
}

build_flash_plan() {
  local dir="$1"
  local plan="$WORKDIR/plan.tsv"
  local bins_file="$WORKDIR/bins.tsv"
  local hints_file="$WORKDIR/hints.txt"

  rm -f "$plan" "$bins_file" "$hints_file"

  python3 - "$dir" "$plan" "$bins_file" "$hints_file" <<'PY'
import json, os, re, sys

root, plan_path, bins_path, hints_path = sys.argv[1:5]

# 1. Buscar flasher_args.json (ESP-IDF)
for dp, _, fns in os.walk(root):
    for fn in fns:
        if fn == "flasher_args.json":
            full = os.path.join(dp, fn)
            try:
                with open(full, "r", encoding="utf-8", errors="ignore") as f:
                    data = json.load(f)
                files = data.get("flash_files", {})
                rows = []
                for off, rel in files.items():
                    target = os.path.normpath(os.path.join(dp, rel))
                    if os.path.isfile(target):
                        rows.append((off, target))
                if rows:
                    with open(plan_path, "w", encoding="utf-8") as out:
                        for off, target in sorted(rows, key=lambda x: int(x[0], 16)):
                            out.write(f"{off}\t{target}\n")
                    sys.exit(0)
            except Exception:
                pass

# 2. Buscar flash_args (ESP-IDF)
for dp, _, fns in os.walk(root):
    for fn in fns:
        if fn == "flash_args":
            full = os.path.join(dp, fn)
            rows = []
            with open(full, "r", encoding="utf-8", errors="ignore") as f:
                for line in f:
                    m = re.match(r"^\s*(0x[0-9a-fA-F]+)\s+(\S+\.bin)\s*$", line)
                    if m:
                        target = os.path.normpath(os.path.join(dp, m.group(2)))
                        if os.path.isfile(target):
                            rows.append((m.group(1), target))
            if rows:
                with open(plan_path, "w", encoding="utf-8") as out:
                    for off, target in sorted(rows, key=lambda x: int(x[0], 16)):
                        out.write(f"{off}\t{target}\n")
                sys.exit(0)

# 3. Buscar todos los .bin y posibles pistas de offset en scripts/README
bins = []
hints = []
for dp, _, fns in os.walk(root):
    for fn in fns:
        full = os.path.join(dp, fn)
        low = fn.lower()
        if low.endswith(".bin"):
            size = os.path.getsize(full)
            try:
                with open(full, "rb") as bf:
                    first = bf.read(1)
                is_esp = (first == b"\xe9")
            except Exception:
                is_esp = False
            rel = os.path.relpath(full, root)
            bins.append((full, rel, size, is_esp))
        elif low.endswith((".txt", ".md", ".bat", ".sh")) and os.path.getsize(full) < 200000:
            try:
                with open(full, "r", encoding="utf-8", errors="ignore") as tf:
                    for line in tf:
                        if ("esptool" in line.lower()) or (re.search(r"0x[0-9a-fA-F]+.*\.bin", line)):
                            hints.append(line.strip()[:160])
            except Exception:
                pass

bins.sort(key=lambda x: (not x[3], -x[2], x[1]))
with open(bins_path, "w", encoding="utf-8") as out:
    for full, rel, size, is_esp in bins:
        tag = "ESP32-img" if is_esp else "otro"
        out.write(f"{full}\t{rel}\t{size}\t{tag}\n")

if hints:
    with open(hints_path, "w", encoding="utf-8") as out:
        for h in hints[:12]:
            out.write(h + "\n")
PY

  if [[ -s "$plan" ]]; then
    echo "Se detectó un mapa oficial de flasheo (flasher_args.json / flash_args)."
    return 0
  fi

  if [[ ! -s "$bins_file" ]]; then
    echo "Aviso: este paquete no contiene archivos .bin precompilados (parece solo código fuente)."
    return 2
  fi

  local count
  count="$(wc -l < "$bins_file" | tr -d ' ')"

  if [[ "$count" -eq 1 ]]; then
    local path rel size tag
    IFS=$'\t' read -r path rel size tag < "$bins_file"
    if [[ "$tag" != "ESP32-img" ]]; then
      echo "Aviso: el único .bin encontrado ($rel) no empieza con la cabecera ESP32 (0xE9)."
      read -r -p "¿Usarlo igualmente en 0x0? [s/N]: " USE_ANY || USE_ANY=""
      [[ "$USE_ANY" =~ ^[sS]$ ]] || return 1
    fi
    printf '0x0\t%s\n' "$path" > "$plan"
    return 0
  fi

  echo ""
  echo "Se encontraron varios archivos .bin dentro del paquete:"
  local idx=1
  local paths=()
  while IFS=$'\t' read -r path rel size tag; do
    local mb
    mb="$(python3 -c 'import sys; s=int(sys.argv[1]); print(f"{s/1048576:.2f} MB" if s>=1048576 else f"{s/1024:.1f} KB")' "$size")"
    printf "  [%d] %s (%s, %s)\n" "$idx" "$rel" "$mb" "$tag"
    paths+=("$path")
    idx=$((idx + 1))
  done < "$bins_file"

  if [[ -s "$hints_file" ]]; then
    echo ""
    echo "Pistas de direcciones encontradas en README/scripts del paquete:"
    cat "$hints_file"
  fi

  echo ""
  read -r -p "Elige el número del .bin combinado/de fábrica a flashear (o 's' para probar otro enlace): " CHOICE || CHOICE=""
  if [[ "$CHOICE" =~ ^[sS]$ ]] || [[ -z "$CHOICE" ]]; then
    return 2
  fi
  if ! [[ "$CHOICE" =~ ^[0-9]+$ ]] || [[ "$CHOICE" -lt 1 ]] || [[ "$CHOICE" -gt "${#paths[@]}" ]]; then
    echo "Opción no válida."
    return 1
  fi
  read -r -p "Offset en memoria flash para ese archivo [0x0]: " CUSTOM_OFF || CUSTOM_OFF=""
  CUSTOM_OFF="${CUSTOM_OFF:-0x0}"
  printf '%s\t%s\n' "$CUSTOM_OFF" "${paths[$((CHOICE - 1))]}" > "$plan"
  return 0
}

# ------------------------------------------------------------------
# 2. Flujo principal: obtener firmware -> localizar .bin -> flashear
# ------------------------------------------------------------------
PLAN_FILE="$WORKDIR/plan.tsv"
TRIED_FILE="$WORKDIR/tried.txt"
touch "$TRIED_FILE"

if [[ -n "$INPUT_SRC" ]]; then
  if [[ "$INPUT_SRC" =~ ^https?:// ]]; then
    ARCHIVE="$(download_and_validate "$INPUT_SRC")"
  elif [[ -f "$INPUT_SRC" ]]; then
    ARCHIVE="$INPUT_SRC"
  else
    echo "Error: '$INPUT_SRC' no es una URL válida ni un archivo existente."
    exit 1
  fi
  EXT_DIR="$(extract_if_needed "$ARCHIVE")"
  build_flash_plan "$EXT_DIR" || exit 1
else
  discover_links

  FOUND_PLAN=0
  while true; do
    CAND_URLS=()
    CAND_LABELS=()
    CAND_SCORES=()
    while IFS=$'\t' read -r score url label; do
      if grep -Fxq "$url" "$TRIED_FILE"; then
        continue
      fi
      CAND_SCORES+=("$score")
      CAND_URLS+=("$url")
      CAND_LABELS+=("$label")
    done < "$WORKDIR/links.tsv"

    if [[ "${#CAND_URLS[@]}" -eq 0 ]]; then
      echo "Error: no quedan enlaces con firmware precompilado (.bin) por probar en la wiki."
      exit 1
    fi

    echo ""
    echo "Enlaces detectados en la wiki de la Waveshare 7B:"
    i=0
    while [[ "$i" -lt "${#CAND_URLS[@]}" ]]; do
      printf "  [%d] %s\n      %s\n" "$((i + 1))" "${CAND_LABELS[$i]}" "${CAND_URLS[$i]}"
      i=$((i + 1))
    done

    SEL=""
    if [[ "${#CAND_URLS[@]}" -eq 1 ]]; then
      SEL=1
      echo "Seleccionado automáticamente el único enlace disponible [1]."
    else
      read -r -p "Elige qué enlace descargar [Enter = 1]: " SEL || SEL=""
      SEL="${SEL:-1}"
    fi

    if ! [[ "$SEL" =~ ^[0-9]+$ ]] || [[ "$SEL" -lt 1 ]] || [[ "$SEL" -gt "${#CAND_URLS[@]}" ]]; then
      echo "Selección no válida."
      exit 1
    fi

    URL="${CAND_URLS[$((SEL - 1))]}"
    printf '%s\n' "$URL" >> "$TRIED_FILE"

    if ARCHIVE="$(download_and_validate "$URL")"; then
      if EXT_DIR="$(extract_if_needed "$ARCHIVE")"; then
        set +e
        build_flash_plan "$EXT_DIR"
        RC=$?
        set -e
        if [[ "$RC" -eq 0 ]]; then
          FOUND_PLAN=1
          break
        elif [[ "$RC" -eq 2 ]]; then
          echo "Volviendo a la lista para probar otro enlace..."
          continue
        else
          exit 1
        fi
      fi
    else
      echo "Fallo con ese enlace; puedes probar otro de la lista."
    fi
  done

  [[ "$FOUND_PLAN" -eq 1 ]] || exit 1
fi

# ------------------------------------------------------------------
# 3. Detectar / instalar esptool y localizar puerto USB
# ------------------------------------------------------------------
ensure_esptool

if [[ -z "$PORT" ]]; then
  shopt -s nullglob
  PORTS=(/dev/ttyACM* /dev/ttyUSB* /dev/cu.usbmodem* /dev/cu.usbserial* /dev/cu.wchusbserial*)
  shopt -u nullglob

  if [[ "${#PORTS[@]}" -eq 0 ]]; then
    echo "Error: no se detectó ninguna placa ESP32-S3 por USB."
    echo "- Usa un cable USB de datos (no solo carga)."
    echo "- Si no aparece: mantén BOOT, pulsa y suelta RESET, y suelta BOOT."
    exit 1
  elif [[ "${#PORTS[@]}" -eq 1 ]]; then
    PORT="${PORTS[0]}"
  else
    echo "Se encontraron varios puertos serie. Elige el de la pantalla:"
    select opt in "${PORTS[@]}"; do
      if [[ -n "${opt:-}" ]]; then
        PORT="$opt"
        break
      fi
      echo "Opción no válida."
    done
  fi
fi

if [[ ! -r "$PORT" || ! -w "$PORT" ]]; then
  echo "Error: sin permisos en '$PORT'."
  echo "En Linux ejecuta: sudo usermod -aG dialout \"$USER\" (o grupo uucp en Arch) y reinicia sesión."
  exit 1
fi

# ------------------------------------------------------------------
# 4. Resumen, confirmación y flasheo
# ------------------------------------------------------------------
FLASH_ARGS=()
echo ""
echo "---------------------------------------------"
echo "Placa   : $CHIP (Waveshare Touch LCD 7B)"
echo "Puerto  : $PORT"
echo "Baudios : $BAUD"
echo "Archivos a flashear:"
while IFS=$'\t' read -r off path; do
  [[ -n "$off" && -n "$path" ]] || continue
  printf "  %s -> %s\n" "$off" "$(basename "$path")"
  FLASH_ARGS+=("$off" "$path")
done < "$PLAN_FILE"
echo "---------------------------------------------"

read -r -p "¿Borrar la memoria flash antes de instalar (recomendado)? [s/N]: " DO_ERASE || DO_ERASE=""
read -r -p "¿Continuar con el flasheo? [s/N]: " CONFIRM || CONFIRM=""
if [[ ! "$CONFIRM" =~ ^[sS]$ ]]; then
  echo "Operación cancelada."
  exit 0
fi

if [[ "$DO_ERASE" =~ ^[sS]$ ]]; then
  echo "Borrando memoria flash..."
  "${ESPTOOL[@]}" --chip "$CHIP" --port "$PORT" --baud "$BAUD" --after "$AFTER_NO_RESET" "$CMD_ERASE"
fi

echo "Flasheando firmware..."
"${ESPTOOL[@]}" --chip "$CHIP" --port "$PORT" --baud "$BAUD" "$CMD_WRITE" "${FLASH_ARGS[@]}"

echo ""
echo "Listo. Desconecta el cable USB durante 5 segundos y vuelve a conectarlo"
echo "(arranque en frío) para que el expansor I2C de la 7B se reinicie correctamente."

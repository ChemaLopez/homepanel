#!/usr/bin/env bash
# Diagnóstico de la Waveshare ESP32-S3-Touch-LCD-7B con la imagen del fabricante.
set -euo pipefail
cd "$(dirname "$0")/.."
port=${2:-/dev/ttyACM0}
cache=firmware/.esphome/waveshare-7b
demo=firmware/.esphome/build/homepanel-demo/build/firmware.factory.bin
python=.venv/bin/python

check_image() {
  "$python" - "$1" <<'PY'
from pathlib import Path
import sys
data = Path(sys.argv[1]).read_bytes()
# Descartar respuestas HTML, punteros Git LFS e imágenes OTA sin bootloader.
if not 0x10000 < len(data) <= 16 * 1024 * 1024 or data[0] != 0xE9 or data[12:14] != b'\x09\x00':
    raise SystemExit("La imagen no tiene la cabecera esperada para ESP32-S3.")
if data[0x8000:0x8002] != b'\xaa\x50' or data[0x10000] != 0xE9:
    raise SystemExit("No se reconoce la tabla de particiones o la aplicación. Grabación cancelada.")
PY
  "$python" -m esptool --chip esp32s3 image-info "$1" >/dev/null
}

case "${1:-}" in
  test|restore|download) ;;
  *) echo "Uso: bash scripts/waveshare-lcd.sh test|restore|download [puerto]" >&2; exit 2 ;;
esac
if [[ "$1" != download ]]; then
  if [[ ! -c "$port" || ! -r "$port" || ! -w "$port" ]]; then
    echo "Puerto serie no disponible o sin permiso de lectura y escritura: $port" >&2
    exit 1
  fi
  # Conservar una demo local válida antes de cambiar el programa de la placa.
  if [[ ! -f "$demo" ]]; then bash scripts/demo.sh build; fi
  check_image "$demo"
fi
if [[ "$1" == restore ]]; then
  image=$demo
else
  mkdir -p "$cache"
  tmp=$(mktemp "$cache/temp.XXXXXX")
  trap 'rm -f "$tmp"' EXIT
  echo "Descargando la prueba LCD de Waveshare para la 7B..."
  "$python" scripts/waveshare_lcd_download.py "$tmp"
  check_image "$tmp"
  image="$cache/06_LCD.bin"
  mv "$tmp" "$image"
  echo "Imagen comprobada: $image"
  if [[ "$1" == download ]]; then exit 0; fi
fi
echo "Grabando $image en $port desde 0x0..."
"$python" -m esptool --chip esp32s3 --port "$port" --baud 460800 write-flash 0x0 "$image"
echo "Grabación completada. Si la pantalla no arranca, pulsa RESET una vez."

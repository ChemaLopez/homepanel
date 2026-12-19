#!/usr/bin/env bash
# El modo por defecto nunca escribe en el dispositivo.
set -euo pipefail
cd "$(dirname "$0")/.."
cli=.venv/bin/esphome
if [[ ! -x "$cli" ]]; then
  echo "Instala ESPHome con bash scripts/setup.sh" >&2
  exit 1
fi
case "${1:-build}" in
  check) exec "$cli" compile --only-generate firmware/demo.yaml ;;
  build) exec "$cli" compile firmware/demo.yaml ;;
  flash)
    if [[ -z "${2:-}" ]]; then
      echo "Indica el puerto USB, por ejemplo bash scripts/demo.sh flash /dev/ttyUSB0" >&2
      exit 2
    fi
    exec "$cli" run firmware/demo.yaml --device "$2" ;;
  *) echo "Uso: bash scripts/demo.sh [check|build|flash PUERTO]" >&2; exit 2 ;;
esac

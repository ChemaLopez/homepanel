#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
exec .venv/bin/esphome config firmware/homepanel.yaml "$@"

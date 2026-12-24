#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
cache=$PWD/.cache/ds
mkdir -p "$cache"
if ! command -v emcc >/dev/null; then
  if [ ! -f "$cache/emsdk/emsdk_env.sh" ]; then
    git clone -q --depth 1 --branch 4.0.23 https://github.com/emscripten-core/emsdk.git "$cache/emsdk"
  fi
  if [ ! -f "$cache/emsdk/.emscripten" ]; then
    "$cache/emsdk/emsdk" install 4.0.23
    "$cache/emsdk/emsdk" activate 4.0.23
  fi
  EMSDK_QUIET=1 source "$cache/emsdk/emsdk_env.sh" >/dev/null
fi
lv="$cache/lvgl-9.6.0"
if [ ! -d "$lv" ]; then
  curl -fsSL https://codeload.github.com/lvgl/lvgl/tar.gz/refs/tags/v9.6.0 -o "$cache/lvgl.tar.gz"
  checksum=b20ee3acc1bba13c62d854f9ebd62e4c51e0b443b1e0225892e86442defa84df
  echo "$checksum  $cache/lvgl.tar.gz" | sha256sum -c
  tar xzf "$cache/lvgl.tar.gz" -C "$cache"
fi
ds=$PWD/packages/design-system
flags=(-I"$lv" -DLV_CONF_SKIP=1 -DLV_USE_STDLIB_MALLOC=LV_STDLIB_CLIB -DLV_COLOR_FORMAT_DEFAULT=LV_COLOR_FORMAT_RGB565 -O2)
if [ ! -f "$cache/lvgl.a" ] || [ "$ds/build.sh" -nt "$cache/lvgl.a" ]; then
  (
    cd "$cache"
    mkdir -p objects
    # Conservar la ruta de cada objeto evita colisiones entre módulos homónimos.
    export lv
    find "$lv/src" -name '*.c' -print0 | xargs -0 -P 8 -n 1 bash -c '
      file=${!#}
      name=${file#"$lv/src/"}
      emcc "${@:1:$#-1}" -c "$file" -o "objects/${name//\//_}.o"
    ' _ "${flags[@]}"
    emar rcs lvgl.next.a objects/*.o
    mv lvgl.next.a lvgl.a
  )
fi
mkdir -p "$ds/dist"
cp "$lv/LICENCE.txt" "$ds/dist/LVGL-LICENCE.txt"
cp firmware/assets/fonts/OFL.txt "$ds/dist/OFL.txt"
python=python3
if [ -x .venv/bin/python ]; then
  python=.venv/bin/python
elif ! python3 -c 'import esphome' 2>/dev/null; then
  python="$cache/python/bin/python"
  if [ ! -x "$python" ]; then python3 -m venv "$cache/python"; fi
  "$python" -m pip install -q -r requirements.txt
fi
"$python" "$ds/web/assets.py" > "$cache/assets.h"
em++ "${flags[@]}" -Wno-deprecated-declarations -Wno-cpp -I"$cache" -Ifirmware/ui/design-system -I"$ds/web" \
  "$ds/web/renderer.cpp" "$cache/lvgl.a" -std=c++17 -lembind \
  -sMODULARIZE -sEXPORT_ES6 -sENVIRONMENT=web -sDYNAMIC_EXECUTION=0 \
  -sALLOW_MEMORY_GROWTH -sFILESYSTEM=0 -o "$ds/dist/renderer.js"

#!/usr/bin/env bash
# Capturas de las 3 muestras en escritorio (1440x900) y celular (390x844).
# Requiere el sitio servido en http://localhost:4300 (npx ng serve --port 4300).
# Uso: bash herramientas/capturas.sh
set -euo pipefail
EDGE="/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe"
RAIZ="$(cd "$(dirname "$0")/.." && pwd -W 2>/dev/null || pwd)"
SALIDA="$RAIZ/revision/capturas"
mkdir -p "$SALIDA"
PERFIL="$(mktemp -d)"
for estilo in nebulosa atlas tipos; do
  for tam in 1440,900 390,844; do
    nombre="$estilo-${tam/,/x}.png"
    "$EDGE" --headless=new --disable-gpu-sandbox --use-angle=swiftshader --enable-unsafe-swiftshader \
      --hide-scrollbars --user-data-dir="$PERFIL" --window-size="$tam" --virtual-time-budget=15000 \
      --screenshot="$SALIDA/$nombre" "http://localhost:4300/?estilo=$estilo&quieto=1" 2>/dev/null || true
    echo "$nombre"
  done
done

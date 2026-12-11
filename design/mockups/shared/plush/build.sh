#!/bin/bash
# Bake every plush sprite (Podi, avatar, scene) with headless Chrome. No dependencies beyond Chrome + coreutils.
#   usage: shared/plush/build.sh [name-prefix]        (run from design/mockups/)
# Set CHROME to your Chrome/Chromium binary if it is not on the default Windows path.
set -euo pipefail
CHROME=${CHROME:-"/c/Program Files/Google/Chrome/Application/chrome.exe"}
ROOT=$(pwd)
URL="file:///$(pwd -W 2>/dev/null || pwd)/shared/plush/build.html?only=${1:-}"
PROF=$(mktemp -d)
"$CHROME" --headless=new --disable-gpu --allow-file-access-from-files --user-data-dir="$PROF" \
  --virtual-time-budget=30000 --dump-dom "$URL" 2>/dev/null |
  sed -n '/<pre id="out">/,/<\/pre>/p' | sed 's/<pre id="out">//; s/<\/pre>.*//' |
  while read -r path b64; do
    [ -z "$path" ] && continue
    if [ "$path" = "ERROR" ]; then echo "error: $b64" >&2; continue; fi
    mkdir -p "$ROOT/$(dirname "$path")"
    printf '%s' "$b64" | base64 -d > "$ROOT/$path"
    echo "baked $path ($(wc -c < "$ROOT/$path") bytes)"
  done
rm -rf "$PROF"

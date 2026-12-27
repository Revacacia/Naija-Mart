#!/bin/sh
# Binary assets (GLB model + textures) are committed as base64 text in
# assets-src/ because the GitHub connector used for pushes is UTF-8 only
# (same pattern as Police and Thief). Decode into public/ before build
# so Vite serves them as cacheable files.
set -e
cd "$(dirname "$0")/.."
for src in assets-src/*.b64; do
  name=$(basename "$src" .b64)
  rel=$(echo "$name" | sed 's|__|/|g')
  dest="public/$rel"
  mkdir -p "$(dirname "$dest")"
  if [ -f "$dest" ]; then echo "exists: $dest"; continue; fi
  base64 -d "$src" > "$dest"
  echo "decoded: $dest"
done

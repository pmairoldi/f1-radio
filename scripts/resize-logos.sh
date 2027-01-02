#!/usr/bin/env bash
set -euo pipefail

# Regenerate the team logos the cards draw from the downloaded originals.
#
# The radio card draws a logo in a box at most 64 CSS pixels wide and tall, and the card itself is
# drawn at 3x so copies stay sharp. Each original in scripts/logos becomes a lossless WebP in
# src/lib/assets/logos that fits 192 pixels. The originals stay here so the app never ships them.
#
# Requires ImageMagick 7 (`magick`) with WebP support.
#
# Usage:
#   ./scripts/resize-logos.sh            # every *-logo*.png
#   ./scripts/resize-logos.sh ferrari-logo.png   # or scripts/logos/ferrari-logo.png

SIZE=192
ORIGINALS_DIR="$(dirname "$0")/logos"
OUT_DIR="$(dirname "$0")/../src/lib/assets/logos"

mkdir -p "$OUT_DIR"

if [[ $# -gt 0 ]]; then
  SOURCES=()
  for ARG in "$@"; do
    SOURCES+=("$ORIGINALS_DIR/$(basename "$ARG")")
  done
else
  SOURCES=("$ORIGINALS_DIR"/*-logo*.png)
fi

for SOURCE in "${SOURCES[@]}"; do
  OUT="$OUT_DIR/$(basename "$SOURCE" .png).webp"
  # `>` only shrinks; -strip drops metadata so the files change only when the pixels do.
  magick "$SOURCE" -resize "${SIZE}x${SIZE}>" -strip \
    -define webp:lossless=true -define webp:method=6 -quality 100 "$OUT"
  echo "$OUT $(magick identify -format '%wx%h' "$OUT") $(wc -c <"$OUT" | tr -d ' ') bytes"
done

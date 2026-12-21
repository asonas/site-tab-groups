#!/bin/sh
# Renders the PNG icons and the promo tile from the SVG sources. Needs rsvg-convert (librsvg).
set -eu
cd "$(dirname "$0")/.."

rsvg-convert -w 16 -h 16 icons/icon-small.svg -o icons/icon-16.png
rsvg-convert -w 32 -h 32 icons/icon-small.svg -o icons/icon-32.png
rsvg-convert -w 48 -h 48 icons/icon.svg -o icons/icon-48.png
rsvg-convert -w 128 -h 128 icons/icon.svg -o icons/icon-128.png
rsvg-convert -w 440 -h 280 store-assets/promo-small.svg -o store-assets/promo-small.png

for f in icons/*.png store-assets/*.png; do
  printf '%s %s\n' "$f" "$(sips -g pixelWidth -g pixelHeight "$f" | awk '/pixel/ {printf "%s ", $2}')"
done

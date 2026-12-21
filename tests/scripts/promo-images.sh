#!/bin/sh
# Make the small WebP copies of the app screenshots that the gallery shows (PERF-01).
# The 804 px JPEG stays the original and is what the lightbox opens.
# Run after adding or replacing a screenshot in assets/promo/<App>/N.jpg:
#   sh tests/scripts/promo-images.sh            (only missing or outdated copies)
#   sh tests/scripts/promo-images.sh --force    (all of them)
# Needs cwebp (brew install webp). Dev-only: not part of the deployed site.
set -e
cd "$(dirname "$0")/../.."
for jpg in assets/promo/*/*.jpg; do
  base="${jpg%.jpg}"
  for w in 440 660; do
    out="$base-$w.webp"
    if [ "$1" = "--force" ] || [ ! -f "$out" ] || [ "$jpg" -nt "$out" ]; then
      cwebp -quiet -q 80 -m 6 -resize "$w" 0 "$jpg" -o "$out"
      echo "$out"
    fi
  done
done

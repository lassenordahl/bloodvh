#!/bin/sh
# Redraws the link preview and the icons in this folder. They're committed, so the site's build
# doesn't need ffmpeg. Needs Blood, Clang with wasm-ld, Node, and ffmpeg (or FFMPEG=/path/to/it).
# `render.sh post.mp4` also makes a square video for posting, next to the others. Don't commit it.
set -eu
cd "$(dirname "$0")/../.."
root=$PWD
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cp -R package.blood package.lock workspace.blood src bench examples site "$work"

# The site's motions never all line up again. In this copy they do, every TAU / 0.7 seconds: each
# makes a whole number of turns, except the cells, which look the same after half of one.
# render.mjs fails if the end doesn't meet the start.
for name in artery cell scene; do
  file=$work/site/viewer/$name.blood
  sed -E -e 's/time \* 0\.(25|[2-8])([^0-9])/time * 0.7\2/g' -e 's/time \* 2\.6/time * 2.8/' \
    -e 's/cell\.phase \* 3\.1 \+ time \* 0\.23/0.0/' "$file" > "$file.new"
  mv "$file.new" "$file"
done
# Every other red, for a stronger dither than the site's, which holds up better in a small video. And
# a dot where the ray starts, instead of the camera.
draw=$work/site/viewer/draw.blood
swap() {
  sed "s/$1/$2/" "$draw" > "$draw.new"
  if cmp -s "$draw" "$draw.new"; then echo "render: draw.blood no longer has $1" >&2; exit 1; fi
  mv "$draw.new" "$draw"
}
swap '\* 10\.0 + pattern)\.min(10\.0)\.to_u64()' '* 5.0 + pattern).min(5.0).to_u64() * 2'
swap '{ draw_camera(s, mut out) }' '{ draw_dot(s, mut out, camera(s).eye, 9) }'
(cd "$work" && blood build viewer.start --emit cdylib --target wasm32-unknown-unknown --release --opt=3 -o viewer.wasm)
node site/preview/render.mjs "$work/viewer.wasm" "$@"
cd "$root" && ls -l site/preview

#!/bin/sh
# Writes the website to site/dist. Needs Blood, and Clang with wasm-ld.
set -eu
cd "$(dirname "$0")/.."
rm -rf site/dist
mkdir -p site/dist
blood build viewer.start --emit cdylib --target wasm32-unknown-unknown --release --opt=3 -o site/dist/viewer.wasm
blood run site.main
cp -R site/ld.css site/site.css site/viewer.js site/worker.js site/copy.js site/fonts site/dist/
chmod -R u=rwX,go=rX site/dist

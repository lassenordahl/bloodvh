#!/bin/sh
# Times bloodvh, three-mesh-bvh and parry3d on the same mesh, rays and points, and prints a table.
# Needs Blood, Clang, Rust and Node. Run it on a quiet machine, from anywhere.
set -eu
cd "$(dirname "$0")/.."
mkdir -p bench/bin
node bench/data.mjs
blood build bench.main --release --opt=3 --lto=full -o bench/bin/bloodvh
(cd bench/three && npm ci --silent)
# Blood builds for x86-64-v3, so Rust does too.
[ "$(uname -m)" = x86_64 ] && export RUSTFLAGS="${RUSTFLAGS:-} -C target-cpu=x86-64-v3"
(cd bench/rust && cargo build --release --quiet)
{
  ./bench/bin/bloodvh
  node bench/three/bench.mjs
  ./bench/rust/target/release/bench
} | tee bench/bin/results.jsonl | node bench/table.mjs

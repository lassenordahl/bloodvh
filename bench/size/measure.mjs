// Runs what `bench/size/run.sh` built, and prints each one's size as a line of JSON.
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const file = (name) => new URL(`../bin/size-${name}`, import.meta.url);
const wasm = (name) => new WebAssembly.Instance(new WebAssembly.Module(readFileSync(file(name)))).exports.query;
const programs = [
  ["bloodvh", "bloodvh.wasm", wasm("bloodvh.wasm")],
  ["parry3d", "parry3d.wasm", wasm("parry3d.wasm")],
  ["three-mesh-bvh", "three-mesh-bvh.mjs", (await import(file("three-mesh-bvh.mjs"))).query],
  ["three-mesh-bvh without three.js", "without-three.mjs"],
];
for (const [library, name, query] of programs) {
  for (const [x, y] of [[3.2, 0.3], [-4, 9]]) {
    if (query && Math.abs(query(1000, x, y) - programs[0][2](1000, x, y)) > 1e-4) throw new Error(`${library} disagrees`);
  }
  const bytes = readFileSync(file(name));
  console.log(JSON.stringify({ library, bytes: bytes.length, gzip: gzipSync(bytes, { level: 9 }).length }));
}

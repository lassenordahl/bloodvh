// Writes the same mesh, rays and points for every library to read.
import { mkdirSync, writeFileSync } from "node:fs";

const out = new URL("./data/", import.meta.url);
mkdirSync(out, { recursive: true });
const save = (name, array) => writeFileSync(new URL(name, out), Buffer.from(array.buffer));

// A (2, 3) torus knot, the shape of three.js's TorusKnotGeometry.
const [around, along, tube, radius] = [100, 2500, 0.4, 1];
const at = (u) => {
  const [p, q] = [2, 3];
  const s = Math.cos((q / p) * u);
  return [radius * (2 + s) * 0.5 * Math.cos(u), radius * (2 + s) * 0.5 * Math.sin(u), radius * Math.sin((q / p) * u) * 0.5];
};
const sub = (a, b) => a.map((x, i) => x - b[i]);
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a) => a.map((x) => x / Math.hypot(...a));
const positions = [], indices = [];
for (let i = 0; i <= along; i++) {
  const u = (i / along) * 4 * Math.PI;
  const [a, b] = [at(u), at(u + 0.01)];
  const tangent = sub(b, a);
  const side = unit(cross(tangent, a.map((x, k) => x + b[k])));
  const up = unit(cross(side, tangent));
  for (let j = 0; j <= around; j++) {
    const v = (j / around) * 2 * Math.PI;
    positions.push(...a.map((x, k) => x - tube * Math.cos(v) * up[k] + tube * Math.sin(v) * side[k]));
  }
}
for (let i = 1; i <= along; i++) for (let j = 1; j <= around; j++) {
  const w = around + 1;
  const [a, b, c, d] = [w * (i - 1) + j - 1, w * i + j - 1, w * i + j, w * (i - 1) + j];
  indices.push(a, b, d, b, c, d);
}

// A small seeded generator, so every run asks the same questions.
let seed = 1;
const random = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const inBox = (s) => [0, 1, 2].map(() => (random() * 2 - 1) * s);
const rays = [];
for (let i = 0; i < 500_000; i++) {
  const from = unit(inBox(1)).map((x) => x * 4);
  rays.push(...from, ...unit(sub(inBox(1.5), from)));
}
const points = [];
for (let i = 0; i < 100_000; i++) points.push(...inBox(2));

save("positions.f32", new Float32Array(positions));
save("indices.u32", new Uint32Array(indices));
save("rays.f32", new Float32Array(rays));
save("points.f32", new Float32Array(points));
console.log(`${indices.length / 3} triangles, ${rays.length / 6} rays, ${points.length / 3} points`);

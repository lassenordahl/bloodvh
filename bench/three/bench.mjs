import { readFileSync } from "node:fs";
import * as THREE from "three";
import { MeshBVH, SAH } from "three-mesh-bvh";

const read = (name, Type) => { const b = readFileSync(new URL(`../data/${name}`, import.meta.url)); return new Type(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)); };
const positions = read("positions.f32", Float32Array), indices = read("indices.u32", Uint32Array);
const rays = read("rays.f32", Float32Array), points = read("points.f32", Float32Array);

const best = (rounds, run) => { let ms = Infinity, value; for (let i = 0; i < rounds; i++) { const t = performance.now(); value = run(); ms = Math.min(ms, performance.now() - t); } return [ms, value]; };
const report = (what, ms, check) => console.log(JSON.stringify({ library: "three-mesh-bvh", what, ms: +ms.toFixed(2), check }));
const geometry = () => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(positions, 3)); g.setIndex(new THREE.BufferAttribute(indices.slice(), 1)); return g; };

const [buildMs, bvh] = best(5, () => new MeshBVH(geometry(), { strategy: SAH }));
report("build", buildMs, indices.length / 3);
report("refit", best(5, () => bvh.refit())[0], indices.length / 3);

const ray = new THREE.Ray(), point = new THREE.Vector3(), target = {};
const [rayMs, hits] = best(5, () => { let n = 0; for (let i = 0; i < rays.length; i += 6) { ray.origin.fromArray(rays, i); ray.direction.fromArray(rays, i + 3); if (bvh.raycastFirst(ray, THREE.DoubleSide)) n++; } return n; });
report("raycast", rayMs, hits);
const [pointMs, total] = best(3, () => { let sum = 0; for (let i = 0; i < points.length; i += 3) sum += bvh.closestPointToPoint(point.fromArray(points, i), target).distance; return sum; });
report("closest_point", pointMs, +total.toFixed(1));

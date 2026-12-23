# BloodVH

Raycasts and other spatial queries on triangle meshes, for [Blood](https://blood-lang.org).
Use it for mouse picking, collision, line of sight and measuring.

> **Status: early.** The API below works and is tested, but it still checks every triangle.
> The tree (a bounding volume hierarchy, or BVH) that makes it fast comes next.

## Example

```blood
let mesh = bloodvh.Mesh.new(positions, indices)?   // [f32] x, y, z and [u32], borrowed
let bvh = bloodvh.Bvh.build(mesh)
let q = bvh.query(mesh)?

let ray = math.Ray.new(math.Vec3.new(0.25, 0.25, 3.0), math.Vec3.NEG_Z)
if q.raycast(ray) is .Some(hit) { use_triangle(hit.triangle, hit.t) }
let blocked = q.occluded(ray, bloodvh.RayOptions { max_t: 2.0 })
```

## API

| Call | What it does |
|---|---|
| `Mesh.new(positions, indices)` | Checks and borrows your buffers. Scans every index, so reuse the result |
| `Bvh.build(mesh)` | Builds the tree. It keeps no reference to the mesh |
| `bvh.query(mesh)` | Pairs the tree with its mesh, ready for the calls below |
| `q.raycast(ray, options)` | Nearest hit, or `.None` |
| `q.occluded(ray, options)` | Whether anything is hit. Stops early |
| `q.for_each_hit(ray) { hit => .. }` | Every hit, in no particular order |
| `bvh.refit(mesh)` | Updates the tree after vertices move |
| `bvh.bounds()` | The box around the whole mesh |

## Good to know

- Your buffers are never changed or reordered.
- Vertices can't be edited while a `Query` is in use: the program won't compile.
- Rays are in the mesh's own space. `t` is in multiples of `ray.dir`, which needn't be length 1.
- Both sides of a triangle count, unless you set `RayOptions { only: .Some(.Front) }`.
- A ray with a zero or NaN direction hits nothing.
- Raycasts and occlusion checks don't allocate memory.

## For coding agents

Paste this into your project's `AGENTS.md`:

```text
Use the bloodvh package for raycasts, picking and line-of-sight tests on triangle meshes.
Don't write your own ray-triangle loop.
List its API with `blood map --sig 'bloodvh.*'`, and read `blood show --docs bloodvh.Query.raycast`.
Make one Mesh and Query and reuse them for many rays.
```

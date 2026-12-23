# bloodvh

[![A red artery that splits, with blood cells around it. A ray hits it, and thin boxes show the tree.](site/preview/card.png)](https://lassenordahl.github.io/bloodvh/)

Fast raycasts, closest points and collision tests for triangle meshes, written in
[Blood](https://blood-lang.org).

Use it for mouse picking, collision, line of sight, ray tracing and measuring distances. It sorts
your mesh into a tree of boxes, so a query can skip almost every triangle. That's a bounding volume
hierarchy, or BVH.

The scene above is drawn by casting rays through bloodvh.
**[Play with it in your browser](https://lassenordahl.github.io/bloodvh/)**, or read the
[API reference](https://lassenordahl.github.io/bloodvh/docs/).

## Install

```sh
blood pkg add github:lassenordahl/bloodvh@v0.1.0
blood pkg add math
```

## Use

```blood
namespace pick

pub fn main() needs { std.sys.Host } fails { std.sys.IoError, bloodvh.Error } {
    // A square made of two triangles, lying flat at height 0.
    let positions = [
        math.Vec3.new(0.0, 0.0, 0.0), math.Vec3.new(4.0, 0.0, 0.0)
        math.Vec3.new(4.0, 0.0, 4.0), math.Vec3.new(0.0, 0.0, 4.0)
    ]
    let indices = [0u32, 2, 1, 0, 3, 2]
    let bvh = bloodvh.Bvh.build(positions, indices)?

    // Look straight down from 5 units up.
    let ray = math.Ray.new(math.Vec3.new(3.0, 5.0, 1.0), math.Vec3.NEG_Y)
    if bvh.raycast(ray) is .Some(hit) {
        std.sys.Stdio.write_out("hit triangle ${hit.triangle}, ${hit.t} away\n")?
    }
    if bvh.closest_point(math.Vec3.new(6.0, 0.0, 2.0)) is .Some(near) {
        std.sys.Stdio.write_out("nearest point is ${near.distance} away\n")?
    }
}
```

| To | Call |
|---|---|
| Build the tree | `Bvh.build(positions, indices)?` |
| Build it from any other layout | `Bvh.build_with(count) { triangle => ... }` |
| Update after vertices move | `bvh.refit(positions, indices)?` |
| Find what a ray hits first | `bvh.raycast(ray)` |
| The same, but skip some hits | `bvh.raycast_where(ray) { hit => ... }` |
| Ask if anything is in the way | `bvh.occluded(ray, bloodvh.RayOptions { max_t: 0.999 })` |
| Visit everything a ray hits | `bvh.for_each_hit(ray) { hit => ... }` |
| Find the nearest point on the mesh | `bvh.closest_point(point, max_distance)` |
| Visit every triangle a ball or box touches | `bvh.for_each_in_sphere(center, radius) { c => ... }`, `bvh.for_each_in_box(box) { id, triangle => ... }` |
| Visit where two meshes touch | `bvh.for_each_touching(other, placed) { mine, theirs => ... }` |
| Save a built tree and load it again | `bvh.to_bytes()`, `Bvh.from_bytes(bytes, positions, indices)?` |
| Turn a screen position into a ray | `bloodvh.screen_ray(inverse_view_projection, x, y)` |

### Many meshes

`Scene.build(meshes, instances)?` places meshes in a world, each as often as you like. It has
`raycast`, `occluded`, `closest_point` and `for_each_in_sphere`, and says which instance it found.
When things move, call `set_instances`, every frame if you need to.
[`examples/yard`](https://github.com/lassenordahl/bloodvh/blob/main/examples/yard/main.blood) uses
one to click on objects and bounce a ball off them.

### Your own queries

- `bvh.search(overlaps) { id, triangle => ... }` looks for any shape: you say which boxes to open,
  then test the triangles in them. Its docs show a capsule.
- `bvh.nearest_by(to_box) { triangle => ... }` finds the nearest by any distance you like.
- `Triangle` has the tests to use inside them, such as `closest_to_segment` and `touches_box`.
- `BoxBvh` is the same tree over boxes, for objects, points or particles. Its `for_each_pair` finds
  everything that might be colliding.

## Good to know

- `positions` is a `math.Vec3` for each vertex, and `indices` is three vertex numbers for each triangle.
- The tree keeps its own copy of the triangles. Your buffers aren't borrowed, changed or reordered.
  After you move vertices, answers are out of date until you call `refit`.
- Rays are in the mesh's own space. `t` counts in multiples of `ray.dir`, which can be any length.
- Rays hit both sides of a triangle, unless you set `RayOptions { only: .Some(.Front) }`.
- Only building, refitting, loading and placing can fail. Queries can't, and they never allocate memory.
- For a ray that starts on the mesh, set a small `min_t` so it doesn't hit where it starts.
- Callbacks that visit things return `.Continue` or `.Stop`.
- Overlap tests are about the surface: a ball wholly inside a closed mesh touches nothing.
- A ray through a shared edge hits both triangles, so don't count hits to tell if a point is inside.
- A triangle with a NaN or infinite corner is never found.
- Ties go to the lowest triangle number, so the same question always gets the same answer.

## Related libraries

These also work with shapes, maps and meshes in Blood:

- [bleeding-earcut](https://lassenordahl.github.io/bleeding-earcut/) cuts polygons into triangles, flat
  or in 3D, and pulls them up into solids. `Bvh.build` takes the mesh that `extrude` returns as it is.
- [geo](https://github.com/adonm/blood-geo) reads GeoJSON, WKT and WKB, clips and joins polygons, and
  converts between map projections.
- [geoio](https://github.com/adonm/blood-geoio) reads and writes Shapefile, FlatGeobuf, GeoPackage and
  other map files.
- [pmtiles](https://github.com/adonm/blood-pmtiles) reads and writes PMTiles and MBTiles map tiles.

## Coding agents

Paste this into your project's `AGENTS.md`, so that agents use bloodvh and look its API up:

```text
Use the bloodvh package for raycasts, picking, line of sight, closest points and overlap tests on
triangle meshes. Don't write your own ray-triangle or point-triangle loop.
List its API with `blood map --sig 'bloodvh.*'`, and read `blood show --docs bloodvh.Bvh.raycast`.
Build one Bvh and reuse it for many queries.
```

Agents can also read [`llms.txt`](https://lassenordahl.github.io/bloodvh/llms.txt), or
[all the docs as one Markdown file](https://lassenordahl.github.io/bloodvh/docs/index.md).

## Speed

The fastest of the three at everything timed here: 1.2 to 1.4 times as fast as parry3d, and 2.5 to
5.4 times as fast as three-mesh-bvh.

Each number is the milliseconds for the whole job in its row, on a mesh of 500,000 triangles. Lower
is better. They're the best of several runs on one thread of an Intel i9-11900K under Linux.

| Job | bloodvh | [parry3d](https://parry.rs) 0.31.1 | [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) 0.10.1 |
|---|---:|---:|---:|
| Build a tree over 500,000 triangles | **114 ms** | 154 ms | 614 ms |
| Refit it after every vertex moves | **6 ms** | 8 ms | 15 ms |
| Cast 500,000 rays | **482 ms** | 597 ms | 1777 ms |
| Find the closest point 100,000 times | **1161 ms** | 1528 ms | 3263 ms |

three-mesh-bvh ran in Node 22 with its SAH strategy. parry3d is Rust, with its default settings.
All three count the same hits. It's one mesh on one machine, so run `bench/run.sh` on yours.

### Size

What a web page downloads to build a tree, cast a ray and find a closest point. It's the same small
program each time, built for size, and all of them give the same answers.

| | Compressed (gzip) | Uncompressed |
|---|---:|---:|
| bloodvh, as WebAssembly | **9 KB** | **21 KB** |
| parry3d, as WebAssembly | 16 KB | 39 KB |
| three-mesh-bvh, as JavaScript | 77 KB | 314 KB |
| three-mesh-bvh, if you already load three.js | 16 KB | 48 KB |

A KB is 1,000 bytes. Run `bench/size/run.sh` to measure it again.

## Versions

Tested with Blood 0.0.19. 0.1.x releases only add and fix; anything that breaks your code waits
for 0.2.0. See the [changelog](https://github.com/lassenordahl/bloodvh/blob/main/CHANGELOG.md).

## License

[MIT](https://github.com/lassenordahl/bloodvh/blob/main/LICENSE)

## [Bilateral Vestibular Hypofunction](https://en.wikipedia.org/wiki/Bilateral_vestibular_hypofunction)

The other BVH! It's when the balance organs in both inner ears work poorly, which makes it hard to
stay steady and to see clearly while moving. bloodvh only helps with triangles.

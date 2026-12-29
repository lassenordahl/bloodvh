# bloodvh

[![A red artery that splits, with blood cells around it. A ray hits it, and thin boxes show the tree.](site/preview/card.png)](https://lassenordahl.github.io/bloodvh/)

A bounding volume hierarchy (BVH) library for triangle meshes, written in
[Blood](https://blood-lang.org). It supports raycasts, closest-point queries and overlap tests, for
uses such as mouse picking, collision detection, line of sight and ray tracing.

The feature set is modeled on [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh). The
algorithms are from published papers, listed under [References](#references).

[Demo](https://lassenordahl.github.io/bloodvh/) · [API reference](https://lassenordahl.github.io/bloodvh/docs/)

## Install

```sh
blood pkg add github:lassenordahl/bloodvh@3e404bfbbec38a28d84f3bbd18fee6b839dfa1cc
blood pkg add math
```

## Use

```blood
namespace pick

pub fn main() needs { std.sys.Host } fails { std.sys.IoError, bloodvh.Error } {
    // A horizontal square at height 0, made of two triangles.
    let positions = [
        math.Vec3.new(0.0, 0.0, 0.0), math.Vec3.new(4.0, 0.0, 0.0)
        math.Vec3.new(4.0, 0.0, 4.0), math.Vec3.new(0.0, 0.0, 4.0)
    ]
    let indices = [0u32, 2, 1, 0, 3, 2]
    let bvh = bloodvh.Bvh.build(positions, indices)?

    // A ray straight down from a height of 5.
    let ray = math.Ray.new(math.Vec3.new(3.0, 5.0, 1.0), math.Vec3.NEG_Y)
    if bvh.raycast(ray) is .Some(hit) {
        std.sys.Stdio.write_out("hit triangle ${hit.triangle}, ${hit.t} away\n")?
    }
    if bvh.closest_point(math.Vec3.new(6.0, 0.0, 2.0)) is .Some(near) {
        std.sys.Stdio.write_out("nearest point is ${near.distance} away\n")?
    }
}
```

| Task | Call |
|---|---|
| Build a tree | `Bvh.build(positions, indices)?` |
| Build a tree from another vertex layout | `Bvh.build_with(count) { triangle => ... }` |
| Build a tree from packed `f32` or `f64` coordinates | `Bvh.build_flat(positions, indices)?`, `Bvh.build_flat_f64(positions, indices)?` |
| Update the tree after vertices move | `bvh.refit(positions, indices)?` |
| Find the nearest ray hit | `bvh.raycast(ray)` |
| Find the nearest hit of many rays | `bvh.raycast_many(rays, mut hits)` |
| Find the nearest ray hit that passes a filter | `bvh.raycast_where(ray) { hit => ... }` |
| Test if a ray hits anything | `bvh.occluded(ray, bloodvh.RayOptions { max_t: 0.999 })` |
| Visit every ray hit | `bvh.for_each_hit(ray) { hit => ... }` |
| Find the closest point on the mesh | `bvh.closest_point(point, max_distance)` |
| Test if a point is inside a closed mesh | `bvh.contains(point)` |
| Get the signed distance to a closed mesh | `bvh.signed_distance(point, max_distance)` |
| Visit every triangle in a camera's view | `bvh.for_each_in_frustum(frustum) { id, triangle => ... }` |
| Visit every triangle that touches a sphere or box | `bvh.for_each_in_sphere(center, radius) { c => ... }`, `bvh.for_each_in_box(box) { id, triangle => ... }` |
| Visit every pair of touching triangles in two meshes | `bvh.for_each_touching(other, placed) { mine, theirs => ... }` |
| Save and load a tree | `bvh.to_bytes()`, `Bvh.from_bytes(bytes, positions, indices)?` |
| Convert a screen position to a ray | `bloodvh.screen_ray(inverse_view_projection, x, y)` |
| Get a camera's view, for culling | `bloodvh.Frustum.from_view_projection(view_projection)` |

### Many meshes

`Scene.build(meshes, instances)?` places meshes in a world. A mesh can have any number of instances.
`Scene` has `raycast`, `occluded`, `closest_point` and `for_each_in_sphere`, and results include the
instance. Call `set_instances` when instances move; it is cheap enough to call every frame.
[`examples/yard`](https://github.com/lassenordahl/bloodvh/blob/main/examples/yard/main.blood) uses a
`Scene` for mouse picking and for a bouncing ball.

### Moving objects

`DynamicBvh` is a tree over bounding boxes that can be added, moved and removed one at a time, for the
objects of a game or a simulation:

```blood
// Boxes are stored 0.1 larger on every side, so that small moves are quick.
let tree = bloodvh.DynamicBvh.new(0.1)
let ball = tree.insert(ball_box)
let _ = tree.update(ball, moved_box)
tree.for_each_pair() { a, b =>
    collide(a, b)
    .Continue
}
let _ = tree.remove(ball)
```

It has the queries of `BoxBvh`: `raycast`, `search`, `nearest_by`, `for_each_in_box`,
`for_each_in_frustum` and `for_each_pair`. If all boxes are known at the start, use `BoxBvh`, which
builds a better tree.

### Custom queries

- `bvh.search(overlaps) { id, triangle => ... }` visits the triangles in every box that `overlaps`
  accepts. Its docs have a capsule example.
- `bvh.nearest_by(to_box) { triangle => ... }` finds the nearest triangle by a custom distance.
- `Triangle` has the individual tests, such as `closest_to_segment` and `touches_box`.
- `BoxBvh` is a tree over bounding boxes instead of triangles, for objects, points or particles. Its
  `for_each_pair` finds every overlapping pair (broad-phase collision detection).

## Notes

- `positions` contains one `math.Vec3` per vertex, and `indices` contains three vertex indices per
  triangle.
- The tree stores a copy of the triangles. It does not borrow, change or reorder your buffers. After
  vertices move, call `refit`; until then, queries use the old positions.
- Rays are in the mesh's local space. `t` is in multiples of `ray.dir`, which can have any length.
- Rays hit both sides of a triangle, unless you set `RayOptions { only: .Some(.Front) }`.
- Building, refitting, loading and placing instances can fail. Queries can't fail, and don't allocate.
- For a ray that starts on the mesh, set a small `min_t` to skip the triangle it starts on.
- Callbacks return `.Continue` or `.Stop`.
- Overlap tests are against the surface: a sphere entirely inside a closed mesh does not touch it.
- A ray through a shared edge hits both triangles, so counting hits is not a reliable
  point-in-mesh test. Use `contains`.
- `contains` and `signed_distance` need a closed mesh whose triangles all face outward, or all inward.
- Coordinates are stored as `f32`, also with `build_flat_f64`. For large coordinates, such as map
  coordinates in meters, subtract a point near the mesh first.
- Triangles with a NaN or infinite vertex are never returned.
- Ties go to the lowest triangle index, so results are deterministic.

## Related libraries

- [blood-earcut](https://lassenordahl.github.io/blood-earcut/): polygon triangulation in 2D and 3D, and extrusion into solids
- [blood-meshoptimizer](https://lassenordahl.github.io/blood-meshoptimizer/): mesh simplification, levels of detail and vertex cache optimization
- [geo](https://github.com/adonm/blood-geo): GeoJSON, WKT and WKB, polygon clipping and joining, map projections
- [geoio](https://github.com/adonm/blood-geoio): Shapefile, FlatGeobuf, GeoPackage and other map files
- [pmtiles](https://github.com/adonm/blood-pmtiles): PMTiles and MBTiles map tiles

## Speed

Times in milliseconds for the whole job, on a mesh of 500,000 triangles; lower is better. Best of
several runs, single-threaded, on an Intel i9-11900K under Linux.

| Job | bloodvh | [parry3d](https://parry.rs) 0.31.1 | [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) 0.10.1 |
|---|---:|---:|---:|
| Build a tree over 500,000 triangles | **114 ms** | 154 ms | 614 ms |
| Refit it after every vertex moves | **6 ms** | 8 ms | 15 ms |
| Cast 500,000 rays | **482 ms** | 597 ms | 1777 ms |
| Find the closest point 100,000 times | **1161 ms** | 1528 ms | 3263 ms |

three-mesh-bvh ran in Node 22 with its SAH strategy, and parry3d with its default settings. All three
return the same number of hits. The benchmark uses one mesh on one machine; `bench/run.sh` runs it.

## References

- Tree construction: surface area heuristic with 16 bins. Ingo Wald,
  [On fast Construction of SAH-based Bounding Volume Hierarchies](https://doi.org/10.1109/RT.2007.4342588), 2007.
- Ray-box test: slab method. Timothy Kay and James Kajiya,
  [Ray Tracing Complex Scenes](https://doi.org/10.1145/15886.15916), 1986.
- Ray-triangle test: Tomas Möller and Ben Trumbore,
  [Fast, Minimum Storage Ray-Triangle Intersection](https://doi.org/10.1080/10867651.1997.10487468), 1997.
- Closest point on a triangle: Christer Ericson,
  [Real-Time Collision Detection](https://doi.org/10.1201/b14581), section 5.1.5.
- Triangle-box test: separating axis test. Tomas Akenine-Möller,
  [Fast 3D Triangle-Box Overlap Testing](https://doi.org/10.1080/10867651.2001.10487535), 2001.
- Triangle-triangle test: [separating axis test](https://en.wikipedia.org/wiki/Hyperplane_separation_theorem).
- Feature set: [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) by Garrett Johnson.

- Balancing of `DynamicBvh`: height-balanced trees. Georgy Adelson-Velsky and Evgenii Landis,
  An algorithm for the organization of information, 1962.
- Frustum planes: Gil Gribb and Klaus Hartmann, Fast Extraction of Viewing Frustum Planes from the
  World-View-Projection Matrix, 2001.

## Versions

Tested with Blood 0.0.22 and 0.0.26. 0.1.x releases have no breaking changes. See the
[changelog](https://github.com/lassenordahl/bloodvh/blob/main/CHANGELOG.md).

## License

[MIT](https://github.com/lassenordahl/bloodvh/blob/main/LICENSE)

## [Bilateral Vestibular Hypofunction](https://en.wikipedia.org/wiki/Bilateral_vestibular_hypofunction)

BVH is also the abbreviation of a medical condition: reduced or lost function of the balance organs in
both inner ears. This library is unrelated to it.

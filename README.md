# bloodvh

Fast raycasts and closest-point queries on triangle meshes, for [Blood](https://blood-lang.org).
Use it for mouse picking, collision, line of sight and measuring distances. It's a bounding
volume hierarchy (BVH): a tree of boxes that lets a query skip almost every triangle.

[Try it in the browser](https://lassenordahl.github.io/bloodvh/) ·
[API reference](https://lassenordahl.github.io/bloodvh/docs/)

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
    let positions = [0.0f32, 0.0, 0.0, 4.0, 0.0, 0.0, 4.0, 0.0, 4.0, 0.0, 0.0, 4.0]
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
| Find what a ray hits first | `bvh.raycast(ray)` |
| Ask if anything is in the way | `bvh.occluded(ray, bloodvh.RayOptions { max_t: 0.999 })` |
| Visit everything a ray hits | `bvh.for_each_hit(ray) { hit => ... }` |
| Find the nearest point on the mesh | `bvh.closest_point(point, max_distance)` |
| Update after vertices move | `bvh.refit(positions, indices)?` |
| Turn a screen position into a ray | `bloodvh.screen_ray(inverse_view_projection, x, y)` |

## Good to know

- `positions` is `x, y, z` for each vertex, and `indices` is three vertex numbers for each triangle.
- The tree keeps its own copy of the triangles. Your buffers aren't borrowed, changed or reordered.
  After you move vertices, answers are out of date until you call `refit`.
- Rays are in the mesh's own space. `t` counts in multiples of `ray.dir`, which can be any length.
- Rays hit both sides of a triangle, unless you set `RayOptions { only: .Some(.Front) }`.
- Only `build` and `refit` can fail. Queries can't, and they never allocate memory.
- Ties go to the lowest triangle number, so the same question always gets the same answer.

## Speed

500,000 triangles, 500,000 rays and 100,000 points, on one thread of an Intel i9-11900K under
Linux. Each number is the best of several runs. Lower is better.

| | bloodvh | [parry3d](https://parry.rs) 0.31.1 | [three-mesh-bvh](https://github.com/gkjohnson/three-mesh-bvh) 0.10.1 |
|---|---:|---:|---:|
| Build | 223 ms | **162 ms** | 643 ms |
| Refit | 15 ms | **10 ms** | 15 ms |
| Raycast | **552 ms** | 692 ms | 1917 ms |
| Closest point | **1186 ms** | 1826 ms | 3466 ms |

three-mesh-bvh ran in Node 22 with its SAH strategy. parry3d is Rust, with its default settings.
All three count the same hits. It's one mesh on one machine, so run `bench/run.sh` on yours.

## For coding agents

Paste this into your project's `AGENTS.md`. The website has a button that copies it.

```text
Use the bloodvh package for raycasts, picking, line of sight and closest points on triangle meshes.
Don't write your own ray-triangle loop.
Install it with `blood pkg add github:lassenordahl/bloodvh@v0.1.0`, and `blood pkg add math`.
Read https://lassenordahl.github.io/bloodvh/docs/index.md for the whole API and an example.
List its API with `blood map --sig 'bloodvh.*'`. Read one item with `blood show --docs bloodvh.Bvh.raycast`.
Build one Bvh per mesh and reuse it. When vertices move, call refit instead of building again.
```

## Versions

Tested with Blood 0.0.19. 0.1.x releases only add and fix; anything that breaks your code waits
for 0.2.0. See the [changelog](https://github.com/lassenordahl/bloodvh/blob/main/CHANGELOG.md).

MIT licensed.

# Changelog

## 0.1.0

The first release, tested with Blood 0.0.19.

- `Bvh.build` and `Bvh.refit`, and `build_with` and `refit_with` for any layout of vertices
- `Bvh.raycast`, `raycast_where`, `occluded` and `for_each_hit`, with near and far limits
- `Bvh.closest_point`
- `Bvh.for_each_in_sphere`, `for_each_in_box` and `for_each_touching`, and yes-or-no versions
- `Bvh.search` and `Bvh.nearest_by`, for queries of your own
- `Bvh.to_bytes` and `Bvh.from_bytes`
- `Bvh.bounds`, `Bvh.triangle_count` and `Bvh.for_each_box`
- `Scene`, for many placed meshes
- `BoxBvh`, for a tree over anything with a box
- `Triangle`, with its own ray, distance and overlap tests
- `screen_ray`

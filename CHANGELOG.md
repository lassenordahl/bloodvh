# Changelog

## 0.1.2

New functions. Nothing that was in 0.1.1 changed. Tested with Blood 0.0.22 and 0.0.26.

- `DynamicBvh`, a tree over bounding boxes with `insert`, `update` and `remove`
- `Frustum`, and `for_each_in_frustum` on `Bvh`, `BoxBvh` and `DynamicBvh`
- `Bvh.contains` and `Bvh.signed_distance`, for closed meshes
- `Bvh.raycast_many`
- `Bvh.build_flat`, `build_flat_f64`, `refit_flat` and `refit_flat_f64`, for packed coordinates

## 0.1.1

Fixes the build with Blood 0.0.26. The API is the same as in 0.1.0. Tested with Blood 0.0.22 and 0.0.26.

- Blood 0.0.26 refused to compile `Scene.for_each_in_sphere`, and so any project that uses the
  package. Its results are the same as before.
- The repository is built with Blood 0.0.26, pinned in `workspace.blood`. Projects that use the
  package choose their own version.

## 0.1.0

First release. Tested with Blood 0.0.19.

- `Bvh.build` and `Bvh.refit`, and `build_with` and `refit_with` for any layout of vertices
- `Bvh.raycast`, `raycast_where`, `occluded` and `for_each_hit`, with near and far limits
- `Bvh.closest_point`
- `Bvh.for_each_in_sphere`, `for_each_in_box` and `for_each_touching`, and versions that return a `bool`
- `Bvh.search` and `Bvh.nearest_by`, for custom queries
- `Bvh.to_bytes` and `Bvh.from_bytes`
- `Bvh.bounds`, `Bvh.triangle_count` and `Bvh.for_each_box`
- `Scene`, for mesh instances
- `BoxBvh`, a tree over bounding boxes
- `Triangle`, with its own ray, distance and overlap tests
- `screen_ray`

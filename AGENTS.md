# Working on bloodvh

The name is always lowercase: bloodvh. The type is `Bvh`.

| Where | What |
|---|---|
| `src/bloodvh.blood` | `Bvh`: building, rays and closest points, and the shared public types |
| `src/shapes.blood` | `Bvh`: overlap tests, `search` and `nearest_by` |
| `src/scene.blood`, `src/boxes.blood` | `Scene` and `BoxBvh` |
| `src/dynamic.blood` | `DynamicBvh`: boxes that come, go and move one at a time |
| `src/frustum.blood`, `src/inside.blood` | `Frustum` and view culling; `contains` and `signed_distance` |
| `src/triangle.blood` | `Triangle`, and one ray, point or shape against one triangle |
| `src/walk.blood` | The ways to walk the tree. Every query is one of these with a test at the leaves |
| `src/saved.blood` | Saving and loading a tree |
| `src/tree.blood` | Building, refitting and the node layout |
| `src/*_tests.blood` | Hand-worked answers, tree rules, and random meshes against plain triangle math |
| `examples/pick` | The program in the README, which must match it exactly |
| `examples/shapes` | The code on the site's front page, which copies it from here |
| `examples/yard` | A whole program: clicking on objects, and a ball that bounces off them |
| `bench/` | bloodvh against three-mesh-bvh and parry3d: `bench/run.sh` writes `bench/results.jsonl`, which the site's bars come from |
| `site/` | The website: `site/build.sh` writes `site/dist` |
| `site/llms.txt` | What a coding agent reads to decide if bloodvh fits. The build adds the install lines |
| `site/preview/` | The video that links to the site show, and the icons: `site/preview/render.sh` redraws them |

- Run `blood test` as you go, then `blood check && blood lint` once at the end.
- After changing `tree.blood`, `walk.blood`, `triangle.blood` or `dynamic.blood`, also run
  `bench/seeds.sh`.
- Write docs and comments in plain technical English: standard terms (vertex, index, bounding box,
  sphere), no metaphors, jokes or sales talk. Cite the paper or library behind an algorithm.
- Every public item has a `///` comment with its units, its edge cases and a short example. The
  website's docs are made from them, with a picture for some functions from
  `site/build/docs.blood`; a new file with public items goes in `sources` in `site/build/main.blood`.
- A test has to be able to catch a real bug: break the code on purpose and watch it fail.
- Don't use `return` inside a closure, and call a callback from one place in an inlined walk.
- Queries must not allocate, and must not be able to fail.
- 0.1.x only adds and fixes. A breaking change means 0.2.0.
- To release: update `version` in `package.blood`, `CHANGELOG.md` and the README's install line,
  then push a tag such as `v0.1.1`.

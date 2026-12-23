# Plan

0.1.0 has the tree, rays, closest points, overlap tests, custom queries, scenes, trees over boxes,
saving, benchmarks, docs and a browser example.

It aims to have what programs already use in established libraries before anyone has to ask. The
measure is three-mesh-bvh, plus the scenes and broad collision checks that Embree and Rapier have.
Export ways to walk the tree, never its nodes, so that the layout stays free to change.

## Next, without breaking 0.1

- Try it with coding agents: give them a few small tasks with and without the README, check the
  results with hidden tests, and fix whatever they get wrong.
- Build faster. parry3d still wins there; building on several threads is the obvious step.
- Benchmark overlap and scene queries too.
- Moving shapes: where a ball or capsule first touches as it travels.
- Tell reliably whether a point is inside a closed mesh, and give signed distances.
- Say when a refitted tree has become slow enough to be worth building again.
- Offer `Triangle`'s tests and `screen_ray` to Blood's own `math` package, where they'd fit better.

## Not planned

GPU queries, cutting meshes, loading files and animated skeletons.

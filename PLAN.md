# Plan

0.1.0 has the tree, raycasts, closest point, refit, benchmarks, docs and a browser example.

## Next, without breaking 0.1

- Try it with coding agents: give them a few small tasks with and without the README, check the
  results with hidden tests, and fix whatever they get wrong.
- Build faster. parry3d still wins there; building on several threads is the obvious step.
- Overlap queries: which triangles touch a box or a sphere.
- Say when a refitted tree has become slow enough to be worth building again.

## Not planned

GPU queries, cutting meshes, loading files and animated skeletons.

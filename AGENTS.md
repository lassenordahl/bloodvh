# Working on bloodvh

The name is always lowercase: bloodvh. The type is `Bvh`.

| Where | What |
|---|---|
| `src/bloodvh.blood` | The public API and its docs |
| `src/tree.blood` | Building, refitting and the node layout |
| `src/geometry.blood` | One ray or point against one box or triangle |
| `src/*_tests.blood` | Hand-worked answers, tree rules, and random meshes against plain triangle math |
| `examples/pick` | The program in the README, which must match it exactly |
| `examples/shapes` | The code on the site's front page, which copies it from here |
| `bench/` | bloodvh against three-mesh-bvh and parry3d: `bench/run.sh` writes `bench/results.jsonl`, which the site's bars come from |
| `site/` | The website: `site/build.sh` writes `site/dist` |

- Run `blood test` as you go, then `blood check && blood lint` once at the end.
- After changing `tree.blood` or `geometry.blood`, also run
  `blood test src/random_tests.blood --seeds 400`.
- Every public item has a `///` comment with its units, its edge cases and a short example. The
  website's docs are made from them, with a picture for each function from `site/build/docs.blood`.
- A test has to be able to catch a real bug: break the code on purpose and watch it fail.
- Queries must not allocate, and must not be able to fail.
- 0.1.x only adds and fixes. A breaking change means 0.2.0.
- To release: update `version` in `package.blood`, `CHANGELOG.md` and the README's install line,
  then push a tag such as `v0.1.1`.

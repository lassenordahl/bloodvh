# BloodVH plan

**Goal:** the first standalone mesh BVH library for Blood: small, correct, and easy for people
and coding agents to use without mistakes.

**What's a BVH?** A tree of boxes around a mesh's triangles. If a ray misses a box, everything
inside is skipped, so a query checks a few dozen triangles instead of all of them.

## API rules

1. **Three steps:** check the mesh, build the tree, ask questions.
2. **Borrow, never change.** Plain `[f32]` and `[u32]` in, triangle numbers out.
3. **Fail early.** Bad input fails in `Mesh.new`, `query` or `refit`. Asking a question can't fail.
4. **Let the compiler catch misuse.** Editing a mesh mid-query doesn't compile.
5. **One obvious way.** Extras go in an options struct with defaults, not in new functions.
6. **Same input, same answer.** Ties go to the lowest triangle number.

## Milestones

### 0. API skeleton (done)
Everything in the README works, one triangle at a time.

### 1. The tree
- [ ] `Bvh.build`: split triangles in half along the longest side until four or fewer remain
- [ ] `raycast`, `occluded` and `for_each_hit` walk the tree
- [ ] `refit` updates every box

**Done when:** the existing tests still pass, plus one that checks the tree itself: every triangle
appears once, and every box holds its children.

### 2. Speed
- [ ] Benchmarks: this library, checking every triangle, and three-mesh-bvh on the same mesh and rays
- [ ] Choose splits by estimated cost (the "surface area heuristic")

**Done when:** the README has numbers anyone can reproduce. Needs Clang.

### 3. Closest point
- [ ] `q.closest_point(point, options)`, with a maximum distance

**Done when:** it matches the slow answer on random meshes.

### 4. Easy to use correctly, for people and agents
Agents know little Blood, so what helps is short docs, examples that compile, and clear errors.
- [ ] A short example in the docs of every main call (`blood show --docs` prints them)
- [ ] One complete program per kind of query, compiled by the tests
- [ ] A 3-5 line snippet users can paste into their own project's AGENTS.md
- [ ] A small trial: 8-10 tasks given to agents, checked by hidden tests. Compare the bare package,
      then docs, then the snippet. Record wrong answers, invented function names, and whether the
      agent used BloodVH at all

**Done when:** the trial has run and we've fixed what agents got wrong.

**Skipping for now:** a dedicated skill (add one only if the trial shows a gap), `llms.txt` (we have
no docs site) and an MCP server (one more thing to maintain).

### 5. Release v0.1.0
- [ ] License, changelog, `blood-lang` topic, tag
- [ ] A demo: click a mesh, highlight the triangle
- [ ] Offer it to the `awesome-blood` lists and to one real project, such as the `bloody` engine

## Not in v0.1
GPU queries, mesh-against-mesh tests, cutting meshes, loading files, animated skeletons, 64-bit positions.

## Tests
- **Hand-worked answers** for each rule in the README.
- **Random meshes** compared with asking each triangle alone, both near the origin and far away.
- **Break it on purpose:** before each release, introduce known bugs and confirm a test fails.

A test that can't catch a real bug gets deleted.

## Versions
Blood allows one version of a package per app and won't mix 0.1 with 0.2. So 0.1.x only adds and
fixes; breaking changes wait for 0.2.0. Each release names the Blood version it was tested with.

# Graph Report - astra-league  (2026-12-31)

## Corpus Check
- 196 files · ~3,066,200 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1062 file(s) not represented in the graph (top: .bin 371, .gltf 371, .glb 221)
- WARNING: 1062 of 4111 files seen (26%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 663 nodes · 1150 edges · 29 communities (19 shown, 10 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 18 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `52e9d26d`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- bvh2anim.py
- glb-merge.js
- EffekseerContext
- tiroteo/main.js
- createWasm
- main.js
- ExceptionInfo
- tiroteo/test.mjs
- postRun
- _classCallCheck
- compareByDay
- convertReturnValue
- init
- leadingNulls
- requestFullscreen
- requestAnimationFrame
- safeSetTimeout
- world.js
- models.js
- fire
- plan.js
- fights
- tiroteo/models.js
- sewer-check.mjs
- index.js
- gouache.js

## God Nodes (most connected - your core abstractions)
1. `EffekseerContext` - 23 edges
2. `tick()` - 23 edges
3. `EffekseerHandle` - 18 edges
4. `foe()` - 18 edges
5. `play()` - 18 edges
6. `fire()` - 17 edges
7. `V()` - 17 edges
8. `tick()` - 16 edges
9. `fire()` - 13 edges
10. `play()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `shores()` --calls--> `shoreMap()`  [EXTRACTED]
  sewer/kit.js → toonwater.js
- `tick()` --calls--> `step()`  [EXTRACTED]
  tiroteo/main.js → tiroteo/move.js
- `run()` --calls--> `step()`  [EXTRACTED]
  tiroteo/test.mjs → tiroteo/move.js
- `choose()` --calls--> `path()`  [EXTRACTED]
  tiroteo/main.js → tiroteo/room.js
- `tick()` --calls--> `step()`  [EXTRACTED]
  desierto/main.js → desierto/move.js

## Import Cycles
- None detected.

## Communities (29 total, 10 thin omitted)

### Community 0 - "bvh2anim.py"
Cohesion: 0.10
Nodes (15): clamp_twist(), clean(), convert(), nrm(), parse(), qaxis(), qmul(), qrot() (+7 more)

### Community 2 - "glb-merge.js"
Cohesion: 0.05
Nodes (30): fs, http, path, ch(), crc(), fs, ih, raw (+22 more)

### Community 5 - "EffekseerContext"
Cohesion: 0.04
Nodes (4): effekseer, EffekseerContext, EffekseerEffect, EffekseerHandle

### Community 6 - "tiroteo/main.js"
Cohesion: 0.06
Nodes (71): aim(), bit, bits, bolt(), burst(), _c, cam, chest() (+63 more)

### Community 7 - "createWasm"
Cohesion: 0.16
Nodes (16): abort(), addOnInit(), addRunDependency(), assert(), createContext(), createWasm(), receiveInstance(), receiveInstantiationResult() (+8 more)

### Community 8 - "main.js"
Cohesion: 0.04
Nodes (50): bit, bits, _c, cam, choose(), clean, draw(), FILE (+42 more)

### Community 10 - "tiroteo/test.mjs"
Cohesion: 0.11
Nodes (25): free(), hits(), M, push(), slideAxis(), step(), blocked(), boxes (+17 more)

### Community 11 - "postRun"
Cohesion: 0.29
Nodes (7): addOnPostRun(), addOnPreRun(), initRuntime(), postRun(), preRun(), run(), doRun()

### Community 12 - "_classCallCheck"
Cohesion: 0.33
Nodes (6): _classCallCheck(), ContextStates(), Effekseer(), EffekseerContext(), EffekseerEffect(), EffekseerHandle()

### Community 13 - "compareByDay"
Cohesion: 0.50
Nodes (3): compareByDay(), getFirstWeekStartDate(), getWeekBasedYear()

### Community 20 - "world.js"
Cohesion: 0.10
Nodes (29): findWall(), free(), hits(), M, newPlayer(), push(), slideAxis(), step() (+21 more)

### Community 21 - "models.js"
Cohesion: 0.24
Nodes (16): faces(), FIT, fit(), gltf, loadClips(), loadDrone(), loadGun(), loadRobot() (+8 more)

### Community 22 - "fire"
Cohesion: 0.23
Nodes (22): aim(), burst(), centre(), damage(), dust(), ease(), effects(), explode() (+14 more)

### Community 23 - "plan.js"
Cohesion: 0.07
Nodes (24): BED, ground, grow(), HIGH, join, places, roofs, WALK (+16 more)

### Community 24 - "fights"
Cohesion: 0.19
Nodes (21): clamp(), clearFoes(), dropPoint(), face(), fights(), foe(), hurt(), leap() (+13 more)

### Community 25 - "tiroteo/models.js"
Cohesion: 0.26
Nodes (14): faces(), FIT, fit(), gltf, LIB, loadClips(), loadGun(), loadRobot() (+6 more)

### Community 26 - "sewer-check.mjs"
Cohesion: 0.10
Nodes (17): archKit(), boxes, bx(), c, cost, count, fail(), nan() (+9 more)

### Community 27 - "index.js"
Cohesion: 0.08
Nodes (23): flood(), buildSewer(), IDS, only, S, SEWER, C, DIR (+15 more)

### Community 28 - "gouache.js"
Cohesion: 0.15
Nodes (14): box(), brushes(), comp(), fitPaint(), gouache(), makeRibbons(), PAINT_DEF, raise() (+6 more)

## Knowledge Gaps
- **10 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `err()` connect `createWasm` to `main.js`, `effekseer.min.js`, `tiroteo/main.js`?**
  _High betweenness centrality (0.239) - this node is a cross-community bridge._
- **Should `bvh2anim.py` be split into smaller, more focused modules?**
  _Cohesion score 0.09716599190283401 - nodes in this community are weakly interconnected._
- **Why does `gun()` connect `fire` to `main.js`, `tiroteo/main.js`?**
  _High betweenness centrality (0.027) - this node is a cross-community bridge._
- **Should `glb-merge.js` be split into smaller, more focused modules?**
  _Cohesion score 0.04717853839037928 - nodes in this community are weakly interconnected._
- **Why does `ExceptionInfo()` connect `ExceptionInfo` to `effekseer.min.js`?**
  _High betweenness centrality (0.026) - this node is a cross-community bridge._
- **Should `effekseer.min.js` be split into smaller, more focused modules?**
  _Cohesion score 0.025974025974025976 - nodes in this community are weakly interconnected._
- **Should `EffekseerContext` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
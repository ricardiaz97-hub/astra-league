# Graph Report - astra-league  (2027-01-01)

## Corpus Check
- 221 files · ~3,156,996 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1062 file(s) not represented in the graph (top: .bin 371, .gltf 371, .glb 221)
- WARNING: 1062 of 4243 files seen (25%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 874 nodes · 1482 edges · 56 communities (42 shown, 14 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 29 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `14a827b6`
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
- tick
- WATER
- tick
- tiroteo/models.js
- sewer-check.mjs
- sewer/kit.js
- gouache.js
- makePaintFx
- fights
- hotel/zoneC.js
- hotel-check.mjs
- paintfx-check.mjs
- world.js
- fire
- hotel/index.js
- fight.js
- guide.js
- hotel/plan.js
- tiroteo/move.js
- hotel/zoneF.js
- voz-check.mjs
- hotel/zoneD.js
- hotel/kit.js
- beat-check.mjs
- foes.js
- garrison.js
- sewer/plan.js
- sewer/index.js
- sewer/zoneC.js
- sewer/zoneF.js
- ease

## God Nodes (most connected - your core abstractions)
1. `EffekseerContext` - 23 edges
2. `tick()` - 23 edges
3. `makePaintFx()` - 21 edges
4. `EffekseerHandle` - 18 edges
5. `foe()` - 18 edges
6. `play()` - 18 edges
7. `fire()` - 17 edges
8. `V()` - 17 edges
9. `tick()` - 16 edges
10. `play()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `shores()` --calls--> `shoreMap()`  [EXTRACTED]
  sewer/kit.js → toonwater.js
- `run()` --calls--> `step()`  [EXTRACTED]
  tiroteo/test.mjs → tiroteo/move.js
- `makeKit()` --calls--> `makeKit()`  [EXTRACTED]
  hotel/kit.js → sewer/kit.js
- `choose()` --calls--> `path()`  [EXTRACTED]
  tiroteo/main.js → tiroteo/room.js
- `sees()` --calls--> `ray()`  [EXTRACTED]
  desierto/main.js → desierto/world.js

## Import Cycles
- None detected.

## Communities (56 total, 14 thin omitted)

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
Cohesion: 0.05
Nodes (36): bit, bits, _c, cam, FILE, flash, foes, gunCam (+28 more)

### Community 7 - "createWasm"
Cohesion: 0.16
Nodes (16): abort(), addOnInit(), addRunDependency(), assert(), createContext(), createWasm(), receiveInstance(), receiveInstantiationResult() (+8 more)

### Community 8 - "main.js"
Cohesion: 0.04
Nodes (50): bit, bits, _c, cam, choose(), clean, draw(), FILE (+42 more)

### Community 10 - "tiroteo/test.mjs"
Cohesion: 0.14
Nodes (19): blocked(), boxes, cell(), covers, DIR, doors, floorAt(), inside() (+11 more)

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
Cohesion: 0.18
Nodes (17): findWall(), free(), hits(), M, push(), slideAxis(), step(), floor (+9 more)

### Community 21 - "models.js"
Cohesion: 0.24
Nodes (16): faces(), FIT, fit(), gltf, loadClips(), loadDrone(), loadGun(), loadRobot() (+8 more)

### Community 22 - "tick"
Cohesion: 0.22
Nodes (28): aim(), burst(), centre(), clamp(), damage(), dropPoint(), dust(), explode() (+20 more)

### Community 23 - "WATER"
Cohesion: 0.15
Nodes (6): HIGH, WALK, WATER, POOL, XS, ZS

### Community 24 - "tick"
Cohesion: 0.16
Nodes (22): choose(), clamp(), ease(), effects(), eyes(), face(), foe(), frame() (+14 more)

### Community 25 - "tiroteo/models.js"
Cohesion: 0.11
Nodes (18): HALO_GLSL, make(), PaintBloomPass, PrintPass, faces(), FIT, fit(), gltf (+10 more)

### Community 26 - "sewer-check.mjs"
Cohesion: 0.12
Nodes (17): archKit(), boxes, bx(), c, cost, count, fail(), nan() (+9 more)

### Community 27 - "sewer/kit.js"
Cohesion: 0.14
Nodes (12): C, DIR, SHEETS, uBody, WMAT, r, T, BODIES (+4 more)

### Community 28 - "gouache.js"
Cohesion: 0.16
Nodes (14): box(), brushes(), comp(), fitPaint(), gouache(), makeRibbons(), PAINT_DEF, raise() (+6 more)

### Community 29 - "makePaintFx"
Cohesion: 0.13
Nodes (15): bandGeo(), clamp(), crossGeo(), makePaintFx(), arc(), chips(), lobes(), pair() (+7 more)

### Community 30 - "fights"
Cohesion: 0.21
Nodes (12): clearFoes(), fights(), pick(), remove(), respawn(), say(), spawn(), stopFight() (+4 more)

### Community 31 - "hotel/zoneC.js"
Cohesion: 0.20
Nodes (9): PIT, WALLS, build(), HALL, OUT, PAPER, sign(), SKIN (+1 more)

### Community 32 - "hotel-check.mjs"
Cohesion: 0.12
Nodes (17): archKit(), boxes, bx(), c, cost, count, fail(), nan() (+9 more)

### Community 33 - "paintfx-check.mjs"
Cohesion: 0.11
Nodes (12): cam, copy, files, fx, html, names, P, scene (+4 more)

### Community 34 - "world.js"
Cohesion: 0.20
Nodes (12): CELL, dunes(), H, KINDS, lerp(), N, NAMES, noise() (+4 more)

### Community 35 - "fire"
Cohesion: 0.38
Nodes (13): aim(), bolt(), burst(), chest(), damage(), fire(), inFront(), look() (+5 more)

### Community 36 - "hotel/index.js"
Cohesion: 0.16
Nodes (15): props(), setup(), fights(), runFights(), garrison(), rig(), MARKS, buildHotel() (+7 more)

### Community 37 - "fight.js"
Cohesion: 0.22
Nodes (8): N, d, PICKUPS, F1, F2, POOL, build(), steam()

### Community 38 - "guide.js"
Cohesion: 0.24
Nodes (11): blocked(), chalk(), goals(), graph(), guide(), LINKS, marks(), NODES (+3 more)

### Community 39 - "hotel/plan.js"
Cohesion: 0.13
Nodes (16): F0, ground, grow(), join, places, ROAD, road(), roofs (+8 more)

### Community 40 - "tiroteo/move.js"
Cohesion: 0.62
Nodes (6): free(), hits(), M, push(), slideAxis(), step()

### Community 41 - "hotel/zoneF.js"
Cohesion: 0.15
Nodes (9): TOP, BARE, BLUE, GREEN, OLD, ROSE, build(), mothership() (+1 more)

### Community 42 - "voz-check.mjs"
Cohesion: 0.29
Nodes (6): heroes, html, lines, slug, src, want

### Community 43 - "hotel/zoneD.js"
Cohesion: 0.29
Nodes (4): BOOK, COLS, OFFICE, PAPER

### Community 44 - "hotel/kit.js"
Cohesion: 0.15
Nodes (10): C, CARRY, DIR, makeKit(), mats(), PLANT, SHADE, makeKit() (+2 more)

### Community 46 - "foes.js"
Cohesion: 0.31
Nodes (8): free(), makeFoes(), gun(), lineOf(), sniper(), rnd(), spot(), TUNE

### Community 49 - "garrison.js"
Cohesion: 0.20
Nodes (7): BARRICADES, DOORS, mats, POSTS, RESERVE, S_, WIRES

### Community 50 - "sewer/plan.js"
Cohesion: 0.27
Nodes (9): BED, ground, grow(), join, places, roofs, WALLS, Z (+1 more)

### Community 51 - "sewer/index.js"
Cohesion: 0.29
Nodes (6): buildSewer(), IDS, only, S, SEWER, shores()

### Community 52 - "sewer/zoneC.js"
Cohesion: 0.25
Nodes (5): build(), flow(), PUMPS, run, units

### Community 53 - "sewer/zoneF.js"
Cohesion: 0.33
Nodes (5): build(), MOUTH, RING, roofY(), W

### Community 55 - "ease"
Cohesion: 0.67
Nodes (3): ease(), effects(), steer()

## Knowledge Gaps
- **14 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `err()` connect `createWasm` to `main.js`, `effekseer.min.js`, `tiroteo/main.js`?**
  _High betweenness centrality (0.248) - this node is a cross-community bridge._
- **Are the 6 inferred relationships involving `makePaintFx()` (e.g. with `flush()` and `light()`) actually correct?**
  _`makePaintFx()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Should `bvh2anim.py` be split into smaller, more focused modules?**
  _Cohesion score 0.09716599190283401 - nodes in this community are weakly interconnected._
- **Why does `mat()` connect `world.js` to `glb-merge.js`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Should `glb-merge.js` be split into smaller, more focused modules?**
  _Cohesion score 0.04717853839037928 - nodes in this community are weakly interconnected._
- **Should `effekseer.min.js` be split into smaller, more focused modules?**
  _Cohesion score 0.025974025974025976 - nodes in this community are weakly interconnected._
- **Should `EffekseerContext` be split into smaller, more focused modules?**
  _Cohesion score 0.044444444444444446 - nodes in this community are weakly interconnected._
# Graph Report - astra-league  (2027-01-01)

## Corpus Check
- 229 files · ~3,198,642 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 1063 file(s) not represented in the graph (top: .bin 371, .gltf 371, .glb 221)
- WARNING: 1063 of 4291 files seen (25%) have no supported extractor and are missing from this graph entirely. It may look complete while representing only part of the codebase.

## Summary
- 1899 nodes · 3342 edges · 127 communities (96 shown, 31 thin omitted)
- Extraction: 93% EXTRACTED · 7% INFERRED · 0% AMBIGUOUS · INFERRED: 230 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ea116e4d`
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
- banda.js
- _onChangeCallback
- copy
- updateWorldMatrix
- zg
- menu.js
- applyMatrix4
- getValueSize
- getDependency
- bg
- Gouache.js
- st
- constructor
- Sg
- viewer-src.js
- Cl
- hg
- paintedVFX
- ft
- em
- setHSL
- around.js
- _fromTexture
- pl
- ref_three
- motionBrushes
- ag
- Ze
- hm
- C0
- distanceToPoint
- Gg
- toJSON
- at
- Ih
- updateProjectionMatrix
- Is
- ls
- tm
- on
- lm
- vf
- interpolate_
- loadImageSource
- ng
- load
- om
- sm
- tg
- Nh
- mm
- translateOnAxis
- init
- copyLinearToSRGB
- CreateFromMorphTargetSequence
- getObjectByProperty
- heroes.js
- _addNodeRef
- compose
- y
- cross
- decompose
- distanceTo
- rs
- getNormalMatrix
- setFromCoplanarPoints
- setFromCylindrical
- setFromSpherical
- toNonIndexed
- uh
- updateMatrices

## God Nodes (most connected - your core abstractions)
1. `constructor()` - 60 edges
2. `zg()` - 32 edges
3. `bg()` - 31 edges
4. `st()` - 30 edges
5. `EffekseerContext` - 23 edges
6. `tick()` - 23 edges
7. `makePaintFx()` - 23 edges
8. `Sg()` - 21 edges
9. `displayPage()` - 19 edges
10. `EffekseerHandle` - 18 edges

## Surprising Connections (you probably didn't know these)
- `pair()` --indirect_call--> `j()`  [INFERRED]
  paintfx.js → menu/viewer.js
- `tick()` --indirect_call--> `F()`  [INFERRED]
  paintfx.js → menu/viewer.js
- `setup()` --indirect_call--> `M()`  [INFERRED]
  hotel/fight.js → menu/viewer.js
- `run()` --calls--> `step()`  [EXTRACTED]
  tiroteo/test.mjs → tiroteo/move.js
- `shores()` --calls--> `shoreMap()`  [EXTRACTED]
  sewer/kit.js → toonwater.js

## Import Cycles
- None detected.

## Communities (127 total, 31 thin omitted)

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
Cohesion: 0.10
Nodes (31): sees(), findWall(), free(), hits(), M, push(), slideAxis(), step() (+23 more)

### Community 21 - "models.js"
Cohesion: 0.24
Nodes (16): faces(), FIT, fit(), gltf, loadClips(), loadDrone(), loadGun(), loadRobot() (+8 more)

### Community 22 - "tick"
Cohesion: 0.31
Nodes (17): aim(), burst(), centre(), damage(), dust(), explode(), fire(), gun() (+9 more)

### Community 23 - "WATER"
Cohesion: 0.15
Nodes (6): HIGH, WALK, WATER, POOL, XS, ZS

### Community 24 - "tick"
Cohesion: 0.18
Nodes (21): choose(), clamp(), ease(), effects(), eyes(), face(), foe(), frame() (+13 more)

### Community 25 - "tiroteo/models.js"
Cohesion: 0.26
Nodes (14): faces(), FIT, fit(), gltf, LIB, loadClips(), loadGun(), loadRobot() (+6 more)

### Community 26 - "sewer-check.mjs"
Cohesion: 0.13
Nodes (17): archKit(), boxes, bx(), c, cost, count, fail(), nan() (+9 more)

### Community 27 - "sewer/kit.js"
Cohesion: 0.15
Nodes (13): C, DIR, SHEETS, shores(), WMAT, r, T, BODIES (+5 more)

### Community 28 - "gouache.js"
Cohesion: 0.16
Nodes (14): box(), brushes(), comp(), fitPaint(), gouache(), makeRibbons(), PAINT_DEF, raise() (+6 more)

### Community 29 - "makePaintFx"
Cohesion: 0.12
Nodes (18): bandGeo(), clamp(), crossGeo(), makePaintFx(), arc(), chips(), flush(), lobes() (+10 more)

### Community 30 - "fights"
Cohesion: 0.18
Nodes (21): clamp(), clearFoes(), dropPoint(), face(), fights(), foe(), hurt(), leap() (+13 more)

### Community 31 - "hotel/zoneC.js"
Cohesion: 0.20
Nodes (9): PIT, WALLS, build(), HALL, OUT, PAPER, sign(), SKIN (+1 more)

### Community 32 - "hotel-check.mjs"
Cohesion: 0.12
Nodes (17): archKit(), boxes, bx(), c, cost, count, fail(), nan() (+9 more)

### Community 33 - "paintfx-check.mjs"
Cohesion: 0.11
Nodes (12): cam, copy, files, fx, html, names, P, scene (+4 more)

### Community 35 - "fire"
Cohesion: 0.34
Nodes (14): aim(), bolt(), burst(), chest(), damage(), fire(), inFront(), look() (+6 more)

### Community 36 - "hotel/index.js"
Cohesion: 0.14
Nodes (16): props(), setup(), garrison(), rig(), MARKS, BOUNCE, buildHotel(), HELD (+8 more)

### Community 37 - "fight.js"
Cohesion: 0.19
Nodes (10): N, d, fights(), PICKUPS, runFights(), F1, F2, POOL (+2 more)

### Community 38 - "guide.js"
Cohesion: 0.27
Nodes (12): blocked(), chalk(), goals(), graph(), guide(), LINKS, marks(), NODES (+4 more)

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
Cohesion: 0.14
Nodes (11): C, CARRY, DIR, makeKit(), mats(), PLANT, SHADE, buildSewer() (+3 more)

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
Cohesion: 0.25
Nodes (6): flood(), IDS, only, S, SEWER, uBody

### Community 52 - "sewer/zoneC.js"
Cohesion: 0.25
Nodes (5): build(), flow(), PUMPS, run, units

### Community 53 - "sewer/zoneF.js"
Cohesion: 0.40
Nodes (4): build(), MOUTH, RING, roofY()

### Community 55 - "ease"
Cohesion: 0.67
Nodes (3): ease(), effects(), steer()

### Community 56 - "banda.js"
Cohesion: 0.08
Nodes (50): applySettings(), art(), backTo(), board, btn(), chooseMap(), chooseMission(), closeRoom() (+42 more)

### Community 57 - "_onChangeCallback"
Cohesion: 0.06
Nodes (35): angleTo(), bt(), clampLength(), conjugate(), divideScalar(), dot(), fromArray(), fromBufferAttribute() (+27 more)

### Community 58 - "copy"
Cohesion: 0.08
Nodes (32): addGroup(), ch(), computeTangents(), computeVertexNormals(), copy(), df(), expandByObject(), expandByPoint() (+24 more)

### Community 59 - "updateWorldMatrix"
Cohesion: 0.07
Nodes (32): add(), attach(), bind(), clear(), connect(), disconnect(), dispatchEvent(), dispose() (+24 more)

### Community 60 - "zg"
Cohesion: 0.18
Nodes (30): za(), zg(), A(), ae(), be(), Ce(), d(), De() (+22 more)

### Community 61 - "menu.js"
Cohesion: 0.10
Nodes (22): actions, animate(), apply(), artToggle, choose(), direction(), drawHero(), emit() (+14 more)

### Community 62 - "applyMatrix4"
Cohesion: 0.08
Nodes (31): applyAxisAngle(), applyBoneTransform(), applyEuler(), applyMatrix4(), applyQuaternion(), boneTransform(), center(), computeBoundingBox() (+23 more)

### Community 63 - "getValueSize"
Cohesion: 0.08
Nodes (26): bh(), containsPoint(), _createAnimationTracks(), _createCubicSplineTrackInterpolant(), f0(), _getArrayFromAccessor(), getBarycoord(), getInterpolation() (+18 more)

### Community 64 - "getDependency"
Cohesion: 0.11
Nodes (26): assignTexture(), createNodeAttachment(), createUniqueName(), getDependency(), _h(), hi(), _invokeAll(), _invokeOne() (+18 more)

### Community 65 - "bg"
Cohesion: 0.12
Nodes (11): bg(), a(), be(), De(), Le(), r(), Tt(), U() (+3 more)

### Community 66 - "Gouache.js"
Cohesion: 0.13
Nodes (16): addEdgeStrokes(), architecture(), architectureDefaults, brushes(), characterGLSL, defaults, edgeDefaults, gouache() (+8 more)

### Community 67 - "st"
Cohesion: 0.10
Nodes (11): he(), Ie(), K(), v(), r(), st(), Dg(), im() (+3 more)

### Community 68 - "constructor"
Cohesion: 0.11
Nodes (9): a0(), constructor(), rn(), register(), resetDuration(), setInterpolation(), setMatrixAt(), setValues() (+1 more)

### Community 69 - "Sg"
Cohesion: 0.12
Nodes (16): Al(), bl(), cg(), El(), _g(), lg(), mg(), Pi() (+8 more)

### Community 70 - "viewer-src.js"
Cohesion: 0.22
Nodes (16): updateLamps(), aim(), cam, dispose(), draw(), lamps, load(), reduce() (+8 more)

### Community 71 - "Cl"
Cohesion: 0.15
Nodes (12): Cl(), a(), c(), o(), fg(), A(), P(), x() (+4 more)

### Community 72 - "hg"
Cohesion: 0.24
Nodes (17): hg(), a(), c(), f(), g(), h(), i(), l() (+9 more)

### Community 73 - "paintedVFX"
Cohesion: 0.24
Nodes (13): paintedVFX(), arc(), flare(), lettering(), pair(), pathAt(), pose(), seek() (+5 more)

### Community 74 - "ft"
Cohesion: 0.24
Nodes (15): bm(), cm(), eg(), ft(), Jm(), _m(), pm(), qm() (+7 more)

### Community 75 - "em"
Cohesion: 0.26
Nodes (15): em(), A(), d(), E(), g(), H(), m(), ne() (+7 more)

### Community 76 - "setHSL"
Cohesion: 0.17
Nodes (14): getHSL(), ku(), lerpHSL(), offsetHSL(), set(), setColorName(), setHex(), setHSL() (+6 more)

### Community 77 - "around.js"
Cohesion: 0.27
Nodes (12): away(), buildAround(), bumps(), CA, height(), lerp(), LEV, level() (+4 more)

### Community 78 - "_fromTexture"
Cohesion: 0.23
Nodes (13): _allocateTargets(), _applyPMREM(), _blur(), _cleanup(), dl(), er(), fromCubemap(), fromEquirectangular() (+5 more)

### Community 79 - "pl"
Cohesion: 0.18
Nodes (8): am(), compileCubemapShader(), compileEquirectangularShader(), _compileMaterial(), ml(), pl(), _textureToCubeUV(), yo()

### Community 80 - "ref_three"
Cohesion: 0.18
Nodes (4): HALO_GLSL, make(), PaintBloomPass, PrintPass

### Community 81 - "motionBrushes"
Cohesion: 0.24
Nodes (10): motionBrushes(), capture(), locate(), orientation(), pair(), past(), render(), syncPose() (+2 more)

### Community 82 - "ag"
Cohesion: 0.22
Nodes (6): ag(), d(), P(), S(), x(), og()

### Community 83 - "Ze"
Cohesion: 0.22
Nodes (11): applyMatrix3(), applyNormalMatrix(), setComponent(), setW(), setX(), setXY(), setXYZ(), setXYZW() (+3 more)

### Community 84 - "hm"
Cohesion: 0.18
Nodes (7): dm(), fm(), hm(), km(), c(), qi(), zm()

### Community 85 - "C0"
Cohesion: 0.27
Nodes (10): C0(), E0(), Eh(), ic(), Kr(), Lh(), nc(), R0() (+2 more)

### Community 86 - "distanceToPoint"
Cohesion: 0.22
Nodes (10): clampPoint(), distanceSqToPoint(), distanceToPoint(), distanceToSphere(), intersectLine(), intersectsLine(), intersectsObject(), intersectsSphere() (+2 more)

### Community 87 - "Gg"
Cohesion: 0.33
Nodes (8): Gg(), f(), g(), h(), l(), m(), p(), u()

### Community 88 - "toJSON"
Cohesion: 0.22
Nodes (6): ar(), ca(), clone(), Qt(), toArray(), toJSON()

### Community 89 - "at"
Cohesion: 0.25
Nodes (8): at(), distanceToPlane(), intersectBox(), intersectPlane(), intersectsBox(), intersectSphere(), intersectTriangle(), recast()

### Community 90 - "Ih"
Cohesion: 0.36
Nodes (8): Ih(), L(), Ls(), ne(), rc(), sc(), Z(), dr()

### Community 91 - "updateProjectionMatrix"
Cohesion: 0.29
Nodes (7): clearViewOffset(), getFilmHeight(), getFilmWidth(), getFocalLength(), setFocalLength(), setViewOffset(), updateProjectionMatrix()

### Community 92 - "Is"
Cohesion: 0.29
Nodes (7): Is(), Ke(), oc(), se(), Uh(), ve(), x()

### Community 93 - "ls"
Cohesion: 0.29
Nodes (7): convertSRGBToLinear(), copySRGBToLinear(), getDataURL(), Ii(), ls(), sRGBToLinear(), $u()

### Community 94 - "tm"
Cohesion: 0.29
Nodes (3): f(), tm(), l()

### Community 95 - "on"
Cohesion: 0.33
Nodes (6): getComponent(), getW(), getX(), getY(), getZ(), on()

### Community 96 - "lm"
Cohesion: 0.47
Nodes (5): lm(), a(), h(), l(), o()

### Community 97 - "vf"
Cohesion: 0.47
Nodes (4): vf(), c(), i(), r()

### Community 98 - "interpolate_"
Cohesion: 0.50
Nodes (5): copySampleValue_(), evaluate(), getSettings_(), interpolate_(), intervalChanged_()

### Community 99 - "loadImageSource"
Cohesion: 0.40
Nodes (5): d0(), detectSupport(), loadImageSource(), loadTexture(), loadTextureImage()

### Community 100 - "ng"
Cohesion: 0.40
Nodes (4): Ig(), ng(), c(), Pg()

### Community 101 - "load"
Cohesion: 0.60
Nodes (5): load(), c(), h(), l(), S()

### Community 102 - "om"
Cohesion: 0.60
Nodes (4): om(), i(), n(), r()

### Community 103 - "sm"
Cohesion: 0.60
Nodes (4): sm(), i(), n(), t()

### Community 105 - "Nh"
Cohesion: 0.50
Nodes (4): ac(), Dh(), Nh(), X()

### Community 106 - "mm"
Cohesion: 0.67
Nodes (3): mm(), o(), r()

### Community 107 - "translateOnAxis"
Cohesion: 0.50
Nodes (4): translateOnAxis(), translateX(), translateY(), translateZ()

### Community 108 - "init"
Cohesion: 0.67
Nodes (3): calculateInverses(), fromJSON(), init()

### Community 109 - "copyLinearToSRGB"
Cohesion: 0.67
Nodes (3): convertLinearToSRGB(), copyLinearToSRGB(), oa()

### Community 110 - "CreateFromMorphTargetSequence"
Cohesion: 0.67
Nodes (3): CreateClipsFromMorphTargetSequences(), CreateFromMorphTargetSequence(), ql()

### Community 111 - "getObjectByProperty"
Cohesion: 0.67
Nodes (3): getObjectById(), getObjectByName(), getObjectByProperty()

## Knowledge Gaps
- **31 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `paintedVFX()` connect `paintedVFX` to `Gouache.js`?**
  _High betweenness centrality (0.152) - this node is a cross-community bridge._
- **Are the 12 inferred relationships involving `constructor()` (e.g. with `a()` and `dt()`) actually correct?**
  _`constructor()` has 12 INFERRED edges - model-reasoned connections that need verification._
- **Should `bvh2anim.py` be split into smaller, more focused modules?**
  _Cohesion score 0.09716599190283401 - nodes in this community are weakly interconnected._
- **Why does `center()` connect `applyMatrix4` to `paintedVFX`, `viewer.js`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
- **Are the 20 inferred relationships involving `bg()` (e.g. with `Ae()` and `_e()`) actually correct?**
  _`bg()` has 20 INFERRED edges - model-reasoned connections that need verification._
- **Should `glb-merge.js` be split into smaller, more focused modules?**
  _Cohesion score 0.04717853839037928 - nodes in this community are weakly interconnected._
- **Why does `pose()` connect `paintedVFX` to `applyMatrix4`?**
  _High betweenness centrality (0.145) - this node is a cross-community bridge._
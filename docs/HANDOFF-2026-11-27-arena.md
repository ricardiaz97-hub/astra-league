# Handoff — 2026-11-27 — SUNBURNT arena

Read `docs/HANDOFF-2026-11-26-arena.md` too: it has the full system map and every change from 26–27 Nov. This file is the starting point for the next session.

## Run
- Server: `.claude/launch.json` config `astra` (`python -m http.server 8000` from the repo root). Game: http://localhost:8000/arena/
- Syntax check (from `arena/`): `sed -n '/<script type="module">/,/<\/script>/p' index.html | sed '1d;$d' > m.mjs`, then `node --check m.mjs`.
- `node --check` does not catch everything:
  - A `//` comment placed mid-line silently eats the rest of the line. That happened once with `SKIN_FILES`. Put comments on their own line.
  - New GLSL can't be checked this way. Compile it in headless Chrome (`--use-angle=swiftshader`).
- The user tests in game. Ask before using the browser pane; the auto-mode classifier blocked `preview_start` once.
- Nothing is committed. Branch `codex/market-map-level`; `arena/` is untracked.

## Update (later on 27 Nov)
- Task 1 done: `katana_connie` now has the flip flag. The user still has to check it in game.
- Task 2: the setMode cancel was reverted; the real fix is `syncWeapons` (see the end of this list).
- Connie: katana grip at 22% from the handle end (`WEAPON_DEFS` 4th arg `gripF`, `fitWeapon`).
- Fiorella: own skin `models/fiorella.glb` (from `chars/`, 1.72 m). Bow aim: the chest turns until the shoulder→left-hand vector points along `P.rot`.
- Fixed a mid-line `//` in `playerAtkAnim` that swallowed the dual-combo `return`.
- Motifect clips: 24 FBX in `arena/anim/motifect/` (`MOTI_FILES`, prefix `MO_`). `retarget` maps Motifect bone names via `MOTI2MIX`. Facing verified (+Z). `arenaDebug.speeds(clip[, pos])` samples hand/foot speed.
- `HERO_SEG`: per-hero strike slices. Andrés uses the staff clips, plus `twoHand` IK (left hand 0.45 m up the shaft, staff `gripF` 0.3). Milena uses the taekwondo clips.
- Milena added (Support, assault rifle `riffle_variant`, 1.60 m, look `fists`).
- Milena's clones (`clones`, `makeClone`, `updateClones`) are ghost copies of her skin (`SkeletonUtils.clone`) that copy every node's transform each frame.
  - E: 2 clones for 5 s. `clonesShoot` fires from each clone's muzzle at her hit point; `clonesMelee` re-hits whatever her strike hit, and the clones move in on it. Both deal 35% damage. HP 60.
  - X: each clone dashes at 18 m/s to its own nearest enemy and explodes (`aoe` 4 m, 100 damage), or heals Milena for 100 when no enemy is within 25 m.
  - Shortcut: enemies don't target clones; only stray projectiles hurt them (`hitClone`).
- Melee-with-gun bug FIXED (real cause). `blocking = keys.KeyF && …` gave `undefined` until F was first pressed, so `meleePivot.visible` became `undefined`. three.js only skips objects whose `visible === false`, so `undefined` still renders, while the gun got `!undefined === true`. Fix: `!!keys.KeyF`. Visibility also moved into `syncWeapons()`, which runs every frame. When checking visibility, use `=== false`, not truthiness.
- Dev server is now `tools/serve.py` (`Cache-Control: no-store`).
- Roster +4 (16 heroes). Each new hero's E and X was checked headless against the roster numbers.
  - Mauricio: `models/mau.glb`, decoded from the old `chars/mau.json`, 1.75 m. Shotgun with 8 pellets (new `pellets` stat). Holds `rocket_launcher_mau` until a shotgun model exists; melee `melee_mau`.
    - E Zona de Slap: 5 m zone for 5 s, 50% slow (`e.slowT`) and 20/s.
    - X Sub Terremoto: 3 × 40 in 10 m; the last pulse stuns 1.5 s.
  - Rebe: `models/rebe.glb`, 1.65 m. Shotgun, 7 pellets, placeholder gun. Tech Fists.
    - E Vení Pues: tether pull 20 + punch 55, 0.6 s stun.
    - X ¡SILENCIO!: 0.4 s warning, then 50 in 10 m, 0.8 s stun, cancels enemy windups.
  - Tamara: borrows the girl model (Tamara.glb has NO rig). Dual `hand_gun` and dual `dagger`.
    - E Bendiciones: homing shot 45, plus a 4 s mark visible through walls.
    - X Con Todo Respeto: `strikeSeq` 60 × 3 + 90.
  - Stef: borrows the girl model (Stef.glb has NO rig). Healing Beam is a plain damage hitscan for now (no allies to heal).
    - E Corazoncito: self-heal 75 + 15/s for 2 s.
    - X: 3 drones (`stefDrones`, 50 HP each, hit by stray shots), 30 HP/s each to Stef for 6 s.
  - Connie's X is now the shared `strikeSeq(o)`.
  - Fixed another mid-line `//` in Ismael's X that was hiding its `bfxRing`.
- Task 3 closed: the user's complaint was Connie's muffled shot, and that's intentional (suppressed SMG, `quiet: true`). No gun-sound changes needed.

## Tomorrow's three tasks (the user's words: "Connie's reverse katana, holding the melee weapons while switching to ranged, and the gun sounds")

### 1. Connie's katana is held backwards
- Model: `arena/models/weapons/katana_connie.glb` (`WEAPON_DEFS.katana_connie = ['melee', 1.0]`).
- Fix: add the flip flag, `katana_connie: ['melee', 1.0, true]`. It's the same thinner-end auto-fit bug already fixed for `drumstick` and `dagger` (`fitWeapon(scene, role, len, flip)`).
- Ask the user to check it in game afterwards.

### 2. The melee weapon stays in hand after switching to the gun (seen on Tefa; it's the original open bug from 26 Nov)
- Visibility is set in `updatePlayer`: `meleePivot.visible = showMelee && …; meleeL.visible = meleePivot.visible; gunPivot.visible = gunL.visible = !showMelee`.
- Weapon models are only ever added to `meleePivot`, `meleeL`, `gunPivot`, `gunL` and the gauntlet holders. The sniper GLB is a single mesh, so the dagger isn't part of it.
- On paper the melee and the gun can't both show, but the user's screenshot shows exactly that.
- Debug tools already in place:
  - `window.arenaDebug` exposes `setHero`, `setMode`, `closeMenu`, `HEROES`, `P`, `scene`, `weapons{meleePivot, meleeL, gunPivot, gunL, fistR, fistL}`, and getters `mode`/`mel`/`pt`/`menuOn`/`hitstop`.
  - `step(n)` runs n frames without rendering. The loop was split into `loop()` → `frame(dt, draw)` for this.
- Headless Chrome doesn't tick `requestAnimationFrame`, so drive tests with `arenaDebug.step()`.
- The last headless run, stepping frames, was stopped before it reported: the user paused.
- Next step:
  1. Load Tefa (`setHero(index of 'tefa')`, `closeMenu()`).
  2. `setMode('melee')`, `step`, then `setMode('gun')`, `step`.
  3. Walk `scene` for visible meshes under a `userData.model` melee clone and print which holder chain they hang from.
- Suspects:
  - The holders being re-parented between the mannequin (`A.mh`/`A.mlh`) and the skin (`S.mh`/`S.mlh`).
  - A stale clone left in a holder the visibility line doesn't touch.
  - An early return in `updatePlayer` (`dt === 0`, `P.seq`).

### 3. Gun sounds
- All synth beeps were replaced by samples on 27 Nov (`arena/snd`, `SND_NAMES`, `play()`, the `sfx` table).
- Guns use the project's own recordings:
  - `shot_rifle.ogg` ← `sounds/rs_rifle.ogg`
  - `shot_heavy.ogg` ← `rs_heavy.ogg` (snipe)
  - `boom.ogg` ← `rs_boom.ogg`
  - `shot_quiet.wav` ← 400 Sounds Pack `shot_muffled` (quiet heroes and enemy shots)
- The user flagged the gun sounds as still to fix but didn't say what's wrong. **Ask first**: one sound for every gun, too weak, wrong feel, too repetitive, or something else?
- Available sources:
  - The 400 Sounds Pack has no gunshots.
  - Shooter Warfare (Free_Shooter_Warfare_Combat_Essentials_200.zip) has only handling: magazines, bolts, dry fire, trigger reset.
  - The repo has `sounds/blaster.ogg` and `blaster_repeater.ogg`, plus `rs_pump`/`rs_rico`/`rs_snap`, unused so far.
  - A per-weapon map (rifle, SMG, sniper, shotgun, pistols, energy guns) probably needs a real gunshot pack from the user.
- Packs are in `C:\Users\Asus\Music\GUIAS ELEVEN LABS\GUIAS FEMENINO ESPAÑOL\`.
- Rule: polished samples only. Nothing from Retro or 8-bit folders, no `tone()`/`noise()` sfx.

## State at end of day
- **Heroes (11):** Cmdte. Ricardo, Gral. Ismael, Cap. Andrés, Mario, Jenny, Tefa, Connie, Kelly, Fiorella, Sara, Wilber.
  - Ranks are abbreviated. Ismael is General (Ricardo takes orders from him).
  - Own models: Ricardo (+ berserk), Ismael, Andrés, Mario, Jenny, Connie, Kelly, Sara.
  - Tefa is the original girl model.
  - Fiorella and Wilber still borrow the girl model.
- **Heights** (`SKIN_FILES`, metres):
  - Ricardo, Ismael, Andrés 1.83; Ricardo berserk 2.10.
  - Mario 1.70.
  - Kelly, Connie, Jenny 1.60.
  - Sara 1.55.
  - Tefa 1.40.
  - Girl placeholder 1.72.
- **Enemies:** Brawler and Ranger (gunner) use Tripo skins (`ENEMY_SKIN`, `loadEnemySkins`, `buildSkin(root, h, A)`, `driveSkin(e)`). The Duelist and dummies are still the mannequin.
- **Combat added today:**
  - Sprint attack (`MOVES.S`).
  - Wall splat (`wallSplat`, `collide()` sets `ent.wallHit`).
  - Combos stay in place: the lunge reaches 3 m after the opener, `meleeKnock` 1.2, juggled enemies held in the air.
- **Powers with the user's black-and-white sprite sheets** (`SHEET_DEF`, palettes in `SHEET_PAL`):
  - Ismael:
    - `isma_armor` on E cast.
    - `armorAura` loops `isma_armor_team`/`team2` while armoured.
    - `isma_charge` on X's final strike.
  - Andrés:
    - `andres_charge` on E cast.
    - `capiAura` loops `andres_rany1`/`rany2` during E.
    - `andres_barrera` + the dome for X Capi Barrera (`barriers`, `inBarrier`, `barrierPush`). Grenades aren't blocked yet.
- **Kelly:** E auto-picks the protocol (confirmed by the user). She has a placeholder gun and the sci-fi sword, no SMG or katana models, and no menu art.
- **Tefa:** procedural float (`floatBody`, `floatPose`: Scarlet Witch hover, Iron Man lean at speed). Her strikes are upper-body only. The bone rotation signs aren't confirmed in game yet.
- **Fiorella:** real bow clips (`anim/bow/bow.glb`).
- **Ismael and Tefa:** dual-weapon combo (`anim/dual_combo.glb`, `DUAL_SEG`).
- **Grips:** `drumstick` and `dagger` use `flip`.

## Standing rules from the user
- Don't assume and keep going: ask when a mapping or design choice isn't stated. Fix clearly reported problems directly.
- Arena FX use only black-and-white sprite sheets, tinted by palette. Never coloured sheets.
- Sounds must be polished samples, never retro.
- The user tests in game; don't spend tokens testing in the browser.

## Texture test (27 Nov, late)
- The user's two concrete sets (from `Downloads/TEXTURES`) are in `arena/textures/test/` as `painted_*` and `broken_*`, 1024 px JPG: `albedo` (the brown originals), `gray` (the greyscale version in use), `normal`, `height`, `rough`.
- `paintMat` gained these options:
  - `dispMap`/`dispScale`: the height map becomes displacement, centred with `displacementBias`.
  - `roughMap`: defines `PAINT_ROUGH`; `paintRoughK` scales the shader's highlight `r` per pixel; the cache key becomes `paint2r`.
- Test pieces: `texTest` group near spawn, visual only, no collision. Two 4 m walls (256² segments) at z=-1 and a 5 m floor patch.
  - Tab → Texture test: `texTest`, `texNormal`, `texDisp` (default 0.08 m), `texRough`.
- The user liked the textures but not the brown. The albedo is now greyscale (black level lifted to 95), tinted by the material colour (`0xd2d7de` / `0xc4cad2`), and the palette light does the rest. Same rule as the black-and-white FX sheets.
- Concrete is now on every block and the floor (`concMat`, `boxUV`, `CONC_TILE` 3 m, `textures/concrete/`). Blocks taller than 2.4 m use `broken`, the rest and the floor use `painted`. The test pieces were removed; Tab → Concrete keeps `texNormal`/`texRough`.

## Combat text + sprint launch (27 Nov, late)
- Big `popText` removed for combat: PARRY!, RIPOSTE!, DEFLECT!, PERFECT DODGE, GUARD BREAK, BREAK!, CLASH!, DOWN!, OVERPOWER(ED), SPLAT!, and combo move names.
  - Kept: power/ult names (the user will design an ult presentation later), STRUGGLE! (it's the mash prompt), and loading/target messages.
- Sprint attack (`MOVES.S.sprintLaunch`) now goes through `sprintLaunch(e, dir, dmg, mv)`.
  - On contact: `e.flash` 0.3 (white), the enemy freezes, `hitstop` 0.16, no damage yet.
  - First frame after the pause (a task on player time): the damage lands with knock 30 + launch 9, and the user's sheets play: `ss_burst` and `ss_gust` rolled along the launch direction via `screenRoll`, `ss_smoke`/`ss_smoke2` at the feet, and `ss_lines` following the enemy for 0.6 s.
  - The sheets are in `fx/sprites/ss_*.webp`; new `SHEET_LAY` layouts are 6 (8×3), 7 (4×4 wide) and 8 (6×3).
- `arenaDebug` also exposes `meleeHit`, `MOVES` and `hitstop2`.
- Cyan dash removed: `ghost()` with no colour now plays `ss_lines`, rolled along `P.vel` and following the player. This covers the dash, combo rush, dive slam, wall jumps, ledge hops and double jump. Trails spawn every 0.12 s (was a capsule every 0.03 s). Coloured `ghost(col)` calls (Tefa, Connie) still leave capsule afterimages.

## Vidrio Solar UI (27 Nov, late)
- The user chose UI first, then the story level.
  - Level doc: `Downloads/Mapa Mercado de Olocuilta — Documento de diseño de nivel.pdf`.
  - Story decisions: you play 1 hero and the other 2 are AI; 16 civilians; the mission fails on the 5th death.
- The ASTRA CSS was replaced by Vidrio Solar (artifact https://claude.ai/artifact/GefdyotYt4on8XDVri8acm).
  - Fonts: `arena/fonts/` (HuntersKPop.ttf, Alabasta.otf) plus Chakra Petch and Quicksand from Google Fonts.
  - Menu ids/classes are unchanged (`a-*`, `mArt`, `mGrid`…), only restyled. The text logo replaces `logo.png`.
  - Menu, HUD, help and prompts are in Spanish (`CLS_ES` maps class names).
- HUD:
  - `hudSegs()` draws 10 HP segments (orange under 30%) and a cyan shield row from `P.shield`.
  - E is a holo diamond with the power name next to it (`#abName`).
  - X is the ult ring (`#ultC`/`#ultT`, gold pulse + LISTA when ready); the old `#abX` is gone.
  - Ammo is in Hunters; the crosshair centre is an orange diamond.
- Not built yet from Vidrio Solar: hero-select tabs (ARMAS/PODERES/HISTORIA/ASPECTO), killfeed, objective brush / toast, dialogue box, unlock reveal, lite-mode toggle. The objective, toast and dialogue pieces belong with the story level.
- Story HUD API `story` (also `arenaDebug.story`), Vidrio Solar styled:
  - `objective(mission, text)`: the brush label, top left. It hides `#help` via `body.story`; pass no text to clear.
  - `toast(title, sub, secs)`: gold diamond, top right.
  - `civilians(alive, total)`: red alert flash when the number drops; pass `null` to hide.
  - `timer(secs, label)`: counts down on player time via `story.tick` in `frame()`. It turns `hot` under 60 s and `crit` under 30 s. `timer(null)` hides it.
  - `say(lines, { block, choices })`: returns a Promise with the choice index, or -1.
    - `block`: a cutscene. Click, Space or Enter advances (the first press completes the typing); 1–4 or a click picks a choice; the pointer lock is released for choices.
    - Without `block`: radio chatter that auto-advances 2.6 s after each line.
    - Portrait comes from `FACE` by hero, or `face:` in the line.
  - Tested headless (choice 2 → index 1). Headless throttles `setInterval`, so typing looks slow there.

## Level 1 grey box: Mercado de Olocuilta (27 Nov, late)
- Title → HISTORIA calls `startStory()`. `#story` in the URL auto-starts it, and a failed mission reloads with that hash.
  - It clears the arena blocks and enemies, forces Ricardo if the hero isn't Ricardo/Jenny/Andrés, and builds `buildOlocuilta()`.
  - Floor 420 m, `WORLD_R` 200, north = -z.
- Layout (all boxes via `bx`/`wallX`/`wallZ`, removable with `removeBox`):
  - Z0 plaza z 60..90; Z1 vestibule 48..60; Z2 nave -22..48 with 5 m balconies, east stair and north bridge; Comedores to the west (turquoise, pickups).
  - Z3 rotonda -42..-22 (square in grey box) with the office (group B, on the ground floor, not the 2nd floor as in the doc) and a magenta gate north. Z3b bodega to the east (the girl, high yellow shelf).
  - Z4 corridor -102..-42 with magenta side gates and the beam. Z5 collapse room -122..-102 (balcony falls → ramp, back exit blocked, east crack).
  - Z6 exterior x 13..56, z -122..-104: low route with 2 yellow pads + rubble (3 hits); high route over the roofs. Z7 car park x 40..90, z -170..-128.
- Flow:
  - Zone triggers (`zone`) and encounters (`encounter`, waves; next wave when the previous one is dead or after `after` seconds). E01–E07 enemy counts follow the doc.
  - Checkpoints via `SPAWN`; `hurtPlayer` respawns there.
- Civilians (16: A4, B3 + girl, C3 wounded, D5):
  - `STORY.open` unlocks the `SAFE` points; each group walks there once it is free.
  - Unstick side-step. Stray enemy shots hurt them (`civHit`); the 5th death = `storyFail`.
  - The girl follows after you find her. Group C: hold T for 3 s. The beam (3 melee hits via `storyMelee`) frees D and triggers the collapse + E06.
- Defence: 5:00 clock with HUD labels. Waves: gate; north fence climbers from 3:00; a big duelist at 1:00; 3 fronts at 0:30. Then the ship lands, 60 s of boarding (civilians at SAFE[9] board), "Sube a la nave" → MISIÓN COMPLETA with the boarded count.
- Headless walkthrough: every step fires and 16/16 board.
- NOT in this pass: AI allies (Jenny/Andrés), barricade HP, a stalker mob that targets civilians (still an open question for the user), night lighting and skyline fire, enemies climbing (climbers spawn on top of the fence), the end cutscene. No way back to the arena without reloading.
- Level 1 night + scale pass (the user's refs: Arcane undercity, a tall arcade market, a tarp-covered market alley).
  - The paint shader has 12 lamp pools (`uLampP`/`uLampC`/`uLampN`); `nightFrame()` feeds the nearest of `STORY.lamps`, transformed to view space, every frame. Point lights don't affect paintMat.
  - Night colours: moon key (0.13, 0.18, 0.28), teal shadow tint, fog 0x0f2321 at 18–150 m, starry sky with a moon.
  - Scale:
    - Nave walls 22 m with a 10 m gallery, two 10 m bridges and 5→10 stairs.
    - Rotonda 18 m; corridor walls 9 m with an upper walkway at 4.6 m (enemy perch).
    - Tall collidable buildings close the plaza sides, with a scaffold catwalk at 6 m (west) and a balcony at 8 m (east).
  - `dressOlocuilta()` (all InstancedMesh, no collision):
    - Facade canyon with warm/teal lit windows; far skyline plus east fire glow (`fog: false`).
    - Iron arches every 7 m up to 30 m and broken skylight panels.
    - Tarps over the stalls and the corridor; string lights (2 heights in the nave, the corridor, the plaza).
    - Lanterns (warm at stalls, blue tech, turquoise Comedores, magenta gates, red cross, white floods + cones); fruit/crates; fog wisps.
  - Enemies now use the heights: E01 gunners on the scaffold and balcony, E03 wave 2 on the 10 m gallery and bridges, E05 gunners on the corridor walkway.
- Environment packs in level 1 (URBAN, Cones & Barriers, all_fences, PSX Mega Pack II sample; the PSX licence allows games, commercial or not).
  - `tools/glb-merge.js` merged the 594 source GLBs (50 MB) into 11 category files in `arena/models/env/urban_<cat>.glb` (8 MB, images stored once), each with a `.json` of per-model bounding boxes. The standalone fences and cones packs duplicate URBAN's folders, so they weren't merged twice.
  - The PSX FBX + PNG files are in `arena/models/env/psx/`, loaded with FBXLoader and scaled to a real size (`PSX` table).
  - `put(cat, name, x, y, z, rotY, scale, solid)` → `buildEnv()` draws one InstancedMesh per (model, mesh) with paintMat (DoubleSide, so lamps and night apply). `solid` adds an AABB collider (movement + cover).
  - `planEnv()` places 125 distinct models:
    - 3-floor facades of building modules on the plaza buildings, the corridor, and the nave/rotonda walls.
    - The prebuilt flats and a hangar around the site.
    - Real jersey barriers (the old jersey boxes and the car-park fence walls are now hidden colliders via `hide()` / the `hid` param of `wallX`/`wallZ`).
    - Bollards, street and traffic lights, a bus stop, benches, graffiti, dumpsters, bins, bags and trash piles; pipes, valves and ducts on the walls.
    - Hoarding along the exterior route, broken wooden fences, Type 3 barriers on the route blocks, cones.
    - The elevated road (bridge segments + supports) over the exterior at 12 m.
    - Car park: asphalt road tiles and kerbs (solid, 0.2 m), chain-link fence + gate, bus shelter.
    - PSX: boxes and packages in the bodega, fish/bottles on the stalls, first-aid kits at the heal pickups, tyres and tools in the ruins, posters, a mask and a bat.
  - Headless walkthrough still 16/16.
- Streets and the walkable overpass (the user asked for curves, junctions and ramps too).
  - Road piece orientation (read top-down): straight runs along z; the T-junction branch points -x; the corner joins +z and +x; `road_1_slope` runs along x, high end at -x (8.8 m); `road_1_long_corner` sits at 8.8 m.
  - Plaza street: the south building moved to z 112..128 with its facade at 111.95. A T-junction at (0,104) opens onto the plaza; straights run at z 104; corners at x ±48 turn south into straights.
  - Overpass: deck at y 5.5 (top about 9 m) from x 0 to 64 at z -118, with a hidden walking slab at 8.6–9. `road_1_slope` from x 64 to 112 with 48 hidden 1 m steps; headless check: walking it raises the player from 0.8 m to 9 m. Supports are scaled 0.46.
  - Car-park access: straights at (32,-150) and (16,-150) to the west gate, a T-junction at (0,-150) on a north-south avenue at x 0 (z -134..-198), street lights and a traffic light. Enemy waves spawn on that road.
  - Buildings that sat on the new streets were moved.
  - The headless walkthrough was not rerun after this (the user prefers to test in game).

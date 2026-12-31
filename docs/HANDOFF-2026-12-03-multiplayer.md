# Handoff: 2026-12-03, multiplayer arena (temple hall)

**Not committed.** Everything below is in the working tree of `index.html` on branch `sunburnt`.

## What the user decided
- Connection: **online P2P and LAN**.
- Everything else: "haz lo que creas mejor" (do what you think best). They supply the map ideas as images.
- The map comes from 5 concept images, saved in `docs/multiplayer/templo-*.webp`. They show a church/warehouse hall with a stage, galleries, a truss tower, catwalks and a facade.

## How it works
- **Menus (redesigned, second pass the same day):**
  - Title: HISTORIA, ARENA, MULTIJUGADOR, HÉROES, CONTROLES. Paused: REANUDAR, HÉROES, CONTROLES, SALIR AL MENÚ (`#mQuit`, reloads). HISTORIA and MULTIJUGADOR hide once a game is live.
  - **ARENA** → `arena` screen: map chips, the hero line with CAMBIAR, then JUGAR (`startArena`). Every map in `MAPS` is listed.
  - **MULTIJUGADOR** → `mp` screen: hero line, map chips, mode chips, CREAR SALA (4-letter code), code field + UNIRSE. A client takes map, mode and team from the host (`cfg`).
  - HÉROES remembers the screen it came from (`menuFrom`): VOLVER and CONFIRMAR go back there. Enter = JUGAR on `arena`, UNIRSE on `mp`.
- **Maps** (`MAPS`): `campo` (the training ground) and `templo`. Each has spawn lists A/B (team halves), `hill`, `solo`, optional `dummies`. `loadMap` only goes campo → templo; changing map again needs a reload (shortcut).
- **Modes** (`MODES`): `dm` todos contra todos (15 kills), `tdm` por equipos (25 team kills), `koth` rey de la colina (60 points: the host ticks once a second, a team alone on the hill scores, contested scores nothing, sends `hill`). Teams: the host puts each newcomer on the smaller team; allies can't hurt each other (`mpAlly`) and wear a team-colour ring.
- **Network:** PeerJS 1.5.4 is imported from `esm.sh` the first time someone uses multiplayer, so the game still loads with no internet.
  - Peer id: `sunburnt-arena-<CODE>`.
  - The host is the hub. Clients connect only to the host, and the host relays every message to the others, stamping `from` with the real sender.
  - LAN uses the same path. The free PeerJS server only introduces the players, so each machine still needs internet to find the room.
- **Ownership:** each player owns its own body.
  - State goes out 20 times a second (`mpFrame`): position, rotation, base clip name and speed, hip, hp, and whether they are down.
  - One-shot animations of the player are sent from `once()`.
  - Hitscan tracers are sent from `fireHitscan`.
- **Remote players** are ghosts in `enemies[]` with `e.remote`, so every gun, melee move, power, AoE and projectile that hits enemies hits them too.
  - `updateEnemies` skips their AI and calls `mpGhostTick`, which interpolates them toward the reported state.
  - `enemyAnim` plays the clip they report.
  - Each ghost wears its hero's skin through `skinAlly`.
- **Hits:** `damageEnemy` on a ghost sends a `hit` to that player (`mpHit`). The victim applies it through `hurtPlayer` (`mpHurt`); i-frames from a dodge make it miss. At 0 hp the victim sends the kill (`mpDied` → `mpKill`) and respawns at a random point from `MP_SPAWNS`.
  - Shortcut: the shooter decides whether a hit landed, which is fine among friends.
- Up to 4 players (`MP_MAX`). After a win the next round starts 8 s later.
  - Scoreboard: `#mpBoard`, at the top centre.
  - Kill feed: `story.toast`.
- **Map:** `buildTemplo()`. A 40 × 62 m hall; facing the stage is yaw 0.
  - Galleries at 4.5 m and 8.5 m on both sides, with stairs.
  - Two catwalks at 8.5 m (z = ±9), joined by a walk through the truss tower in the centre.
  - The stage with red curtains to the north.
  - Rows of chairs, flight cases and planters for cover.
  - A corrugated roof with skylight gaps, a porch with invisible walls.
  - Railings have invisible 1.05 m colliders; the visible bars are instanced.
- **Lamps:** the end of `nightFrame()` is now `lampFrame()`. `renderFrame` calls it in multiplayer too, so the pendant lamps and sconces (`lamp()` → `STORY.lamps`) light the paint shader.
- **`drape()` and `drapeMat`** were moved out of `buildOlocuilta` to the top level, so the stage curtains can use them. `hemTex` is now a function.

## Tested in the browser pane (2–3 tabs, `arenaDebug.step` because background tabs pause)
- Second pass: menu flow (arena/mp/heroes back-and-forth, pause menu), solo arena on the temple, TDM with 3 players (team balance, no friendly fire, team kill counted on every tab), KOTH (host alone scored 4 → synced; both on hill = no points; client alone scored for AZUL; hill turns the owner's colour).
- Bug found and fixed in KOTH: `P.downT` is undefined until you're first knocked down, so `P.downT <= 0` was false; now `!(P.downT > 0)`.
- Room created, client joined, both see each other with the right hero.
- A 50 damage hit lowered the host's hp from 260 to 210.
- A 300 damage hit killed the host. The host respawned, the client scored 1, and the kill feed showed on both.
- The map renders.

**Not tested with real input or on two real machines:** feel, lag, powers in PvP, pointer lock (the pane refuses pointer lock), and behaviour behind strict routers (no TURN server, only STUN).

## Published (user asked, 3 Dec)
- **Live at https://ricardiaz97-hub.github.io/astra-league/**. Pages now serves the `gh-pages` branch; it used to serve `main`, the old game, and the user said to replace it.
- `gh-pages` is a commit with no history, holding only `index.html`, `anim`, `fx`, `models`, `snd`, `textures`, `fonts`, `luts` and `.nojekyll`: about 780 MB, no docs.
- To republish:
  1. Rebuild the tree with a temporary `GIT_INDEX_FILE`: `read-tree --empty`, `add` those paths, `write-tree`, `commit-tree`, `update-ref refs/heads/gh-pages`.
  2. `git push origin gh-pages`.
  3. Run `gh api -X POST repos/ricardiaz97-hub/astra-league/pages/builds`.
- **Build time:** about 25 minutes, because of the size.
- **Republished 3 Dec (second pass):** gh-pages commit 0cbd036 (maps, modes, menus).
- **Republished 3 Dec (third pass, user asked):** gh-pages commit 5678263 (temple polish, north stairs, balcony cover fix, AO slider). Only `index.html` changed; the Pages build was queued.
- **Republished 3 Dec (fourth pass, user asked):** gh-pages commit 476bc4c (child of eda0a8f). It adds the mobile CELULAR/PC picker and touch controls, the always-visible room code, stronger aim assist, the removed help bar and the removed AO. Only `index.html` changed. The Pages build was building when last checked; it was not checked live.
- **Republished 3 Dec (fifth pass, user asked):** gh-pages commit 967afe1. Milena (`textures/menu/duo-milena.webp`) replaces Connie in the title cast `.c3`. The build finished, and both the page and the image return 200.
- **Republished 3 Dec (sixth pass, user asked):** gh-pages commit d9b54b9. Phone UI pass: scale by height, one E, outlined buttons, the room card shown only in pause, short-screen menus. Only `index.html` changed.
- **Republished 3 Dec (seventh pass, user asked):** gh-pages commit 171c070 (child of d9b54b9). The optimization pass: phone quality tier, targeted NOX loading, dynamic resolution, and the multiplayer relay and room-cap fixes (see `HANDOFF-optimization.md`). Only `index.html` changed. The Pages build was building when last checked; it was not checked live.
- **Checked live:** it loads with no 404s and a room opened. The `sunburnt` branch itself is still not committed or pushed.

## Templo polish pass (3 Dec, later; not committed)
Audit (ranked worst first): white brush strokes from the training ground showing through the hall floor; the hall floor dark and flat with no sun pools; the roof reading as orange brick; the cream plaster's peel pattern stamped every 3 m on the 13 m walls; chairs as solid blocks; bare walls; flight cases as flat black boxes; some lamps (stage floor, tower top, stage truss) with no fixture; the gallery underside corridors dark.

What changed in `buildTemplo()` and around it:
- **Strokes:** `renderFrame` hides `groundStrokes` while `mapOn === 'templo'`.
- **Sun:** the sun follows the player at 3× `sunOff` on the temple only. At 1× it sat below the roof, so the roof fell behind the shadow camera and random floor areas lit up as if there were no roof.
- **Windows:** the side walls now have real openings (y 10 to 11.8 m, 9 per side, every 6 m) with navy bars (`kit`) and one hidden collider per side as the glass. The low sun lays light pools on the east gallery and the hall. The old painted `win()` panels inside are gone; the facade keeps them.
- **Floors:** the hall and both gallery slabs use the same red polished concrete (`0xd98b70` on the WarmGray_B grey copy). The hall has a 4 m grid of saw cuts (`joints`).
- **Walls:** `blk` gives CREAM surfaces over 4 m the calmer WarmGray_B concrete; columns keep the plaster. Grime drips sit under every other window, with cracks low on the walls and damp by the door.
- **Roof:** the corrugated sheet's grey copy, ribs running down the slope (`ribsAcross`, which swaps u/v because the pack's ribs run up the image).
- **Lights (101 lamps, all with fixtures):**
  - Sconces are cylinders throwing light up and down.
  - `pendant()` lamps: hall rows at x ±7 (now also z 24) plus x 0 at z ±18, and in the gallery corridors.
  - `ceilLamp()` panels: under each catwalk, and under the L1 and L2 slabs.
  - Spot cans on the tower top, the stage truss and the blue stage floor lights.
- **Props:**
  - Chairs are instanced seats with backs and legs (`seatsR`/`seatsG`); the pew colliders are unchanged and now hidden.
  - Flight cases have aluminium edges and handles.
  - Planters have soil and finer, denser leaves.
  - On the back walls: roller shutters (`shutterMat`), red-curtained doorways (ground floor and L1), conduit runs and breaker boxes.
  - Facade: grey pilasters, blue coping and a first-floor band.
- `decal()` moved to the top level (next to `drape`), so the temple can use the market's decal pack.
- **Gameplay:**
  - Team B's floor spawns moved from (±10, −12) to (±9, −20). They were 12 m from the hill against A's 22 m.
  - Two standing cases at (11, −1.5) and (−11, 1.5) give the side lanes cover near the hill (point-symmetric).
- `arenaDebug` now also exposes `camera` and `renderFrame` for free-camera screenshots.
- Checked in the pane: solo ARENA on templo, a 2-tab room (client spawned at a B point, a 50 dmg hit arrived), no console errors but pointer lock. CPU frame about 10 ms in the pane.

Open questions for the user:
- **Rim light on the floor:** the paint shader's rim light washes far floors whitish at grazing angles. Turning `T.rimAmt` to 0 removes the wash, but rim is global (characters too), so it was left alone.
- **Galleries favour team A:** both stairs up to the galleries are on the south (A) half. B has gallery spawns to make up for it. Adding stairs on the north half would change the layout, so ask first.
- **Window bars in the sun pools:** the bars blur out in the pools because of the global shadow-map softness (`sun.shadow.radius 6`).

## Templo second pass (3 Dec, user feedback; not committed)
- **North stairs (user asked):** hall to L1 stairs on both sides of the north (B) half, mirroring the south pair (from z −12 climbing to a landing at about −6.6; the L1 rail has a gap there). The L1 to L2 back-wall stairs exist at both ends now. L2 is shortened to z −14.5..14.5 so the north stair can arrive. Its north door moved to z −9, and the L1 conduit is −14..14. The crates at (±12.6, −12) went (the stairs took their spot); the L1 case moved to z −10.
- **Catwalk entrances:** no columns at z ±9 (they stood where the catwalks land).
- **Stage collision:** the curtain legs (front at z −24.6, back at −31.3) are solid now (hidden boxes from 1.2 to 10 m). Walked in the pane: the stage stairs lead up to 1.2 m, and the curtain stops you.
- **Balcony cover (bug, all maps):** `findCover`/`enterCover` used absolute heights. On a balcony, the rail counted as tall cover and `cover.c` had y = 0, so taking cover snapped you to ground level. Heights are relative to `P.pos.y` now, a box must rise from your floor (a slab overhead is no longer cover), and `cover.c` keeps your height. Checked: the L1 and L2 rails and the catwalk rails give crouch cover and keep you up there.
- **Flat lighting:**
  - The paint shader's lamp falloff is steep (k², then smoothstep), so the 10 m pendants (r 15) never reached the floor. Lamp reach is longer now: pendants r 26, catwalk panels 13, slab panels 9, sconces 8, tower 22, stage truss 14, gallery pendants 13–14.
  - New `GTAOPass` (three/addons, same three 0.160) after the RenderPass, on the temple only (`aoPass.enabled = mapOn === 'templo'`). Settings: radius 5, scale 5, thickness 6, 8 samples. It gives contact shade in corners, under the galleries, stairs and chairs.
  - The sun's shadow camera on the temple covers ±48 m (far 200), so no part of the 62 m hall falls outside the roof's shadow and lights up.
- `arenaDebug` now also exposes `aoPass`, `cover`, `enterCover`, `exitCover`.
- **AO strength slider:** `T.aoAmt` in the Tab panel under *Paint: grade*. It goes from 0 to 1 and defaults to 0.55 (the user found full strength too much). It sets `aoPass.blendIntensity`, and 0 turns the pass off.
- **Cost:** in the pane, the frame went from about 10 to about 15 ms with AO. If weak PCs suffer, lower `samples`, or tie `aoPass` to a quality setting.

## Known gaps / next
- **Not synced:** power visuals (E/X effects), melee trails, and the grenade and projectile meshes of the other player. Only their animation, tracers and damage arrive.
- **Not built:** bots in empty slots. Map change without reload.
- **Leave room:** SALIR AL MENÚ in the pause menu reloads the page.
- **Facade symbols:** the concept art shows a menorah and a star of David on the blue facade panels. They are plain on purpose: ask the user for images (memory `ask-for-images`).
- **Debug:** `arenaDebug.MP` and `arenaDebug.damageEnemy` were added for testing.
- **Second server config:** `.claude/launch.json` now has `astra-2` on port 8002, because another session held 8000.
- **Writing `index.html`:** writes to it failed again (Errno 22 and Permission denied). Write to the scratchpad, then retry `cp` in a loop.

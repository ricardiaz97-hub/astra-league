# Handoff: 2026-12-03, painterly shader, texture packs, drapes and tents, night sky, stall collision

The game is `index.html` at the repo root, served by `.claude/launch.json` config `astra` at http://localhost:8000/.

**Committed** as `4fe32c5` on branch `sunburnt`. It is not pushed.
- 8 big folders stay untracked on purpose, because the user chose to leave them: `Ricardo And Chats Story Mode/`, `chars/`, `props/`, `assets-lowpoly/`, `fx (1)/`, `mobs/`, `sounds/`, `outputs/`.
- Don't commit them or add them to `.gitignore`.

## NEXT SESSION FOCUS (from the user): a multiplayer arena
**We will work on a multiplayer arena.**
- Nothing is built for it yet.
- The existing arena mode is the starting point. In `window.arenaDebug` see `setMode`, `mode`, `HEROES`, `setHero` and `SPAWN`.
- **Ask the user before building anything:**
  - how many players
  - the modes (deathmatch, team, objective)
  - online or local/split-screen
  - the netcode approach (P2P WebRTC or an authoritative server, and where it is hosted)
  - which map: a new arena or the existing one
  - whether bots fill empty slots
- Keep the single `index.html` structure. Don't add a dependency without asking.

## Open decisions from this session (ask the user, don't decide alone)
1. **The old 3D far skyline hides the new painted skyline.** In `dressOlocuilta()`, after `const sky = []`, there are:
   - 90 dark boxes at r 230–290, 30–110 m tall, colour `0x0b1416`, using `skyMat`.
   - 26 additive `fire` planes: the burning city to the east.

   Hiding them in the browser showed the painted `Skyline_Night.webp` ring correctly. Options: remove them, shrink them, or keep the fires only. The user has not answered yet.
2. **Unused assets:** the sage canvas is now used. Still unused:
   - the `_h` height maps
   - trim-sheet strips 1–6 (only strip 7 is used, on the balcony beams)
   - the dusk backdrops in `textures/astra/backdrop/`

   Use whole packs (memory `use-whole-packs`), so ask the user where these go.
3. **Offered, not started:** a fake shader bevel on crates and stalls, and per-strip trim-sheet UVs on the stalls.

## Rules that still apply
- **Before big decisions, ask the user**, for example before removing anything useful. In their words: "dont take thos ebig decisions yourself let e knwo please".
- **Testing:** the user plays and reports. This session they allowed screenshots and tests in the browser pane.
  - **Browser test recipe:**
    1. `arenaDebug.closeMenu(); arenaDebug.startStory()`.
    2. Press **Enter** to skip each cutscene. The letterbox locks the camera.
    3. Move the player with `arenaDebug.P.pos.set(x, 0, z)` and turn the view with `arenaDebug.view(yaw)`.
  - **Close the pane tab when done.** A hidden pane keeps the game and its sound running.
- **Syntax check:** extract the longest `<script type="module">` block to `<scratchpad>/m.mjs`, then run `node --check`.
- **Editing `index.html`:** if a Python write fails (Errno 22 or Permission denied), write to the scratchpad and `cp` it over.
- **Comments:** no `//` comments in the middle of a line. End-of-line comments are fine.
- **Look:** the Arcane gap is the assets, not the shader (memory `look-gap-is-assets`). Don't propose more shader passes.
- Run `graphify update .` after code changes.

## What this session built

### Painterly shader (in `PAINT_GLSL` / `paintMat`)
- **Stroke facets:** `facetTex` is built from the 4 brush tips in `textures/brushes/`. It flattens normals per brush stroke. Sliders `facet` 0.7 and `facetJitter` 0.5.
- **Matte:** `specAmt` 0.2, `bloom` 0.04.
- **Rim:** a thin crisp rim, `rimAmt` 0.9. The user asked to keep it as part of the style.
- **Old saved slider values:** `OLD_T` migrates them.
- **Wind:** `paintMat({ wind })` adds a vertex sway that is stronger toward the bottom of the UVs. `PAINT.uTime` updates every frame.
- **Test room:** `?look` is a kitchen corner plus a gallery of all 20 pack-1 sets.

### Texture packs
- **Packs:** `ASTra_League_Texture_Pack` (20 sets) and `ASTra_League_Market_Expansion`. They are saved as 1024 JPGs in `textures/astra/<name>_a|_n|_h|_g.jpg`. `_g` is a grey copy for tinting.
- **Originals:** `C:/Users/Asus/Documents/Codex/2026-12-03/hey/outputs/`.
- **Loaders:** `astraMap(n, k, srgb)`, `astraMat(n, color, grey)`, and `concMat()` for the Concrete_WarmGray sets.
- **`storyBoxMat`** picks a set per box by its role: tent, roof, crate, wall, steps, tarp, corrugated roof, awning, beam, floor, counter.
  - Walls use `WALL_SETS`, picked by position.
  - **Rotonda exception (user, 3 Dec):** its walls come in pairs. End walls use `Plaster_Pale_Lime` and side walls use `Brick_Terracotta`, lintels included. This is near line 1078.
- **Floors in `buildOlocuilta`:**
  - `Road_Asphalt` outside
  - `Floor_Terrazzo` in the halls
  - `Concrete_WarmGray_B` in the bodega
  - `Ground_Packed_Dirt` in the dumpster yard
- **Decals:** `decal()` places posters, graffiti, grime, cracks, SE VENDE signs and puddles from `textures/astra/decals/`.

### Drapes and tents (after the `drapes` comment in `buildOlocuilta`, around line 5194)
- **`drape()`:** a pleated cloth strip. Pleats grow toward the hem, it billows outward, the hem uses the `Hem_Mask.png` alpha, and it sways in the wind.
- **`valance()`:** 4 drapes around a rectangle, all billowing outward.
- **`tent()`:** hides the old box roof slab, which stays as the collider, and replaces it with:
  - a peaked canvas roof with sagging folds
  - 4 poles, which have colliders
  - a valance around the edge

  Used on the plaza stalls (Canvas_Indigo and Canvas_Ochre) and on the group-A tarp stall (Tarp_Blue).
- **`cloth()`:** a cloth thrown over a counter: a wrinkled top and a pleated skirt to the floor. The box is hidden but its collider stays.
  - Sage on the indigo stall, Oxblood on the ochre stall, Ochre on the tarp stall.
- **Bodega:** the oxblood drape hangs over the SE VENDE sign.
- The user loved the cloth motion. In their words: "they even have some simulation goin on!"

### Night sky (story only)
- **Dome:** `textures/astra/backdrop/Sky_Night.webp`. The moon is turned toward the key light.
- **Rings:** `ring('Clouds_Night.webp', …)` turns slowly; `ring('Skyline_Night.webp', …)` holds the cathedral and volcanoes. Both are cylinders that follow the camera.
- **Fog and haze:** fog `0x22183a`. The haze is violet `0x2e2350`, and the new `uSkyHaze` uniform at 0.3 keeps the haze light on the sky.

### Stall collision (in `dressOlocuilta`)
- **Poles:** the striped nave, corridor and facade tents' poles have collider boxes.
- **Canopies:** two-step colliders (eaves, then the ridge). The **user chose to keep the roofs standable**, so players and enemies can stand on the nave stall roofs.
- **Crates:** the crates beside the nave stalls and in the corridor have colliders. Shortcut: each is an unrotated square, so the crate's corners poke out a little.
- **Not solid (on purpose):** the cardboard boxes beside the stalls (`put(..., false)`).

## Known issues
- `models/env/psx/first_aid_kit_hr_3.png` returns 404. It was missing before this session.
- **Blender MCP:** "Incomplete JSON response". The user's computer was slow, so this was dropped for now. QRemeshify is installed in Blender 5.3.

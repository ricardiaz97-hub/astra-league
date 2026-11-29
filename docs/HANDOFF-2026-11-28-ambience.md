# Handoff: 2026-11-28, SUNBURNT ambience, polish, allies, sound

This continues `docs/HANDOFF-2026-11-28-story.md`. All the work is in `arena/index.html`. Nothing is committed: the branch is `codex/market-map-level` and `arena/` is untracked.

## Testing rule (unchanged)
- The user plays the game and sends screenshots. Don't play-test the level yourself.
- Allowed checks:
  - Syntax: from `arena/`, `sed -n '/<script type="module">/,/<\/script>/p' index.html | sed '1d;$d' > m.mjs && node --check m.mjs`.
  - Load check: open `http://localhost:8000/arena/`, call `arenaDebug.startStory()` and read the console errors.
  - `arenaDebug` exposes `makeAlly`, `ALLY_POW`, `spawnFoe`, `audio`, `NOX`, `noxPlay`, `noxVoice` and `surfaceAt` for scripted checks.
- Shaders only compile at runtime. A load check catches their errors; `node --check` does not.

## What exists now

### Look
- **Volumetric lamps:** a port of MicroAVL (AkiDevCat). `AtmoPass` sits after the RenderPass, and the composer's targets carry depth textures. It draws:
  - an exponential height haze with Emberset noise (`fx/noise_soft.png`);
  - the nearest 24 lamps as analytic in-scattering spheres (`volMesh`, `VOL_MAX`).
  - Tunables: `T.haze`, `T.volAmt`.
- **Sky:** the SkyBGs night painting on a mirrored dome (`textures/sky/sky_night.webp`).
- **Rain:** a port of Emberset `rain.tscn`, four GPU layers that follow the camera:
  - 7500 drops, 2200 sheets, 900 splashes and 600 ripples;
  - mix-blended, faded near the lens, no rain under the `ROOFS` rectangles (8 of them);
  - puddles and grass patches are listed in `SPOTS`.
  - Tunable: `T.rain`.
- **Cover map:** `bakeCover()` renders the solids, tents and env props from above once at load, and again after the env packs load. The paint shader darkens moon and sky light under anything solid (`uCover`). Lamps still light those areas.
- **Textures by role:** `storyBoxMat`, using the old game's painted sets copied to `arena/textures/market/`:
  - walls: `w2`, `w3`, `w4`, `w6`, `w7`;
  - floors: `f2`, `f4`;
  - steps, catwalks and bridges: `metal`.
- **Light:** the moon, fill, tints and every lamp are ×1.05, set in `nightFrame` (user, 28 Nov).
- **FX:**
  - Magic projectiles (Binbun) through `magicOrb`, `magicBolt` and `MAGIC_PAL`. They are used for enemy shots, the parry (gold), Fiorella's X orb and the bullets of Jenny, Tefa and Connie (`BOLT`).
  - The hero aura (Binbun Dark Magic): a 1.2 s burst on X, faint while a buff is active.
- **Bulbs:** small cores with `glows()` halos. The painted floodlight cones are gone.

### Level 1 (Mercado de Olocuilta) changes
- **Nave:**
  - balconies at 5 m, 5 m deep, with beams and columns;
  - galleries at 10 m, 4 m deep, with a north crossing and two bridges;
  - every stair meets its floor, and the rails have gaps where stairs and bridges land.
- **Corridor:** 11 m wide (`CW` = 5.5), 13 m walls, and three bridges at 6 m where the gunners drop. The side gates were removed.
- **Bodega:** 19 × 28 m with an 8 m roof, rack aisles (`STORY.racks`) and nine lamps. The power-up sits on a rack and is reached by the yellow crates in the NE corner.
- **Rotonda, balconies and underpass:** extra lamps.
- **Sky drop:** enemies drop from the sky (30 m), or from the roof (9 m) when the spawn point is under a roof (`spawnFoe`, `dropLand`). E01 is `placed`: those enemies are already standing there.
- **Streets:**
  - the road pieces have no colliders and the asphalt sits at y 0 (`ROAD_FLAT` in `put`);
  - both T-junctions were rotated: a piece's stem is its local +x.
- **Overpass:**
  - deck at 16 m, pieces at `ry` 0 (lanes run along local x);
  - collapsed span between x 32 and 48;
  - hidden colliders for the deck and parapets;
  - lamps under the deck at 9 m.
- **Parkour route to the deck:** holds up roof 1 → a lip across to roof 2 → an 8 m wall-run along the 12 m back wall (marked by the yellow stripe) → roof 3 (pad 2) → chained wall jumps between two 18 m walls (x 41–42 and 46–47), or the hold column → step onto the deck → seven containers step down into the car park.
- **Colliders:** hidden colliders now match the model heights (fences 1.7 m, jersey barriers 1.15 m and 1.37 m). Enemies hop when they walk into something low.
- **Civilians:** if one is still stuck after 3 side-steps, it walks through blocks for 1.6 s.
- **Camera:** a ray against the collider boxes keeps it out of walls (`camRay`). Movement is sub-stepped, so nothing tunnels through 0.6 m walls.
- **Dialogue:** a replaced dialogue now stops its typing timer, so Kelly's line closes on its own.
- **Facade:** a sign ("MERCADO MUNICIPAL") and a door awning.

### Squad and allies
- **Squad pick:** HISTORIA opens "ELIGE TU ESCUADRÓN" (`squadPick`, `drawSquad`). You pick 2 teammates, anyone but yourself and Isma. Any hero can be played.
- **Allies:** `makeAlly`, `updateAllies`, `ALLY_POW` (AI versions of all 16 heroes' E and X).
  - Melee heroes (`ALLY_MELEE`) close in on a leash to the player; the rest shoot magic bolts.
  - They have their hero's HP. Enemies pick them as targets (`e.tgt`).
  - At 0 HP they go down: hold T for 2 s next to them, or they get up after 20 s.
  - Their damage doesn't feed the player's ultimate (`o.ally` in `damageEnemy`).
- **General Isma:** holds the car park at (64, -146) and speaks when you arrive.

### Sound: the whole NOX pack is in use (user rule: use every sound, never drop part of a pack)
- **Files:** `arena/snd/nox/`, converted to 16-bit mono WAV at half rate by the scratch script `noxconv.py`. `index.json` lists all 1644 files.
- **Loading:** a queue with 6 downloads at a time (`noxLoad`, `noxPump`). All footsteps and voices preload; loops load when they are first needed.
- **Footsteps:** `SURF` maps each surface to the pack's sets. `surfaceAt()` picks the surface:
  - box tops use `b.surf`, set by `boxSurf()` (metal1/2, wood, tile, roof, rock, ash on the deck);
  - the ground uses the `GROUND` areas (sand, gravel, mud, dirt), `SPOTS` (water puddles, leaves, grass), `tile` indoors and `street` elsewhere.
  - Footsteps play for the player, the allies, the robots (metal) and the civilians.
- **Voices:** `noxVoice()`. Male or female V1/V2 per hero (`VOICE_V`).
  - Moves and combat: attacks, hits, pain, jump and land, effort on E, attack on X.
  - Breathing: when hurt, when sprinting, and when standing still.
  - Situations: shivering in the rain, coughing in the collapse dust, surprise when a robot lands close, laughs on the win, a sigh on the fail.
  - Dialogue: a nod after dialogue, a throat clear before Isma speaks.
  - Civilians and allies have voices too.
- **Ambience:** `noxLevel()`.
  - Beds: rain (outdoor, indoor and leaves), night, cicadas, wind, sea, a drone in combat, the bunker in the office, birds at dawn, caves.
  - Positional emitters: the office electronics, the bodega fans, electric box, neon and old mill, street-light hum, a car left running around the plaza corner, fires, runoff waterfalls and gutters, steaming manholes.
- **Vehicles:**
  - `noxIntro()`: Kelly's car drop-off, using the car interior set and the trunk.
  - `noxTruck()`: an enemy truck brings each defence wave.
  - `noxBoard()`: the evac ship cabin, using the truck interior set.
  - The ship engine loop, and random cars around the city.

## Waiting on the user's in-game test
1. The parkour route up to the overpass: can each jump be made with the current wall-run and wall-jump values?
2. The rain: is it visible enough now?
3. The sound mix: are the levels right, and do the right footsteps play on each surface?
4. Ally balance and how often they use their powers. Do the squad screen and reviving work?
5. The gun grips: Ricardo's and Mauricio's guns are flipped; Jenny's and Tefa's grips are at 16% from the stock.
6. Whether civilians still get stuck, the new bodega, and the corridor bridges.

## Open / next
- There is no ally health bar in the HUD (only a toast when one goes down).
- Facade: waiting for the user's reference photos. If new textures come, they should be tileable 2048² JPG with color + normal (OpenGL) + roughness.
- The barricade's HP in the car park, the ending cutscene, and a way back to the arena without reloading.
- Hero-select tabs, killfeed, unlock reveal and lite mode from Vidrio Solar are still not built.

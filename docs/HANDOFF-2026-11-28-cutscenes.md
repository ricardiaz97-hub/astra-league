# Handoff: 2026-11-28, SUNBURNT level 1 cutscenes, climbing and balance

This continues `docs/HANDOFF-2026-11-28-ambience.md`. All the work is in `arena/index.html`. Nothing is committed: the branch is `codex/market-map-level` and `arena/` is untracked.

## NEXT SESSION FOCUS (from the user)
The next session is dedicated to combat kit for the whole roster:
1. **Secondary ranged weapons from the roster doc, for every hero.** The doc is `C:\Users\Asus\Videos\SUNBURNT_Power_Roster_V1.pdf` (22 heroes, each with main, secondary and melee weapons, mostly with exact numbers). The game has 16 heroes; none has a secondary yet.
   - Weapon models are in `arena/models/weapons/`. `HERO_KIT` says who carries what, and `fitWeapon()` places a model in the hand. Unused models that may fit secondaries: `hand_gun`, `hand_blaster_andres`, `hand_cannon_jenny`, `sonic_blaster`, `rocket_launcher_mau`, `rocke_tlauncher_2`, `riffle_variant`, `heavy_weapon`, `energy_sphere_fiorella`.
2. **Grappling:** grabbing enemies.
3. **Throwing:** throwing grabbed enemies and/or objects.
4. **Charged attacks on holding RMB:** a charged ranged shot in gun mode and a charged melee attack in melee mode.
   - Conflict to settle: today RMB is aim-down-sights in gun mode (`ads = rmb && !isMelee() ...`, around line 2290) and the `R` attack in melee mode (in the `mousedown` handler). Decide with the user how a hold differs from a tap, or where ADS moves to.
   - Existing pieces to reuse: `once()` for clips (every UAL clip is available, and G / Shift+G steps through them), `magicOrb` / `magicBolt` / `MAGIC_PAL` for shots, `damageEnemy` options (`knock`, `launch`, `stagger`, `big`), the struggle system (`struggle`, `updateStruggle`) as a possible base for grabs, and `throwNade` for an arc.
   - Allies (`ALLY_POW`, `updateAllies`) may need AI versions of the new moves later.

## Testing rule (unchanged)
- The user plays and sends screenshots. Don't play-test.
- Syntax check, from `arena/`: `sed -n '/<script type="module">/,/<\/script>/p' index.html | sed '1d;$d' > m.mjs && node --check m.mjs` (write m.mjs to the scratchpad).
- Server: `.claude/launch.json` config `astra` (`python tools/serve.py 8000`). The user doesn't start it by hand: start it with `preview_start {name: "astra"}`, and they play at http://localhost:8000/arena/.
- A mid-line `//` eats the rest of the line, so put comments on their own line.

## What this session built

### Cutscenes (`cine()`, before `// ---- flow: zone triggers`)
- **Player:**
  - Shots are `{ t, cam: [from, to], look: [from, to], fov, on(), walk: [x, z], say: lines }`. A point is `[x, y, z]` or a function, so a shot can follow an actor (helper: `over(ent, dx, dy, dz)`).
  - The world keeps running while a cutscene plays:
    - the player's input is off, and `walk` drives KeyW toward a point;
    - enemies stand still but still drop and turn to face you (`if (CINE.on) wx = wz = 0` in `updateEnemies`);
    - allies have no target and use no powers;
    - letterbox bars, and the HUD is hidden except the dialogue (`body.cine` CSS).
  - **Enter** skips. Later shots' `on()` still run, and walks snap to their end.
- **The 7 scenes:**
  1. `cineIntro`: walk into the plaza, then rooftop wides and close-ups of the squad talking.
  2. `cineNave`: a run down the nave as E03 drops, one robot looks at us, a civilian hides, back to us.
  3. `cineGirl`: the girl backs off, listens, comes over and follows. It triggers at 4.5 m.
  4. `cineCorridor`: zoom on the wounded, then E05 drops.
  5. `cineClimb`: flyover of the dumpster-yard route.
  6. `cineIsma`: Isma waves; the clip is found by name (wave, then salute, cheer or point).
  7. `cineShip`: the ship lifts off and banks away. The last shot holds until Enter; the player and allies are hidden.
- **No enemies outside:** E01 is removed, and E02's gunners drop with E03's first wave.

### Climbing
- `pegs(inArea, { max, keep, du, dv, jit, minH })` adds thin collider pegs (0.15 m out) on the faces of blocks of at least 2.5 m. Columns get one line of pegs up the middle. One InstancedMesh draws them all.
- They only work as ledges to hang from: `ledgeProbe` skips `b.peg`, so you never mantle onto one.
- Level-wide scatter over the market and the dumpster yard. Full peg ladders on the dumpster-yard tower and the plaza's east perch.
- Jump lowered from 9.5 to 8.8. Old saved values are retired through `OLD_T`, which also covers rain.

### The section before the U (Z6): now a dumpster yard
- Route: a 12 m pegged compactor tower (button 1 on top) → a 12 m skip stack → the 15 m back wall (pegs, stripe at 12.5) → a 14 m container stack in the bridge gap (button 2 on top) → jump and grab the deck.
- The old twin 18 m walls are removed.
- The civilians' gates are now rows of dumpsters (`STORY.block1` and `STORY.block2` are arrays); each button removes one row.

### Plaza stairs
- They lead to the old gunner scaffold (6 m), which now has a power-up at its end.
- The east perch (8 m) has a peg ladder and a medkit on top.

### Balance (story mode only)
- **Enemies:**
  - +50% HP (`spawnFoe`) and +25% damage (`hurtPlayer` and `allyHurt`).
  - Every other spawn in a wave brings a twin (`more()` in `encounter`).
  - 3 melee attack tokens instead of 2, and gunner bolts at 20 m/s instead of 16.
  - Brawlers and duelists ignore every other light hit (`e.grit` in `damageEnemy`).
- **Hit reactions:** the hero gets a full-body flinch and a 0.2 s stun at 10+ damage, and a 0.45 s stun at 25+. Allies flinch, and their fire is delayed.
- **Allies:** 65% damage, and their ultimate charges more slowly (`allyHit`). They fire 20% slower.
- **Defence:** a truck every 25 s (12 waves) that grows over time. Climbers come from the 4th wave, a south squad from the 7th, and a big duelist on waves 5, 9 and 11.
- **Nave:** E03's second wave comes after 12 s.

### Other
- Rain default `T.rain` is 0.45.

## Waiting on the user's in-game test
- Camera angles in all 7 cutscenes: is any camera inside a wall or roof? Does Isma wave?
- The peg spread: can every wall be climbed? Too many or too few?
- The dumpster-yard climb, end to end.
- Difficulty after the last ally nerf and enemy buff.

## Still open from earlier
- Sound design pass: the user wanted it this session, but cutscenes and balance took the time.
- No ally HP bar in the HUD; barricade HP; a way back to the arena without reloading.
- Hero-select tabs, killfeed, unlock reveal and lite mode from Vidrio Solar.

# Handoff: 2026-11-30, SUNBURNT combat kit, 3D energy FX and balance

The game now lives at the repo root: `index.html` (the old `arena/` folder is gone). It is served by `.claude/launch.json` config `astra` at http://localhost:8000/.

Nothing from this session is committed:
- `index.html` is modified.
- `models/fx/` and `tools/{capybara,circus_tent,heart}_blender.py` are untracked.

The detailed log of the combat work is in `docs/HANDOFF-2026-11-28-combat.md`, which has every 2026-11-30 update section.

## NEXT SESSION FOCUS (from the user)
**Fix the lighting and the design of the final zone of map 1 (Mercado de Olocuilta).**
- The final zone is **Z7, the car park**, where the defence and the ship take-off happen.
  - It is built at the end of `buildOlocuilta()`, after the comment `// Z7 car park`: a U of jersey barriers facing the west gate, fences north and east, the civilians' tent, the landing zone `STORY.lz` at (70, -164), and two 8 m light towers.
  - The defence phase starts at `STORY.phase = 'defend'`, with checkpoint (62, -146). It has 12 truck waves (`STORY.sched`), and `cineShip()` plays at the end.
- The zone just before it is **Z6, the dumpster yard** (`// Z6 the dumpster yard`), with the route over the bridge into Z7.
- Ask the user what is wrong with the light and the layout before changing anything. Ask for screenshots.
- Lighting code:
  - The `TDEF` paint keys: `paintPreset`, `keyAz`, `keyEl`, `keyAmt`, `fillAmt`, `rimAmt`, `lutAmt` and the rest.
  - `PAINT_PRESETS` and `applyPaintPreset()`, `sun` / `sunOff`, `paintAmb`.
  - The night dressing: `dressOlocuilta()`, `STORY.lamps`.
  - `underRoof()` / `ROOFS` drive the inside-vs-outside light and rain.
- The main goal is still the Arcane-style painted light, not cel shading (see memory `arcane-paint-look`).

## Rules that still apply
- **The user plays and sends screenshots. Don't play-test.**
  - A syntax check is fine: `sed -n '/<script type="module">/,/<\/script>/p' index.html | sed '1d;$d' > <scratchpad>/m.mjs && node --check <scratchpad>/m.mjs`.
  - For a crash hunt, `window.arenaDebug` (`step`, `closeMenu`, `setHero`, `useE`, `useX` and more) can run frames from the browser console.
- **No mid-line `//` comments in `index.html`:** put comments on their own line, because a mid-line `//` eats the rest of the line.
- FX: grayscale sprite sheets tinted by palette. 3D energy FX use the `bfxMat('shell')` fresnel material.
- Sound: samples only.
- After code changes, run `graphify update .`.
- Blender: the MCP for Blender addon is outdated and updating it was denied, so `generate_3d` doesn't work. Headless scripts do: `blender -b --factory-startup --python tools/<x>_blender.py -- <out.glb> <preview.png>`, with Blender at `C:\Program Files\Blender Foundation\Blender 5.3\blender.exe`.

## What this session built (short)
- **Secondaries (key 3) redesigned to complement each primary:**
  - The `SEC` table holds names from the roster PDF, plus `hit`, `falloff`, `arc`, `home`, `beam`, `back`, `mark` and `push`.
  - Andrés: a ramping beam. Milena: a shot that marks targets for her clones. Kelly: Force Push.
  - Mauricio, Mario and Stef lob in arcs with a trajectory preview while aiming.
- **Grab and throw (T, then LMB), and RMB charged attacks:**
  - A tap on RMB aims, or does the R attack in melee; holding it charges.
  - Charged ranged shots copy the gun: bigger projectiles for launchers, a burst for fast guns, a spread for shotguns.
  - Energy streaks gather into the charge orb, and charged orbs destroy enemy bolts.
- **Charge energy colour per hero uniform (`ENERGY`):**
  - Lilac: Fiorella. Purple: Connie. Teal: Tefa. Red: Ismael.
  - Pink: Tamara, Stef, Rebe. Yellow: Mauricio.
- **3D energy FX on real models** (`energyModel`, `ghostMat`, `armorGhost`, `bodyEcho`, `energyFists`, `bladeSlash`, `heartOn`):
  - Andrés: hopping 3D capybaras, and a giant see-through capybara bubble that rises from the ground belly-up. The protected zone is still 6 m.
  - Jenny: energy weapons rain down, and an orbiting arsenal. Ismael: a red copy of his body. Ricardo and Sara: giant fists.
  - Mario: a circus tent. This is the user's favourite.
  - Fiorella: energy arrows and a sphere. Connie and Tamara: blades. Mauricio: a bass slam. Tefa: an echo of her body. Wilber: a giant rifle. Stef: 3D hearts.
- **Removed on request:** the buff bubble sphere in `auraFx`. Jenny's energy weapons were dimmed.
- **Balance:**
  - Kelly's push reflects enemy bolts. Tefa's E is 3 blinks.
  - IRA, MODO NIÑA and FORTALEZA are stun-immune (`nostun`) and faster.
  - Melee enemies surround you Arkham-style (a ring plus attack tokens). Gunners take cover (`gunnerCover`).
  - The arena always spawns 2 companions, and `updateAllies` runs outside story.

## Waiting on the user's in-game test
- How the Arkham ring and gunner cover feel, and whether anyone gets stuck on walls.
- The numbers for every secondary and charged shot.
- The sizes of the giant energy weapons.

## Still open
- Allies' AI versions of the new FX and moves: they still use the old visuals, with no grab and no charge.
- Throwing loose objects; ragdolls with Rapier (agreed, not started).
- Effekseer integration: the user's folder `C:\Users\Asus\Documents\Effekseer1.80.8Win\Effekseer1.80.8Win` has the editor and the matching WebGL runtime.
- Level 2. The sound design pass from before.

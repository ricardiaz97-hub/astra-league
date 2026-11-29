# Handoff — 2026-11-23: hero batch import (started)

Branch `codex/market-map-level`. Everything from 2026-11-20 to 2026-11-23 is still **uncommitted**: level 2 story, AI, VFX cleanup, normal maps, controller, hand poses, and this import. Commit first.

Goal: hero shooter by Wednesday 2026-11-25 (new heroes, skills, weapons).

## Source folders (the user's)

- `C:\Users\Asus\Videos\chracter sheet\CHARACTER MODELS\` — 11 GLBs named after each hero.
- `C:\Users\Asus\Videos\chracter sheet\*.png` — character sheets, to cut out portraits and menu art.
- `C:\Users\Asus\Videos\chracter sheet\t poses\` — front, back, left and right T-pose PNGs per hero, for the small menu art.
- `C:\Users\Asus\Videos\chracter sheet\WEAPONS\` — concept PNGs, plus a `GLB MODELS` subfolder (not opened yet).
- `C:\Users\Asus\Videos\chracter sheet\PODERES ESPRITES\` — power sprites for ANDRES, FIORELLA and ISMAEL (not opened yet).
- `C:\Users\Asus\Videos\SUNBURNT_Power_Roster_V1.pdf` — the power roster reference for tomorrow (not read yet).

## Done

Wired the 4 models that already have a Mixamo skeleton (with fingers, so hand poses work) into their existing roster slots. Copies are in `chars/heroes/`, and the `VRMS` URLs in `index.html` point to them:

| Model | Slot | File |
|---|---|---|
| Ismael.glb | `isma` (look 17) | `chars/heroes/isma.glb` |
| Milena.glb | `milena` (look 10) | `chars/heroes/milena.glb` |
| Rebe.glb | `rebecca` (look 18) | `chars/heroes/rebecca.glb` |
| RICARDO ENRAGED.glb | Ricardo berserk form (look 23) | `chars/heroes/ricardo-berserk.glb` |

The old files (`chars/isma.json`, `chars/milena.glb`, `chars/rebecca.json`, `chars/ricardo-berserk.glb`) are still in the repo, so a URL change undoes the swap. Not checked in game yet: height (`h` in `VRMS`), weapon fit in the hand, and outline.

### Second pass (same day, after the user rigged more)

The source folder was re-checked. Now in the game, all from `chars/heroes/`:

| Hero | Slot (look) | Note |
|---|---|---|
| Connie | 13 | replaces `chars/connie.json` |
| Milena | 10 | newer `MILENA (2).glb` |
| Rebe | 18 | newer `Rebe.glb.glb` |
| Jenny | new 60 | before, she shared Milena's look 10 |
| Mario (speaker) | new 61 | the `speaker` roster entry |
| Ronald | new 62 | new roster entry `ronald` |
| Sara | new 63 | new roster entry `sara` |

Ronald's and Sara's card art (`textures/chars/ronald.webp`, `sara.webp`) and faces (`-face.jpg`) are quick crops of their T-pose fronts. Replace them with proper cutouts. Heights for 60 to 63 are guesses (1.62, 1.76, 1.78, 1.62).

Still unrigged: **Andres, Stef, Tamara**.

**Weapons:** all 30 Tripo GLBs from `WEAPONS/GLB MODELS` are copied to `props/weapons/w01.glb` … `w30.glb` (81 MB). `props/weapons/README.md` maps each id to its source file and size. None are in the game yet: they have no names, so the next step is to match each one to a weapon and a hero (concept PNGs in `WEAPONS/`, roster PDF).

### Third pass: Fiorella's powers and named weapons

- **Weapons:** the user renamed the GLBs. `props/weapons/` now holds 23 named copies (for example `fiorellas_bow.glb`, `scythe_fiorella.glb`, `energy_riffle_jenny.glb`, `power_gauntlets_melee_ricardo.glb`). The numbered `w01…w30` copies were removed. The table is in `props/weapons/README.md`. None are wired into the game yet.
- **Fiorella sprites:** 9 sheets from `PODERES ESPRITES/FIORELLA` (4×3 grids, gray on black) are repacked to the game's 4×4 format, 12 frames each, as `fx/sprites/fio_*.webp`. They're registered with `celImg(k,2,0,12)` and tinted lilac through a glow palette in `DEFPAL`.
- **Fiorella's kit** (`HEROES.fiorella`, class 3, rifle as a stand-in for the bow):
  - **E: Lluvia de flechas** (`fioRain`). A 5 m zone up to 16 m ahead. 9 arrow volleys over 3.5 s, 6 damage per impact to enemies inside.
  - **X: Orbe de la muerte** (`fioOrb`). A 0.55 s charge, then an orb moving at 14 m/s for 2.4 s. It does 8 damage and a slow on contact, and explodes at the end or on a wall (up to 45 damage within 6 m, plus a stun).
  - Real lilac light comes from `lightK`, a copy of the old `lightFlash` kept only for these powers. This is the "3D reinforcement" the user asked for.
- **Weapons wired** (`HEROGUN` in `index.html`). They load from `props/weapons/*.glb` at startup and replace the gun in the hand (`g`) and the blade (`m`, melee) by character slug: Andres (hand blaster, bo staff), Fiorella (bow, scythe), Jenny (energy rifle, energy sword), Armando (main weapon), Mario/speaker (sonic blaster, mallet), Mau (rocket launcher, melee), Ricardo (power gauntlets), Tefa (sniper rifle). Lengths are guesses. Each model's longest side is aligned with the barrel, but its front and back direction isn't checked. Not assigned yet: axe, dagger, hand_gun, heavy_weapon, riffle_variant, rocke_tlauncher_2, hand_cannon_jenny, energy_arrow/sphere_fiorella, and the spare gauntlet.
- **Not used yet:** `fio_arrow` and `fio_arrow_charge`. They need the bow as a real weapon (arrow projectile plus a hold-to-charge shot).

### Open bug: new Mixamo heroes animate wrong

All new hero models (Mixamo-rigged Tripo exports) play animations with bent, raised arms. My guess is that their bind pose is not the T-pose the animation clips assume. An automatic rest-pose correction (`tposeFix` in `index.html`) made it worse, so it is switched off: the function is still there, but the call in `buildVRM` was removed. `poseQ` still accepts an optional per-bone correction `b.C`, which is unused now.

Checked in the files: the new heroes' rest bones match the robot rig almost exactly (Hips, Spine, Shoulder, Arm, ForeArm, UpLeg). In every one of them, the stored pose equals the bind pose (`scratchpad bind.js`: max difference 0.000). So the rig and the T-pose are fine. The cause is in how the game drives them (which clips play for heroes versus robots, the weapon stance, or the hand poses), not in the models. Earlier idea, now ruled out: log one new hero's rest bone directions next to a robot's (the robots animate correctly) to see the real difference. It may be an axis or facing convention, not the A-pose. A quicker way out is to re-download each hero from Mixamo in a T-pose.

## Still to do

1. **Unrigged models (no skeleton):** Andres, Connie, Mario (speaker), Ronald, Sara, Stef, Tamara. Run them through Mixamo (unrigged FBX upload, then download with skin), then add them the same way.
2. **New heroes not yet in the roster `CH`:** Ronald, Sara, Stef, Tamara, Mario, plus Armando, Gabriela, Joshua, Jenny, Kelly and Wilber from the sheets. Each needs a `VRMS` entry, a `CH` row, a portrait and a class.
3. **Portrait and menu art:** cut out the character sheets for `textures/chars/<slug>.webp` and `<slug>-face.jpg`; T-pose fronts for the small menu art.
4. **Skills and weapons per hero** from the power roster PDF; weapon GLBs from `WEAPONS/GLB MODELS`; power sprites from `PODERES ESPRITES` into `fx/sprites/` (4×4 grid, black background, LIGHT or MATTER rule from `docs/fx-prompts-gray.tsv`).

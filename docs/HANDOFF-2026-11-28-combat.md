# Handoff: 2026-11-28, SUNBURNT combat kit (secondaries, grab/throw, charged attacks)

This continues `docs/HANDOFF-2026-11-28-cutscenes.md`. Everything is in `arena/index.html`. Nothing is committed.

## Controls (decided with the user)
- **1 / 3 / 2**: main gun, secondary, melee. The mouse wheel cycles all three.
- **RMB**: a tap does what it did before (ADS with a gun, the R attack in melee, which now fires on release). Hold it past 0.35 s to charge (full at 1.5 s), then release to fire. You can still aim while charging, and a normal LMB shot cancels the charge.
- **T**: grabs the nearest enemy in front of you (within 2.6 m). With an enemy held, LMB throws it along your aim and T drops it.

## What was built
- **Secondaries:** the `SEC` table (just after `resetHT()`) holds the name from the roster PDF, a model, stat overrides on top of `SEC_BASE`, and an optional `orb` (an exploding projectile, `launchOrb`). `S()` reads the `SECS` stats when `mode === 'sec'`. Each gun keeps its own magazine (`ammoBank` in `setMode`). The PDF gives names only, so every number is a first pass.
  - Kelly's weapons are "to be defined" in the PDF; she has a placeholder suppressed pistol.
  - Andrés's Chest Beam has no model: it is a wide hitscan beam from the hand.
- **Grab and throw:** `tryGrab`, `dropHeld`, `throwHeld`, `updateHeld`. A held enemy is placed in front of your chest from the `e.held` block in `updateEnemies`. A thrown enemy keeps its flight (`e.thrownT` loosens the air damping), bowls over anyone it hits (40 damage), takes 35 when it lands, and gets wall-splatted by the existing `wallSplat`. It slips free after 4 s, or when you're stunned or hanging. Big scaled-up enemies can't be lifted. Clips used: `PickUp_Table`, `Walk_Carry_Loop`, `OverhandThrow`.
- **Charged attacks:** `updateCharge` and `releaseCharge`. With a gun, a fast orb in the hero's element colour (40–160 damage, 2–4.5 m blast). In melee, a lunge and a frontal strike at 2–5x melee damage. Both force through armour at full charge. The charge pose uses `Spell_Simple_Idle_Loop`.
- **Bug fix:** a mid-line `//` in `WEAPON_DEFS` had eaten `energy_construct_sword_jenny` and `melee_mau`, so Jenny's and Mauricio's melee models never loaded. They should show now.

## Waiting on the user's in-game test
- How each secondary model sits in the hand, especially the dagger (Tefa), the orb (Fiorella) and `rocket_launcher_mau` (Mario).
- How the grab and carry look, and the throw distance.
- How charged attacks feel, and whether the 0.35 s tap/hold threshold works.

## Not done
- Throwing loose objects: the level's crates are static instanced meshes, so only enemies can be thrown.
- No AI versions for allies.
- No new sounds: everything reuses the existing `sfx` samples.

## Update 2026-11-30: the secondaries were redesigned to complement their primaries
- The user approved the pairing table: each secondary covers what its primary lacks (fast vs slow, near vs far, one target vs area). The `SEC` table comments say what each one is for.
- New `SEC` flags:
  - `hit`: extra damage options, with `slow`.
  - `falloff`: damage drops with distance (Ricardo, Tefa, Jenny).
  - `arc`: a lob preview with a landing ring while aiming (`updateArc`: Mauricio, Mario, Stef).
  - `home`: Fiorella's orbs steer toward enemies.
  - `beam`: Andrés's beam ramps up to 2.5x over 2 s and slows him to 60%.
  - `back`: Connie does 1.5x from behind.
  - `mark`: Milena's hit marks an enemy for 5 s and her clones shoot it; with no mark they copy her aim as before.
  - `push`: Kelly's Force Push, an 8 m cone with 3 charges that refill one every 2 s. Wall splats come from the existing `wallSplat`.
- Stef's heart now heals allies in the blast too.
- Waiting on the user's test: the feel and the numbers of every secondary.
- Next, in the order the user agreed: ragdolls with Rapier on launch and death (max about 5 at once), then Effekseer. The user has `C:\Users\Asus\Documents\Effekseer1.80.8Win\Effekseer1.80.8Win`, which holds the editor (`Tool/`) and the matching WebGL runtime (`effekseer.min.js`, `effekseer.wasm`). Then level 2.

## Update 2026-11-30: 3D capybara FX for Andrés
- The user wants anime-styled FX, and Capi's capybara as a 3D effect instead of a sprite.
- `models/fx/capybara.glb` is a chibi capybara (fused spheres, voxel remesh, grey fur and dark eyes, with UVs). It is built by `tools/capybara_blender.py`; run it headless with `blender -b --factory-startup --python tools/capybara_blender.py -- <out.glb> <preview.png>`.
  - The MCP for Blender addon is outdated, and updating it was blocked by permissions, so `generate_3d` is unavailable. The user can run `uvx mcp-for-blender install-addon` themselves.
- **Capi Refuerzo** (`capiAura`): the ring sprite plus 6 gold capybaras hopping in a circle at a stepped 12 fps. Allies get it too.
- **Capi Barrera** (`capiShell`): the bubble is a giant see-through capybara (`bfxShell`, which now takes `geo`, `shape` and `rot`), facing where Andrés faces.
- If the GLB fails to load, both fall back to the old sprites.
- The user loved it, so the capybara was made 1.5x bigger and sunk to the belly. The protected zone is still 6 m.
- Energy colours (`ENERGY` table): Fiorella lilac, Connie purple, Tefa teal, Ismael red, Tamara, Stef and Rebe pink, Mauricio yellow. Gun charges keep the aim pose; only melee charges use the spell pose.

## Update 2026-11-30: more 3D energy FX (same fresnel shell on real models)
- `energyModel(obj, col, dur, upd)` puts one shared `bfxMat('shell')` on every mesh of a model, and `bfxFade` fades it in and out. liveBfx now uses `removeFromParent`, so an effect can ride on a hand.
- **Jenny E:** each of the 8 impacts is one of her energy weapons (`JENNY_ARMS`) falling point-first and sticking in the ground.
- **Jenny X:** 4 energy weapons orbit behind her shoulders, and each one turns to its target when it fires.
- **Ismael E:** `armorGhost`, a red inflated fresnel copy of the wearer's own skinned body on the same skeleton. It replaces the knight sprite, which is kept as the fallback. `armorAura(at, dur, ent)` can take an ally.
- **Ricardo X (IRA):** fiery 1.7x energy copies of his gauntlets on both hands for 10 s.
- **Mario X:** a giant energy circus tent (`models/fx/circus_tent.glb`, built by `tools/circus_tent_blender.py`) rises over the 12 m zone and sinks after the slam.
- Allies' versions of these powers still use the old visuals.
- After the user's test: the buff bubble (the sphere in `auraFx`) was removed for every hero because the user hated it, and Jenny's energy weapons were dimmed (op 0.4 / 0.35).
- Charged attacks: thin energy streaks get pulled into the charge orb, denser as it fills (in `updateCharge`).

## Update 2026-11-30: 3D energy FX for the rest of the roster
- New helpers next to `energyModel`:
  - `ecol(id)`: the hero's `ENERGY` colour.
  - `FX_MODELS`: extra weapon models a hero's FX borrows, loaded with the kit.
  - `ghostMat`: the skinned fresnel material, shared with `armorGhost`.
  - `bodyEcho`, `energyFists`, `bladeSlash` and `heartOn`.
- **Per hero:**
  - Fiorella E: each arrow is her energy arrow model in flight. Fiorella X: her sphere model grows while it charges.
  - Connie X and Tamara X: an energy katana or dagger sweeps through every strike (`strikeSeq` `blade`).
  - Mauricio X: a giant energy bass slams down on each pulse (bigger on the last one).
  - Sara X: pink energy fists, using Ricardo's gauntlet model.
  - Tefa E: a frozen teal echo of her body is left where she blinked from.
  - Wilber E: a huge energy copy of his rifle over his shoulder fires and recoils.
  - Stef: energy hearts (`models/fx/heart.glb`, built by `tools/heart_blender.py`) for Corazoncito and the three drones.

## Update 2026-11-30: balance pass (the user's list)
- **Charged ranged shot copies the gun** (`releaseCharge`):
  - Orb secondaries fire a bigger copy of their own projectile, with the same arc, bounces and homing.
  - Kelly gets a wider push.
  - Ray guns fire `chargedOrb`: shotguns a spread of pellet-count orbs, fast guns (fireRate 8 or more) a burst of 2–5 smaller orbs, slow guns one big orb.
- **Clash:** charged orbs destroy enemy bolts they touch (`clashShots`).
- **Kelly's push** turns enemy bolts in its cone friendly and sends them back.
- **Tefa:** Destello is 3 blinks. The first press starts the cooldown, and 2 more presses within 3 s are free (`P.blinks`, checked in `useE`).
- **Rage buffs** (IRA, MODO NIÑA, FORTALEZA) have `nostun`, which skips the hit stun and knockback in `hurtPlayer`. FORTALEZA also gets speed 1.2.
- **Melee enemies, Arkham style:**
  - They hold slots on a ring of 3.6–4.2 m around their target and spread apart.
  - A token (`e.approach`, counted in `tokens`) lets one close in and swing; then it returns to the ring.
- **Gunners take cover:** `gunnerCover` picks a 1–4 m box between them and the target, every ~3 s. They run there and strafe to peek out when they have no line of sight.
- **Companions everywhere:**
  - The arena spawns two allies (`defaultSquad`) in `closeMenu`, and `updateAllies` runs outside story.
  - Enemy bolts hit allies in the arena too.
  - `startStory` calls `clearAllies` first.

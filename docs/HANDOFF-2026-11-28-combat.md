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

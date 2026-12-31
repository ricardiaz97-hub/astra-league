# Combat overhaul (PROJECT SWARM), 30 December 2026

All of it lives in `index.html`. The game as it was before is `outputs/index-2026-12-30-pre-combat.html`.

## What was wrong

| Area | Before |
|---|---|
| Shooting | Bullets hit instantly, drawn as lines. The hero stood still while firing, the gun was hidden behind the body, and flashes and sparks were too small to read. |
| Guns | 16 heroes with 32 guns and side weapons, too many to tune well. |
| Melee | The same swing whatever was going on; hits did not interrupt or move a crowd. |
| Enemies | Same behaviour for all; weak reactions to being hit. |
| Camera | Shake did the work the weapon should do. |
| Sound | Old mixed effects, with gunshots and hits far too soft. |

## What it does now

**Guns.** Everyone picks one primary and one secondary from the same eight, in the ARMAS menu. Heroes keep their own melee weapon, moves and ultimate.

| Gun | Damage | Shots a second | Magazine | Gunner down in | Brawler down in |
|---|---|---|---|---|---|
| Rifle de asalto | 22 | 10 | 30 | 5 shots, 0.5 s | 8 shots, 0.8 s |
| Subfusil | 14 | 15 | 35 | 9 shots, 0.7 s | 16 shots, 1.1 s |
| Escopeta | 9 x 16 | 1.5 | 7 | 2 shots, 0.7 s | 3 shots, 1.5 s |
| Rifle de batalla | 38 | 5.5 | 20 | 4 shots, 0.7 s | 6 shots, 1.0 s |
| Francotirador | 120 | 1.1 | 5 | 1 shot | 3 shots, 1.8 s |
| Pistola | 28 | 5.5 | 14 | 5 shots, 0.9 s | 7 shots, 1.2 s |
| Revólver | 70 | 2.2 | 6 | 2 shots, 0.5 s | 3 shots, 1.0 s |
| Lanzagranadas | 120, area | 1 | 4 | 1 shot | 2 shots, 1.3 s |

Measured at 12 m with the aim held on the chest.

**Ballistics.** Every bullet travels, drops, goes through thin material, glances off hard faces and stops where it runs out. Impacts and marks depend on the surface: concrete, metal, wood, earth, cloth, wet ground.

**Firing.** Each gun has its own climb pattern, kick, flash, smoke, casings and staged reload. The weapon, arms and body take the recoil; the view moves much less.

**Melee.** Light and heavy attacks chain. A rifle butt or a kick works with the gun in hand, a kick mid-reload keeps the reload, a heavy hit interrupts an attack, and a melee kill feeds the gun.

**Enemies.** Aggressors close in, suppressors pin you, flankers go round, defenders hold cover. They react from the side they were hit.

**Sound.** Every gun, bullet, blow, step, robot, menu and ultimate sound is new: 183 clips for 89 sounds, made with ElevenLabs (about 2,050 credits). No old effect is wired any more; the old files are still in `snd/`. Voices, ambience and vehicles are still the NOX pack, minus its computer beeps.

- At most ten of these sounds play at once. Past that the faintest gives way; the player's own gun, being hurt and attack warnings go first.
- Running measures about 30 dB under gunfire. A jump is a light rustle; only a real drop has a landing thud.
- Clips are levelled by loudness, and automatic fire is cut short so shots don't pile up.
- To replace one: put `name_1.mp3` in a folder and run `node tools/sfx/build.mjs <folder>`. For a recording with several steps or hits, name it `ser_<name>.mp3` and run `tools/sfx/slice.mjs` first. Then raise the `?2` in `swStart`.

**Collision.** Bullets test the whole path of each frame. Launched grenades now move in 8 cm steps; before, they could skip a thin wall on a slow frame.

## Against the Titanfall 2 clip

| | Titanfall 2 | SUNBURNT now |
|---|---|---|
| Weapon moves more than the view | Yes | Yes |
| Flash | 1-2 frames, ragged | 1-2 frames, ragged |
| Casings and smoke | Large, on every shot | Large, on every shot |
| Rounds to drop a grunt | 4-5 | 5 with the assault rifle |
| Kill marker on the kill frame | Yes | Yes |
| Gun on screen | Fills a quarter of it (first person) | Small in third person; close in first person (key B) |
| Shot sound | Far above everything else | New, about 30 dB over footsteps; not yet compared by ear |

## Checks

| Check | Result |
|---|---|
| Eight guns fire, empty, reload | Pass |
| All eight point forward, side view and first person | Pass, after turning round the rifle, SMG and revolver |
| Story fights E03, E04, E04b (fists only), E05, E06, E07 | All can be finished |
| Car park defence | Runs; robot cap respected |
| Cover fire, execution, tight four-robot fight | Pass |
| Multiplayer messages: gun shown, sounded and sent; junk ignored | Pass, simulated in one browser; not tried with two real players |
| Bullets at 60, 20 and 8 frames a second | 60 of 60 hit |
| Grenades at a 15 cm wall, 60 to 6 frames a second | 48 of 48 stopped |
| Sounds at once in a 14-robot fight | Never over 10 |
| Phone mode | 19.5 ms a frame in a 14-robot fight on the laptop; not tried on a real phone |

Frame times on the laptop at 960 x 540, median ms:

| Scene | Before | After |
|---|---|---|
| Car park, standing (two runs) | 62.6 / 49.5 | 52.9 / 51.0 |
| Car park, firing (two runs) | 60.3 / 68.4 | 63.9 / 54.4 |
| Arena, 16 robots (one run, before the gun swap) | 19.1 | 12.8 |

The car park is no slower than before, but it is still the heaviest scene, near 18 frames a second on this laptop. Runs differ by up to 10 ms, and the number of live robots differed too (5 after, 8 or 9 before), so read it as "about the same".

## Not finished

- **Glass.** The brief asks for glass impacts; no level has glass that bullets can hit, so there is none.
- **Playtest.** Numbers come from scripted runs. How it feels needs a person with a mouse.

## Where things are in `index.html`

- `ARMS`: names, models and the numbers to tune. `GUNS`: how each gun handles. `LO`: the chosen pair, kept in the browser as `sunburntArms`.
- `WEAPON_DEFS`: size and direction of each model. If a gun points backwards, change its third value.
- `HERO_KIT`: each hero's melee model. `MOVES`: the melee attacks.
- The Tab tuning panel is gone; gun numbers are in `ARMS` and `GUNS`, graphics choices in the GRÁFICOS menu.

## Weapon holds, sharpness and the graphics menu (31 Dec)

**Holds.** `holdGun` poses the arms from the user's six sheets, for the player, teammates and online players. The stock sits in the shoulder with the elbows down and the front palm under the gun. When relaxed, a long gun drops across the body. Pistols use two hands to aim and one from the hip. The launcher rests on the shoulder. `fitWeapon` finds the stock end, butt height and front grip of each model (`userData.rear/butt/fore/bot`). Rebe's file faces sideways, so `buildSkin` now turns it forward; before, her whole body was a quarter turn off.

**Why it was blurry.** The automatic resolution dropped to 60% (1152×648 on a 1080p screen). The painterly look was not the cause: it is baked into the textures, and its lighting costs about 2 ms of a 25 ms frame. Automatic resolution now stops at 85% on a PC (60% on phones), a sharpening step was added, and shadows redraw every other frame.

Car park fight, 1080p, mean frame: old 60% 43.7 ms, new 85% 54.4 ms, new 100% 62.8 ms.

**Menu.** GRÁFICOS (title and pause) replaces the Tab panel, which is removed. Choices are saved under `sunburntGfx`. The old panel's saved values stay under `sunburntTune` but only camera, view angle and mouse speed are still read.

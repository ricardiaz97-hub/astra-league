# Handoff — 2026-11-26 — SUNBURNT arena (hero shooter sandbox)

## Direction
- The Godot port is **aborted**. Do not reuse the old game (`index.html` at the repo root, `godot/`). Everything new lives in **`arena/`**.
- The game is **SUNBURNT**, an anime-inspired hero shooter. Roster: `C:\Users\Asus\Videos\SUNBURNT_Power_Roster_V1.pdf` (22 heroes; 6 are in the game).
- References:
  - Gunplay: Steader's UE5 third-person multiplayer shooter.
  - Melee: Kingdom Hearts 3, no gore.
  - Look: Arcane-style **digital painting**. The light does the art direction. This is NOT oil painting and NOT a screen filter.
- The **user tests in game**. Do not spend tokens testing in the browser; run `node --check` on the module and hand it over.
- **Nothing is committed yet.** `arena/` is untracked; branch `codex/market-map-level`.

## Run
- Server: `.claude/launch.json` config `astra` runs `python -m http.server 8000` from the repo root.
- Game: http://localhost:8000/arena/
- Syntax check (from `arena/`): extract the module script with `sed -n '/<script type="module">/,/<\/script>/p' index.html | sed '1d;$d' > m.mjs`, then run `node --check m.mjs`.

## Files
| Path | What |
|---|---|
| `arena/index.html` | The whole game: one file, three.js 0.160 via importmap (`three` + `three/addons/`) |
| `arena/fx/` | KanaWorks SAKUGA VFX, 90 flipbooks. The license requires the on-screen credit "VFX: KanaWorks_AI (@KanaWorks_AI)" |
| `arena/anim/UAL1_Standard.glb`, `UAL2_Standard.glb` | Quaternius Universal Animation Library 1+2 (CC0). Mannequin + 85 clips |
| `arena/anim/dps/*.fbx` | Dynamic Parkour System clips (MIT; Mixamo animations), 35 FBX, retargeted at load |
| `arena/models/hero_girl.glb` | Tripo character (Mixamo rig). Used by every hero except Ricardo |
| `arena/models/ricardo.glb`, `ricardo_rage.glb` | Ricardo, and enraged Ricardo (shown while his X `IRA` is active) |
| `arena/models/scifi_sword.glb` | Sword for blade heroes without their own melee model, and for the duelist enemy |
| `arena/models/weapons/*.glb` | 23 weapon models. Originals in `C:\Users\Asus\Videos\chracter sheet\WEAPONS\GLB MODELS` |
| `arena/luts/Cinematic-Teal.cube` | Colour LUT (`lutAmt`, default 0.35) |

## Systems (search these names in `arena/index.html`)
- **Combat**:
  - Hitstop, witch time, posture/break, parry/block on F, sword clash and struggle.
  - Enemy attack tokens, LOS flanking, grenades vs cover camping.
  - Gears-style cover on Q.
- **Melee combo tree** (`MOVES`, `tryMove`): L = LMB, R = RMB.
  - Chains: `L L L`, `L R` RISING, `L L R` WHIRL, `L L R R` RUSH, `L L L R` BREAKER (unblockable).
  - R with no chain: wide spin on the ground (`wideAtk`, cooldown), dive in the air.
  - Air: `L L L` or S+LMB = dive slam (`startPlunge`/`plungeLand`).
- **Feel**: squash & stretch springs (`kick`, `squash`), camera punch, impact flash, red hit-direction wedge. The parry ring cues were removed at the user's request (screen too crowded).
- **Parkour**, adaptive to any box in `boxes`:
  - Wall run, wall jump and wall-jump chains, wall slide, mantle (`updateParkour`).
  - Ledge hang / shimmy / hop / climb / drop / climb-down (`grabProbe`, `startHang`, `hangStep`, `hangJump`, `hangDrop`, `tryClimbDown`).
  - Floating boxes via `addBox(..., y0)`.
- **Animation**:
  - A hidden UAL mannequin (`makeActor`, `updateActor`, `playerAnim`, `enemyAnim`) runs every clip and all IK: wall-run arm (`wallPose`), ledge hands (`hangAlign`), two-handed guns.
  - The visible Tripo skin copies its pose every frame (`buildSkin`, `useSkin`, `driveSkin`, `updateSkin`) via a shared T-pose.
  - DPS FBX clips are retargeted at load (`loadDPS`, `retarget`).
  - Measured constants: `HITF` (hit frames), `NATIVE` (loop speeds).
- **Weapons**:
  - `WEAPON_DEFS` gives role and length in m; `HERO_KIT` says which hero carries what.
  - `fitWeapon` places a model in the hand automatically via PCA: thin end = handle/muzzle; the gun's top follows the thumb side.
  - Gauntlets mount on hand bones (`S.gaR/gaL`), the left one mirrored.
  - Fine-tune sliders: `wpnR*`, `gunR*`, `gauntR*`, `gauntScale`.
- **Look**:
  - `paintMat()` is the only lit material. It has a camera-relative key rig for characters, warm light / cool tinted shadow, designed terminator, per-material response (skin, hair, fabric, metal read from the texture) and a selective rim.
  - Post: bloom, grade, LUT. The Kuwahara oil filter exists but is OFF (`paintRadius` 0); the user rejected the oil look.
  - Ground brush strokes and a stroke-painted sky (ported idea from "Women with Parasol").
  - Palettes `paintPreset` 0–5 come from the user's "Paleta de luz y sombra" guide; `palInt` 0/1/2 = subtle/medium/dramatic.
- **Photo mode**: P toggles it.
  - Freezes the game (F toggles freeze) and hides the HUD.
  - Free camera: WASD, Q/E, Shift for speed, wheel zoom, Z/C roll, R reset roll.
  - K saves a PNG.
- **Tuning panel**: Tab. Values persist in localStorage `sunburntTune`.
- **Dev hook**: `window.arenaDebug.view(yaw, mode)` and `arenaDebug.T`.

## Open bug (the user's last question)
> "why does it keep holding their melee weapons when you change to the ranged"

Not investigated yet. Where to look:
- **Visibility** is set each frame in `updatePlayer`:
  - `meleePivot.visible = showMelee && H.look !== 'fists'`
  - `gunPivot.visible = gunL.visible = !showMelee`
  - `fistL.visible = fistR.visible = fists`
  - with `showMelee = isMelee() || mel.busy || blocking`.
- **Gauntlets** take `fistR.visible` in `driveSkin` (`S.gaR.visible = S.gaL.visible = fistR.visible`).
- **Suspects**:
  - Buffs with `forceMelee` (IRA, MODO NIÑA) may make `isMelee()` true while the HUD says gun.
  - `mel.busy` may stay true.
  - `updatePlayer` returns early (`P.seq`, or dt 0 in photo freeze) before the visibility lines, so they don't update.
  - Something outside `meleePivot`/`fistR` isn't hidden, e.g. the sword clone added elsewhere.
- Reproduce in game, then fix at the single visibility block.

## Not done / next
- The other 16 heroes and their models (all heroes except Ricardo use the girl). Weapons for future heroes are already in `WEAPON_DEFS`: Jenny, Andrés, Mau, Tefa, Armando…
- Secondary weapons; support heroes need allies/bots; waves and style rank.
- Hand contact on ledges and walls is approximate on skins whose proportions differ from the mannequin.
- Skin/hair/metal detection is a colour/height guess; Tripo material IDs would make it exact.
- Real performance has not been measured (the browser pane was hidden and throttled).
- Commit `arena/` when the user asks (large: FX ~245 MB, models, anims).

## Later on 2026-11-26
- **ASTRA menus**: title/pause, hero select and controls (`#menu`, `showMenu`/`drawMenu`). Design guide: `docs/astra/ASTRA-design-language.pdf`.
- **Frame drop on bullet hits, fixed**: `loadFx` now calls `renderer.initTexture` and keeps the base atlas. Before, disposing the last per-hit clone deleted the GPU texture and every hit re-uploaded the 2048² atlas.
- **Less floaty air combat**: gravity 30, airHang 2.6, airFloat 0.4, juggleVel 3.5, launchVel 10.5. Saved tuning still at the old defaults is migrated on load (`OLD_T`/`OLD_H`).
- **New FX**: KanaWorks stays only for the bullet impact. Everything else uses:
  - `sheet(name, pos, o)`: the user's painted sheets from `../fx/sprites` (`SHEET_DEF`, `SHEET_PAL`).
  - BattleFX (Binbun3D, CC0), ported from Godot: `bfxSlash`, `bfxSwing`, `bfxShell`, `bfxRing`. `auraFx` is now shell + ring + `ult_start`.
- **Heroes**: General Ismael (Tank) added, with `models/ismael.glb` and E/X from the roster PDF. Mario uses `models/mario.glb` (the Tripo file the user sent, in the squad jacket). Ismael has no AK-47 or drumstick models yet: he carries `riffle_variant` and the baton placeholder.
- **Fiorella bow animations**: from the Human Archer Animations pack (Kevin Iglesias; royalty-free, commercial use OK, no attribution required).
  - `arena/anim/bow/bow.glb` holds the actions Idle, Hold, Load and Release, exported with headless Blender from the pack's .blend. The FBX files crash three's FBXLoader.
  - The rig is a T-pose facing +Z, like Mixamo. Only its `B-` deform bones are mapped (`ARCHER2MIX`); the control bones are skipped.
  - In game: BOW_Hold while aiming (the chest bends with pitch), BOW_Idle otherwise, and `bowShot` plays Release then Load within each shot's cooldown.
- **Rule from the user: no coloured sprites.** The arena only uses the black-and-white sheets in `SHEET_DEF`; colour comes from `SHEET_PAL` or the tint. The 47 coloured sheets stay in `fx/sprites/` for the old game, but don't use them in the arena.

## 2026-11-27
- **Combos no longer cross the map**:
  - Only the opener lunges up to `lungeRange`; later hits in a chain reach 3 m.
  - `meleeKnock` 3 → 1.2.
  - Juggled enemies are held in the air (horizontal damping 6 for 0.6 s after a hit).
  - airHang 2, airFloat 0.6, juggleVel 3. `OLD_T`/`OLD_H` migrate any saved value that still sits on an old default.
- **Special-move auras dimmed**: in `auraFx` the shell is at op 0.16, the ring at op 0.45, and `ult_start` at op 0.45. `sheet()` and `bfxRing()` take `op` and `emission`.
- **Ismael**:
  - `models/weapons/drumstick.glb`, one clone in each hand via the new left-hand slot `meleeL` (holders `A.mlh`/`S.mlh`).
  - Attacks use the Mixamo "Dual Weapon Combo" (`anim/dual_combo.glb`, anim-only, exported with headless Blender), cut into four strikes (`DUAL_SEG`/`DUAL_OF`), each timed to land on the move's active frame.
- **Jenny**: new Duelist on `models/jenny.glb`, with E Lluvia de Armas and X Arsenal from the roster.
- **Connie**: now on `models/connie.glb`.
- **Tefa**: new Assassin on the original girl model at 1.5 m.
  - Passive Flotando: hovers 0.45 m with a bob, uses the Jump_Loop pose instead of a walk, and keeps full air control.
  - E Destello: 8 m blink that stops at walls.
  - X Punto de Encuentro: 1 s channel, teleport, 35 damage shockwave, +20% speed.
  - Dual daggers using the same combo as Ismael.
- **LevitationAnimationsDEMO.zip** is a compiled Unreal demo (exe + cooked .pak), not source animations; it can't be ported. Tefa's float is procedural until the real FBX pack is available.
- **Confirmed by the user**: Tefa = `hero_girl.glb`. The Jenny and Connie files are right. Mario stays on `models/mario.glb`. Tefa's blades are `dagger.glb`.
- **Grip flips**: `WEAPON_DEFS` takes a third value, `flip`, for models whose thinner end isn't the handle. drumstick and dagger use it.
- **Tefa's strikes are upper-body only** (`upper: !!H.float` in `playerAtkAnim`); her legs keep the float pose.
- **Still open**: the melee weapon stays visible after switching to the gun (seen on Tefa). The visibility line looks right; it needs a live check, and the user hasn't approved browser debugging yet.
- **Paused mid-debug (melee stays out after switching to the gun, Tefa)**:
  - The game loop is now `loop()` → `frame(dt, draw)`, with no gameplay change.
  - `window.arenaDebug` exposes `setHero`, `setMode`, `closeMenu`, `HEROES`, `P`, `scene`, `weapons{}`, `mode`/`mel`/`pt`/`menuOn`/`hitstop` getters and `step(n)`, which runs n frames without rendering.
  - Headless Chrome doesn't tick requestAnimationFrame, so drive the test with `step()`.
  - Next step: switch melee → gun on Tefa, then walk `scene` for visible meshes whose ancestors include a `userData.model` melee clone, and see which holder they hang from.
- **Tefa's float, second pass** (refs: Marvel Rivals Scarlet Witch hover and Iron Man cruise):
  - Base clip is now Idle_Loop; Jump_Loop made her arms look like she was falling.
  - `floatBody`: hover, lean up to 0.62 rad by forward speed (most when sprinting), bank up to 0.35 rad when strafing, pivot at the hips, no lean while aiming.
  - `floatPose`: legs together, soft knees, toes down, trailing back with speed. Arms out at rest, swept back at speed, only when no upper-body clip is playing. A sprinting floater drops the pistol-idle upper clip so her arms are free.
  - The bone rotation signs are worked out from the rig's axes, not seen in game yet. If an arm or leg bends the wrong way, flip that sign in `floatPose`.
- **Sprint attack**: `MOVES.S` (SPRINT STRIKE). `tryMove` opens with it when you press L while sprinting on the ground outside a chain. It rushes 9 m/s through the target, knock 22, launch 3, ×1.6 damage.
- **Wall splat**: `collide()` records `ent.wallHit {n, sp}`. An enemy hit within the last second that reaches a wall faster than 9 m/s gets `wallSplat`:
  - Pinned for 1.1 s, facing away from the wall, flattened (`e.group.scale` 1.12/1.04/0.55).
  - Takes 8 + speed damage (max 40) and +25 posture.
  - Then peels off, drops and gets up through the `launched` flag.
- **Ranks (user)**: Gral. Ismael (top rank; Ricardo takes orders from him) and Cmdte. Ricardo, abbreviated, same order as the PDF.
- **Ismael's power sprites** (user's sheets, black-and-white, 4×3, red palette): `isma_armor` plays when E is cast; `isma_charge` plays on X's final ground strike. `isma_armor_team`/`isma_armor_team2` are loaded for teammates who receive the armour, not used yet. Beat Zone was dropped (he no longer has that power).
- **Armadura aura**: `armorAura(pos, dur)` loops `isma_armor_team` + `isma_armor_team2` (sheet `loop` option) on whoever wears the armour. It's called for Ismael now; call it for each ally in range once teammates or bots exist.
- **New heroes**:
  - **Cap. Andrés** (Tank): `models/andres.glb`, Wrist Blaster `hand_blaster_andres`, Bo Staff `bo_staff_andres`.
    - E Capi Refuerzo: armour 0.75 + regen 12 for 6 s. `andres_charge` bursts on cast; `capiAura` loops `andres_rany1`/`andres_rany2`.
    - X Capi Barrera: 6 m bubble for 8 s (`barriers`, `inBarrier`, `barrierPush`, `tickBarriers`). Enemies are pushed to the edge, enemy shots inside are destroyed, the player heals 15/s inside. `andres_barrera` plays on cast plus a dim shell and ring. Grenades are not blocked yet.
  - **Kelly** (Support): `models/kelly.glb`, quiet SMG, sci-fi sword placeholder (no SMG or katana models for her yet), no menu art yet.
    - E ¡A la Orden! auto-picks a protocol via `kellyAssist`: under 45% HP → Restauración (regen), hurt in the last 2 s → Protección (`P.shield` 60), otherwise Impulso. The roster says the player chooses, but the user confirmed the auto-pick (2026-11-27).
    - X: assist pulse every 1.5 s for 8 s.
- **Sara** now uses `models/sara.glb`. **Connie** holds `models/weapons/katana_connie.glb`; grip flip not checked yet.
- **Enemies**: brawler → `models/enemies/brawler.glb`, gunner → `models/enemies/ranger.glb` (`ENEMY_SKIN`, `loadEnemySkins`). `buildSkin(root, h, A)` now takes any actor; `driveSkin(e)` runs per enemy.
- **Sounds**: all synth tones are replaced by samples in `arena/snd` (`SND_NAMES`, `play()`, `sfx` table): 400 Sounds Pack, Shooter Warfare magazine out/in, and the project's `rs_rifle`/`rs_heavy`/`rs_boom` for shots and explosions. Menu clicks use `sfx.ui`. No Retro or 8-bit files.
- **Heights (user)**: Ricardo, Ismael and Andrés 1.83 m, Ricardo berserk 2.10 m (2.80 was too big), Kelly, Connie and Jenny 1.60 m, Sara 1.55 m, Tefa 1.40 m, Mario 1.70 m (`SKIN_FILES`).

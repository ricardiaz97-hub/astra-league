# Handoff: Olocuilta finale, car park, ships, weapons, civilians (2026-12-04)

All changes are in `index.html` and are uncommitted. gh-pages has not been republished. The new models are untracked (never commit or gitignore them).

## New models (copied from the user's folder, short ASCII names)
- `models/weapons/`: `rifle_futur.glb` (assault rifle with scope), `assault.glb` (carbine), `blaster.glb` (it is a pump shotgun), `revolver.glb`, `launcher.glb`, `sword.glb`.
- `models/ships/`: `mothership.glb` (the team's mothership), `pod.glb` (the escape pod).
- `models/civ/`: `chef_f`, `peasant_f`, `man_a`, `man_b`, `baker`, `young_m`, `woman`, `kid`, `lady`, `refugee_f`.
  - All are Tripo exports with a Mixamo rig and no clips, normalised to a 1 m box.
  - `man_a` and `man_b` are byte-identical (the pack has the same file twice). Both are used.

## What changed
1. **Defence waves** (`startDefence`, `storyTickDefence`, `defCap`)
   - Before: a truck every 25 s with up to 14 robots, and nothing capped how many stood at once.
   - Now: a drop every 10 s (29 drops) of 2–5 robots, about the same total (113 against 108).
   - Each drop is cut to fit a cap on live robots: 7, then 9 below 3:00 left, then 11 in the last minute. Big duelists come first in their drop, so they are never the ones cut.
   - Climbers come over the north fence on odd drops from drop 8. A squad comes up the south road on every third drop from drop 16.
   - **Dead story robots are now removed** (`updateStory`, 2.5 s after death). Before, every dead robot stayed in `enemies[]`, still animated and skinned each frame. This was most of the logic cost.
2. **Car park** (`PARK`, the Z7 block in `buildOlocuilta`, the CAR PARK block in `planEnv`)
   - It is now 72 × 60 m (x 40..112, z −128..−188). Before it was 50 × 42.
   - The protection zone is a ring of jersey barriers (radius 13, solid) in the middle, with a painted yellow line. It has openings to the south-west (the civilians' way in), the east and the north.
   - The first-aid tent stands inside the ring, and the landing circle is at its centre.
   - Isma holds the ring's west side. The zone trigger, checkpoint, `SAFE` points, climbers and cutscene cameras all follow `PARK`.
   - The old U of barriers is gone.
3. **City around the car park** (`planEnv`, `dressOlocuilta`)
   - A street runs along the north side and another down the east side, with street lights, 2 lamps, cones and litter.
   - The streets are lined with the urban pack's flats and the hangar, all instanced through `put`.
   - The plain window blocks moved back to form a second row.
   - The floor plane went from 420 to 600 m, so it no longer ends in a violet strip in front of the buildings.
4. **Weapons** (`WEAPON_DEFS`, `HERO_KIT`)
   - Sizes: shotgun 0.95 m, rifle 0.9, carbine 0.8, revolver 0.3, launcher 1.1, sword 1.15.
   - All six new files came in backwards, so every one has `flip: true` in `WEAPON_DEFS`.
   - Models are mapped by the weapon's name in the kit (user: the shotgun must not be Ricardo's main):
     - Ricardo: carbine (`assault`, "SKAR") main; the shotgun (`blaster`) only as his secondary "Shotgun".
     - Mauricio: shotgun main (his gun is named Shotgun), launcher as his secondary Rocket Launcher.
     - Rebe: shotgun main, revolver as her secondary Revolver.
     - Wilber and Milena: the rifle. Kelly and Isma: the carbine; Kelly also has the sword.
     - Tamara is back on `hand_gun` (dual).
   - AI allies use the same kit. The old files stay in the folder.
   - Checked in the pane after the flip: Ricardo's carbine, the shotgun and the launcher point forward.
5. **Mothership and pod** (`loadShip`, `evacArrive`, `evacShoot`, `evacTick`, `cineShip`)
   - When the clock hits 0, the mothership (64 m) glides in from the east and holds over the car park. From 3 s it fires a cyan beam every 0.35 s, and each beam kills one robot.
   - The pod (10 m) drops at 5 s and fires an orange beam every 0.5 s. It waits at 7 m while anything still stands, then lands in the ring.
   - Civilians wait beside the landing spot and walk aboard once it lands. "Sube a la cápsula" comes up when everyone is aboard or the 60 s run out.
   - In the end cutscene the pod lifts into the mothership and the mothership leaves west.
   - If a ship file fails to load, a grey box stands in for it, so the level can still be finished.
   - The 6 extra robots that used to spawn at the start of boarding are gone.
6. **Civilians** (`CIV_FILES`, `skinCiv`, `civAnim`)
   - Each of the 16 civilians wears one of the user's models over a mannequin, the same way as the heroes and robots. The lost girl is `kid`, and the 15 adults cycle through the other 9 models.
   - Animation: the hiding groups crouch, the wounded lie still (first frame of `LayToIdle`), and the rest walk or jog where they are sent.
   - They animate on alternate frames, half of them each frame.
7. `hiddenMat` is now `{ visible: false }`. Before, every character's invisible hitbox capsule and visor still cost 2 empty draw calls.

8. **Second pass (user, same day)**
   - Enemies drop in from all sides: each drop picks random points 9–16 m outside the ring (`ring()` in `startDefence`). Before, they all came from x 34 on the west road. The climbers and the south squad are unchanged.
   - Civilians stay 0.9 m apart (`updateCivilians`), except while walking into the pod. Their waypoints are spread ±2.25 m (it was ±1.1), and each walks at 85–115 % speed, so a group no longer moves as one body.
   - The striped plank barrier and the two bollards at the west gate are gone.
   - New buildings: a lit street at z −118 south of the car park, with two rows of flats behind it (z −96 and −70). West of the avenue there are three rows (x −26, −84, −120), facing it.
   - The civilian animation was checked in code: their bones move, at 30 Hz on alternate frames. The user likes the stop-motion look, so it was left as it is.
   - Not checked by eye: the new buildings were not seen in the pane (the cutscenes kept taking over the camera). Their positions were only checked against the `facade` blocks.

## Numbers
- Setup: browser pane at 1024×768, dpr 1.25, background tab. The player stood still (worst case: no kills), allies fought, and civilians were made invulnerable.
- ms is the median frame including the GPU (readPixels). Logic is `frame()` without drawing.

| s left | before: alive / ms / logic | after: alive / ms / logic |
|---|---|---|
| 287 | 1 / 26.1 / 1.9 | 3 / 35.4 / 4.7 |
| 197–199 | 9 / 30.3 / 5.9 | 7 / 36.2 / 5.7 |
| 137–139 | 22 / 59.3 / 14.1 | 9 / 37.4 / 5.9 |
| 76–79 | 38 / 55.3 / 22.1 | 9 / 37.4 / 6.1 |
| 47–49 | 64 / 73.0 / 30.8 | 11 / 38.2 / 6.4 |
| 17–19 | **76 / 111.1 / 31.6** | **11 / 38.2 / 7.8** |
| boarding, ships firing | n/a | 9 → 0 robots in about 4 s, 37 ms; 32–33 ms once clear |

- The early-phase cost went up by about 9 ms. The 16 skinned civilians cost about 3 ms of logic and about 5 ms of GPU, against pills before.
- `dynRes` absorbs this on a slow GPU. To get it back, the civilians would need lighter meshes (they are 10–13k triangles each).

## Not checked
- Not played by hand. Everything was driven with `arenaDebug.step`.
- Not checked on a phone.
- No look from inside the ring during a real fight. Enemy pathing around the ring barriers was not watched.
- The revolver and sword grip are only roughly checked. If one sits wrong, add `flip`/`gripF` in `WEAPON_DEFS`.

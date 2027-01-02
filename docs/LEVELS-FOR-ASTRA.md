# SUNBURNT: how we build levels (guide for Astra)

(SUNBURNT is the game. ASTRA LEAGUE was its earlier name; "Astralig" in the Bible is a dictation mistake for it. The squad is called **Philly**. Where the Bible says Ahuachapán, it is the countryside of Olocuilta.)

You (Astra) and Claude build this campaign together. This file is the shared agreement: the story so far, the new missions, how a level is made, and who touches what. If something here and the code disagree, the code is right: fix this file.

Real examples, best first: `hotel/` (level 3, the user's favourite so far), `docs/HOTEL-AURORA.md` (its building guide), `sewer/` (level 2). Do not copy level 1: it lives inside `index.html` and was built the old way.

---

## 0. How we work, and why

**The story that exists is closed.** Levels 1, 2 and 3 are built, voiced and approved. Nothing in them is rewritten: not the plot, not the lines, not Batacas. New missions grow out of what is there. If a new idea clashes with the built story, the new idea changes.

**A place first, a level second.** Before drawing a room, answer: what was this place on a normal day, who was here, and what happened the night the robots came? The cover, the blocked door and the way through come out of that answer. In the hotel, the tables are still laid for a hundred because everyone left in one evening, and those tables are the cover.

**Believable beats symmetrical.** Real places are repaired, extended and worn on one side. Two equal halves look like an arena.

**The landmark leads.** The player sees the goal early, loses it, and finds it again bigger. The hotel shows itself from the street, disappears on the road, and then fills the sky.

**Tension and breath.** Quiet, a hint, a fight, a consequence, quiet. The lobby of the hotel has no enemies when you first walk in, and that is why it works.

**One new thing at a time.** A mission teaches one idea, tests it, then mixes it with what the player already knows.

**Opponents with a reason.** A robot guards something, patrols something or waits for someone. We write the reason next to it in the code. If we cannot write it, the robot goes.

**Light tells the truth.** Every light has a source. Light shows where to go and what matters. We solve darkness with where the light is, not with more of it.

**Small truths over big speeches.** Eleven marks on a wall say more about Batacas than a monologue.

**Reuse before building.** Look first for a helper, a model, an effect or a sound the game already has. New systems are the most expensive thing we can ask for: each mission should need one at most.

**Data first.** The plan is numbers in one file that every zone shares. Move a wall there and everything follows. That is also what lets the checks run without opening the game.

**Grey before beautiful.** Walk it in plain blocks, fix the route, then dress it. Then finish ONE zone completely and let the user judge it before doing the rest.

**Prove it.** A check walks the whole map and finds the places nobody can reach. Then we look at it, then we play it. "It should work" is not done.

**The user decides.** They play it, they say what feels wrong, and we look for the cause instead of arguing. Say plainly what was not tested. What they already like stays.

What we learned the hard way:
- The first hotel was too empty, too dark and nobody knew where to go, although the map was good. Guidance is part of the design, not a fix at the end.
- Cutting the number of enemies made it feel empty. Better enemies, not fewer.
- Many little glowing lamps looked amateur. Few strong ones looked real.
- A painted picture as a background showed. Real instanced houses and hills did not.
- Very glossy floors hurt the painted look and the reading of the scene.

---

## 1. The campaign

| # | Mission | State |
|---|---|---|
| 1 | Mercado de Olocuilta: get the civilians out | built |
| 2 | Alcantarillas: under the city, chased by the beast | built |
| 3 | Hotel Aurora: the message Batacas left | built |
| 4 | **Tierra Adentro**: rural evacuation and forest | new |
| 5 | **Por Encima de las Nubes**: the mountain and Centinela | new |
| 6 | **La Última Luz**: the shelter | new |
| 7 | **Recuperemos Nuestra Ciudad**: the advance through San Salvador | new |
| 8 | **Ascensión**: Plaza Salvador del Mundo and the beam | new |
| next | Inside the mothership | another volume |

The story of 4 to 8 is in `docs/CAMPAIGN-BIBLE-V02.md`. How it fits the built game, what clashes and the order of work are in `docs/ROADMAP-CAMPAIGN-4-8.md` (waiting for the user's OK).

The PDF in `Ricardo And Chats Story Mode/` is the OLD four-level plan. Use it for mood only.

### What the player knows when level 4 starts
- Robots invaded El Salvador. Their mothership hangs over the city.
- The squad: the hero the player picked plus two allies. **Kelly** is only a voice on the radio: never show her in the field.
- **Batacas (Wilber Gil)** was one of ours. He hid eleven days in room 304, hurt and alone, and got the information out. He is dead. He is a tribute to a real friend of the author: every line about him is warm and respectful. He is NOT the playable hero called Wilber.
- His message: the ship has a **service hatch under its belly. It opens every 40 minutes** and stays open "lo que dura un cigarro".
- The squad has seen the ship. They know it is the target and that they are not ready. They regroup, and people come first. (Only one line at the end of level 3 changes for this.)

### Threads the new missions must pick up
1. The 40-minute hatch is a clock and the real way in. Level 8 should use it, so that Batacas's eleven days of counting are what gets them inside.
2. The enemies are **robots**, never "aliens". Their ship is "la nave".
3. "The agent" is Batacas. Name him, little and well.
4. His drumsticks and chalk marks belong to level 3. They can be remembered, not repeated as a system.

### How people talk
Spanish from El Salvador, short, human, a little humour under pressure. One idea per line, at most about 12 words. Nobody explains the plot to someone who already knows it. Lines of levels 1 to 3 are never changed. Only Ricardo has a recorded voice: every new line he can say costs a recording.

---

## 2. Who does what

| Astra | Claude |
|---|---|
| Story, beats and dialogue of each mission | Everything in `index.html` |
| Map design: plan, rooms, route, heights | Player, weapons, enemies' brains, shader, effects, menus |
| The level's own folder (section 5) | Shared kits: `sewer/kit.js`, `hotel/kit.js` |
| Its guide `docs/<LEVEL>.md` | Hooking the level into the game, menu, checkpoints, loading |
| Storyboards | Final performance and play test |

Rules that keep us from breaking each other's work:
- **One level at a time**, and only one of us editing a file at a time.
- Astra does not edit `index.html`, `foes.js`, `gouache.js`, `paintfx.js` or the two kits. If you need something from them, write it in the level's guide under **"Needs from Claude"** with one line on what and why.
- Claude does not redesign Astra's map. If something cannot work, he says so in the same guide under **"Questions for Astra"**.
- Nobody commits, pushes, or makes paid generations without the user's word. The repository is public.
- Never draw illustrations or invent art in code. If a picture, model or texture is missing, list it under **"Needs from the user"**.

---

## 3. The order of work (each step waits for the user's OK)

1. **Mission sheet** (one page, section 4). No code.
2. **Plan**: a top view with real metres, the route numbered, and the same as data (`plan.js`).
3. **Grey box**: floors, walls, stairs, cover, doors. The walk test passes.
4. **Fights and story**: posts, waves, pickups, lines, markers.
5. **Dressing and light**: one zone finished first. The user judges it, then the rest follow.
6. Claude hooks it in, measures it and plays it through.

---

## 4. Mission sheet (fill this in first)

```
MISSION n: name
Where / time of day / weather:
One sentence: what the squad wants, and what goes wrong:
What is new for the player here (one thing, not five):
Visual idea of the level (one image repeated and growing):
Starts with (picks up from the last mission):
Ends with (what makes us need the next one):

ROUTE  zone | what happens | size in metres | floor height | how you leave it
A ...
B ...

FIGHTS  zone | who | why they are there | what makes this fight different
QUIET MOMENTS  where | what we see or hear
OBJECTIVES  the exact Spanish text on screen, in order
LINES  who | text in Spanish | when
GUNS AND AMMO  where, and why that gun there
Needs from Claude / Needs from the user:
```

Aim for 5 to 7 zones and 15 to 25 minutes. Never two big fights in a row without a breath.

---

## 5. How a level is made in code

Each level is a folder with the same shape as `hotel/`:

| File | What it holds |
|---|---|
| `plan.js` | Numbers everyone shares: floor heights, `ZONES`, main walls, roofs, what is seen from where |
| `index.js` | Puts sky and zones together; exports the level object, `build…(c)` and `…Flow(c)` |
| `zoneA.js` … | One per zone: `build(K)` makes the place, `flow(K)` makes things happen |
| `fights.js` | Table of fights (place, condition, waves, lines) and `PICKUPS` |
| `garrison.js` | Robots at their posts before you arrive, each with its **reason** in words |
| `guide.js` | `NODES` and `LINKS`: the places on the way, used by the marker and the floor arrows |
| `sky.js`, `around.js` | Sky, and the instanced world around the level |

Suggested folders: `rural/`, `montana/`, `refugio/`, `ciudad/`, `ascenso/`. The plaza is one file used by both 7 and 8.

### Space
- Metres. **North is -z.** x is east. y is up. Characters are 1.8 m.
- The engine has a floor at y 0. Put your lowest ground at 1.5 or higher.
- A zone: `A: { name: 'Calle', r: [x0, z0, x1, z1], h: topHeight, spawn: [x, z, floorY] }`.
- `places` and `join` say which zones can be seen from which. What cannot be seen is not drawn. **Plan real blockers between zones** (a bend, a hill, a building), or everything is drawn at once and the game gets slow.
- **Colliders are boxes along the axes**, plus ramps. There is no free-form terrain. Hills are made of steps and ramps with the drawn ground over them: see the road in `hotel/plan.js` (`ROAD`) and `hotel/zoneB.js`. This matters a lot for the mountain.
- The level must stay inside about 240 m from the centre.

### Sizes that work with the shoulder camera
- Corridors 4 m wide or more. Ceilings 4 m or more. Doors at least 2.5 x 3.4 m.
- Low cover 0.95 to 1.2 m, high cover 2 m or more, 4 to 7 m apart, never closing the whole width.
- Two ways into every fighting space.
- Stairs rise 0.27 per step at most (robots climb 0.34 at most).
- Nothing sticks out between 1.2 and 2.2 m high near the main path. Nothing can trap the player.

### What the player can do (design for all of it)
| Move | Reach |
|---|---|
| Jump, then double jump | about 1.7 m, then about 3 m |
| Gancho (also pulls enemies) | 34 m to a surface, 26 m to an enemy |
| JetPack | climbs about 11 m |
| Eco | 16 m, and back within 3.5 s |
| Propulsor de pulso | about 3.8 m up |
| Vector | turns all the speed you carry |
| Wall run, slide, climb ledges | always |

So a low wall never closes a route. Close it with a gate (`K.gate` + `S.open`), a full-height wall, or the edge of the map. The player carries **one** movement gear, so every route must also be possible with none of them.

### Building helpers
Read `hotel/kit.js` and `sewer/kit.js` once, then `hotel/zoneA.js` (outdoors) and `hotel/zoneC.js` (courtyard) to see them in use. The list with explanations is in `docs/HOTEL-AURORA.md`, section Helpers. The ones you will use all the time:
- Ground and walls: `K.slab`, `K.hwall`, `K.lid`, `K.stairs`, `K.ramp`, `K.rail`, `K.sol` (an invisible solid).
- Things: `K.prop`, `K.car`, `K.plant`, `K.bush`, `K.palm`, `K.cloth`, `K.sign`.
- Light, always next to something that could give it: `K.lantern`, `K.post`, `K.lamp`.
- Play: `K.gate`, `K.hold(x, y, z, { label, secs, on })` (hold T to do something).
- `G.box`, `G.turn`, `G.tube`, `G.slope`, `G.face` for anything modelled.

### Enemies
Types: `peon` (weak, runs at you), `gunner` (shoots from cover), `brawler` (heavy), `duelist` (sword duel). Options: `sniper`, `boss`, `post`, `route` (patrol), `looks`, `wait` (ambush).
```js
['gunner', x, z, floorY, { route: [[x, z], [x, z]] }, 'why this robot is here']
```
- The user wants **opponents, not crowds**: fights that mean something, robots that take cover, dash and throw grenades. Neither empty nor unfair.
- Every robot has a reason to stand where it stands. No reason, no robot.
- Keep about 8 to 12 alive at once.

### Ammo and guns
In story there is no weapons menu: you start with rifle and pistol, and find the rest. A gun appears beside each `'ult'` pickup and ammo beside each `'health'` pickup, by themselves. Place those two with the fights in mind. The energy guns recharge alone, so a place with little ammo is a good place for one.

### Story calls
```js
c.story.objective('MISIÓN 4', 'Texto corto');
c.story.say([c.line(0, 'aliado 1'), c.line(1, 'aliado 2'), c.KELLY('radio')]);
c.setCheckpoint(x, z, y);
```
`line(0)` and `line(1)` are whoever the player brought, so those lines must work for any hero.

### Showing the way
One goal on screen at a time. In the first version of the hotel the user got lost; the marker, the arrows on the floor and the lamps along the route fixed it. Light and composition should point the way before the marker does.

---

## 6. Look
- Hand-painted gouache: strong shapes, real blacks, visible brush. No cel shading, no neon haze, no floating glow balls.
- Few strong lights, each from a source you can point at. Dark is fine; black and unreadable is not. Do not fix a dark corner by raising every lamp.
- Surfaces mostly matte.
- Full, lived-in, asymmetric places. Every space answers "who was here and what happened". Detail in three sizes: big, medium, small.
- It is El Salvador: real architecture, plants, signs and things. Ask the user for photos instead of guessing.
- The world continues past the edge of the map. It must never look like a model on a table.
- Effects are white, translucent or the hero's colour.

## 7. Limits (the laptop has an integrated graphics chip)
- At most about 45,000 faces per zone, 9 lamps per zone, 3 visible light beams.
- Repeated things (trees, houses, coffee plants, cars) are **instanced**: see `hotel/around.js`.
- Must also work on a phone.
- Open maps are the risk: the rural mission and the monument need bends, trees and buildings that block the view.

## 8. Checks before you hand over
- Copy `tools/hotel-check.mjs` to `tools/<level>-check.mjs`. It builds the level without a browser and proves that every place can be reached, every robot stands on free ground and no marker points through a wall. It must end in "all good".
- LF line endings. Never a `//` comment in the middle of a one-line block.
- For code questions run `graphify query "<question>"` first; after changing code, `graphify update .`

---

## 9. Keep the new missions different from each other
- **4** moves: a ride, then on foot through settlements, forest and river. Level 1 was already "protect people and wait for the ship".
- **5** climbs: each stop shows more of the country below, and the ship. Then a closed laboratory, the opposite feeling.
- **6** stays, but not with a clock: several sectors, people to move, power to restore.
- **7** advances: each street you free stays yours.
- **8** rises: low gravity, always with "up" as up. The monument is a real and loved place: treat it with respect.

## Needs from Claude
(when a level is ready: the loader in `index.html`, its entry in the story menu, smart enemies switched on for it, `#nivelN` to start it directly)

## Questions for Astra
(none yet)

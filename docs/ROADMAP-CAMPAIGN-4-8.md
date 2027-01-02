# Roadmap: levels 4 to 8

Draft for the user's OK (2027-01-02). Nothing here is built. Source: `docs/CAMPAIGN-BIBLE-V02.md`, checked against the code of that day.

## Rules
- Levels 1 and 2: untouched. Level 3: untouched except one line of its last scene.
- From the Bible we take the story of levels 4 to 8. Where it clashes with the built game, the built game wins.
- Existing names on screen stay (Mercado de Olocuilta, Alcantarillas, Hotel Aurora).

## Level 3: the one change
In the last scene (`hotel/zoneG.js`, `ending`) Kelly says "Para entrar necesitan algo que vuele. Y creo que sé dónde hay uno." That line sends the squad straight to the ship, so it is the one to replace. The shots, Batacas's recording and the two closing lines about his lamp stay.

Approved by the user, 2027-01-02 (their idea: that is the ship, we are not ready, regroup):
- KELLY: «Esa es la nave que hay que tumbar. Pero así no. Todavía no estamos listos.»
- KELLY: «Batacas dejó algo más: comunidades incomunicadas en las afueras de Olocuilta. Reagrúpense. Primero, esa gente.»

Centinela is better first mentioned in level 4, when the core is found: two new ideas in one closing scene is one too many. Kelly has no recorded voice, so nothing has to be generated. After the scene the level goes on to level 4, the same way level 2 goes on to level 3.

## What we already have

| Needed | What exists | Ready? |
|---|---|---|
| Level loading, squad carried over, menu entry | `startHotel`, `nextLevel`, mission list | Yes, but written level by level: turn into one table |
| Lines, radio, objectives, subtitles, scenes with depth of field | `story`, `cine` | Yes |
| Fights by area, patrols, ambushes, snipers, alarms, traps | `hotel/fights.js`, `garrison.js`, `foes.js` | Yes; smart enemies must be switched on for the new levels |
| Checkpoints, gates, "hold T" actions, ammo, found guns | hotel and sewer kits | Yes |
| Marker and floor arrows | `hotel/guide.js` | Needs to be made general: it is tied to the hotel |
| Civilians | 10 models; they walk from safe point to safe point | Tied to the market's points and its "5 dead = fail" rule: needs to be made general |
| Timed defence | level 1, 5 minutes | Tied to the car park. Level 6 should not repeat it anyway |
| Allies | 2 squad members, real fighters | Too expensive for an army: soldiers of level 7 must be simpler |
| World around the map, instanced | `hotel/around.js` | Yes, as a pattern. New: forest, coffee, mountain, city |
| Mothership and its hatch | model, `hotel/zoneG.js` | Yes |
| Burning city, streets, buildings, cars | level 1 and the urban packs | Yes, good for level 7 |
| Vehicles you ride | nothing | **New** |
| Low gravity | one gravity number, used in few places | Small, new |
| Gravity in other directions | nothing | Not needed: see level 8 |

## Conflicts with the built game, and what I propose

1. **"Aliens".** The built game always says robots. Keep robots and "la nave". The harvesting machine is theirs.
2. **Batacas.** The Bible calls him "the agent" and speaks of his sacrifice. He is Batacas, he died hiding in room 304 after getting the information out. Level 8's "Lo logramos, compañero" should name him: «Lo logramos, Batacas.»
3. **The hatch.** His message says the belly hatch opens every 40 minutes. The Bible's way in is a hangar and a beam. Use both: Centinela opens the way up the beam, and the squad must arrive while the hatch is open. Then his eleven days of counting are what gets them in.
4. **Who speaks.** "Squad lead", "driver" and "squad member" become the two allies the player brought, so the lines must fit any hero. COMMS is Kelly. Scientist, civilian and soldier stay unnamed.
5. **Ricardo is the only recorded voice.** Any new line he can say needs a recording. Kelly and unnamed people can be text only.
6. **The name.** "Astralig" in the Bible is a dictation mistake for ASTRA LEAGUE, the earlier name of the game (now SUNBURNT). The squad is called **Philly** (user, 2027-01-02), so the last line is «Philly, vamos.»
7. **Two defences.** Level 1 already ends holding a place for five minutes. Level 6 must be different: several sectors, people to move, power to restore, no big clock.
8. **Convoy.** The game has no driving. See below.
9. **Movement gear.** One at a time, chosen at the start of each mission. New ones are unlocked along the campaign.

## The levels

**4. Tierra Adentro** (the countryside of Olocuilta and its forest; NOT Ahuachapán: the user keeps it in Olocuilta). The Humvee follows a fixed road by itself while you look, aim and shoot freely: a ride, not driving. It gives the feeling for a small part of the cost, and works on a phone. On foot: two settlements, the broken crossing, river and ravine, the harvester. Ride again at the end, now protecting the convoy.
**How the forest is made (the user's plan, 2027-01-02):** few stylized low-poly models, instanced by the hundred, hard culling, and the painted shader plus hand-painted textures doing the heavy lifting. The money goes into design: shapes, composition, light and colour, not detail.
- What costs here is pixels more than triangles: the painted shader runs on every one, and see-through leaves stacked on each other pay several times. So leaves are solid, chunky shapes, not cut-out pictures on flat cards, except a few near the camera.
- About 8 to 12 plants in total, each with a strong silhouette, varied by size, turn and tint. Far ones get a simpler version.
- Clearings, bends, trunks and ravine walls close the view, so culling has something to cull.
- First step of the level: one clearing finished and measured on the laptop, before making the rest.

**5. Por Encima de las Nubes** (mountain). The climb outside, then the laboratory inside. Fog is our friend: it hides distance and saves drawing. Hills are made of steps and ramps, so the climb is ledges, stairs, bridges and roads, not free slopes. Wind is a push in marked places, shown by cloth and mist.
*Biggest risk: looking like a real mountain with box ground.*

**6. La Última Luz** (shelter). Mostly a large interior, so it is the cheapest to draw. Quiet part first. The people you saved are there (a number carried from level 4, nothing more complicated). Then sectors under attack.
*Biggest risk: many people at once. About 8 that move, the rest still and simple.*

**7. Recuperemos Nuestra Ciudad** (San Salvador at dawn). Blocks that open one after another, allies filling each street you free. The soldiers are simple: they hold places and shoot for show. At most about 10 robots and 6 soldiers alive.
*Biggest risk: wide streets with long views. Turns, smoke, buses and barricades cut them.*

**8. Ascensión** (Plaza Salvador del Mundo and the beam). The plaza is built ONCE and used by 7 (its end) and 8. In the beam: low gravity and a lift upwards between floating pieces, always with "up" as up. Turning gravity sideways would mean rewriting movement, camera and collisions, and the scene does not need it.
*Biggest risk: the climb feeling floaty or unfair. Prototype it in plain blocks early.*

## Order of work
Each step ends with something the user can play or look at.

0. **Level 3 line** and the jump to level 4.
1. **Shared base**: one table of levels; general guide, civilians and check; number of rescued people carried between levels. Levels 1 to 3 must play exactly as before.
2. **Two rough tests** in plain blocks: the Humvee ride and the climb in the beam. They are the unknowns. If one is not fun, we change the story early, while it is cheap.
3. **Level 4**: mission sheet, plan, grey box, fights and lines, one finished zone for approval, the rest.
4. **Level 5**, same steps.
5. **Level 6**, same steps.
6. **Plaza**, then **level 7**, then **level 8**.
7. Voices and sounds, a full play through of all eight, and difficulty.

Map design and lines can go one level ahead (Astra) while the previous level is being built (Claude).

## Performance limits
- The hotel's limits stay: about 45,000 faces and 9 lamps per zone, 3 visible beams.
- About 10 to 12 robots alive, simple soldiers and still civilians on top of that only after measuring.
- Forest: plants drawn in one go, few kinds, nothing solid except trunks near the path.
- Daylight (levels 4 and 7) is new: the three built levels are night or dusk. The look needs its own test with the painted shader before dressing anything.
- Each level loads on a fresh page, so levels do not add up in memory.

## Needed from the user
- Models: Humvee; Centinela; the harvesting machine and its core; a scientist; a resistance soldier (one or two); the monument of El Salvador del Mundo.
- Photos or references: the countryside around Olocuilta, La Quilta, a mountain and its cloud forest, a shelter, the plaza from several sides.
- Later: Ricardo's new lines with the voice clone, and the sounds.

## Decided
- The Humvee is a ride: it drives itself, you look, aim and shoot (user, 2027-01-02).
- The forest is stylized, low-poly and instanced (user, 2027-01-02).

- The squad is Philly. The two Kelly lines are approved. Level 4 stays in Olocuilta (user, 2027-01-02).
- Movement gear: unlocked along the way, one picked at the start of the mission (user, 2027-01-02).
- Crowds (soldiers, civilians, far robots) can be instanced with their animation too: everything moves at 18 poses a second, so poses can be baked once and shared (user's idea). To be tested before level 6.

## Next session
Design before building. The two that need the most thought are level 4 (the forest is more open) and level 7 (the last push through the city): route, landmarks, what blocks the view, where each fight is and why.
Still to decide: which gear is unlocked where.

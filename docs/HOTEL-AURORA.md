# Nivel 3 · Hotel Aurora: building guide

Start it with `#nivel3` (or `?zone=D#nivel3` to begin in a zone). Code: `hotel/plan.js` (numbers everybody shares), `kit.js` (building helpers), `sky.js`, `index.js`, `fight.js` (ambush and three-part fight), `zoneA.js`..`zoneG.js`, each `build(K)` + `flow(K)`. Check without a browser: `node tools/hotel-check.mjs D` (add `--map` to see it from above).
Play it through without hands (in the page): `tools/hotel-play.js`, then `await hotelPlay()`. Stills and frame times: `tools/hotel-shots.js`.
Metres, north = -z. Floors: F0 24, F1 30, F2 35.5, eaves TOP 40.5, pool bottom POOL 20.5. Characters 1.8 m.

## Look
Grand 1910 hotel, abandoned in one evening: cream cracked plaster, oxblood and gold, teal tile, dark wood, lilac torn curtains, ivy coming in through broken windows. Hand-painted, strong shapes, real blacks, few strong lamps each from a fixture you can see (2-5 per large room, different temperatures), moonlight violet from outside. Never evenly lit, no floating glow balls. Big and FULL spaces, asymmetric, with a history: every room answers "who was here and what happened". Detail at three sizes: big structure (beams, columns, stairs, collapsed ceilings), medium (furniture, counters, doors), small (papers, glasses, tiles, stains, leaves).

## Play
Shoulder camera: corridors >= 4 m wide, ceilings >= 4 m, doors >= 2.5 wide x 3.4 high, nothing hanging or sticking out between 1.2 and 2.2 m within 1.5 m of the main path. Low cover 0.95-1.2 m, high cover >= 2 m, 4-7 m apart, never blocking the whole width. Two ways into every fighting room. Stairs rise <= 0.27 per step (robots walk up 0.34 at most), ramps are fine. Nothing may trap the player.

**Finding the way** (`guide.js`, `fight.js`): one goal on screen at a time ("Pista 1 de 3"), chalk arrows on the floor along the route, and the oil lamps of Batacas beside it. The arrows hide only while a robot that has seen you is close and on the same floor.
**Dark, not black**: bounce light from each lamp and eyes that adapt (`index.js`), lighter wallpaper and wood (`kit.js`). Do not raise the lamps to fix a dark corner.
**Around the level** (`around.js`): the hills, streets, houses, trees and fires are instanced, 8 draws in all, about 1-2 ms a frame on the dev laptop.

## Helpers (read kit.js and ../sewer/kit.js once for signatures; zoneA.js and zoneC.js show them in use)
K.slab floor · K.hwall wall with openings · K.lid ceiling · K.stairs / K.ramp / K.rail / K.balustrade · K.corinth / K.column · K.lantern / K.lamp / K.light (only next to a drawn fixture) · K.prop(name of the market pack, x,y,z,ry,s,solid): chair chair_red table bench bag carton planter wood_box crate_r crate_y bin_rust utility_box hang_lamp wall_lamp... (names in models/env/urban_mercado.json) · K.plant / K.bush / K.ivyWall · K.cloth (moving curtains, sheets) · K.M.windowAt / awning / neon · K.sign · K.gate(id,...) + S.open(id) · K.hold(x,y,z,{label,secs,r,when,on}) hold T · c.decal(name,x,y,z,w,h,ry,flat) · G.* (archKit) for anything modelled: box with bevel, turn (lathe), tube, arch, slope, face.
Materials: plaster conc walk pave piedra wood metal rust glass glow cloth ktile terr brick tile tapiz alfombra medallon cuadro (2x2 atlas of four oil paintings: give `uv`). `glow` only for bulbs, flames, screens.
Colliders: K.sol(x0,y0,z0,x1,y1,z1,surf). Anything that must stop lamp light starts at y 0.5 and reaches the ceiling; floors and furniture start at 0.7 or at their own height. Build what you stand on and bump into with colliders that match the drawing; small things get none.
G.at(x,y,z,ry) sets a local frame for what follows; G.wp(x,y,z) converts to world; go back with G.at(0,0,0). K.* helpers reset the frame, so call G.at again after one.
The walls in plan.WALLS are already built with both faces; do not rebuild them, decorate them. You build floors, ceilings, partitions, stairs and everything inside.

## Who builds what
**D Vestíbulo y recepción** x -44..15, z -146..-106.6.
- Lobby x -15..15, double height to 45. Enter through the glass arch (x -4.5..4.5, z -106). NO enemies: the quiet before. Grand oxblood-carpet stair up to a landing at F1 on the north side, splitting to a gallery at F1 along the west, north and east sides (>= 4 m wide), with iron/stone balustrade. Gallery doors: z -116..-113 in both side walls. Chandelier (one fell and lies on the floor), check-in island of suitcases, dining tables still laid, a radio playing (c.noxEmit('hotel/radio', () => position, {...}) as in sewer zones), grand piano, medallion floor, paintings, a tree or ivy through the broken roof glass, water stain. West door z -128..-122 (reception), east door z -126..-122.5 (kitchen).
- Reception and manager's office x -44..-15.4, F0: long wooden counter, key rack with pigeonholes, safe, lift cage stuck between floors, back office. Clue 1. Doors in its south wall: x -42..-38.5 (dining room, F) and x -30.6..-27 (arcade).
- Its first floor (F1): a corridor from the gallery door z -116..-113 to the opening x -30.6..-27 in the south wall, plus a library/card room. Everything above F1 closed by a ceiling at F2 or lower.
**E Cocina y ala este** x 15..44.
- Kitchen x 15.4..44, z -146..-106.6, F0: cooking islands (cover), extraction hoods, hanging pans, cold room, service lift. Clue 2. Doors: west z -126..-122.5 (lobby), south x 27..30.6 (arcade) and x 34..38 (service corridor), east x 44, z -120..-116 (side yard, gate id 'Y' closed until the escape).
- First floor: corridor from the lobby gallery door to the opening x 27..30.6 at F1, which leads to the east loggia (x 26..31, z -106..-42.6), plus linen/staff rooms.
- East wing behind the arcade, x 31.4..44, z -106..-42.6: F0 laundry and service corridor (doors z -62..-59 and -98..-95 to the arcade); F1 ruined bedrooms with a collapsed floor and a hole down to F0 (doors z -58..-55.5, -96..-93.5). Stairs between F0 and F1. The loggia floor itself is built by C; its front fell in two places.
- Tunnel: TUNNEL [18,-95,36,-90], floor POOL, ceiling at 23.5, from the pool's service door (gate 'P', built by C) under the courtyard: pipes, pumps, steam; then stairs up inside the east wing into the F0 service corridor, which leads north to the kitchen and out to the side yard.
**F Ala oeste** x -44..-26, z -106..-42.6.
- F0 ballroom/dining hall x -44..-31.4: laid tables, stage, fallen beam; doors to the arcade as in WALLS, north door x -42..-38.5.
- F1: loggia x -31..-26 (floor by C) and bedrooms x -44..-31.4 behind it; one holds clue 3. Stairs from F0 to F1 and F1 to F2, >= 3 m wide. Gate id 'S' closes the stair to F2 until the three clues are found.
- F2 x -44..-26.4: wide corridor with wrecked bedrooms to **room 304** at the south end (z -58..-42.6), the lit room: lamp, desk, radio set, map wall, a mattress, a tripod telescope at the south window (x -35.3). The last message is here. Its east balcony door (z -47.5..-44.5) opens over the courtyard: build a broken balcony slab outside it at F2 (x -26..-23.4) and a second one at F1 (same z, x -26..-23.4), the way down.
**G Patio lateral** x 44.6..92, z -150..-60: service yard at F0 on the cliff: delivery van, generator, water tank tower, laundry lines, low walls, a belvedere at the east edge over the burning city. The sky and the ship fill the view. Level ends at the belvedere (x ~84, z ~-105). East and north edges: cliff with parapet and K.M.limit.

## Story calls (S = K.S)
`S.clue('recepcion'|'cocina'|'balcon', [lines])` when a clue is taken (K.hold on). `S.ambush()` when the message in 304 is taken. Lines: `c.line(0|1, text)` squad, `c.KELLY(text)` radio, `c.story.say([...])`. Spanish, short, human. The dead squad member is **Wilber Gil, "Batacas"** (a tribute to a real friend of the author: keep every line about him warm and respectful). He got the information out and hid here eleven days; he lit the lamp for the squad, and the robots left it lit as bait.
- Recepción: the guest book, last entry in Batacas's hand: "304. Una noche." eleven times. - Cocina: one plate washed, ten tins, a bandage: he was alone and hurt. - Balcón: his patch, an aerial made of coat hangers pointing at the ship.
- 304 (found on tape, voice as c.KELLY-style story.say text from "BATACAS"): who he was, that the ship has a service hatch under its belly that opens every 40 minutes, "no dejen la luz prendida".
Encounters: only E (kitchen, one small fight of 2 waves when entering from either side), and F (F2 corridor, one small patrol). The big fight is fight.js, not yours.
Since 1 Jan (user: nothing guided the player, too few fights): `hotel/fights.js` is the table of the other fights on the way and the pickups; `hotel/guide.js` has the marker that leads door by door (NODES/LINKS: add a place there if you add a room), Batacas's chalk marks (MARKS) and the five pairs of drumsticks to find (STICKS). `tools/hotel-check.mjs` without a zone checks that the guide never points through a wall and that every robot and pickup stands on free, reachable ground.

## Limits
Dev laptop has an integrated GPU: at most ~45,000 `faces` per zone in the check's last line, lamps <= 9 per zone, vol (visible beam) on at most 3. Repeat with care: chandeliers and chairs add up. LF line endings, no `//` inside a one-line block. Same compact style as the other zone files.

## Defensa del hotel (reja, patio y vestíbulo)

- `hotel/garrison.js`: puestos con su razón, rondas, alarma y refuerzos, barricadas, trampas (cargas con cable, cable con campana), emboscada de la radio y candelabro que cae al dispararle.
- `foes.js`: cómo piensan los robots en el nivel 3 y el campo de entrenamiento. Los números para ajustar la dificultad están arriba, en `TUNE`. El mercado y las alcantarillas siguen con los enemigos de siempre.
- Duelos: un bloqueo a tiempo (F) acaba con el brawler; al duelista, choque y bloqueo, o dos bloqueos; al que manda, dos bloqueos.
- `tools/hotel-check.mjs` revisa puestos, rondas, trampas y coberturas; `tools/hotel-fight.js` mide la pelea del patio; `tools/hotel-play.js` juega el nivel completo.

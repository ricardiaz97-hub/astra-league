# SUNBURNT: the hotel is occupied

You are the lead level designer, combat designer and gameplay programmer on SUNBURNT, a browser hero shooter (three.js, over-the-shoulder camera, guns plus each hero's melee, wall-running, a grappling hook, and a squad of allies). Turn Hotel Aurora (story level 3) from an empty building with fights in it into **an enemy stronghold you have to break into**, held by robots good enough to have taken the world.

## The goal

Today we waltz in. Nobody watches the road, nobody guards the door, nothing is rigged. That makes no sense: these robots are winning the war.

The player should feel three things, in this order:
1. **"They were here before me."** Lookouts, patrols, checkpoints and traps, all in place before I arrive.
2. **"They know what they're doing."** They cover each other, flank, dodge, flush me out and call for help.
3. **"I beat them because I was good."** I spotted the sniper, broke the patrol, parried the blade.

This is **not** an easier or emptier level. It should be denser, tenser and harder than now, and still fair. The player does not want extreme difficulty or constant deaths. They also don't want the same walk-up robots in bigger piles: the pressure comes from better enemies in places that make sense.

## Why the robots are here

Use this to decide every placement. If you can't say why a robot is standing there, move it.

- **Batacas**, a dead squad mate, hid in this hotel for eleven days and got information about their ship out to the squad. The robots came looking for him and his transmitter, and they stayed.
- **They still haven't found the transmitter.** So some are searching: turning over rooms, guarding doors, holding the stairs to the top floor.
- **They know his squad will come.** They left his lamp burning in room 304 as bait. Outside they defend the hotel like soldiers. The closer you get to 304, the more it feels like they are letting you through.
- **Batacas is still helping.** His chalk marks already lead the way. Now a second mark, a chalk X, warns about the traps he knew. Keep everything about him warm and respectful: he is a tribute to a real friend of the author.

## What is wrong today

Read in the code on 1 Jan 2027. Search by name, since line numbers move.

| What the player feels | Why |
|---|---|
| We walk right in | A fight's robots **do not exist** until the player steps on its trigger (`runFights`, `encounter`, `spawnFoe`) |
| No patrols, no surprise | `spawnFoe` sets `e.alert = STORY.on`, so story robots are born knowing where you are. The patrol and noticing code in `updateEnemies` already exists and the story never uses it |
| They come out of nowhere | Many drop from the sky or the ceiling |
| No snipers, no traps | Neither exists in the game |
| A crowd walking at you | 75 of the 132 robots placed in the hotel are `peon`: 30 health, no gun, forming a ring around you |
| Shooters die too quickly | A story `gunner` has 120 health: six rifle hits, about half a second. Three quick hits already stagger it and cancel its burst |
| They barely use cover | One role in three (`flanker`) always drops cover. `gunnerCover` ignores cover closer than 10 m to you or wider than 12 m, and a robot standing still behind a low box doesn't crouch |
| They barely dodge | `evade` only starts after a hit or near miss, then waits 3.5 to 6.5 s |
| Parry and clash don't pay | `clash` only works on the `duelist`, in the last 0.2 s of its swing. A parry never kills |

## 1. A living garrison

- **Robots are in place before you arrive.** Load each area's garrison when the player gets near, out of sight, standing, patrolling, searching or guarding. Nobody appears in view.
- **Three states everyone can read:** calm (doing a job), suspicious (stops, turns, walks over to look), alert (fights and calls the others).
- **Patrols of two or three** walk real routes: round the courtyard, along the galleries, between kitchen and laundry. The player can wait, go round, split them or strike first.
- **The alarm matters.** One robot tries to raise it, and the player has about 3 s to stop it. If it sounds, that area's reserve comes **through real doors and stairs**, with a recorded alarm. Reserves are limited, never endless. Without the alarm, they stay at their posts and you meet them later.
- **Getting in quietly is a choice, never required.** Going in loud must be just as much fun.
- Robots dropping from the ship is a special event for the big courtyard battle and the escape, not how every fight starts.

## 2. Who holds the hotel

Keep roughly the same number of robots in the level as now. Change **what they are, where they are and how they fight**.

- **Scout (replaces the hotel's `peon`):** light armour and a short rifle. Patrols, raises the alarm, shoots from cover. Falls fast if you catch it, dangerous if it gets away. Never walks at you with its bare hands.
- **Rifleman (`gunner`):**
  - Crouches fully behind cover, leans out, fires, moves to a new spot.
  - Dashes 3 m sideways when caught in the open or held in your sights for about half a second.
  - Throws a grenade if you hold one spot for about 3 s.
  - One pins you while another moves round.
- **Sniper (new):**
  - Holds a high post with a long view. Gives itself away with a lens glint and a thin sight line for about 1.2 s before it fires. Hits very hard.
  - Breaking its line, moving at the right moment or shooting it first all work. Its nest can always be reached by stairs or the grappling hook.
  - If you get close, it leaves the rifle and runs to a second post or draws a blade.
- **Breaker (`brawler`):** armoured. Charges when you reload or stay pinned. One clean parry opens it and the counter kills it.
- **Blade (`duelist`):** the duel. Swings meet and lock, you push apart, you parry, it dies. Without a clash, the first parry breaks its guard and the second kills.
- **Captain (one per big area, built from an existing type):** tougher, with a clearly different shape. While it lives, the group flanks and pushes together. Kill it and they lose their order for a few seconds.

Melee stays a duel: one robot commits to you while the others shoot or reposition. Nobody circles you at walking pace.

## 3. Traps

Every trap can be **seen, heard, avoided and used against them**. Reuse what the hotel already has before modelling anything new.

- **Tripwire charge:** in doorways and on stairs. Step over it, shoot it from afar, or lure a patrol through it.
- **Bell wire:** cutlery and a reception bell on a string. Does no damage, but raises the alarm.
- **The radio in the lobby:** it is already playing. Now it is a lure: walk up to it and you step into the sights of the gallery.
- **The chandelier over the grand stair:** shoot its chain and it falls on whoever is below. They can do it to you.
- **Gas in the kitchen:** an open stove hissing. Gunfire sets it off, for either side.
- **Rotten floor in the east wing:** it creaks and then gives way to the room below. A shortcut if you know, an ambush if you don't.
- **Steam in the tunnel:** bursts from the pipes in a rhythm. Hides you and hurts anyone in it.

Show each trap once in a safe way before it can hurt. A trap never kills from full health and never blocks the only way forward.

## 4. Place by place

Each place tells one story and asks one question. Confirm positions against `hotel/plan.js` and the zone files.

| Place | What the robots are doing | What the player faces |
|---|---|---|
| **Street** | A checkpoint stops anyone leaving the city | A patrol with its back to you: your first chance to strike first |
| **Winding road** | A sniper covers the long stretch; the bus is their roadblock | Move from cover to cover while the glint tracks you, then take the nest |
| **Hotel gate and courtyard** | The main defence: sniper at roof height, a patrol round the pool, riflemen in the arcades, a captain on the portico | Break in. At least three ways: straight through, along the west arcade into the ballroom, or along the east arcade into the laundry |
| **Lobby** | Too quiet. The radio plays. Riflemen wait in the gallery | You notice the trap, or you walk into it |
| **Reception** | Searching Batacas's things: drawers out, guest book open | Interrupt the search before the alarm |
| **Kitchen** | A work post with a breaker, and gas leaking | Fight without firing at the wrong thing, or do it on purpose |
| **Laundry** | One blade between the hanging sheets | A duel: you see its shape before you see it |
| **Ballroom** | Resting garrison, tables turned over as cover | The biggest firefight indoors, with a captain |
| **West balcony** | A lookout watches the courtyard from above | Take it, and its view is yours |
| **Corridor to 304** | Guards who fall back, and traps already disarmed. **It is too easy, and someone in the squad says so** | Dread. They want you to go in |
| **Room 304 and the courtyard** | The bait closes: every exit taken, snipers on the roofs | The big battle, earned |
| **Tunnel and escape** | They seal the way out: steam, charges, pursuers behind | Run, and use their traps against them |

After each place is taken, it **stays taken**: bodies, broken cover, an open door. The return of robots to a cleared area must have a visible reason.

## 5. Hard but fair

- Up to **8 robots fighting you** at once in big spaces and 5 in rooms. The rest of the garrison is at its posts.
- At most **3 shooting at you at the same moment**, plus the sniper. The others move, reload or flank.
- A rifleman lasts 1.5 to 3 s in a real exchange. A clean headshot is always worth it.
- No single hit takes more than 25% of your health, except the sniper: up to 40%, always announced.
- Nothing hits from off screen without a sound and the damage-direction mark.
- One live grenade at a time, with at least 1.5 s to get clear.
- Under 30% health, fewer of them shoot at once. They keep moving, so it never looks like mercy.
- A checkpoint before every big fight, and healing where a careful player would look for it.
- The squad helps and calls out what it sees ("¡Francotirador, arriba!"), but at least 60% of the kills are the player's.
- **Target:** a decent player dies a few times in the whole level, knows why each time, and wants to go again.

## 6. How to build it

1. **Foundation:** garrisons that exist before you arrive, with patrol, suspicion and alarm.
2. **First slice to play:** the **hotel gate, the courtyard and the lobby**, with one sniper, one patrol, riflemen in cover, one blade, one tripwire and the radio lure. **Stop and let the user play it.** Feel is their call.
3. **Then** the road, the interiors, 304 and the escape, one place at a time.

Extend what exists: `TYPES`, `ATKS`, `BODY`, `direct`, `gunnerCover`, `evade`, `updateEnemies`, `wake`, `alertNoise`, `clash`, `playerDefend`, `tryExecute`, `encounter`, and the table in `hotel/fights.js`. No second AI system.

The enemy code is shared by every level. Put new behaviour behind a per-level switch, on for the training field and level 3 only. The market level is approved and must play exactly as it does now.

## Limits

- Keep the hotel's look and layout: the user loves both. Add defences to it, don't redesign it.
- Every light comes from a real fixture. No glow orbs, no sprite sheets, no cel-shaded effects. Recorded sounds only: no synth beeps, no laser sounds.
- Don't draw scenery or illustrations in code. If a model or animation is missing, ask for it. Check the cost first and ask before any large generation.
- On-screen text and dialogue in Spanish, short and human.
- Keep the shared guns, each hero's melee and the current movement.
- Don't touch `gouache.js`, `paintfx.js`, `printfx.js` or the renderer and graphics options: another session owns them.
- In `index.html`, make small exact edits, re-read right before each one, and never add a `//` comment mid-line.
- It must run on the laptop's Intel Iris Plus and in phone mode. Robots far away or out of sight think and animate less. Measure before and after.
- Do not commit, push, stash, reset or switch branches.
- Follow `AGENTS.md` (run `graphify query` before searching).

## Done when

- [ ] The user has played the first slice and says it feels like breaking into an enemy stronghold.
- [ ] Nobody can walk from the street to the lobby without being watched, challenged or having to sneak.
- [ ] No robot appears in view, apart from the announced drops from the ship.
- [ ] Every robot, sniper and trap has a one-line reason written next to it in the table.
- [ ] Every trap can be seen or heard first, avoided, and used against the robots. Every sniper nest can be reached.
- [ ] The courtyard can be beaten by at least three routes, quietly or loudly.
- [ ] Riflemen spend at least half the fight in cover. A parry kills a breaker; a clash and a parry kill a blade.
- [ ] `node tools/hotel-check.mjs` says "all good", including the new posts, routes and traps. `tools/hotel-play.js` finishes the level with no errors.
- [ ] The market and sewer levels play as before.

The numbers are starting points. Change any of them when playing shows a better one, and say what changed and why.

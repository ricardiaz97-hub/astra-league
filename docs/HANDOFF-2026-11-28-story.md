# Handoff — 2026-11-28 — SUNBURNT: story level 1 + Vidrio Solar UI

This is the starting point for the next session. `docs/HANDOFF-2026-11-27-arena.md` has the full log of 27 Nov (system names, coordinates, every change); read it when you need detail.

## Testing rule (from the user)
- **The user tests everything in game and sends screenshots.** Don't play-test, load the game in the browser pane, or render headless screenshots to check your work.
- When a change needs testing, end the turn with a short list of what to test and where, then wait for the user's report and screenshots.
- Allowed checks:
  - Syntax: from `arena/`, `sed -n '/<script type="module">/,/<\/script>/p' index.html | sed '1d;$d' > m.mjs && node --check m.mjs`.
  - Static checks: model names against the `arena/models/env/*.json` manifests, files exist.
- Not caught by `node --check`:
  - A mid-line `//` eats the rest of the line, so put comments on their own line.
  - Runtime references to removed elements or IDs. Grep for them after renaming or removing anything.

## Run
- Server: `.claude/launch.json` config `astra`, which runs `python tools/serve.py 8000` (sends `Cache-Control: no-store`, so a normal refresh is enough). Game: http://localhost:8000/arena/
- Title → **HISTORIA** starts level 1; **ARENA** is the old sandbox. `#story` in the URL auto-starts the story.
- Nothing is committed. Branch `codex/market-map-level`; `arena/` is untracked. Commit only when the user asks.

## State
- **UI is Vidrio Solar** (artifact https://claude.ai/artifact/GefdyotYt4on8XDVri8acm, skill `vidrio-solar` now available). It replaced ASTRA.
  - Title, hero select and HUD are restyled and in Spanish. Fonts are in `arena/fonts/`.
  - The story HUD API is `story`: `objective`, `toast`, `civilians`, `timer`, `say` (dialogue with portrait and choices).
- **Story level 1, Mercado de Olocuilta** (design doc `Downloads/Mapa Mercado de Olocuilta — Documento de diseño de nivel.pdf`):
  - Full flow: Z0 plaza → Z7 car park, E01–E07, 16 civilians in 4 groups, the girl, wounded (hold T), the beam, the collapse and crack, 3 route points, the 5:00 defence, boarding, end screen.
  - Night look: lamp pools in the paint shader (`STORY.lamps`, `nightFrame`), teal fog, a building canyon, iron arches, tarps, string lights.
  - Verticality: 22 m nave with a 10 m gallery and bridges; corridor walkway; plaza scaffold.
  - Environment packs (URBAN, cones, fences, PSX) are merged into `arena/models/env/` with `tools/glb-merge.js`; 125 distinct models are placed by `planEnv()` → `buildEnv()` (instanced).
  - Streets with a T-junction and curves at the plaza, an access road to the car-park gate, and a walkable overpass with a 48 m slope (deck at about 9 m).
  - User decisions: you play 1 hero (Ricardo/Jenny/Andrés) and the other 2 are AI; 16 civilians; the mission fails on the 5th death.
- **Arena (combat) changes from 27 Nov:**
  - Melee no longer shows with the gun (`blocking = !!keys.KeyF`, `syncWeapons()`).
  - Sprint attack launch (white flash → pause → impact sprites).
  - Big combat texts removed.
  - Speed lines replace the cyan dash (`ghost()`).
  - Concrete textures everywhere.
  - Roster at 16 (Milena with clones, Mauricio, Rebe, Tamara, Stef); new gun and UI sounds.

## Waiting on the user's in-game test (ask for screenshots)
1. The streets: the plaza T-junction and curves, the access road and T to the car-park gate. Do the curves point the right way?
2. The overpass: walk up the slope from the car-park side (x≈112, z≈-118) onto the deck. Does the slope line up with the deck?
3. Level 1 end to end with the packs placed: do civilians get stuck anywhere? (The last headless walkthrough before the streets reached 16/16.)
4. Not confirmed in game yet from earlier: Connie's katana grip, Fiorella's bow aim, Andrés's two-handed staff, Milena's kicks and clones, the 4 new heroes' powers, the sprint launch, the speed lines.

## Open / next
- AI allies (Jenny and Andrés) aren't in level 1 yet.
- Barricade HP in the car park, the end cutscene, and a way back to the arena without reloading.
- Open question for the user: which mob is the "stalker" that goes for civilians, and which is the big car-park enemy.
- Hero-select tabs, killfeed, unlock reveal and lite mode from Vidrio Solar aren't built.
- Stef and Tamara borrow the girl model (their GLBs are unrigged).

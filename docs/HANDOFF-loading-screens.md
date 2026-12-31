# Handoff: loading screens (2026-12-03)

Every wait in SUNBURNT now shows one loading screen, `#load`, in the CARTEL language: cream paper with the --slash4 brushes, a hero cutout from `textures/chars`, a big title and an ink tag, and a dark card holding the step, the bar, the counter, a clock and a tip. Nothing is committed and nothing is republished.

## How it works (all in `index.html`)

- **`#load` and `window.LDUI`** are in a classic `<script>` right after `#tune`. They draw the screen before three.js arrives.
  - `show`, `step`, `bar`, `warn`, `fail` and `hide`.
  - The clock ticks every 250 ms, so a long wait never looks frozen.
  - Tips rotate every 7 s.
  - Watchdog: if the module hasn't started 20 s after load (three.js from the CDN), the screen offers RECARGAR or SEGUIR ESPERANDO.
- **Real progress.** The code after the imports wraps `THREE.DefaultLoadingManager`'s `itemStart`, `itemEnd` and `itemError` and keeps the counts in `LDN`. Every GLTF, FBX, texture and LUT loader without its own manager is counted.
  - Sounds use plain `fetch`, so `loadSounds` and the `noxLoad`/`noxPump` pair report to the same manager by hand. They were what clogged the first story start: the browser allows 6 connections per host.
  - The step label comes from the path of the file that just finished (`LD_KIND`), and the file name sits under it.
  - `localStorage.sbLoad_<key>` remembers each wait's file count from last time, so the bar doesn't jump back as the chain discovers more files.
- **`ldGate(key, title, sub, work, o)`** queues waits one at a time (`ldQ`).
  - The screen appears after 300 ms, so fast loads never flash. `o.now` shows it at once and lets it paint before a heavy synchronous build.
  - A wait ends once `work()` has resolved and no file has been loading for 150 ms.
  - Then `renderer.compile(scene, camera)` and one `renderFrame()` run, so the first visible frame has its shaders and textures.
  - While `LD.on` is set, the game is paused (`pdt = 0`), keys are ignored and `closeMenu` is deferred: the menu stays up until the scene is complete.
- **Errors**
  - A failed model, clip or data file shows SEGUIR IGUAL or RECARGAR. A failed image or sound only gets a console warning, because a model's own texture path often fails harmlessly (`first_aid_kit_hr_3.png` in a PSX FBX).
  - If no file finishes in 20 s, a warning line appears and loading continues.
  - `ldFail` pauses the game, releases pointer lock and shows the message with buttons.

## Waits wired

| Wait | Gate | Before | Now |
|---|---|---|---|
| Boot | `boot`, `now` | Menu right away; you played with pills for about 10 s while the anims loaded | Screen from the first byte; counts about 100 files; the menu appears with anims and skin ready |
| HISTORIA | `story`, `now` (also `#story` after a failed mission) | Frozen menu 1–13 s, then pop-in | Screen paints, then a 1 s build, then about 250 files (sounds, textures, characters, weapons): about 5 s locally |
| ARENA templo | `map_templo`, `now` | Frozen menu 2.5 s, then pop-in | Screen, then build, then 29 files: about 3.4 s |
| ARENA campo | `map_campo` | Instant | Instant; no screen |
| Hero change (menu or H) | `hero_<id>` | "CARGANDO MODELO" plus mannequin | Screen only if it takes over 300 ms (Jenny cold: about 2 s, 18 files) |
| MULTIJUGADOR host | `mp`, `now` | Toasts | Load the network, connect to the server, room open (the hall loads alongside) |
| MULTIJUGADOR guest | `mp`, `now` | Toasts | Load the network, connect to the server, find the room, wait for the host, map |

Multiplayer:
- Every network step has a timeout of 15 s (`mpWait`, `ldTimeout` for the PeerJS import).
- The PeerJS errors (`mpErrText`) cover "Sala no encontrada", code in use, no server/internet, room full and host gone. They go through `mpFail`:
  - During a wait, the wait fails.
  - A guest who is cut off later gets the error screen.
  - A host keeps playing and gets a toast.
- Buttons are REINTENTAR (`mpRetry`; a host whose code was taken gets a new one), OTRO CÓDIGO (guest only: `mpReset` and back to the MULTIJUGADOR screen) and VOLVER AL MENÚ.

Bugs fixed on the way:
- The connection `close` guard: PeerJS nulls `c.provider` on close, so `mpConn` now remembers the peer it belongs to. Before this fix, a guest never noticed that the host had left.
- `mpHillMake` no longer runs twice on a retry.

`arenaDebug` now also exposes `ldGate` and `LDN`, for tests.

## Tested (preview `astra-2`, port 8002)

- **Boot:** real bar and steps; on close, 149 clips and `P.skin` are ready.
- **HISTORIA:** screenshot taken.
- **ARENA templo:** the first frame after `closeMenu` is complete; screenshot taken.
- **Hero swap:** to Jenny.
- **Missing model:** `arenaDebug.ldGate` with `models/no_existe.glb` shows the error, and SEGUIR IGUAL returns to the game.
- **2-tab room:**
  - Host creates, guest joins.
  - Wrong code ZZZZ shows "Sala no encontrada" in 1.2 s; OTRO CÓDIGO, then the right code, joins.
  - The host leaves and the guest's screen shows "Se perdió la conexión" at once.
- **Offline PeerJS:** a failing import (DNS) inside a gate shows the error with RECARGAR. The real `mpStart` catch has the same shape, but it was not run against a real offline network.
- **Console:** only the pointer-lock errors (the pane refuses it) and the forced DNS failure.

Not tested:
- Real network throttling: the pane has no throttle. The 20 s stall warning and the 15 s network timeouts were checked by reading the code only.
- The live gh-pages build.

## Published (user asked, 3 Dec)

- gh-pages commit `eda0a8f`, with only `index.html` changed.
- The Pages build was queued; it takes about 25 minutes.
- This time the commit is a child of `5678263` (a fast-forward), not a commit with no history: a force push was blocked. The tree is the same as the procedure in `HANDOFF-2026-12-03-multiplayer.md` builds.
- The Pages build finished, and the live `index.html` now serves the loading screen (checked with curl, after the CDN cache expired). It was not played live in a browser.

## Not covered

- Ricardo's rage skin is preloaded in play and stays outside the gates.
- Dialogue lines that run on `setTimeout` keep ticking while a gate pauses the game.

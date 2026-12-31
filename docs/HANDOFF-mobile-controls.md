# Handoff: CELULAR / PC picker + touch controls (2026-12-03)

All in `index.html`, uncommitted.

## Device picker
- New menu screen `data-s="device"` ("¿DÓNDE VAS A JUGAR?", 01 // CELULAR, 02 // PC). It shows on first start, right after the boot loading screen (the menu sits under `#load`).
- The choice is stored in `localStorage.sbDevice` (`mobile` | `pc`). When nothing is stored, the guess comes from `matchMedia('(pointer:coarse)')` (`devGuess`) and that button is drawn orange (`.sun`). Enter picks the guess.
- To change it later: CONTROLES → `CAMBIAR A CELULAR / PC` (also reachable from the pause menu) → the picker.
- The classic `LDUI` script adds `body.touch` before three.js loads, so the boot screen shows touch tips (`TTIPS`).

## How CELULAR works
- `setDevice(d)` toggles `body.touch` and `touchOn`. On mobile it overrides `canvas.requestPointerLock` and `document.exitPointerLock` with own properties that call `onLock(true/false)`. `onLock` is the old `pointerlockchange` body. `onLock(true)` runs in a `setTimeout`, like the real event, so `ldGate`'s `LD.on` is already set. PC deletes the overrides and uses the native ones, so no `menuAct` call site changed.
- `#touch` layer (before `#ui`, so dialog choices stay tappable):
  - Left 40% of the screen: a floating stick, mapped 8-way onto `keys.KeyW/A/S/D`. A full push forward sets `keys.ShiftLeft` (auto-sprint).
  - The rest of the screen: drag to look (`T.sens * 2.4` per px). Dragging from DISPARO also aims.
  - Buttons send synthetic events into the existing handlers: `keydown`/`keyup` on window, and `mousedown`/`mouseup` on the canvas for fire. All PC rules (LD.on, menus, dialogs, holds) still apply.
- Buttons: DISPARO (hold), SALTO (Space), DASH (C), GOLPE (V), PARRY (F, hold = block), E, X, R, ARMA (wheel cycle), T (grab / stabilize / revive, hold), II (pause).
- During a cutscene, any tap sends Enter (skip). The cutscene label reads "TOCA // SALTAR".
- Aim assist (`aimAssist`) runs only while firing on touch. It eases toward the nearest live foe within 0.35 rad and 45 m. It has no line-of-sight check (marked as a shortcut).
- HUD on touch:
  - `#help`, `#credit`, `#hero` and the photo hint are hidden.
  - HP, ammo and ult move to the top, and the objective and civilians panels shift down.
  - Portrait shows `#rotate` ("GIRA TU CELULAR").
  - The viewport meta blocks zoom and uses `viewport-fit=cover`. Button offsets use `env(safe-area-inset-*)`.
- `@media (max-height:500px)` compacts the sub-screens: headings, footers, the controls list and the MULTIJUGADOR card.

## Dropped on mobile
- Cover (Q), aim / charged shot (right-click, hold).
- Direct weapon keys 1/2/3, replaced by the ARMA cycle.
- Next hero (H), photo mode (P), tuning (Tab), emotes (G), slam (S + click).
- Slide still works: DASH while sprinting.

## Tested (browser pane on port 8002, 812x375 and the mobile preset)
- First start shows the picker. PC is pre-selected on desktop and CELULAR with the mobile preset (coarse pointer). The choice survives a reload.
- ARENA by tap:
  - The stick moves (6.2 m in 1 s), and dragging turns the camera.
  - Holding DISPARO fires (24 → 19) and aim assist pulls the offset from 0.315 to 0.034 rad.
  - SALTO jumps, R reloads, II pauses, and REANUDAR resumes.
- HISTORIA: squad → COMENZAR → a tap skips the cutscene → the HUD has no overlaps.
- MULTIJUGADOR: CREAR SALA by tap opened room AVAT. Joining with a code was not tested with a second peer.
- Portrait shows the rotate prompt. Picking PC leaves the native pointer lock, 18 keys and no touch layer.
- Console: no new errors. A `setPointerCapture` error came from synthetic test pointers and was fixed by removing that call.

## Not checked
- A real phone: iOS Safari has no `requestFullscreen` on iPhone, so the call is skipped. Thumb comfort and button sizes still need checking.
- The joystick's 8-way feel. Swap it for analog movement if it feels stiff.

## Update (2026-12-03, second pass)
- **Room code always visible.** `mpBoard()` now pins an orange CARTEL tag `.mpc` ("SALA XXXX") at the top of `#mpBoard` whenever `MP.code` is set. The status line below it drops the repeated `SALA XXXX · ` prefix. Errors from `mpFail` or player-count updates no longer remove the code. Tested on mobile 812x375: it sits at the top center, clear of HP, ammo and pause.
- **Keyboard hint bar removed.** The `#help` div and its CSS are deleted, including `body.story #help` and the touch rule. Nothing in the JS referenced it. CONTROLES still lists the keys.
- **Stronger aim assist.** `aimAssist` now runs every frame on touch, not only while firing.
  - While firing: a 0.55 rad cone, a `dt*9` pull and a full pitch pull.
  - While not firing: a light `dt*2` pull, only when a foe is within 0.15 rad.
  - Measured against a foe 16 m away: from 0.25 rad it ends at 0.059, and from 0.5 rad at 0.067 (the old cone ignored 0.5). The ~0.06 left over is the shoulder-camera offset. With no fire, an offset of 0.25 stays at 0.21 (no pull outside 0.15).
- **AO removed.** The `GTAOPass` import, `aoPass`, its composer pass, the `T.aoAmt` tuning slider and default, and `arenaDebug.aoPass` are all gone. The temple renders on PC with no errors.

## Phone pass (2026-12-03, after the user's iPhone Chrome screenshot; not published yet)
- **Scale by height.**
  - `tScale()` sets `--z = min(1, innerHeight/375)`. That is about 0.68 on an iPhone with the browser bar (about 250 px tall).
  - Every px in the `#touch` CSS is `calc(N * var(--u))`, where `--u` is `--z` px. The stick radius in JS uses `56 * tZ`.
  - `body.touch #ui` gets `zoom: var(--z)`.
- **Menus on short screens.**
  - The old `@media (max-width:700px)` rules now apply to portrait only. In landscape at 560 px wide they blew the title nav up to full width.
  - `max-height:500px`: title logo and nav are sized in vh only, the hero and squad grids use 6 columns at 12vh, and the stats card is scaled.
  - `max-height:320px`: the MP card, footer, loading box, picker, controls list and stats are scaled with `transform` from their anchor corner. `zoom` was tried first, but it threw right-anchored cards off screen.
- **One E.** The HUD's E (the one with the cooldown) sits over the touch E. The touch E is invisible but still takes the tap. `#abName` is hidden on touch.
- **Button outlines.** The octagon border is now an SVG background. The inset box-shadow lost the diagonal edges under clip-path.
- **Pause icon.** Two drawn bars; the italic "II" merged into one block on iPhone.
- **"Q cubrirse"** no longer shows on touch.
- **Room card (user, 3 Dec):** `#mpBoard` is hidden during play. `showMenu` moves it into `#menu`, so it shows bottom-left in the pause menu (code, scores, mode). `closeMenu` moves it back.
- **Meta tags:** `theme-color` ink, plus `apple-mobile-web-app-capable` and `mobile-web-app-capable` for full screen from the home screen.
- **Tested in the pane at 560x255 and 812x375:** title, MULTIJUGADOR, CONTROLES, HÉROES, squad, the loading screen, in-game HUD, and pause/resume with the room card.
- **Not tested:**
  - A real iPhone.
  - The cream side bars in the user's screenshot (probably the notch safe area in iOS Chrome). Not reproducible in the pane.

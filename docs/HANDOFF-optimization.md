# Handoff: crash, bug and performance pass (2026-12-03)

All changes are in `index.html` and are uncommitted. gh-pages has not been republished.

## How it was measured
- Browser pane, preview `astra-2` (port 8002).
- `bench()` runs `arenaDebug.step(1, true)` and then a 1-pixel `readPixels`, which forces the GPU to finish the frame. The figure is the median of 90 frames, CPU and GPU together, on this machine's integrated GPU.
- `arenaDebug` now also exposes `renderer`, `composer`, `sun` and `setQuality` for these measurements.

## Findings, worst first
1. **Decoded audio: 312 MB, 1406 buffers.** `updateNox` preloaded every `Footsteps*` and `Voice_*` file in the NOX pack (about 1200 files, decoded as 48 kHz float). Only about 200 are ever played. On a phone this is the most likely tab crash (iOS kills the tab).
2. **Textures in story mode: about 916 MB of GPU memory** (estimate: RGBA plus mips). That is 106 textures at 1024², 11 at 2048², one at 4096² and three 2000×667 backdrops. It is too much for a phone.
3. **The renderer is fill-rate bound, not CPU bound.** The game logic (`frame` without drawing) costs 0.7–1 ms. Drawing costs about 25 ms at 1024×768 with dpr 1.25. Halving the resolution brings it to 12.8 ms.
   - The paint shader in the scene pass costs about 19 ms.
   - Bloom costs about 1.3 ms at a strength of only 0.04, and grade about 1.4 ms.
   - Moving from a 2048 to a 1024 shadow map saves about 0.6 ms.
   - Outline hulls cost almost nothing.
   - Kuwahara is already off by default (`paintRadius: 0`).
4. **Draw calls:** about 640 in the arena and 655 in story. The sun's shadow pass accounts for about 350 of them and costs about 3 ms.
5. **`requestPointerLock()` promise not caught.** Chrome rejects a re-lock right after Esc (and inside some frames), which logged `Uncaught (in promise)`.
6. **No handling for a lost WebGL context.** Phones drop it under memory pressure, which leaves a frozen black screen.
7. **PeerJS `disconnected` not handled.** When a phone sleeps or the wifi blips, the host stays cut off from the room server and takes no new joins.
8. One 404: `models/env/psx/first_aid_kit_hr_3.png`. The FBX references it and the loader falls back to `_hr_2`, so it is harmless. Left as is.
9. **Map and hero swaps:** geometry and texture counts stayed flat (about 397–404 geometries). `removeBox` does not dispose geometry or materials, but no growth showed up. This was not checked thoroughly.

## What was fixed
- **NOX preload targeted** (`updateNox`, `NOX.pre`).
  - It now warms only the common footsteps of the current level: `dirt` in the arena, and `street`, `tile` and `rock` in story. Everything else loads on first use, which was already the documented behaviour: a one-shot that isn't loaded yet is skipped that once.
  - Nothing is cut from the pack; every group still loads all of its variants when it is used.
  - Story after about 16 s: **312 MB → 107 MB** of decoded audio (250 buffers).
- **Automatic CELULAR quality tier** (`Q`, `setQuality(low)`, called from `setDevice`).
  - Canvas and post-processing at 1× instead of up to 2× and 1.5×.
  - Shadow map at 1024.
  - Bloom off (it runs at a strength of 0.04).
  - `renderer.capabilities.maxTextureSize = 512`, so three downsizes textures as it uploads them. Textures in story: **~916 MB → ~178 MB**. This only applies to textures uploaded after the switch, so a device change in the middle of a session needs a reload for the full effect.
  - PC keeps the old values: dpr ≤ 2, post ≤ 1.5, 2048 shadows, bloom, full textures.
  - Story at 812×375 (dpr 1.25): **18.6 → 14.8 ms**. On a real phone with dpr 3 the gain is bigger, because post goes from 1.5× to 1× (2.25 times fewer pixels).
- **Pointer lock:** on PC, `canvas.requestPointerLock` is now a wrapper that catches the rejection, and the menu simply stays up. Checked: no `unhandledrejection` events.
- **Lost context:** on `webglcontextrestored` the page reloads.
- **PeerJS:** on `disconnected`, the client calls `reconnect()` after 1 s, unless the peer was destroyed or replaced.
- `bloomPass.enabled = T.bloom > 0 && !Q.low`, so a bloom of 0 skips the pass on PC too.

## Known side effects
- On mobile, three logs one "Texture has been resized" warning per downsized texture (about 200). It is noise only.
- The first time a voice kind or a rare surface plays, it is silent once.

## Second pass, after the audit (user approved items 1–3)
- **Host relays only player messages.** `MP_RELAY` holds `s`, `o`, `sh`, `hit` and `k`. A client sending `full`, `hill`, `cfg` or `bye` is now ignored; before, a `full` from one client kicked everyone else. Checked with fake connections: 0 bad messages relayed, while kills still reach the others.
- **Room cap counts joins that are still opening.** `MP.pend` gives a seat to a join while it opens; it frees on open, on close, after 15 s, or on `mpReset`. Checked: 4 joins at the same moment leave 3 seated, and the 4th gets `full`.
- **Dynamic resolution, on PC and phone.** `dynRes(dt)` runs from `loop()` and checks once per second of play (menus and loading don't count).
  - If the average frame is over 18.5 ms, `Q.dyn` drops by 0.1 (minimum 0.6).
  - After three good seconds under 17.5 ms in a row, it rises by 0.05.
  - `sizeComposer` multiplies the post pixel ratio by `Q.dyn`.
  - Checked with fake 25 ms frames: 1 → 0.9 → 0.8 → 0.7 → 0.6. At 60 fps it climbs 0.05 every 3 s. In the real loop the post buffer went from 1024 to 768 px wide.
  - Shortcut: it reads the frame interval, so a display or browser capped at 30 or 50 Hz looks slow and sits at 0.6.
- `arenaDebug` also exposes `Q`, `dynRes` and `mpConn` for these tests.

## Left, needs a decision
- **Mobile:** update shadows every other frame (saves about 1.5 ms; shadows step at 30 Hz), or stop small props from casting shadows.
- **Audio memory:** an `AudioContext({ sampleRate: 24000 })` on mobile would halve decoded audio. It changes the sound quality, so ask first.
- Instancing for the about 275 separate `BoxGeometry` meshes and the 96 planes would cut draw calls, but it is a refactor of `addBox` and the collision code.
- GC in `frame()`: `chestOf()` and `V()` allocate a vector on every call. It doesn't show up at 1 ms per frame, so it was left alone.
- Not tested: a real phone, iOS Safari memory under load, and a second multiplayer peer for the reconnect path.

# Handoff: burning city (Olocuilta car-park defence), 2026-12-04

## What it does
During the 5:00 defence, `STORY.clockT` drives `BURN.k` (0 → 1). Over that time:
- Buildings within 170 m of `PARK` catch fire in a seeded order. Seven market sites are included: three light at the start, the rest last.
- Each burning site gets a roof fire, smoke (on the market and on buildings over 12 m), window flames (closer than 95 m), a flickering lamp toward the park (closer than 120 m) and a fire-loop sound (closer than 110 m).
- Window glows are an additive instanced card mesh (`fireWinMat`). The cards are raycast onto the facades that face the park.
- The grade warms: PAINT colours, haze, fog, the sky dome (`uBurn`) and the cloud ring. The skyline ring's windows light up orange.
- Embers and ash follow the camera.
- Explosions in the last 90 s go off every 9–16 s, every 4–8 s in the last 30 s, and every 10–20 s once the ship arrives. Each has a flash lamp, a `boom` delayed by distance ÷ 340 m/s, and a `shake`.
- The overpass is gone: the bridge deck, its supports, deck lights and the collapsed span. Its sodium lamps are now sconces on the yard's back wall. Heroes climb with `cineClimb` and drop from the 14 m container.

## Pieces
- `lib/effekseer/` holds the Effekseer for WebGL 1.80 runtime. `efkInit()` loads it lazily.
- `EfkPass` sits at index 1 in the composer chain, so effects get the paint grade and bloom.
- `tools/efk_city.py` generates `fx/efk/*.efkproj` and exports them through the Effekseer editor's command line to `.efk`.
  - Keep `ToolVersion` at 1.30. With 1.80 the converter drops `ColorAll` and `GenerationTime`.
- The effects are `city_fire`, `city_smoke`, `city_blast` and `city_embers`. Their textures are Brackeys VFX bundle flipbooks, converted into `fx/efk/tex/`.
- Caps: `FIRE_FX_MAX 14`, `WIN_FX_MAX 8`, `SMOKE_FX_MAX 10`, `FIRE_LAMP_MAX 6`, `FIRE_SND_MAX 4`. The Effekseer budget is `instanceMaxCount 4000`; peak use is about 2560.
- Debug: `arenaDebug.BURN`, `arenaDebug.EFK`.

## Perf
Measured with the pane hidden, 11 robots, by timing `step(1)` + `renderFrame` + `readPixels`. Median frame times were all at or under the ~38 ms baseline:

| clockT | 287 | 168 | 76 | 17 |
|---|---|---|---|---|
| frame | 32.1 ms | 30.7 ms | 30.6 ms | 31.3 ms |

Effekseer update and draw add about 2 ms of CPU per frame.

## Open
- No siren or distant-explosion samples in `snd/nox`. Only `boom` and `Ambiance_Fire_Big_Loop` are used. The user should supply siren samples.
- From ground level, roof flames are partly hidden behind parapets. The market sits behind the 15 m yard wall, so mostly only its smoke shows.
- Brackeys sheets not used yet: `fire_point`, `dithered_fire`, `explosion_6x5` and others. They could feed more variants.
- `fx/efk/src` is an empty leftover folder; deleting it failed with a permission error.

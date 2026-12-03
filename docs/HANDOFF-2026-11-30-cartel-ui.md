# Handoff 2026-11-30: CARTEL UI (menus and HUD)

## State
- **CARTEL** is the new UI language. It's a retro-sport screen-print poster style and replaces Vidrio Solar. All the CSS lives in the `<style>` block of `index.html`. Ids, classes and JS are unchanged, apart from one added element: `<div class="a-cast">` in the title section.
- **Title screen: approved by the user.** It matches the user's "image 5" reference:
  - Left: four cutouts (`textures/menu/cast-chica.webp`, `cast-chico.webp`, `duo-chica.webp`, `duo-ricardo.webp`).
  - Top right: the logo, with the "TABER OLOCUILTA × PHILLY" and "A TU LADO ///" tags.
  - Right: `battle.webp` with a torn top edge behind an aligned four-button nav.
  - Background: cream paper with tapered brush strokes (`--slash4`).
- The title composition sits in a centred 16:9 frame through `--fx` on `#menu`. All title positions are in `vh` plus `var(--fx)`.
- **Hero select, squad and controls: approved** ("looks great"). They use the same paper, with dark ink cards and cream-outlined headings.
- **HUD and story overlays** (objective, toast, timer, dialogue): restyled in the first pass and not revisited since. Expect feedback.
- Nothing is committed.

## Tokens
- **Colours:**
  - `--or` #F26A1B (orange)
  - `--ink` #1C1410 (near-black)
  - `--cr` #F3E6CC (cream)
  - `--red` (danger)
  - `--blue` (shield)
  - `--hc` (each hero's own colour)
- **Fonts:**
  - `--big` Bebas Neue: logo, nav, headings.
  - `--disp` Barlow Condensed italic: labels and numbers.
  - `--body` Barlow: reading text.
- **Shapes and textures:** `--para` / `--para-s` (parallelograms), `--oct` (octagon), `--star4` (four-point star), `--grain`, `--halftone`, `--distress` (logo mask), `--slash4`, icon tokens `--ic-*` / `--ick-*`.

## Rules learned
- **Testing:** the user tests the game; don't play-test it. Design work goes blind, so ask the user for screenshots and fix against them.
- **Art:** never draw illustrations or environment art in SVG. Ask the user for images.
- **Installs:** when the user says to install something, install it.
- **File writes:** `index.html` is often write-locked for node. Write the output to scratch, then `cp` it in (retry if needed).
- **Design skills** installed in `.agents/skills`: `find-skills`, `frontend-design`, `game-ui-ux`.

## Open
- **Unused images** the user sent (not copied yet):
  - group posters (girls, boys), for hero-select backgrounds;
  - robot enemy sheet;
  - Ricardo with arms open.
- **No Options or Arts screens yet.** The nav is HISTORIA / ARENA / HÉROES / CONTROLES.
- **HUD pieces from the reference with no DOM yet:** minimap, team score bar, hero portrait, weapon list 1/2/3.
- The side session for the aim camera, charged-shot aim assist, charge sound and gun grip reported done, but the user hasn't tested it in-game.

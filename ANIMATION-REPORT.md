# Animation audit - 10.12.2026

> Note, 11.12.2026: the first screen was redesigned after this report (no kitchen film; two bottles on a sprayed
> black wall with self-drawing doodles, doodle money, a hop-and-land intro and drag-to-spin). Rows about the
> kitchen film and its release describe the old screen. The audit script checks the new one (the two bottle
> boxes, and `Release: marigold sprays over the screen, first room takes over`).

Every animation on the page, checked on 17 screen setups by `tests/animation-audit.mjs` (Playwright, real GPU through
ANGLE/EGL, phones and tablets with the CPU slowed 4x). Final run: **377 pass, 0 fail, 24 not applicable**. The existing
45-test matrix (`tests/site.spec.ts`) also passes. Screens of every scene at 13 sizes are in `tests/artifacts/shots/`.

    npx astro build && npx astro preview --host 127.0.0.1 --port 4322 &
    pnpm test:anim      # the audit, writes tests/artifacts/animation-audit.json
    pnpm test:shots     # the screenshots

> **Update, later the same day.** The 3D stage now runs at every screen size with WebGL2, laid out by boxes in the
> page's own CSS, so phones and tablets show the same visuals as desktop. Bottle frames on a canvas are only the
> fallback without WebGL2. The audit grew to 19 setups (two without WebGL): **418 pass, 0 fail, 24 not applicable**;
> the 45-test matrix passes. With 3D, phones measured 59-60 fps under the 4x CPU slowdown, but on this machine's
> desktop GPU, so a real phone's graphics chip is untested. The tables below describe the run before this change.

## (a) Inventory

| # | Animation | Kind | Where |
|---|---|---|---|
| 1 | Light behind the bottle breathes; shadow under it | CSS keyframes `breathe` (scale) | `src/styles/global.css` `.room-glow`, `.room-shadow` |
| 2 | Dot before each label pulses | CSS keyframes `ping` (box-shadow) | `global.css` `.dot` |
| 3 | Wholesale light pools drift | CSS keyframes `drift` (translate, scale) | `global.css` `.ws-aurora i` |
| 4 | Badge turns | CSS keyframes `spin` (rotate) | `global.css` `.badge` |
| 5 | Room colour fade | CSS transition (background-color; registered `--glow`, `--room`) | `global.css` `.room`, `.room-glow`, `.chapter-copy`, `.bar` |
| 6 | Button lift, link underline, menu icon to cross, question plus | CSS transitions (translate, box-shadow, scale, rotate) | `global.css` `.btn`, `.bar-links a::after`, `.burger`, `.faq-list summary::after` |
| 7 | Phone number rolls in | CSS transition (translate), started by IntersectionObserver | `global.css` `.sheet-phone .digit`; `src/scripts/page.ts` |
| 8 | First screen release: film fades and grows, heading and button leave | scroll-driven custom property `--h` (opacity, scale, translate) | `global.css` stage block; `page.ts` `measure()` |
| 9 | Chapter text rises, rests, fades; big number slides | scroll-driven `--o`, `--p` (opacity, translate) | `global.css` `.chapter-copy`, `.ghost`; `page.ts` |
| 10 | Wholesale text arrives line by line; numbers count up | scroll-driven `--w` (translate, opacity); text content | `global.css` `.line`, `.rise`, `.terms li`; `page.ts` |
| 11 | Room change, top bar takes the room | JS sets custom properties on `<html>` and `.bar` | `page.ts` `paint()` |
| 12 | Bottle frames on phones (36 per bottle) and the swap pulse | canvas 2D + Web Animations | `page.ts` `scrub()` |
| 13 | Ticker and the two rows of running words | JS `requestAnimationFrame` (transform) | `page.ts` marquees |
| 14 | Smooth scrolling (fine pointer only) | Lenis | `page.ts` |
| 15 | Kitchen film, cream film | `<video>` loops, played only on screen | `src/pages/index.astro`; `page.ts` |
| 16 | 3D: intro, bench sway, release, carousel, idle turn, drifting label shapes | WebGL (three.js) | `src/stage/stage.ts` |
| 17 | 3D: pallet ranks drop in, ripple, sweeping turn | WebGL | `src/stage/stage.ts` |
| 18 | 3D: confetti, dust, camera crane, studio light sweep, lamp flicker, two coloured lamps | WebGL | `src/stage/stage.ts` |

No animation changes a layout property (width, height, top, margin, padding). Everything moves through transform-type
properties, opacity, colour, or a canvas.

## (b) Test matrix

| Group | Screens | Pixel ratio | Bottles drawn by |
|---|---|---|---|
| Phones upright | 320x568, 375x812, 414x896 | 2, 3, 2 | canvas frames |
| Phones sideways | 568x320, 812x375, 896x414 | 2, 3, 2 | canvas frames, side by side |
| Tablets | 768x1024, 1024x768 | 2 | frames / 3D |
| Laptops | 1280x800, 1440x900, 1440x900 at 2x | 1, 1, 2 | 3D |
| Desktops | 1920x1080, 2560x1440, 1080x1920 (upright) | 1 | 3D |
| Reduced motion | 375x812, 768x1024, 1440x900 | 3, 2, 1 | stills |

At each screen the script visits the first screen, the release, each bottle at rest and leaving, the wholesale room in
13 steps, the ticker, the quote sheet and the footer, and checks position and size, clipping, overlap, sideways
overflow, layout shift, that each animation is running (or still, under reduced motion), and frame pacing over a
four-second scroll through the first screen and two chapters.

## (c) Results

Final run, by group (a group passes only if every screen in it passes; "n/a" means the animation does not exist in that mode, "–" that it was not part of that run):

| Animation | Phones portrait | Phones landscape | Tablets | Laptops | Desktops | Reduced motion |
|---|---|---|---|---|---|---|
| Mode: 3D stage / canvas frames / stills | pass | pass | pass | pass | pass | pass |
| Layout shift on load | pass | pass | pass | pass | pass | pass |
| Top bar layout | pass | pass | pass | pass | pass | pass |
| Menu open (icon turns into a cross) | pass | pass | pass | n/a | n/a | pass |
| First screen: heading, bottle and button | pass | pass | pass | pass | pass | pass |
| Kitchen film loop | pass | pass | pass | pass | pass | pass |
| Release: kitchen falls away, first room floods in | n/a | n/a | pass | pass | pass | n/a |
| Room colour change per bottle | pass | pass | pass | pass | pass | pass |
| Chapter text: comes to rest unclipped | pass | pass | pass | pass | pass | pass |
| Chapter text: fades before the next | pass | pass | pass | pass | pass | n/a |
| Bottle: frames on canvas | pass | pass | pass | – | – | – |
| Light behind the bottle (breathing) | pass | pass | pass | pass | pass | n/a |
| Bottle frames sharpness (high-DPI) | pass | pass | pass | – | – | – |
| Wholesale: text arrives line by line, numbers count | pass | pass | pass | pass | pass | pass |
| Wholesale: drifting light and running words | pass | pass | pass | pass | pass | pass |
| Pallet: still render in its place | pass | pass | pass | – | – | pass |
| Ticker band | pass | pass | pass | pass | pass | pass |
| Phone number rolls in | pass | pass | pass | pass | pass | pass |
| Badge turns | pass | pass | pass | pass | pass | pass |
| Cream film loop (footer) | pass | pass | pass | pass | pass | pass |
| No sideways overflow anywhere | pass | pass | pass | pass | pass | pass |
| Layout shift while scrolling | pass | pass | pass | pass | pass | pass |
| Frame pacing while scrolling | pass | pass | pass | pass | pass | – |
| No script errors | pass | pass | pass | pass | pass | pass |
| Bottle: 3D carousel and drifting shapes | – | – | pass | pass | pass | – |
| Pallet: ranks drop in, wave, sweeping turn, confetti | – | – | pass | pass | pass | – |
| Reduced motion: wholesale text does not follow the scroll | – | – | – | – | – | pass |
| Bottle: still image | – | – | – | – | – | pass |
| Reduced motion: no animation runs, all text shown | – | – | – | – | – | pass |

Frame pacing in the final run (share of frames slower than 34 ms):

| Screens | Result |
|---|---|
| Phones and the upright tablet, CPU slowed 4x | 44-51 fps average, 0-1% slow frames, 95% of frames under 33 ms |
| 1024x768 tablet (3D), CPU slowed 4x | 60 fps, 0% slow |
| Laptops and desktops (3D, RTX 3060 Ti) | 60 fps, 0% slow, including 2560x1440 and 2x pixel ratio |

What failed before the fixes:

| Animation | Breakpoint | Status | Issue | Fix |
|---|---|---|---|---|
| First screen: heading, bottle, button | 320x568 | fail | bottle picture 88 px into the text and 86 px into the button | bottle now takes the room between the two text blocks (flex) instead of a fixed spot |
| First screen | 375x812, 414x896, all landscape phones, 375x812 reduced | fail | button 16-33 px into the bottle | same; landscape phones get bottle left, text right |
| Chapter text at rest | 320x568 | fail | cut off by up to 45 px | canvas stage shrinks on short screens: `--stage-h: clamp(150px, 100svh - bar - 16.5rem, 56svh)` |
| Chapter text at rest | 568x320, 812x375, 896x414 | fail | cut off by 37-82 px | side-by-side layout under 520 px height |
| Chapter text at rest | 1280x800 (3D) | fail | second bottle's text cut off by 10 px | resting line `--hold: min(68vh, 100vh - 17.5rem)`; the 3D bottle, light and shadow follow it |
| Menu open | 568x320 | fail | 33 px taller than the screen | panel scrolls inside itself (`max-height`, `overflow-y:auto`); closed panel is `display:none` |
| Wholesale text reveal | all 3D screens | fail | lines still hidden when already in the upper 62% of the screen | every piece starts 0.08 earlier |
| Wholesale text reveal | flowing layout on tall screens | fail | pieces on screen but not revealed | in the flowing layout each piece reveals by its own position on screen |
| Wholesale text reveal | reduced motion | fail | text still followed the scroll | not driven at all under reduced motion |
| Bottle frames sharpness | 375x812 at 3x | fail | frames stretched 1.83x | frames re-rendered at 600x840 (was 480x672) |
| Bottle frames | all frame screens (found by eye) | fail | hard-edged shadow rectangle behind the bottle | frames and stills re-rendered without the shadow floor; the page's own soft shadow stays |
| Last bottle vs wholesale | landscape phones (found by eye) | fail | bottle 4 drawn over the wholesale section as it arrives | wholesale section stacks above the frame canvas in the flowing layout |
| Confetti | laptops, desktops, 1024x768 (found by eye) | fail | shapes drift over the wholesale text | shapes keep to the pallet's side of the room |
| Pallet | 1080x1920 upright (found by eye) | fail | pallet covers the text column | upright screens: text on top, a smaller pallet centred below |
| Wholesale button | phones (found by eye) | fail | looked disabled while fading in at the bottom, running words behind it | pieces finish arriving by 84% of the screen height; second row of words only beside the text |
| Frame pacing | phones, upright tablet (CPU 4x) | fail | 32-41 fps, 10-27% slow frames | see performance fixes below |
| Wholesale contrast (axe) | 390x844 | fail | cream text over the cyan light, 1.9:1 | in the flowing layout the light stays behind the picture |

Performance fixes (all in `page.ts` and `global.css`):
- The room colour used to fade as a transition on `<html>`, which restyled the whole page every frame for 0.7 s. It now
  fades on the room layer, the light, the chapter text and the bar only.
- Bottle frames count as arrived only after `img.decode()`, and the next three in each direction are kept decoded, so
  drawing a frame never decodes on the scroll frame.
- The scroll handler reads every measurement first and writes after, and skips writes whose value did not change.
- `--presence` is written on the room layer instead of `<html>`.
- Marquee widths are measured on resize, not every frame.
- The CSS drop-shadow on the frame canvas is gone (the frames already carry their shadow).

## (d) Code changes

`animation-fixes.diff` in this folder (677 lines, 7 files), plus two new files: `tests/animation-audit.mjs` and
`tests/visual-shots.mjs`. `tools/build_cylinders.py` also changed: frames are 600x840 and pictures for coloured
pages are rendered without the shadow floor.

## (e) What remains

- Frame pacing was measured in headless Chrome on this machine: a desktop GPU for the 3D screens and a 4x CPU slowdown
  as a stand-in for phones. No real phone and no Safari or Firefox was measured.
- On phones the scroll runs at 44-51 fps under the 4x slowdown rather than 60. Slow frames are rare (0-1%), but
  it is not a locked 60.
- The 3D stage needs at least 900x560. On a 560 px tall window the bottle is small (about 29% of the height) so the
  text fits under it.
- On landscape phones the first screen is taller than the viewport, so the fine print is below the fold.
- Browsers without WebGL2 fetch about 0.37 MB of frames per bottle (1.5 MB for all four, 500x700), a chapter at a time.
- The 3D poses (bottle, pallet, confetti) cannot be read from the DOM. The script checks the canvas, the zone the
  bottle is given and the text around it; the 3D picture itself was checked by eye on screenshots.

## Visual review

Five reviewers on a smaller model each looked at the 13 scenes of their device group (169 screenshots in all). I
checked every finding against the image before acting on it.

- Real, fixed: the five rows marked "found by eye" in the table above, and the pulse ring of the label dot touching
  the first letter (gap widened).
- Not defects: text, the badge or bottle tops passing under the fixed top bar at the moment of the screenshot; pieces
  still fading in in the "arriving" scenes; empty blue above the picture while the wholesale section is arriving.
- After the fixes I recaptured all sizes and looked at the affected scenes myself. The reviewers did not run a second
  pass.

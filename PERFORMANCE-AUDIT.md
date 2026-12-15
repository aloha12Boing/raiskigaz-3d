# Performance audit - 14.12.2026

What was measured, what was found, what changed. Numbers come from `tests/perf-profile.mjs` (Chrome with this
machine's GPU, phones emulated with the CPU slowed 4x or 6x), `tests/weight.mjs` (emulated slow connections),
`tests/animation-audit.mjs` and `tests/firefox-check.mjs`. No real phone was measured.

## Result

| | Before | After |
|---|---|---|
| Page frozen while starting up, phone (CPU 4x) | 1204 ms, longest single freeze 690 ms | about 550 ms, longest about 300 ms |
| Same, weak phone (CPU 6x) | 905 ms | about 270 ms |
| Same, laptop | 396 ms | 100 to 300 ms (varies with how fast the graphics driver answers) |
| Work per frame at rest, phone: first screen / a chapter / footer | 6.0 / 4.3 / 3.9 ms | 4.0 / 1.0 / 0.4 ms |
| Work per frame while scrolling, phone | 8 to 10 ms | 5 to 7 ms |
| Slowest frame while scrolling, phone | 67 ms | 17 to 33 ms |
| Slowest frame entering wholesale, phone | 100 ms | 17 ms |
| Phone without WebGL (frame fallback) | 48 to 54 frames a second | 56 to 60 |
| Firefox: first screen | 22 frames a second (headless) | no longer limited by the page |
| Firefox: scrolling out of the first screen | page froze | fine |
| First screen download | 550 KB | about 450 KB |
| 3D bottles on screen, slow 4G | 2.7 to 2.9 s | 2.7 to 2.9 s |

A frame has 16.7 ms at 60 frames a second, so "work per frame" is how much of that the page uses on a phone four
times slower than this machine.

## What was wrong, and the fix

1. **The 3D stage set itself up in one go.** Opening the graphics context, baking the studio light, building four
   bottles and compiling shaders ran as one 690 ms block, in the middle of the first screen's entrance. It now runs
   in short pieces with the page free in between (`setUp` in `src/stage/stage.ts`); shaders compile in the
   background (`compileAsync`); labels are decoded off the main thread in the form the graphics card takes.
2. **The graphics card met things on the frame that first showed them.** The pallet, the confetti and the far
   bottles stalled the frame they appeared on. One throw-away frame of everything is drawn into a single pixel
   before the 3D is shown, and every sleeve starts with a one-pixel placeholder so its shader never changes.
3. **About thirty animations ran where nobody could see them**, nine of them repainting every frame (the pulsing
   dots used a growing box-shadow). Every section that is off screen is marked `.off` and its animations pause;
   the dot is a ring that scales and fades.
4. **Running text was moved by script every frame.** It is a Web Animation now; the script only changes its speed
   while the page scrolls.
5. **Scroll values restyled whole sections.** `--o`, `--p`, `--so`, `--presence` (and `--h`, `--mx`, `--my`
   earlier) are registered as non-inheriting and written on exactly the elements that read them. The room's
   colours are painted on the room layer and the travel section, not on the whole document.
6. **The lower sections were laid out and painted with the first screen.** Quote, questions and footer use
   `content-visibility` until a quiet moment after load.
7. **Firefox: SVG-filter masks.** The spray halo behind each bottle and the marigold that floods the screen were
   masked with an SVG filter. Firefox recomputes such a mask whenever the element changes size: 22 frames a second
   on the first screen, and a frozen page when the flood grew to 18 times its size. Both are small pictures now
   (`public/img/spray-halo.webp`, `spray-flood.webp`, made by `tools/make_spray.mjs`). This was already on `main`.
8. **Blur filters on the wholesale backdrop.** Three screen-sized moving layers with a 72 px blur; they are soft
   gradients now, which look the same and need no filter pass.
9. **Guards for real devices** (cannot be shown on this machine): the 3D never draws more than 2.6 million pixels
   on touch devices or 5.2 million elsewhere, and it steps its resolution down if frames stay slower than about
   42 a second.

A regression made and caught on the way: with room colours no longer on the document, chapter text kept the first
screen's light colour. Fixed (`.chapter{color:var(--fg)}`), and the audit now checks heading contrast on every room.

## Browsers

| Browser | How | Result |
|---|---|---|
| Chrome 145 | page matrix, animation audit, profiler | 45 of 45; 418 pass, 0 fail, 24 n/a; 60 frames a second on all 16 measured screens |
| Brave 159 | page matrix, animation audit | 45 of 45; 418 pass, 0 fail, 24 n/a; 58 to 60 frames a second |
| Firefox 161 | `tests/firefox-check.mjs` through geckodriver, three window sizes | 33 of 33; draws in full 3D |
| Safari / WebKit | not tested | needs the test runner's WebKit build (a download of about 100 MB) or a Mac or iPhone |

Firefox was driven headless, where it draws without the graphics card, so its frame rates say whether the page
stalls, not how fast it is on a real Firefox.

## Still open

- One slow frame (about 130 to 150 ms, once) can still show on the weakest setups when the wholesale section first
  appears; it is not script time.
- Start-up still has three pieces of 150 to 300 ms on a 4x-slowed phone that cannot be split: the first layout,
  opening the graphics context, and baking the studio light.
- Nothing here was measured on a real phone, on Safari, or on Firefox with a graphics card.

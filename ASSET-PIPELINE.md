# Asset pipeline

Rule: the product is always built in Blender. Generated imagery (Higgsfield) is atmosphere only and never
contains a bottle, a logo or a label.

## Bottles

1. `tools/cylinders.json`: radius, height, top, foot and label style of each bottle. Shapes follow the product
   photos in `assets/reference/`; sizes are approximate, not manufacturer specifications.
2. `pnpm assets:labels` (`tools/make_labels.py`, needs Pillow): draws the wrap labels into `assets/labels/`.
   The colourways follow the real products; the artwork is our own. Using manufacturer artwork needs their
   files and permission. Fonts come from `node_modules/@fontsource` and are converted into `tools/fonts/`.
3. `pnpm assets:web` (`tools/export_web.py labels`): `public/labels/<id>.webp`, 1024 wide, 35 to 65 KB each.
   These are all the live 3D downloads: `src/stage/bottle.ts` builds the shapes from `tools/cylinders.json`
   in the browser. If a shape changes in `build_cylinders.py`, change the same profile in `bottle.ts`.
4. `blender -b -P tools/build_cylinders.py -- stills frames` (Blender 4.1 or newer): Cycles renders into `assets/renders/` (not
   committed): one still per bottle, the family shot, and 36 turntable frames per bottle. They are rendered
   without a shadow floor, because the floor's shadow shows as a rectangle on a coloured page.
5. Convert for the web (Pillow): stills to `public/img/<id>.webp` (700x980), family shot to
   `public/img/family.webp` and `family.jpg`; `python3 tools/export_web.py frames` writes the frames to
   `public/img/travel/<id>/NN.webp` (500x700, quality 52, about 1.5 MB for all 144; only browsers without
   WebGL2 fetch them, a chapter at a time).

Keep `r` and `h` in `src/config/site.ts` in step with `tools/cylinders.json`.

## Films and stills from Higgsfield

Originals are in `assets/higgsfield/`. Web versions:

| File | Made from | How |
|---|---|---|
| `public/video/cream.mp4` (136 KB), `public/img/cream.webp` | `cream.mp4`, `cream.png` | 896 wide, x264 crf 31, played forward then backward so it loops without a cut; first frame as poster |

    ffmpeg -i assets/higgsfield/cream.mp4 -filter_complex "[0:v]scale=896:-2,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0,format=yuv420p[v]" -map "[v]" -an -c:v libx264 -crf 31 -preset veryslow -movflags +faststart public/video/cream.mp4

The first screen uses no film or picture besides the two bottles' stills: its wall, spray paint, doodles, tape and
money are CSS, inline SVG and 3D. `assets/higgsfield/hero-kitchen.mp4` (the kitchen film it used before) and
`assets/higgsfield/hero-sketch-concept.png` are kept as unused source material.

## Spray shapes

`pnpm assets:spray` (`tools/make_spray.mjs`) renders `tools/spray.svg` to `public/img/spray-halo.webp` (white on
clear, the mask of the glow behind each first-screen bottle) and `public/img/spray-flood.webp` (marigold on clear,
the paint that covers the screen on the way out). The marigold is `--sun` in the stylesheet and the first chapter's
room in `src/config/site.ts`: change all three together.

## Fonts

Caveat 700 (OFL, licence beside it) for the first screen's handwritten notes, subset to the glyphs used, in
`src/assets/fonts/caveat-notes-*.woff2`.

Onest 400 and 700 from `@fontsource/onest` (the Cyrillic 700 is preloaded for the heading). JetBrains Mono 600
(OFL) in `src/assets/fonts/`. Other weights are not shipped: use 400 or 700 for text, 600 for mono labels.

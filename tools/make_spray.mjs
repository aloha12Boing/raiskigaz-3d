// Renders the two spray-paint shapes of the first screen to small pictures.
//   node tools/make_spray.mjs
// tools/spray.svg -> public/img/spray-halo.webp   white on clear: the mask of the glow behind each bottle
//                 -> public/img/spray-flood.webp  marigold on clear: the paint that covers the screen on the way out
// The shapes are SVG filters (noise, blur, threshold). Used directly as CSS masks they were recomputed by Firefox
// on every frame the element changed size: 22 frames a second on the first screen, and a frozen page when the
// flood grew to 18 times its size. A picture is simply stretched, in every browser.
import { chromium } from 'playwright';
import sharp from 'sharp';
import fs from 'node:fs';

const exe = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome'].find((p) => p && fs.existsSync(p));
const FLOOD = '#F4B92A';   // --sun in global.css, the first chapter's room in src/config/site.ts
const jobs = [
  { svg: 'tools/spray.svg', out: 'public/img/spray-halo.webp', size: 400, colour: '#ffffff' },
  { svg: 'tools/spray.svg', out: 'public/img/spray-flood.webp', size: 448, colour: FLOOD }
];
const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] });
for (const job of jobs) {
  const page = await browser.newPage({ viewport: { width: job.size, height: job.size } });
  const svg = fs.readFileSync(job.svg, 'utf8').replace('<svg ', `<svg width="${job.size}" height="${job.size}" `);
  await page.setContent(`<body style="margin:0;background:transparent">${svg}</body>`);
  const png = await page.screenshot({ omitBackground: true });
  await page.close();
  // keep the shape's transparency, paint it one flat colour
  const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(job.colour.slice(i, i + 2), 16));
  for (let i = 0; i < data.length; i += 4) { data[i] = r; data[i + 1] = g; data[i + 2] = b; }
  await sharp(data, { raw: info }).webp({ quality: 60, alphaQuality: 72, effort: 6 }).toFile(job.out);
  console.log(job.out, Math.round(fs.statSync(job.out).size / 1024), 'KB');
}
await browser.close();

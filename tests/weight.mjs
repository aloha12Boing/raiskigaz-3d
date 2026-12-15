// Loads the built page on an emulated slow connection and reports what it costs.
//   PREVIEW_URL=http://127.0.0.1:4322/ node tests/weight.mjs
// Sizes are compressed estimates: text is gzipped here (the preview server sends it raw), media is counted as is.
import { chromium } from 'playwright';
import fs from 'node:fs';
import zlib from 'node:zlib';

const URL = process.env.PREVIEW_URL || 'http://127.0.0.1:4322/';
const exe = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome'].find((p) => p && fs.existsSync(p));
// "Slow 4G" and "3G" as in Chrome's own presets
const NETS = { 'slow 4G (1.6 Mbit, 150 ms)': { down: 1.6e6 / 8, up: 750e3 / 8, latency: 150 }, '3G (400 kbit, 400 ms)': { down: 400e3 / 8, up: 400e3 / 8, latency: 400 } };
const SCREENS = [{ name: 'phone 375x812', w: 375, h: 812, dpr: 2, mobile: true }, { name: 'laptop 1440x900', w: 1440, h: 900, dpr: 1 }];

const browser = await chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', '--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'] });
const out = [];
for (const s of SCREENS) for (const [net, cond] of Object.entries(NETS)) {
  const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr, isMobile: !!s.mobile, hasTouch: !!s.mobile });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', { offline: false, downloadThroughput: cond.down, uploadThroughput: cond.up, latency: cond.latency });
  const sizes = {};
  page.on('response', async (res) => {
    try {
      const body = await res.body();
      const type = res.request().resourceType();
      const text = /script|stylesheet|document|fetch|xhr/.test(type) && !/\.(glb|webp|jpg|png|mp4|woff2?)$/.test(res.url());
      const bytes = text ? zlib.gzipSync(body).length : body.length;
      const kind = /\.glb|\/labels\//.test(res.url()) ? '3D models and labels' : type === 'media' ? 'films' : type === 'font' ? 'fonts' : type === 'image' ? 'images' : type === 'script' ? 'scripts' : type === 'stylesheet' ? 'styles' : 'page';
      sizes[kind] = (sizes[kind] || 0) + bytes;
    } catch { /* aborted */ }
  });
  const t0 = Date.now();
  await page.goto(URL, { waitUntil: 'commit' });
  const paint = await page.evaluate(() => new Promise((r) => new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') r(e.startTime); }).observe({ type: 'paint', buffered: true })));
  let ready = null;
  try { await page.waitForFunction(() => document.documentElement.classList.contains('stage-ready'), null, { timeout: 120000 }); ready = Date.now() - t0; } catch { /* never */ }
  await page.waitForLoadState('networkidle', { timeout: 120000 }).catch(() => {});
  await page.waitForTimeout(1500);
  const total = Object.values(sizes).reduce((a, b) => a + b, 0);
  out.push({ screen: s.name, net, firstPaint: Math.round(paint), bottle3d: ready, total, sizes });
  await ctx.close();
}
await browser.close();
const kb = (n) => `${Math.round(n / 1024)} KB`;
for (const r of out) {
  console.log(`${r.screen} | ${r.net} | first paint ${(r.firstPaint / 1000).toFixed(1)} s | 3D bottle ${r.bottle3d ? (r.bottle3d / 1000).toFixed(1) + ' s' : 'never'} | first screen total ${kb(r.total)}`);
  console.log('   ' + Object.entries(r.sizes).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${kb(v)}`).join(', '));
}
fs.mkdirSync('tests/artifacts', { recursive: true });
fs.writeFileSync('tests/artifacts/weight.json', JSON.stringify(out, null, 2));

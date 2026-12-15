// Captures the first screen for looking at: mid-intro, settled, and 40% scrolled out, plus the fallback modes.
//   PREVIEW_URL=http://127.0.0.1:4321/ node tests/hero-shots.mjs            (ONLY=375x812,1440x900 limits sizes; TAG=name subfolder)
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const URL = process.env.PREVIEW_URL || 'http://127.0.0.1:4322/';
const exe = [process.env.CHROMIUM_PATH, '/usr/bin/google-chrome'].find((p) => p && fs.existsSync(p));
const phone = { touch: true, mobile: true };
const SIZES = [
  { name: '320x568', w: 320, h: 568, dpr: 2, ...phone }, { name: '375x812', w: 375, h: 812, dpr: 2, ...phone }, { name: '812x375', w: 812, h: 375, dpr: 2, ...phone },
  { name: '768x1024', w: 768, h: 1024, dpr: 1, ...phone }, { name: '1440x900', w: 1440, h: 900, dpr: 1 }, { name: '1920x1080', w: 1920, h: 1080, dpr: 1 }
].filter((s) => !process.env.ONLY || process.env.ONLY.split(',').includes(s.name));
const out = path.join(process.cwd(), 'tests', 'artifacts', 'hero', process.env.TAG || '');
fs.mkdirSync(out, { recursive: true });
const GL = ['--use-gl=angle', '--use-angle=gl-egl', '--ignore-gpu-blocklist'];
const launch = (args) => chromium.launch({ ...(exe ? { executablePath: exe } : {}), args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required', ...args] });
const go = (page, y) => page.evaluate((top) => { if (window.__lenis) window.__lenis.scrollTo(top, { immediate: true, force: true }); else window.scrollTo({ top, behavior: 'instant' }); }, Math.round(y));

let browser = await launch(GL);
for (const s of SIZES) {
  const ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr, hasTouch: !!s.touch, isMobile: !!s.mobile });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => document.documentElement.classList.contains('stage-ready'), null, { timeout: 15000 }).catch(() => {});
  const shot = (name) => page.screenshot({ path: path.join(out, `${s.name}-${name}.jpg`), type: 'jpeg', quality: 84, scale: 'css' });
  if (process.env.SEQ) { for (let f = 0; f < 14; f++) { await shot(`seq-${String(f).padStart(2, '0')}`); await page.waitForTimeout(90); } }
  else if (!process.env.SKIP_INTRO) { await page.waitForTimeout(450); await shot('1-intro'); }
  await page.waitForTimeout(5200);
  await shot('2-settled');
  const span = await page.evaluate(() => { const h = document.getElementById('top'); const pinned = getComputedStyle(h.querySelector('.hero-pin')).position === 'sticky'; return pinned ? h.offsetHeight - innerHeight : h.offsetHeight * 0.7; });
  await go(page, span * 0.4); await page.waitForTimeout(1300); await shot('3-scrolled40');
  await go(page, span * 0.8); await page.waitForTimeout(1300); await shot('4-scrolled80');
  if (errors.length) console.log(s.name, 'errors:', errors.slice(0, 3));
  await ctx.close();
}
await browser.close();

// fallbacks: no WebGL (frames) and reduced motion (stills)
for (const s of SIZES.filter((x) => ['375x812', '1440x900'].includes(x.name))) {
  browser = await launch(['--disable-gpu', '--disable-3d-apis']);
  let ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr, hasTouch: !!s.touch, isMobile: !!s.mobile });
  let page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(4500);
  await page.screenshot({ path: path.join(out, `${s.name}-5-nowebgl.jpg`), type: 'jpeg', quality: 84, scale: 'css' });
  await browser.close();
  browser = await launch(GL);
  ctx = await browser.newContext({ viewport: { width: s.w, height: s.h }, deviceScaleFactor: s.dpr, hasTouch: !!s.touch, isMobile: !!s.mobile, reducedMotion: 'reduce' });
  page = await ctx.newPage();
  await page.goto(URL, { waitUntil: 'load' }); await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(out, `${s.name}-6-reduced.jpg`), type: 'jpeg', quality: 84, scale: 'css' });
  await browser.close();
}
console.log('saved to', out);

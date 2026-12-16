import { chromium } from 'playwright';
import fs from 'fs';

const OUT = '/home/daniel/.hermes/cache/scratch/shots';
fs.mkdirSync(OUT, { recursive: true });
const pages = process.argv[2].split(',');
const widths = (process.argv[3] || '320,1440').split(',').map(Number);
const tag = process.argv[4] || 'now';

const browser = await chromium.launch({
  executablePath: '/opt/brave.com/brave/brave',
  args: ['--no-sandbox', '--disable-gpu', '--use-gl=swiftshader']
});
for (const p of pages) {
  for (const w of widths) {
    const page = await browser.newPage({ viewport: { width: w, height: 900 }, deviceScaleFactor: 1 });
    await page.goto(`http://127.0.0.1:8081/${p}/`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(400);
    const full = await page.evaluate(() => document.documentElement.scrollHeight);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    await page.screenshot({ path: `${OUT}/${p}-${w}-${tag}.png`, fullPage: true });
    // split very tall pages into chunks of 1200px for legibility
    if (full > 1500) {
      const chunks = Math.ceil(full / 1200);
      for (let i = 1; i < chunks && i < 8; i++) {
        await page.screenshot({ path: `${OUT}/${p}-${w}-${tag}-part${i}.png`, clip: { x: 0, y: i * 1200, width: w, height: Math.min(1200, full - i * 1200) }, fullPage: true });
      }
    }
    console.log(`${p} @${w}: height=${full} overflow=${over}`);
    await page.close();
  }
}
await browser.close();

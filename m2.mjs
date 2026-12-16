
import { chromium } from 'playwright';
const b = await chromium.launch({ executablePath: '/opt/brave.com/brave/brave', args: ['--no-sandbox'] });
const p = await b.newPage({ viewport: { width: 320, height: 900 } });
await p.goto('http://127.0.0.1:8081/pravno/', { waitUntil: 'networkidle' });
const r = await p.evaluate(() => {
  const out = [];
  for (const h of document.querySelectorAll('.doc h2')) {
    const rects = [];
    const rng = document.createRange();
    rng.selectNodeContents(h);
    for (const r of rng.getClientRects()) rects.push(Math.round(r.left));
    if (new Set(rects).size > 1) out.push({ t: h.textContent.slice(0, 24), rects: [...new Set(rects)], pad: getComputedStyle(h).paddingLeft, ind: getComputedStyle(h).textIndent });
  }
  return out;
});
console.log(JSON.stringify(r, null, 1));
await b.close();

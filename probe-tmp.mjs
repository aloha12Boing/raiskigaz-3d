import { chromium } from 'playwright';

const browser = await chromium.launch({ executablePath: '/opt/brave.com/brave/brave', args: ['--no-sandbox', '--disable-gpu'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

const lum = (c) => {
  const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const parse = (s) => {
  const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null;
  const p = m[1].split(',').map((x) => parseFloat(x));
  return { c: p.slice(0, 3), a: p[3] === undefined ? 1 : p[3] };
};

for (const slug of ['usloviya', 'poveritelnost', 'pravno']) {
  for (const w of [320, 1440]) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.goto(`http://127.0.0.1:8081/${slug}/`, { waitUntil: 'networkidle' });
    const rep = await page.evaluate(() => {
      const bgOf = (el) => {
        let n = el;
        while (n) { const b = getComputedStyle(n).backgroundColor; if (b && b !== 'rgba(0, 0, 0, 0)') return b; n = n.parentElement; }
        return getComputedStyle(document.body).backgroundColor;
      };
      const out = { bits: [] };
      for (const sel of ['p', 'li', 'h1', 'h2', 'dt', 'dd', 'a', '.tag', '.lede', '.hero-line', 'footer p']) {
        const el = document.querySelector(sel === 'footer p' ? '.trust-legal' : sel);
        if (!el) { out.bits.push(`${sel}: MISSING`); continue; }
        const cs = getComputedStyle(el);
        out.bits.push(`${sel}: ${cs.fontSize}/${cs.color} on ${bgOf(el)} weight=${cs.fontWeight}`);
      }
      out.lists = [...document.querySelectorAll('ul,ol')].map((u) => `${u.tagName} style=${getComputedStyle(u).listStyleType} items=${u.children.length} pad=${getComputedStyle(u).paddingLeft}`);
      out.markers = [...document.querySelectorAll('li')].slice(0, 3).map((li) => getComputedStyle(li).listStyleType);
      const p = document.querySelector('.prose p, .legal-list dd');
      if (p) out.measure = { w: Math.round(p.getBoundingClientRect().width), fs: getComputedStyle(p).fontSize };
      out.overflow = document.documentElement.scrollWidth - document.documentElement.clientWidth;
      out.topPad = document.querySelector('.legal-page') ? getComputedStyle(document.querySelector('.legal-page')).paddingTop : 'n/a';
      out.hasBar = !!document.querySelector('.prose-bar, header');
      out.hasFooter = !!document.querySelector('.trust-footer, footer');
      out.h2count = document.querySelectorAll('h2').length;
      return out;
    });
    console.log(`\n== ${slug} @${w} overflow=${rep.overflow} topPad=${rep.topPad} bar=${rep.hasBar} footer=${rep.hasFooter} h2=${rep.h2count}`);
    console.log('  ' + rep.bits.join('\n  '));
    if (rep.lists.length) console.log('  lists: ' + rep.lists.join(' | '));
    if (rep.markers.length) console.log('  markers: ' + rep.markers.join(','));
    if (rep.measure) console.log('  measure: ' + JSON.stringify(rep.measure));
    // contrast of first paragraph
    const cs = await page.evaluate(() => {
      const p = document.querySelector('.prose p, .legal-list dd');
      if (!p) return null;
      let n = p, bg = 'rgba(0, 0, 0, 0)';
      while (n && bg === 'rgba(0, 0, 0, 0)') { bg = getComputedStyle(n).backgroundColor; n = n.parentElement; }
      return [getComputedStyle(p).color, bg];
    });
    if (cs) {
      const f = parse(cs[0]), b = parse(cs[1]);
      if (f && b) console.log('  contrast: ' + (((lum(f.c) + 0.05) / (lum(b.c) + 0.05))).toFixed(2));
    }
  }
}
await browser.close();

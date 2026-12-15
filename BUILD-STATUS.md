# Build status - 15.12.2026

## Direction
Company-only supplier site. No retail prices, no to-the-door delivery promises, no sales to individuals.
Ordering is a quote by phone for now; there is no form.

## Done
- First screen, "underground sketch": a black wall with grain, two bottles (2000G left, Carbon 1400G right) on
  pink and cyan spray paint, marker doodles that draw themselves and keep boiling, handwritten notes, doodle
  money falling and flying, tape strips with running text, the three facts as stickers. The bottles hop and land
  when the 3D arrives and can be spun by hand. On scroll the left one tumbles into the first chapter, the right
  one leaves to the right and marigold sprays over the wall. No people and no balloons, by decision.
- The travel: one bottle per chapter, each in its own room (marigold, concrete, hibiscus, mint) with a breathing
  light, a huge weight number sliding behind it and shapes from its label drifting around it.
- Wholesale night: the four bottles become the front rank and ranks of every size drop in behind.
- Ticker band, paper quote sheet with the phone number rolling in and a turning badge, night FAQ and footer.
- Top bar always on screen; it takes the colours of the room under it.
- Phones and tablets run the same live 3D as desktop (hop and spin, release, drifting shapes, pallet). Bottle frames on
  a canvas remain only as the fallback where WebGL2 is missing.
- Call and Telegram buttons on the first screen and under every bottle.
- Bottles built in Blender from the product photos; atmosphere from Higgsfield; no "Как работим" section, no form.
- JSON-LD (Organization, WebSite, WholesaleStore), OG image, sitemap, robots.txt, llms.txt.
- Playwright matrix: 45/45 (21 viewports, landscape, axe AA, no-JS, reduced motion). Animation audit: 418 checks
  on 19 screen setups, 0 failures (`ANIMATION-REPORT.md`).

## Open
- Copy in `src/pages/index.astro` is placeholder-quality B2B copy; the owner should rewrite it.
- Labels are our own drawing. Using the manufacturers' real artwork needs their files and permission.
- Carbon Whip is 1400 g (owner confirmed 10.12.2026). The old promo photo in `assets/reference/` that says 1100 g is out of date.
- Brand name and domain say "Райски газ". For a food-service supplier a neutral trade name is safer;
  the brand lives in `src/config/site.ts`.
- Company, EIK, address and email are missing, so there is no imprint, terms or privacy page.
- Quote form (with a real endpoint) if phone-only is not enough.
- Lawyer sign-off before anything goes live.
- Speed audit done 14.12.2026 (`PERFORMANCE-AUDIT.md`): first screen about 450 KB (was 2.6 MB before the
  lighter build), 3D bottles on screen in 2.7 to 2.9 s on slow 4G, 56 to 60 frames a second on every emulated
  setup, tested in Chrome, Brave and Firefox. Not done: Lighthouse, Safari, any real phone.
- The Telegram buttons open `t.me/aresKV_bot`, the address the project had before. Set the right one in
  `src/config/site.ts`.
- `design/DESIGN.md` still describes the old gold-on-black direction; the live tokens are in `src/styles/global.css`.

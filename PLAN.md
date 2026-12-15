# Райски Газ София 3D - Master Plan

Статус: планиране, преди код
Цел: нов сайт, който заменя https://raiskigazsofia.com/ и е едновременно 3D experience, SEO/AEO/GEO машина и реален канал за поръчки.

## 1. North star

Едно изречение: сайтът трябва да е мястото, където човек усеща налягането, скоростта и нощната доставка на райски газ, преди да е прочел първото изречение.

Три бизнес резултата:
- повече обаждания и поръчки от София и курортите;
- класация за „райски газ София“, „райски газ за сметана“, „Exotic Whip 670G“, „райски газ на едро“;
- цитиране от Google AI Overviews, ChatGPT, Perplexity и Gemini за въпросите около N2O, доставка и цени.

## 2. Реален одит на текущия сайт

Проверено днес:
- 9 URL-а в sitemap; `/products/carbon-whip-1100g` връща 404, а homepage показва Carbon Whip 1400G.
- Начална: 892 думи, H1 „Райски газ София!“, 2 JSON-LD schema-а (LocalBusiness, FAQPage).
- Градски страници: Банско 781, Слънчев бряг 889, Созопол 902 думи.
- Продуктови страници: 311-385 думи, 1 schema, тънко съдържание.
- Няма отделни URL-и за на едро, Sofia квартали, Пловдив/Варна/Бургас, ръководства, автори, сравнения.
- Липсват Product/Offer, Organization, WebSite, BreadcrumbList, Service, ItemList, Article, HowTo.
- Sitemap lastmod: 2026-03-19; има разминаване между sitemap и реалните продукти.
- Визуално: тъмно #08080e, златно #d4a843, кремаво #f2ede5; Playfair Display + Outfit; emoji икони; еднакви карти; продуктова фотография 620px.
- Текущият Lighthouse не се завърши през site-audit (Chrome wrapper); ще се мери локално след build.

Изводи:
- SEO основата е добра, но повърхностна.
- AEO/GEO почти липсват: няма кратки отговори, сравнения, цитируеми факти, author/entity сигнали.
- 3D няма, а текущият дизайн е „тъмен шаблон с emoji“, не brand experience.

## 3. Концепция

Име на арт посоката: **NOCTURNE GOLD**.
Идея: нощна софийска кухня, в която една бутилка N2O е едновременно инструмент, лукс и скорост. Не „сайт за балони“, а cinematic product world.

Единствен пик: **The Pressure Release**.
При скрол в hero бутилката се завърта, вентилът се отваря и тънка лента сметана + златни газови частици се разгръщат във въздуха; камерата влиза в отвора и излиза от другата страна като 20-минутния маршрут из София. Това е моментът, който човек помни и разказва.

Вторични сцени, без да крадат пика:
- продуктов turntable с реалните размери и етикет;
- на едро: палет с бутилки, който се разгъва при скрол;
- 3D карта на София с квартали и златни маршрути;
- макро сцена на сметана, за да се види food-grade качеството.

### Палитра
- Espresso #070504 - основен фон, не чист черен.
- Cream #F4EADB - основен текст.
- Champagne #D8B36A - втори текст, линии, метал.
- Molten #F0C15C - единствен акцент, CTA и газ.
- Steel #9AA1A6 - студен метал, технически детайли.
- Oxblood #4A1114 - рядко, за дълбочина и опаковъчни детайли.

Правило: златото е светлина, не декорация. Никакви лилави/сини градиенти, никакъв neon glow, никакъв gradient text.

### Типография
- Display: **Prata** (Cyrillic, didone, висока контрастност, не Playfair).
- Text/UI: **Onest** (Cyrillic, humanist sans, чисти числа).
- Само две семейства; без mono за декоративни labels.
- Display размер до 6rem в prose; hero wordmark може да е по-голям, ако е аргументирано.
- Line length 65-75ch; letter-spacing -0.02 до -0.04em за големите.

### Композиция
- Асиметричен 12-col grid; заглавие влиза в 3D обекта.
- Продуктовите спецификации не са карти, а таблица/колона извън снимката.
- Full-bleed карта на София под ъгъл.
- Един grid break: hero заглавие пресича бутилката; втори: картата излиза извън контейнера.
- Без еднакви card grids, без bento, без glassmorphism.

### Motion budget
- 3 семейства максимум: scroll-scrubbed camera/object, clip-path/curtain reveal, pointer tilt.
- Без fade-up на всяка секция; без scroll cues; без броячи 01/06; без marquee.
- Duration: UI 120-200ms, modal 250-400ms; easing ease-out.
- `prefers-reduced-motion`: статични poster-и и меки opacity промени, не нула.
- Всичко четливо без JS.

## 4. Информационна архитектура

Приоритет: BG; EN за туристи в Банско/Слънчев бряг/Созопол.

- `/` - hero, продукти, доказателства, доставка, едро, FAQ, CTA.
- `/produkti/` - hub.
- `/produkti/exotic-whip-670g/`, `/exotic-whip-2000g/`, `/carbon-whip-1400g/`, `/hyper-whip-640g/`, `/wow-8-5g/` - продукт.
- `/na-edro/` - едро, палети, фактури, редовни доставки.
- `/dostavka/` - hub.
- `/dostavka/sofia/` + 8 квартални страници: Бояна, Лозенец, Младост, Студентски, Слатина, Искър, Витоша, Люлин.
- `/dostavka/bansko/`, `/slunchev-bryag/`, `/sozopol/`, `/plovdiv/`, `/varna/`, `/burgas/` - локални.
- `/blog/` + 8 ръководства: какво е N2O, food-grade vs industrial, колко балона от 670G, съхранение и безопасност, капсули vs бутилки, как да избереш за заведение, цени на едро, N2O в сладкарството.
- `/faq/`, `/za-nas/`, `/kontakti/`, `/promocii/`, `/usloviya/`, `/poveritelnost/`, `/dostavka-i-plashtane/`.
- `/en/` - огледални ключови pages, hreflang.

Общо: 35-40 индексируеми URL-а, всеки с реална причина да съществува.

## 5. SEO, AEO, GEO

### SEO
- Astro SSG; чист HTML; canonical; sitemap index; robots; image sitemap; RSS.
- Запазване на старите URL-и или 301 към новите; карта:
  - `/products/carbon-whip-1100g` -> `/produkti/carbon-whip-1400g/`
  - `/products/*` -> `/produkti/*/`
  - `/bansko` -> `/dostavka/bansko/`
  - `/slunchev-bryag` -> `/dostavka/slunchev-bryag/`
  - `/sozopol` -> `/dostavka/sozopol/`
- Breadcrumbs; internal links hub -> spoke; related products; city -> product/wholesale.
- Schema: Organization, LocalBusiness/Store, WebSite+SearchAction, Product+Offer/AggregateOffer, BreadcrumbList, FAQPage, Service, Place, ItemList, Article, HowTo, Review само при реални отзиви.
- Локално: Google Business Profile, Bing Places, Apple Business Connect, BG directories; еднакви NAP; карта; часове 24/7; снимки.
- Цени и наличност: само реални; без invented stats/reviews.

### AEO
- Всеки важен въпрос има 40-70-думов отговор в началото на секцията, после подробности.
- Сравнителни таблици: 670G vs 2000G, капсула vs бутилка, food-grade vs industrial.
- „Колко балона“, „колко трае“, „как се съхранява“, „каква е цената“, „има ли едро“.
- FAQPage + HowTo + speakable; `llms.txt` и `llms-full.txt` с canonical факти, specs, цени, области, телефон, last updated.
- Отговорите да са самостоятелни, без „вижте по-долу“.

### GEO
- Entity: „Райски газ София“ / Raiski Gaz Sofia; sameAs към GBP, Facebook, Instagram, TikTok, YouTube.
- Author/експерт: кой стои зад съдържанието, с био и снимка; citations към EU E942, производител, официални specs.
- Оригинални данни: реални времена за доставка, наличности, цени, куриерски зони; „last updated“.
- PR/mentions: BG foodservice медии, сладкарски блогове, локални бизнес каталози; без платени фалшиви отзиви.
- AI visibility: месечен prompt set в ChatGPT/Perplexity/Gemini/Google AIO; записваме кой ни цитира и коригираме.
- `llms.txt` е за машини, но истинският GEO е цитируемост: ясни факти, източници, последователност.

## 6. 3D, Blender, Higgsfield

### 3D сцени
1. Hero Pressure: GLB бутилка + shader лента сметана + газови частици; scroll 0-100; камера orbit/dolly.
2. Product viewer: отделен lazy canvas; turntable; hotspots за грамаж, балони, цена.
3. Wholesale: палет/стелаж; scroll разгъване; по-малко интензивно.
4. Sofia map: extruded квартали; златни маршрути; hover; 20-мин радиус.
5. Макро сметана: видео/poster, не WebGL, за да не товари.

Правила:
- Максимум 2 WebGL context-а; dispose при route change.
- Само hero canvas е critical; product viewer `client:visible`.
- Mobile: poster/video fallback, без WebGL при `prefers-reduced-motion` или save-data.
- DPR clamp 1.5 desktop, 1.25 mobile; 60fps desktop, 30fps mobile.
- GLB: Draco/meshopt, KTX2, <1.5MB на модел; текстури <1MB; без 4K PBR излишък.

### Blender pipeline
- Инсталиран: Blender 4.5.17 LTS в `/home/hermes/tools/blender`; wrapper с `LD_LIBRARY_PATH=/home/hermes/tools/blender-libs/usr/lib/x86_64-linux-gnu`.
- Модел: цилиндър, капачка, вентил, етикет; размери от реалните продукти; high/low LOD.
- Материали: brushed aluminium, gold foil, matte label, стъкло/полимер; bake.
- Анимация: 120-180 frames @24fps; Eevee; 1440p hero; 1080p product; 720p mobile.
- Течни/кремообразни ефекти: curve + mesh + cloth/fluid bake; ако е тежко, render video вместо vertex animation.
- Експорт: GLB + MP4/WebM + poster; asset ledger с размери/license.
- На 2 ядра: Eevee, 32-64 samples, denoise; финалните тежки кадри може на render farm при нужда.

### Higgsfield pipeline
- Използва се за атмосфера, не за фалшив продукт: нощна кухня, макро сметана, златни частици, въздушни планове на София, abstract gas.
- Модели: SOUL V2 за фотореалистични stills; Seedance 2.0 / Kling за 5s image-to-video; verify endpoint в Console преди всяка серия.
- Auth: `HF_API_KEY_ID` + `HF_API_KEY_SECRET`; base `https://api.higgsfield.ai`; async submit + poll.
- 12-16 stills, 4-6 clips; един style preamble за всички; без текст/лого в изображенията.
- Оптимизация: AVIF/WebP, 2K max, poster frames; license ledger.
- Нужен е API ключ и кредити; без тях използваме Blender render + реални фото.

## 7. Stack иperformance

- Astro 5 + React 19 islands + TypeScript + Tailwind 4 + pnpm.
- `@react-three/fiber`, `@react-three/drei`, `three`; GSAP ScrollTrigger; Lenis; Sharp.
- Self-host fonts: Prata + Onest (Cyrillic subsets) чрез Fontsource/woff2.
- Content collections за продукти, градове, статии; без CMS в v1.
- Форми: телефон/WhatsApp/Viber CTA; едро - форма; checkout само ако е оправдан.
- Hosting: Cloudflare Pages/Netlify; preview в `/srv/preview/raiskigaz-3d/`; `_headers` с CSP/HSTS.
- Analytics: Plausible/Umami; GSC/Bing; без GA по подразбиране.
- Бюджети: LCP <2.0s mobile, CLS <0.05, INP <200ms, initial JS <120KB gzip, 3D chunk <600KB, fonts <120KB, CSS <40KB.
- Lighthouse mobile: Performance 95+, A11y 100, Best Practices 100, SEO 100.

## 8. Milestones

0. Discovery + audit + keyword map: 2 дни.
1. COMMIT-SHEET + DESIGN.md + storyboard, approval: 2 дни.
2. Blender model + Higgsfield assets + product photos: 5-7 дни.
3. Astro foundation, tokens, header/footer, schema shell: 3 дни.
4. Hero 3D + scroll + product viewer: 5 дни.
5. 35-40 pages content + internal links + local pages: 5 дни.
6. QA: Lighthouse, Playwright, schema, crawl, 375/768/1280/1440, reduced motion, no WebGL: 3 дни.
7. Launch + 301 + GSC/GBP + llms.txt: 2 дни.
8. Growth: 2 статии/месец, отзиви, AI visibility, CRO: ongoing.

## 9. Acceptance criteria

- 0 console errors; 0 broken links; 0 404 в sitemap.
- Lighthouse mobile 95+ Perf, 100 A11y/BP/SEO.
- LCP <2.0s, CLS <0.05, INP <200ms на production build.
- 3D работи на desktop; mobile има poster/video fallback; reduced motion не чупи.
- Rich Results: Organization, LocalBusiness, Product, Breadcrumb, FAQ валидни.
- `llms.txt` и `sitemap.xml` коректни; старите URL-и 301-нати.
- Всички текстове са реални, без lorem, без измислени числа/отзиви.
- Поне 3 реални начина за поръчка: телефон, WhatsApp/Viber, форма за едро.

## 10. Нужно от теб

- Лого, продуктови снимки в high-res, опаковки, разрешение за марките.
- Реални цени, наличности, грамажи, брой балони, срокове.
- Правни данни: фирма, ЕИК, адрес, телефон, имейл.
- Достъп до домейна/DNS/hosting или решение за нов hosting.
- Higgsfield API key + credits.
- Реални отзиви и клиенти (за schema/социално доказателство).
- Решение: само телефон/WhatsApp или и cart/checkout.
- Одобрение на concept-а и на 3D сцените преди build.

## 11. Рискове

- 3D убива mobile performance -> fallback и бюджет.
- Blender render на 2 ядра е бавен -> Eevee, ниски samples, video вместо тежка симулация.
- Higgsfield може да направи „красив, но нереален“ продукт -> продуктът е Blender/реални фото; AI само атмосфера.
- SEO миграция -> пълна 301 карта и проверка в GSC.
- Липса на реални данни -> не измисляме; чакаме от теб.

## 12. Сигурност

Пълният модел, контролите и acceptance criteria са в `SECURITY.md`; header draft е в `deploy/_headers`, Cloudflare checklist в `deploy/cloudflare.md`.

Ключово:
- static Astro без WordPress, PHP, MySQL и admin login;
- Cloudflare Pages/WAF, TLS strict, HSTS, DNSSEC, CAA, SPF/DKIM/DMARC p=reject;
- strict CSP без `unsafe-eval`, self-host assets, без Google Fonts/GA/YouTube;
- форми само през един API endpoint с honeypot, Turnstile, rate limit, server validation;
- GitHub/Cloudflare 2FA, branch protection, pinned deps, SBOM, `pnpm audit`, Dependabot;
- старият WordPress се деактивира след 301 миграция;
- месечен `site-security` само върху нашия домейн, ZAP baseline, TLS/header checks;
- AI crawlers се allowlist-ват, за да не убие GEO.


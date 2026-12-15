# SEO / AEO / GEO - изпълнителен план

## 1. Ключови думи и намерения

### Транзакционни
- райски газ София
- райски газ за сметана
- N2O бутилка София
- Exotic Whip 670G цена
- Exotic Whip 2000G
- райски газ на едро
- капсули райски газ 8g
- доставка на райски газ 24/7
- райски газ Банско / Слънчев бряг / Созопол

### Информационни (AEO)
- какво е райски газ N2O
- food-grade vs industrial N2O
- колко балона от 670G
- как се съхранява N2O
- безопасен ли е райски газ за сметана
- капсула или бутилка
- каква е разликата между Exotic Whip и WOW
- колко време издържа бутилка

### Локални
- райски газ Бояна / Лозенец / Младост / Студентски град
- райски газ до 20 минути София
- райски газ за заведение София
- райски газ Пловдив / Варна / Бургас

## 2. Page matrix

| URL | Intent | Primary keyword | Schema |
|---|---|---|---|
| / | commercial/local | райски газ София | LocalBusiness, WebSite, ItemList, FAQ |
| /produkti/ | commercial | райски газ бутилки | ItemList, Breadcrumb |
| /produkti/exotic-whip-670g/ | transactional | Exotic Whip 670G | Product, Offer, Breadcrumb, FAQ |
| /produkti/exotic-whip-2000g/ | transactional | Exotic Whip 2000G | Product, Offer, Breadcrumb |
| /produkti/carbon-whip-1400g/ | transactional | Carbon Whip 1400G | Product, Offer |
| /produkti/hyper-whip-640g/ | transactional | Hyper Whip 640G | Product, Offer |
| /produkti/wow-8-5g/ | transactional | WOW 8.5G капсули | Product, Offer |
| /na-edro/ | commercial | райски газ на едро | Service, AggregateOffer, FAQ |
| /dostavka/ | local | доставка райски газ | Service, Place |
| /dostavka/sofia/ | local | райски газ София доставка | LocalBusiness, Service |
| /dostavka/boiana/ и др. | local | райски газ Бояна | Place, Service |
| /dostavka/bansko/ | local | райски газ Банско | Place, Service |
| /blog/kakvo-e-rayski-gaz/ | informational | какво е райски газ | Article, FAQ |
| /blog/kolko-balona-ot-670g/ | informational | колко балона 670G | Article, FAQ |
| /faq/ | informational | райски газ въпроси | FAQPage |
| /za-nas/ | trust | Райски газ София фирма | Organization, AboutPage |
| /kontakti/ | local | контакти райски газ София | LocalBusiness, ContactPage |

## 3. AEO правила
- Първите 40-70 думи на всяка ключова секция отговарят директно на въпроса.
- Един H2 = един въпрос; без „вижте по-долу“.
- Всяка таблица има реални стойности: грамаж, балони, цена, доставка.
- Отговорът трябва да оцелее изваден от контекста.
- „Last updated“ на статиите; автор с био.
- `llms.txt` с факти, URL-и, телефон, области, цени; `llms-full.txt` за машини.
- FAQ schema само за видими въпроси; без скрити FAQ.

## 4. GEO правила
- Един entity: „Райски газ София“ / Raiski Gaz Sofia; еднакво име, телефон, адрес, часове навсякъде.
- sameAs: Google Business Profile, Facebook, Instagram, TikTok, YouTube, BG каталози.
- Оригинални данни: реални времена, наличности, цени, зони; никой друг не ги има.
- Citations: EU E942, производител, food-grade стандарти, официални specs.
- PR: 3-5 статии/споменавания в BG foodservice/сладкарски медии; без платени фалшиви отзиви.
- AI visibility: 20 въпроса месечно в ChatGPT, Perplexity, Gemini, Google AIO; таблица кой ни цитира.
- Поддръжка: 2 нови статии/месец, 4 обновени страници/месец, 2 нови реални отзива/месец.

## 5. Технически
- Astro SSG; sitemap index; image sitemap; canonical; hreflang bg/en; RSS.
- 301 карта от стария сайт; проверка в GSC след launch.
- BreadcrumbList на всички вътрешни страници.
- Product schema с `sku`, `brand`, `weight`, `image`, `offers` (price, currency EUR, availability, url).
- LocalBusiness с `geo`, `openingHoursSpecification`, `areaServed`, `hasOfferCatalog`, `paymentAccepted`.
- Organization с `logo`, `sameAs`, `contactPoint`.
- Без Review schema, докато няма реални отзиви; без AggregateRating без източник.
- `robots.txt` Allow; sitemap; без WordPress Disallow, ако няма WordPress.
- `_headers`: CSP, HSTS, nosniff, Referrer-Policy, Permissions-Policy, COOP.

## 6. KPI
- 100% индексируеми URL-и; 0 404 в sitemap.
- Lighthouse mobile: Perf 95+, A11y 100, BP 100, SEO 100.
- LCP <2.0s, CLS <0.05, INP <200ms.
- 20+ keywords в топ 10 за 90 дни (BG).
- 5+ AI citations/месец за марката и продуктите.
- 3+ реални начина за поръчка; conversion rate от CTA.
- GSC: impressions +50% за 90 дни; CTR +20%.

## 7. Миграция
1. Crawl на стария сайт: 9 URL-а + вътрешни връзки.
2. 301 map: всеки стар URL към най-близкия нов; carbon 1100 -> 1400.
3. Запази title/meta на ключовите страници, после подобри.
4. Пусни новия sitemap; стар sitemap остава до стабилизиране.
5. GSC: Change of Address само при нов домейн; иначе crawl + 301.
6. GBP: обнови website, часове, снимки, services, products.
7. 30 дни: проверка на 404, canonical, redirects, schema.

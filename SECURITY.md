# SECURITY.md - Райски Газ София 3D

Цел: сайтът да е по-сигурен от обикновен WordPress сайт, без да губи SEO/AEO/GEO и 3D.

## 1. Threat model

Основни рискове:
- компрометиран WordPress/плъгин/тема на стария сайт;
- откраднат registrar/DNS/hosting акаунт;
- подправени форми и spam;
- XSS през 3D/JSON/third-party script;
- supply-chain атака през npm пакет;
- DDoS и bot scraping;
- изтичане на клиентски телефон/имейл;
- subdomain takeover;
- phishing с копие на сайта.

Активи:
- домейн, DNS, TLS сертификат;
- телефон и имейл за поръчки;
- клиентски PII от форми;
- GitHub/Cloudflare акаунти;
- 3D/GLB/видео assets.

## 2. Архитектурна сигурност

- **Static Astro site** без WordPress, PHP, MySQL, admin login и плъгини.
- Няма runtime CMS в v1; съдържанието е Git/MDX.
- Няма публичен admin панел; deploy само през CI.
- 3D е client-side, без сървърни upload-и и без arbitrary GLB от потребители.
- Формите минават през една Cloudflare Pages Function; тя е единственият динамичен endpoint.
- Ако няма нужда от форма, v1 може да е само телефон/WhatsApp/Viber - още по-малка повърхност.

## 3. Домейн и DNS

- Registrar lock + 2FA/passkey; отделен alias имейл за registrar.
- DNSSEC включен; DS записи проверени.
- CAA: само конкретният CA (Let's Encrypt/Cloudflare).
- SPF: `v=spf1 include:<mail provider> -all`; без `+all`.
- DKIM 2048-bit; ротация при нужда.
- DMARC: `v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s; rua=mailto:dmarc@...; pct=100`.
- MTA-STS + TLS-RPT.
- Без wildcard DNS; без dangling CNAME; проверка за subdomain takeover.
- Отделен `_dmarc`, `_domainkey`, `security.txt`; без zone transfer.
- HSTS preload се пуска само след като всички subdomain-и са HTTPS.

## 4. Hosting и TLS

- Cloudflare Pages/Netlify static; без собствен web server, който да се пачва.
- TLS 1.2+; Cloudflare Full (strict); Always Use HTTPS; Automatic HTTPS Rewrites.
- HSTS: `max-age=63072000; includeSubDomains; preload`.
- Cloudflare WAF managed rules; bot fight; rate limiting за `/api/*`; allow verified AI crawlers.
- Preview deployments зад Cloudflare Access или unguessable URL; production public.
- DNS proxied; cache static assets; originless.
- Ако остане стар хостинг: деактивирай WordPress, XML-RPC, wp-login, directory listing; 301 към новия; затвори след 30 дни.

## 5. HTTP headers

Виж `deploy/_headers`. Изисквания:
- `Content-Security-Policy` без `unsafe-eval`; `script-src 'self'` + hash-ове за inline Astro scripts; `wasm-unsafe-eval` само ако KTX2/Three WASM го изисква.
- `style-src 'self'`; `style-src-attr 'unsafe-inline'` само за React inline style атрибути.
- `default-src 'self'`; `object-src 'none'`; `frame-ancestors 'none'`; `base-uri 'self'`; `form-action 'self'`.
- `img-src 'self' data: blob:`; `font-src 'self'`; `media-src 'self'`; `connect-src 'self'`.
- `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` без camera/mic/geo.
- `Cross-Origin-Opener-Policy: same-origin`; `Cross-Origin-Resource-Policy: same-origin`.
- `X-Frame-Options: DENY` за стари браузъри.
- `Cache-Control` immutable за хеширани assets; no-store за API.
- CSP Report-Only първо, после enforce; събирай violations.

## 6. Форми и API

- Само `POST /api/order` и `POST /api/wholesale`.
- Валидация на сървъра: дължини, типове, allowed fields, phone/email regex; отхвърляй излишни полета.
- Honeypot + time-to-submit + Cloudflare Turnstile (invisible).
- Rate limit по IP и по телефон/имейл; max body 8KB; timeout.
- CORS self-only; проверка на `Origin`; CSRF token ако има cookie.
- Email през Resend/Brevo/Postmark; API ключ само в env; никакви ключове в client.
- Header injection защита; HTML escape; plain text + HTML template.
- Логове без пълен телефон/имейл; retention 30 дни; GDPR.
- Turnstile ако се ползва: CSP allow `challenges.cloudflare.com` само за script/frame/connect; не отваряй целия CSP.
- Spam тест: 100 бота/мин; очаквано 429/deny; реален form минава.

## 7. Supply chain

- `pnpm install --frozen-lockfile`; lockfile в git.
- Pin exact versions; без `^`/`latest` за critical (three, R3F, Astro, GSAP).
- `pnpm audit --prod`; 0 high/critical; Dependabot/Renovate.
- SBOM (CycloneDX) в CI; license ledger.
- GitHub Actions pinned by SHA; OIDC към Cloudflare; без long-lived deploy token.
- Branch protection; 2FA; secret scanning; CodeQL.
- No `postinstall` от непознати пакети; преглед на diff при update.
- Self-host fonts, GSAP, Three; без CDN JS; SRI ако има external.
- No source maps public; minified production.

## 8. 3D и assets

- GLB/GLTF само наши, генерирани от Blender; без user upload.
- Валидация на GLB преди build; limits за vertices/textures.
- KTX2/Draco от self; без remote transcoder.
- Shader-ите са в repo; без eval и без remote JS.
- Higgsfield assets се свалят и оптимизират локално; не се hotlink-ват.
- SVG икони inline, но без `<script>`/`foreignObject`; sanitize ако идват отвън.
- Видео self-hosted; без YouTube/Vimeo iframe.

## 9. Поверителност

- Без Google Analytics/GA4 и без Facebook Pixel по подразбиране.
- Cookieless analytics (Plausible/Umami self-host) или Cloudflare Web Analytics.
- Без cookie banner, ако няма cookies; ако има, consent преди non-essential.
- Data minimization: име, телефон, град, продукт, количество; без ЕГН/адрес, ако не е нужно.
- Privacy policy, terms, cookie policy; processor list; retention.
- Client PII не се пише в URL, localStorage или logs.

## 10. Monitoring и тестове

- Uptime + TLS expiry + DNS + DMARC reports.
- Cloudflare WAF/rate-limit alerts; GSC Security Issues.
- Месечен `site-security https://raiskigazsofia.com` (само наш сайт) от VPS/Tor, не от домашен IP.
- OWASP ZAP baseline; `testssl.sh`; header scan; CSP evaluator.
- `pnpm audit`; Dependabot; SBOM diff.
- Form abuse test; 3D asset load test; k6 за 1000 concurrent page views.
- Backup: Git repo + encrypted Cloudflare/GitHub export; restore test.
- Incident: rollback deploy, rotate keys, purge cache, notify; postmortem.

## 11. SEO/AEO/GEO и сигурност

- Cloudflare bot fight не трябва да блокира Googlebot, Bingbot, GPTBot, OAI-SearchBot, PerplexityBot, ClaudeBot.
- robots.txt allow AI crawlers; Cloudflare "Block AI bots" off или allowlist.
- CSP не блокира SSR HTML; 3D е progressive enhancement.
- WAF rate limit само `/api/*` и явни abuse пътища, не целия сайт.
- `security.txt` е публичен, но без вътрешни данни.

## 12. Acceptance

- 0 high/critical от `site-security`; TLS A+; HSTS preload.
- 0 exposed `.git`, `.env`, backups, admin; 404 generic.
- CSP enforce без critical violations; no `unsafe-eval`.
- DMARC p=reject; SPF -all; DKIM pass; DNSSEC valid.
- 0 high/critical npm; lockfile frozen; SBOM.
- Form: honeypot + Turnstile + rate limit работят.
- Lighthouse BP 100; no console errors.
- 301 map; old WordPress decommissioned.

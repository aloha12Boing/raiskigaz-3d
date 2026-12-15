# Test report - responsive, settings, engines

Date: 09.12.2026
Target: `http://127.0.0.1:8062/raiskigaz-3d/` (preview build with base `/raiskigaz-3d/`)

## Result

- Chromium: **45/45 passed**.
- Firefox: **45/45 passed**, with user-space GTK/X libraries via `LD_LIBRARY_PATH`.
- WebKit: **not run**. Browser binary downloaded, host is missing 7+ shared libraries and there is no root. This is a host limitation, not a pass.
- axe-core WCAG 2.0/2.1/2.2 AA: 0 violations at 1440 and 390.
- Visual artifacts: full-page screenshots at 320, 375, 768, 1440 and 1920 saved under `tests/artifacts/`.
- Mobile Lighthouse (before the final copy pass): 100/100/100/100; rerun after the final deploy.
- Desktop Lighthouse: 70 in headless software WebGL; real-GPU profile still needed.

## Matrix covered

Viewports: 320x568, 360x640, 360x800, 375x812, 384x832, 390x844, 393x873, 412x915, 414x896, 430x932, 768x1024, 820x1180, 1024x768, 1280x800, 1366x768, 1440x900, 1536x864, 1920x1080, 2560x1440, 3440x1440, 3840x2160.

Landscapes: 812x375, 896x414, 932x430, 1180x820.

Browser settings:
- default
- `prefers-reduced-motion: reduce`
- `forced-colors: active`
- `prefers-contrast: more`
- `prefers-color-scheme: light` and `dark`
- JavaScript disabled
- touch + mobile context, DPR 3
- locale bg-BG
- 320 CSS px reflow (WCAG 1.4.10, equivalent to 1280 at 400%)
- content-compliance scan (no balloon/recreational language)

Assertions: HTTP 200, no console/page errors (excluding expected WebGL-unavailable noise), H1 visible, all sections, 4 products, no horizontal overflow, CSS applied, no broken images, exactly one H1, no duplicate IDs, 24px tap targets, keyboard skip link, axe AA.

## Research basis

- StatCounter Global Stats, November 2026: 1920x1080 11.85%, 414x896 7.8%, 360x800 6.02%, 384x832 4.24%, 1536x864 3.27%, 390x844 3.17%; tablet 768x1024 leads.
- WCAG 2.2 1.4.10 Reflow: 320 CSS px width, 256 px height; 1280 at 400% zoom.
- WCAG 2.2 1.4.4 Resize text: 200%.
- WCAG 2.2 2.5.8 Target size: 24x24 CSS px.
- Playwright emulation docs for `viewport`, `deviceScaleFactor`, `reducedMotion`, `forcedColors`, `contrast`, `colorScheme`, `javaScriptEnabled`, `locale`.
- Browser engines: Chromium (Chrome/Edge/Opera/Brave), Gecko (Firefox), WebKit (Safari/iOS).

## Literal "every resolution" is impossible

There is no finite list of every screen, OS zoom, font setting and GPU. The suite covers:
1. the top real-world resolutions from StatCounter;
2. worst-case WCAG reflow at 320;
3. orientation, DPR, touch, locale;
4. OS-level media preferences;
5. JS disabled and WebGL unavailable;
6. accessibility and keyboard.

## Not covered

- WebKit/Safari, because of host libraries.
- Real iOS/Android hardware and Safari's dynamic toolbar.
- 400% browser zoom as a UI gesture; covered by the equivalent 320 CSS px viewport.
- Screen readers (VoiceOver, TalkBack), only axe + keyboard.
- Slow 3G/offline; Lighthouse covers network throttling.
- Pixel-perfect visual regression; screenshots are artifacts, not baselines.
- Firefox WebGL: the host Firefox build has WebGL disabled (`AllowWebgl2:false`); the test asserts canvas or poster fallback.

## Run

```bash
cd ~/projects/raiskigaz-3d
# preview server (already expected on 8062):
cd /srv/preview && python3 -m http.server 8062 --bind 127.0.0.1

pnpm test:e2e
pnpm test:e2e:firefox
```

If the preview is elsewhere:

```bash
PREVIEW_URL=http://host/path/ pnpm exec playwright test --project=chromium
```

Reports: `tests/report/index.html`. Failures: `test-results/`.

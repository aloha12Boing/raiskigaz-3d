# Responsive and browser-setting test matrix

## Why these sizes

Source: StatCounter Global Stats, November 2026 (worldwide, desktop + mobile):
- 1920x1080: 11.85%
- 414x896: 7.8%
- 360x800: 6.02%
- 384x832: 4.24%
- 1536x864: 3.27%
- 390x844: 3.17%
- 1366x768, 393x873, 800x600, 1280x1200, 375x812, 360x780, 412x915 are the next cluster.
- Tablet top: 768x1024, 800x1280, 1280x800, 810x1080.

WCAG 2.2:
- 1.4.10 Reflow: content must work at 320 CSS px width, equivalent to 1280 px at 400% zoom.
- 1.4.4 Resize text: 200% without loss of content.
- 2.5.8 Target size: at least 24x24 CSS px (with exceptions).
- 1.4.3 Contrast: 4.5:1 body, 3:1 large text.

## Viewport matrix

P0: every deployment
- 320x568 (small Android / reflow)
- 360x640, 360x800
- 375x812, 384x832, 390x844, 393x873, 412x915, 414x896, 430x932
- 768x1024, 820x1180
- 1024x768, 1280x800, 1366x768
- 1440x900, 1536x864, 1920x1080
- 2560x1440, 3440x1440, 3840x2160

P1: orientation and DPR
- 812x375, 896x414, 932x430 (phone landscape)
- 1024x768, 1180x820 (tablet landscape)
- DPR 1, 2, 3 on 390x844 and 1440x900

P2: browser settings
- default
- prefers-reduced-motion: reduce
- forced-colors: active
- prefers-contrast: more
- prefers-color-scheme: dark and light
- JavaScript disabled
- touch + mobile emulation
- locale bg-BG and en-US
- 320px reflow
- print media (smoke)

## Engines

- Chromium: Chrome, Edge, Opera, Brave, Vivaldi (Blink). Primary.
- Firefox: Gecko. Secondary.
- WebKit: Safari desktop and iOS Safari. Secondary, critical on iPhone.
- The host can run Chromium; Firefox/WebKit need extra system libraries. If they cannot launch, the report must say so instead of silently skipping.

## Assertions

Every viewport:
- HTTP 200; no console errors; no page errors.
- H1 visible; main sections present; 4 product cards.
- No horizontal overflow (`scrollWidth <= clientWidth + 1`).
- Images loaded (`naturalWidth > 0`) except decorative.
- CSS is actually applied (body background and font are not defaults).
- Phone CTA is a valid `tel:` link.
- Tap targets >= 24px where applicable.
- No text clipped by fixed heights.

Gating:
- Desktop >=900 and no reduced motion: 3D canvas mounts.
- Mobile <900: no 3D canvas; poster/fallback visible.
- Reduced motion: no 3D canvas; content still visible.
- JS disabled: no canvas; H1, products, FAQ and phone still visible.

Accessibility:
- axe-core WCAG 2.0/2.1/2.2 AA scan at 1440 and 375.
- exactly one H1; heading order sane.
- keyboard Tab reaches skip link and CTAs; focus ring visible.
- no duplicate IDs.

Artifacts:
- screenshots at 320, 375, 768, 1440, 1920.
- failure traces and screenshots retained.

# DESIGN.md - NOCTURNE GOLD

## Product
Райски газ София: food-grade N2O бутилки и капсули, денонощна доставка в София и курорти, едро за заведения.

## Audience
Сладкарници, ресторанти, барове, кетъринг, event organizers, домакинства; вторично туристи в Банско/Слънчев бряг/Созопол.

## One-line concept
Нощна, метална, кинематографична сцена, в която една бутилка N2O носи повече напрежение от цяла реклама.

## Palette
- `--bg: #070504` espresso
- `--surface: #12100C` warm black
- `--ink: #F4EADB` cream
- `--ink-soft: #C9BBA6` warm gray
- `--accent: #D8B36A` champagne
- `--accent-hot: #F0C15C` molten
- `--steel: #9AA1A6` cold metal
- `--oxblood: #4A1114` deep accent

Contrast: cream on espresso > 12:1; champagne on espresso > 7:1 for large; body never below 4.5:1.

## Type
- Display: Prata, 400/700; clamp 3rem-7rem; tracking -0.03em.
- Text: Onest, 400/500/600; 16-20px; line-height 1.55.
- Numerals: Onest tabular; no mono labels.

## Spacing
4px base: 4, 8, 12, 16, 24, 32, 48, 64, 96, 128, 160.
Section vertical: clamp(96px, 12vw, 200px).
Container: min(1280px, 92vw); text max 68ch.

## Radius
- Product surfaces: 2px (metal, sharp).
- Pills/buttons: 999px only for CTA.
- No rounded cards as default.

## Motion
- Hero: scroll 0-100, camera orbit + valve; GSAP ScrollTrigger.
- Sections: clip-path curtain, 400-700ms, ease-out.
- Hover: 120-200ms transform/opacity.
- Reduced motion: poster + 200ms opacity; no camera.
- Max 3 families; no scroll cues.

## 3D
- Hero canvas: one context; DPR clamp 1.5; GLB Draco; KTX2.
- Product viewer: lazy, one context, dispose.
- Fallback: 16:9 poster AVIF + 6s MP4.
- Model budget: <1.5MB; textures <1MB; 60fps desktop, 30fps mobile.

## Layout
- 12-col asymmetric; hero 7/5 split; canister overlaps type.
- Product page: 60% visual, 40% spec column; sticky order bar.
- City page: full-bleed map, copy left; no card grid.
- Footer: large wordmark, phone, areas, schema-friendly NAP.

## Voice
Plain Bulgarian, specific, no AI filler, no em dashes in site copy. Numbers and times only if real. CTA: „Поръчай сега“, „Обади се“, „Вземи на едро“.

## Anti-slop
No emoji as icons; no gradient text; no purple/blue; no glassmorphism; no identical cards; no fake stats; no lorem; no scroll mouse icon; no 01/02/03 unless a real sequence.

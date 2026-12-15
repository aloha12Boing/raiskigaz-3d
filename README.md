# raiskigaz-3d

One-page site for a company-only supplier of food-grade N2O (E942) cylinders, built with Astro and plain
three.js (no UI framework). A fixed 3D stage follows the scroll: two bottles on a black wall covered in spray paint, marker doodles and doodle money, four bottles that each get their own
coloured room, and a pallet that assembles itself.

The code is public to read and to set up; it is not licensed for reuse, and all rights are reserved. This is
a copy of the current files without history; work happens in a private repository (see `AGENTS.md`).

## Quick start

    npx -y pnpm@10 install --frozen-lockfile
    npx astro dev --host 127.0.0.1 --port 4321      # http://127.0.0.1:4321
    npx astro check                                  # types
    npx astro build                                  # static site in dist/

Node 22 or newer. `pnpm` through corepack fails on Node 25, hence `npx pnpm@10`.

## Where things are

| Path | What it holds |
|---|---|
| `src/config/site.ts` | Brand, phone, Telegram link, the four bottles (copy, room colours, drifting shapes) |
| `src/pages/index.astro` | The page and the rest of its copy |
| `src/layouts/Base.astro` | `<head>`, fonts, JSON-LD |
| `src/styles/global.css` | All styling. The map of text slots and layers is in its first comment |
| `src/scripts/page.ts` | Scroll measuring, room colours, top bar, text reveals, marquees, frame fallback |
| `src/scripts/stage-state.ts` | The small state object the page script and the 3D stage share |
| `src/stage/stage.ts`, `bottle.ts`, `boot.ts` | The 3D stage in plain three.js; the bottles' shapes are built in code |
| `public/labels/*.webp` | The printed sleeves: the only files the 3D downloads |
| `public/img`, `public/video` | Stills, fallback frames, the cream film loop |
| `tools/` | Label drawing and Blender build scripts |
| `assets/` | Source material: labels, Higgsfield originals, reference photos |
| `tests/` | Playwright matrix, animation audit, screenshot capture |
| `docs/` | Architecture, testing, assets, repository security |

## Changing content

- A bottle's name, weight, heading, sentence or colours: `src/config/site.ts`.
- Any other text: `src/pages/index.astro`. Each text block is one element with its own class.
- Put a phrase on the yellow "plate" with `<span class="plate">…</span>`.
- Phone and Telegram: `site.phoneHref`, `site.phoneDisplay`, `site.telegram` in `src/config/site.ts`.
  An empty `telegram` hides the Telegram buttons.

## Documentation

- [AGENTS.md](AGENTS.md): start here if you are new to the repository, person or agent. What the project is,
  the rules that are settled, how to set it up and check a change, and where it stands. `CLAUDE.md` loads it
  for Claude Code.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the page, the scroll script and the 3D stage fit together.
- [docs/TESTING.md](docs/TESTING.md): the test tools (page matrix, animation audit, speed profile, weight, Brave, Firefox) and how to run them.
- [ASSET-PIPELINE.md](ASSET-PIPELINE.md): how the bottles, labels, renders and films are made.
- [docs/REPOSITORY-SECURITY.md](docs/REPOSITORY-SECURITY.md): how this repository is locked down.
- [BUILD-STATUS.md](BUILD-STATUS.md): what is done and what is still open.
- [ANIMATION-REPORT.md](ANIMATION-REPORT.md): the animation audit of 10.12.2026 and its fixes
  (`docs/animation-fixes.diff`).
- [PERFORMANCE-AUDIT.md](PERFORMANCE-AUDIT.md): the speed audit of 14.12.2026: what was slow, what changed, and
  the results in Chrome, Brave and Firefox.
- [SECURITY.md](SECURITY.md) and `public/_headers`: threat model and response headers for the deployed site.

Older planning documents, kept for history and partly out of date: `PLAN.md`, `SEO-AEO-GEO.md`,
`TEST-REPORT.md`, `tests/TEST-MATRIX.md`, `design/`, `reference-board/`, `deploy/`. `LEGAL-CONTENT.md` is early
research whose "masking" approach is superseded: the site states that it sells to companies only, and the
business has to work that way.

## Before going live

Not done yet, see `BUILD-STATUS.md`: final copy, company details and legal pages, the right Telegram address,
permission for manufacturer artwork, Lighthouse, a real-phone check, and a lawyer's sign-off.

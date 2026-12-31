# Zenso

One-page site for Zenso — editorial layout, ASCII ink-ring hero (a bundle of silk threads), day/night theme that follows the sun in Singapore.

Stack: Next.js 16 (App Router, RSC) · Tailwind v4 (`@theme` tokens) · self-hosted `next/font` (Instrument Serif + Geist + Newsreader) · no animation library · static export (`out/`).

## Commands

```bash
pnpm dev          # http://localhost:3000
pnpm build        # static export → ./out (root paths)
pnpm lint
pnpm deploy:pages # build for GitHub Pages and push ./out to the gh-pages branch
```

## Hosting

Live at **https://weishendev.github.io/zenso/** — GitHub Pages project site (`github.com/weishendev/zenso`).

- `main` holds the source; the built static export is pushed to the **`gh-pages`** branch, which is what Pages serves (Settings → Pages → branch `gh-pages`, folder `/`).
- `pnpm deploy:pages` → `scripts/deploy-pages.sh`: builds with `NEXT_PUBLIC_BASE_PATH=/zenso` and `NEXT_PUBLIC_SITE_URL=https://weishendev.github.io/zenso`, adds `.nojekyll` (so `_next/` is not hidden by Jekyll) and force-pushes `out/` to `gh-pages`. Pages redeploys in about a minute.
- The base path must match the repository name (`/zenso`); changing the repo name means updating `package.json` (`build:pages`) and `next.config.ts` reads it from `NEXT_PUBLIC_BASE_PATH`.

## Layout

| File | What it is |
|---|---|
| `src/content/essay.ts` | All copy: title, byline, essay blocks, CTA, email |
| `src/app/page.tsx` | Hero (header / canvas / lede) + essay + footer, server-rendered |
| `src/app/globals.css` | Design tokens (colors, `clamp()` type scale, gutter), day/night overrides, prose styles. Body copy of the essay is Newsreader (`font-reading`), headings/wordmark Instrument Serif, UI Geist |
| `src/lib/sun.ts` | Solar-elevation math for Singapore + theme resolution (`theme:sunState`) |
| `src/lib/theme-script.ts` | Inline `<head>` script so `data-theme` is set before first paint |
| `src/components/SiteHeader.tsx` | Singapore clock + Day/Night switch |
| `src/components/EnsoCanvas.tsx` | Hero stage shell: full-bleed ring canvas, two view buttons (`1 · Binary particles`, `2 · Binary threads`), and the ring itself as a button (click or ←/→ to turn 0°↔90°, drag to rotate). Honours `prefers-reduced-motion` (starts paused) |
| `src/lib/enso-renderer.ts` | The ring artwork. A 3D twisting band (218 strands × 2 passes, pinch + hairs) rasterised into a base canvas; an overlay canvas animates either variant 1 — flowing silk strands with binary grain/dust around the stroke — or variant 2 — rows of `0`/`1` glyphs weaving along the band. Opens on the top-down ring view (0°), click/drag turns to the ∞ edge view (90°). Responsive: both weave 5 lanes per side (11 rows of digits); desktops draw the ribbon slimmer (particles band ×0.62, threads ×0.58) with 10% larger digits, small screens keep the full band; pauses offscreen/hidden; redraws on theme, resize |
| `src/components/ReadingProgress.tsx` | 1px accent progress bar for the essay |
| `src/components/ScrollFade.tsx` | Hero fades out as you scroll |
| `src/components/ContactLink.tsx` | `Contact` mailto + copy-email button ("Copied") |
| `src/app/opengraph-image.tsx` | OG image via `next/og` (generated at build) |

## Notes

- Canvas colours are fixed inside `src/lib/enso-renderer.ts` (`ink` / `paper` / `silver` / `silk` per theme), picked by `data-theme`; CSS tokens drive the rest of the page (`--color-paper` is `#ffffff` day, `#0f1117` night).
- A manual Day/Night choice is stored as `theme:sunState` and lapses when the computed sun state changes.
- `email` in `src/content/essay.ts` is a placeholder — swap it when the domain is live.
- `NEXT_PUBLIC_SITE_URL` overrides the default `https://weishendev.github.io/zenso` used for canonical/sitemap/OG URLs.

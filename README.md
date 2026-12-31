# Zenso

One-page site for Zenso — a pixel-art Chinatown street at night (or day), a glowing binary ring in the sky, and an essay wall between two shophouse alley walls. Day/night follows the sun in Singapore.

Stack: Next.js 16 (App Router) static export (`out/`) with the page itself kept as plain HTML/CSS/JS (`src/app/site.*`). No animation library, no external assets — the three pixel fonts (Signs, VT323, Jersey) are inlined as base64 in the CSS.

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
| `src/app/site.html` | The whole page markup: bar, `<symbol id="enso">`, hero (`#street` canvas, clock, Day/Night switch, `#ring`, `1`/`2` pickers, brand + Contact), essay `#essay` with `#wl`/`#wr` alley walls, `#market` strip, footer |
| `src/app/site.css` | Palette tokens (`--bg/--panel/--ink/...` for night + `:root[data-theme=day]`), the three `@font-face` pixel fonts (base64 woff2), all layout & typography |
| `src/app/site.js` | The scene: pixel buffer `sky()`/`towers()`/`house()`/`gate()`/`lantern()`/`sign()`, hero `build()`/`frame()` loop (rain, cars, folk, steam, wet-street mirror, lantern strings, sign flicker), `drawRing()` (dithered halo + `1` binary particles / `2` binary threads, 3D twisted band; click/←→/drag rotates 0°↔90°), `walls()`, `bullet()` lantern bullet, `market()` strip, theme + copy + reading-bar controls |
| `src/app/site-theme.js` | Inline `<head>` script (pre-paint): `sunNow()` / `pickTheme()` → `html[data-theme]` (sun in Singapore; manual choice stored as `theme:sunState` and lapses when the sun state changes) |
| `src/app/page.tsx` | Server component: renders `site.html` raw + `<SiteBoot>` |
| `src/app/SiteBoot.tsx` | Client component: after hydration, appends `site.js` as a `<script>` so the scene boots (server HTML is hydrated untouched) |
| `src/app/layout.tsx` | Metadata (title/OG/Twitter/canonical), `themeColor`, head theme script, tab-icon swap day↔night |
| `src/app/opengraph-image.tsx` | OG image via `next/og` (dark `#0d0a1c` ground, gold ZENSO, cream line) |
| `src/app/icon.svg`, `public/icon-night.svg` | Transparent stroke ring; `icon-night.svg` is swapped in when `data-theme=night` |
| `src/app/not-found.tsx` | 404 in the same pixel type |

## Notes

- Palettes live in `PAL` in `site.js` (`day`/`night`: sky, buildings, neon, ring ramp, rain, reflections). CSS only mirrors the surface tokens.
- Two ring designs: `1 · Binary particles` (rim dots, ranked fill, drifting `0`/`1`) and `2 · Binary threads` (rotating columns of `0`/`1` cells, 2.5px dither).
- `hello@zenso.com` is a placeholder address.
- `NEXT_PUBLIC_SITE_URL` overrides the default `https://weishendev.github.io/zenso` used for canonical/sitemap/OG URLs.

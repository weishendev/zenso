# Zenso

One-page site for Zenso — a pixel-art Singapore street (Chinatown shophouses, lantern strings, neon signboards) where a Merlion is assembled in six acts: raw data blocks form an ensō ring, the blocks become parts, the parts become blocks, a small robot sets them in place, the Merlion is complete — and the street trades data back out of the water and rebuilds it. Night (neon) and day (riso print) palettes; the essay sits under the scene.

Stack: Next.js 16 (App Router) static export (`out/`) with the page itself kept as plain HTML/CSS/JS (`src/app/site.*`). No animation library, no external assets — fonts (Geist, Instrument Serif, Newsreader) are embedded as base64 in the CSS.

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
| `src/app/site.html` | The whole page markup: reading bar, hero (`#stage` with `#scene`/`#glow` canvases, hint, `#scenes` buttons `1`–`6`), header (Singapore clock, Day/Night switch), brand + Contact/copy, essay `#essay`, footer |
| `src/app/site.css` | Compiled Tailwind v4 output for this page (utilities + inline base64 fonts), palette tokens for night (`:root[data-theme=night]`) and day, and the custom scene/typography rules |
| `src/app/site.js` | "Pixel Merlion" engine: a 72×100-cell figure shaded into five tones and cut into parts/blocks; a seekable timeline `T` (ring → parts → blocks → robot → Merlion → trade → dissolve), the robot, market crowd + data-deals, the falling data stream, rain, lantern strings, wet-street mirror, neon power-on, night/day palettes, pointer/keyboard/drag controls, theme switch, clock, copy, reading bar |
| `src/app/site-theme.js` | Inline `<head>` script (pre-paint): sets `html[data-theme=night]` |
| `src/app/page.tsx` | Server component: renders `site.html` raw + `<SiteBoot>` |
| `src/app/SiteBoot.tsx` | Client component: after hydration, appends `site.js` as a `<script>` so the scene boots (server HTML is hydrated untouched; guarded so React StrictMode dev double-effects don't boot it twice) |
| `src/app/layout.tsx` | Metadata (title/OG/Twitter/canonical), `themeColor`, head theme script, font CSS-variable classes on `<html>`, Tailwind classes on `<body>`, SVG favicon link |
| `src/app/favicon-href.txt` | Data-URI pixel-logo favicon (12×12 SVG; dark-mode colours via `prefers-color-scheme`) |
| `src/app/opengraph-image.tsx` | OG image via `next/og` (night ground `#0b0716`, pink ZENSO, lavender subline) |
| `src/app/not-found.tsx` | 404 in the same type system |

## Notes

- Six scenes: `1 Data` raw data blocks · `2 Parts` blocks become parts · `3 Blocks` parts gather into blocks · `4 Robot` the robot assembles · `5 Merlion` the finished figure · `6 Trade` people trade data and rebuild the Merlion. Scenes are seekable: drag the stage, use ←/→ or the numbered buttons; any floating part can be dragged home by hand; click a trader for a deal; click the water for ripples.
- Palettes live in `NIGHT` / `DAY` in `site.js` (palette slots 1–49, +32 = wet reflection); CSS mirrors the surface tokens.
- `hello@zenso.com` is a placeholder address.
- `NEXT_PUBLIC_SITE_URL` overrides the default `https://weishendev.github.io/zenso` used for canonical/sitemap/OG URLs.

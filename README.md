# Zenso

One-page site for Zenso — editorial layout, ASCII infinity-loop hero, day/night theme that follows the sun in Singapore.

Stack: Next.js 16 (App Router, RSC) · Tailwind v4 (`@theme` tokens) · self-hosted `next/font` (Instrument Serif + Geist) · no animation library · static export (`out/`).

## Commands

```bash
pnpm dev        # http://localhost:3000
pnpm build      # static export → ./out
pnpm lint
```

## Layout

| File | What it is |
|---|---|
| `src/content/essay.ts` | All copy: title, byline, essay blocks, CTA, email |
| `src/app/page.tsx` | Hero (header / canvas / lede) + essay + footer, server-rendered |
| `src/app/globals.css` | Design tokens (colors, `clamp()` type scale, gutter), day/night overrides, prose styles |
| `src/lib/sun.ts` | Solar-elevation math for Singapore + theme resolution (`theme:sunState`) |
| `src/lib/theme-script.ts` | Inline `<head>` script so `data-theme` is set before first paint |
| `src/components/SiteHeader.tsx` | Singapore clock + Day/Night switch |
| `src/components/InfinityCanvas.tsx` | ASCII infinity loop as a shaded ribbon: a band swept around a lemniscate (calligraphic width, in-plane), lit from the upper left, each surface sample mapped to an engraving ramp (`. : - = + * x # % @`) by ink coverage; z-buffered glyph grid, drifting light sheen, drag to turn (yaw/roll, eases back), pauses offscreen, one still frame on `prefers-reduced-motion` |
| `src/components/ReadingProgress.tsx` | 1px accent progress bar for the essay |
| `src/components/ScrollFade.tsx` | Hero fades out as you scroll |
| `src/components/ContactLink.tsx` | `Contact` mailto + copy-email button ("Copied") |
| `src/app/opengraph-image.tsx` | OG image via `next/og` (generated at build) |

## Notes

- Canvas colours are read from CSS variables (`--color-rope`, `--color-rope-glow`), so the theme lives in CSS only.
- A manual Day/Night choice is stored as `theme:sunState` and lapses when the computed sun state changes.
- `email` in `src/content/essay.ts` is a placeholder — swap it when the domain is live.
- `NEXT_PUBLIC_SITE_URL` overrides the default `https://zensowebsite.pages.dev` used for canonical/sitemap.

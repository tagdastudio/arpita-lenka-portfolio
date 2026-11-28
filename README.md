# Arpita Lenka — Run of Show

A single-page portfolio staged as a live production. Four lighting states carry the palette through GSAP ScrollTrigger seams (same-family shifts wash; ink flips cut through a black frame), a five-row split-flap board lands her figures, four sticky acts plot their own charts, and the closing statement is framed phrase by phrase before the standby→GO cue.

Static HTML/CSS/JS. No framework, no build step for the page itself.

## Local

```bash
node serve.mjs        # http://localhost:4321
```

## Deploy

Cloudflare Pages — now part of Workers — served as a static-assets Worker (`wrangler.jsonc` → `assets.directory: "./dist"`).

```bash
npm run build         # writes ./dist (site + fonts + vendor + headers)
npm run deploy        # builds, then `wrangler deploy`
```

Live: <https://arpita-lenka-portfolio.tagdastudio.workers.dev>

## Records

- `PRODUCT.md` — product truth (audience, positioning, evidence, constraints).
- `DESIGN.md` + `.impeccable/design.json` — the visual system (palettes, type, components, rules).
- `.impeccable/surfaces/index-html.md` — direction contract, motion spec, sourcing, open publish decisions.
- `PORTFOLIO-CONTENT.md` — the copy deck; figures ship from its "Used in draft" column.

## Publish note

Three content decisions are still with the client: the "fully sponsored" teaser against the page's own $205.5K/$250K figure, the LinkedIn handle placeholder, and public phone exposure. See `.impeccable/surfaces/index-html.md`.

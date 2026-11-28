---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

# Surface brief — index.html (portfolio one-pager)

## Scope & visitor mode

Single-page portfolio for Arpita Lenka. Experience mode — the artifact (her staged record) leads; the interface recedes. Static HTML/CSS + JS, GSAP 3.13 vendored as UMD scripts in `vendor/` (user-confirmed static stack). Build path: **code-led** (image generation was credit-blocked; `.impeccable/config.json` reconciled to `code`; the standing comp-first preference can be restored when comps are possible).

## Audience · job · action · proof

Founders, hiring leads, and marketing/ops heads evaluating Arpita for senior marketing, global-events, or founders'-office work across India, US, and Europe. They arrive cold and decide within one to two viewports. Primary action: book the 20-minute intro call / start a conversation. Proof: `PORTFOLIO-CONTENT.md` — 17K→70K LinkedIn (~80% organic), $250K flagship with $205.5K sponsorship, 48h→6h lead response, 45d→7d editorial turnaround, 95% of the Slovakia participant database. Every figure ships from the "Used in draft" column as a swappable token. Sponsor naming stays counts; MS Clinical Research may be named (user-confirmed).

## Direction contract

THESIS: One engine, called live — the portfolio is a production whose scroll is the cue sequence: lighting states carry the pinned zone color-shift, her figures flip onto a split-flap board, and the final cue is the visitor's to call (standby → GO). Refuses the generic dark portfolio — hero, three cards, footer.

OWN-WORLD: Stage green-black house (#12160F) in cream ink with one amber follow-spot (#E5A83C); amber-lit spots (#231A0B); work-light practicals (#E7E3D6) for the long middle; blackout close (#0C0E0A). Bricolage Grotesque billing, Hanken Grotesk body, Fragment Mono cues. A pinned calling strip prints each lighting state; acts carry flat line-drawn plots — house fill, venue plot, two-continent clocks, call-sheet lanes. No gradients, no glow, no photography.

STORY: A founder lands cold, reads the record staged as a show with real production discipline, believes the competence, and calls GO on "Start a conversation."

FIRST VIEWPORT: House at half — playbill billing over her name, the three-line headline as the show tagline, a stage-plot line drawing, the "Book a 20-minute intro call" chip, and the calling strip reading CUE 00 · HOUSE AT HALF.

FORM: Run of Show — position 1 of 7 grounded worlds · seed:baf0f4e4185e61ba

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Signature choreography

Zone fader: one GSAP ScrollTrigger proxy per seam (scrub 0.8, ease none), a single onUpdate writer — same-family seams blend --bg/--ink/--muted/--accent in linear-light; ink-flipping seams cut through a black frame (cream ink) and snap to the new palette; instant cuts under prefers-reduced-motion; no CSS transitions on any driven property (G5). Split-flap impact board (P2 clip windows, gravity landing + rebound, tiles stagger 0.05 L→R). Sticky scrubbed acts (P3, run 80svh; geometry only; readouts swap as timed text at detents). Follow-spot over the crew list (P8, dt-based chase). Standby→GO on the CTA.

## Motion sourcing (anm-scrape corpus, `C:\Users\Vishal\anm-scrape\animations`)

The 186-component annnimate archive is the corpus gsap-craft's pattern catalog was distilled from (its eases `annnimate`/`annnimateInOut` are `anm.out`/`anm.inOut` verbatim). Borrow mechanics, reimplement under L1–L7 / G1–G12 — never paste decompiled premium code or CDN assets; the archive's own rewrites (`shape-reveal/`, `gooey-preloader/`) model the practice. Sourced slugs:

- `color-shift` → zone fader engine. Adopt its sum-of-boundaries design (one blend value per seam, page colour = sum — never a three-zone muddy mix), palette per section in data attributes, band width per seam, reduced-motion mid-swap. Fix: drive via ScrollTrigger scrub + `ease:none`, one render writer, drop its `gsap.globalTimeline` (G1).
- `split-flap-board` → Zone 2 impact board. Adopt drum physics: gravity fall + slam + 32° rebound + drop (nothing eases into the landing), riffle flaps faster and speeding up, character classes, L→R cascade, mid-riffle retarget, live-region a11y. Fire on zone entry (no click/pills); kill `globalTimeline`.
- `text-reveal` → masthead/act headline rises (P1 masked rise).
- `svg-draw-path` → all act figures + hero stage plot; scrub-linked and onEnter dual mode; stroke-dashoffset math (DrawSVG optional, free since 3.13).
- `process-list` → act beats (Problem→System→Outcome come forward in turn, scrubbed line geometry).
- `counter` → in-act figures (35+ events, 26 countries, 95%).
- `services-index` → capabilities crew board structure (left holds, right scrolls, number rolls) — no thumbnails.
- `hover-index` → crew list + previous-productions credits: pointer-as-lens proximity brightness (dim 14%, range 2, lens trails, keyboard/tap parity). The lens IS the follow-spot and reads `var(--accent)`.
- `marquee` → tools rack (draggable infinite row, Fragment Mono).
- `focus-text` → Zone 4 closing statement: brackets glide word-to-word, fade preset (no blur), scroll steps one word, sticky no-pin, reduced-motion snap.
- `typewriter` → calling-strip cue prints (one-shot, no loop-delete; hysteresis on re-crossings) and the STANDBY label.
- `custom-cursor` → follow-spot disc: native cursor stays visible, labels on hover (COPY / BOOK), velocity tilt, touch auto-off, gsap.ticker + dt.

Skipped, with reasons: photo-dependent slugs (no photography in evidence) · goo family (off the flat-lighting register) · shader slugs (Tier C, no-glow, perf) · `velocity-type` (fights the measured script register) · View-Transition slugs (single page). Benched: `section-stack` (act-to-act sheet slides), `step-wipe`.

Scroll: native scroll + scrub lag (no Lenis-style dependency; revisit on request).

## Unresolved decisions (tokens, not blockers)

LinkedIn handle (placeholder) · phone/WhatsApp public exposure · reference-quote slot in Zone 4 · $250K vs $231,505 budget wording · availability wording · **"fully sponsored" teaser** vs $205.5K/$250K (82%) — source copy kept verbatim; confirm before publish.

## Built (code-led, 2026-11-28)

Artifact: `index.html` + `styles.css` + `main.js`; GSAP 3.13 vendored in `vendor/`; fonts self-hosted in `assets/fonts/`; dev preview `node serve.mjs` (http://localhost:4321). Modules: zone engine (same-family wash / ink-flip crossfade with a contrast-aware ink snap — audited worst frame ~3.97:1, no sustained sub-AA passage), masked reveals, split-flap board (flat master timeline, gravity landing), four sticky act scenes with drawn figures and gated beats, crew/credits pointer lens, draggable tools rack, phrase-framing closer, typewriter calling strip (boot state derived from scroll), follow-spot cursor, copy cues, standby→GO. Playbill masthead lockup carries the name in the hero and the mobile strip.

**Upgrade pass (annnimate corpus, curated — v2):** curtain preloader with a slate count + hairline rule (1.6s, once per tab, no-JS/CSS safety), hero "house at half" (two seat blocks, left lit, spot lands then follows the pointer), chapter grammar (numeral roll + drawn mark), single lighting curtain at the work→blackout seam, figure affordances (growth scrub with readout, venue/lane hotspots + once-per-scene tour, live IST/CET clocks, keyboard parity), floating pill with hysteresis + Menu/Close label roller + dot→X, cue-sheet menu with hover dim and name rolls, rising chip fill, drawn door underlines, GO blackout exit. Refused by review: goo preloader, hero ticker, section-stack, step-wipe headers, extra board counters, filmstrip previews, glass/spring menus.

Verification: first-viewport desktop/mobile pass (thesis + action in fold), detector 0 findings, reduced-motion stills implemented. Capture limitations: stitched full-page shots cannot show sticky tracks or live zone palettes; background-tab rAF throttling delays animation captures.

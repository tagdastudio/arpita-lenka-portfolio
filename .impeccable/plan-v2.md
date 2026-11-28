# Upgrade plan v2 — "make it a show" (debate draft)

Status: current build is live (index.html/styles.css/main.js). User verdict: hero reads as text + a line, figures aren't interactive, the flip board looked odd, the color shift became an instant cut, and the site lacks the library's menus / transitions / preloader. The board has since been rebuilt as a departure-board object, the seam is a continuous crossfade with a contrast-aware ink flip, a preloader and floating cue-sheet menu exist in draft form, and figure interactions (chart scrub, venue hotspots, live IST/CET clocks) are coded. This plan decides what to adopt from the annnimate corpus (C:\Users\Vishal\anm-scrape\animations, 186 components) for each section, and what to refuse.

## Constraints

- One continuous single page; no photography; flat-lighting stage world; GSAP 3.13 vendored; L1–L7 / G1–G12 laws; reduced-motion stills; no gradients/glow; no scroll hijack.
- Existing sticky act scenes (4 × 100svh stages on >=900px) must keep working.
- Section transitions cannot re-pin whole zones without breaking the act tracks.

## Proposed mapping

### 0. Preloader (first visit per tab)
- Source: `gooey-preloader` (question-strip counter, progress waits for fonts, circle-clip reveal), `counter` (odometer digits).
- Adopt: digit-strip odometer 000→100 in Fragment Mono; "HOUSE AT HALF · BENGALURU · IST" meta; name in gold; two black panels part vertically (stage curtains, not the goo disc — the disc is off-world here). Total ≤1.8s. Reduced motion: no curtain.
- Refuse: the goo filter/mascot orbit (wrong register, and the world's flat lighting).
- Risk: a preloader hides the first viewport from automated fold checks and adds ~1.5s before content. Mitigation: sessionStorage skip, hard 2.7s failsafe, scroll locked only while it runs.

### 1. Hero
- Source: `background-fill-button` / `curve-fill-button` (chip hover), `marquee` (bottom ticker), `parallax` (scroll-coupled stage light).
- Adopt: directional fill on the "Book a 20-minute intro call" chip; a slim bottom ticker inside the hero ("MARKETING · GLOBAL EVENTS · FOUNDERS' OFFICE · BENGALURU · IST" repeated) as a playbill footline; the stage beam already follows the pointer — keep, and let the house light rise slightly with scroll (beam width/opacity coupled to hero scroll) via one scrub proxy.
- Refuse: capsule-hero split-glyph (no media; the stage is our signature).
- Debate point: is the ticker a second marquee (we already have the tools rack)? It appears in a different zone and reads as playbill billing; alternatively replace with a static "SHOW 006 · BENGALURU" folio line.

### 2. Impact board
- Source: `split-flap-board` (adopted), `counter` (odometer), `mask-reveal` (row entrance).
- Adopt: board v2 (done) + a supporting counts strip under the board: 35+ events · 20+ trade shows · 26 countries, each as a small odometer (counter) triggered once. Row backgrounds reveal with a mask sweep as the board enters.
- Refuse: hover-to-riffle the board (clicking a board is an instrument, not a menu; the board should read once).

### 3. Section transitions
- Sources: `color-shift` (adopted, continuous crossfade), `step-wipe` (synced clip wipe), `section-stack` (sticky sheets), `curtain-transition` (page cover).
- Adopt: step-wipe mechanics for **act headers** — each act opens with a full-width band that clip-opens as the header enters (band = masked rule + numeral + title), keeping the sticky scenes untouched. Cue-line sweep at every cue change (done). Color crossfade stays the zone transition.
- Refuse: `section-stack` for zones (would pin whole zones and fight the act tracks); curtain-transition as a page transition (single page); pixel-wipe (off-world).
- Debate point: apply section-stack only to crew → credits → contact (three non-scene sections), giving the tail a "chapters" rhythm? Risk: sticky stacking with long text sections can trap scroll.

### 4. Acts / figures
- Sources: `svg-draw-path` (adopted), `process-list` (beats, adopted), `counter` (readouts), plus custom figure interactions.
- Adopt: growth chart pointer scrub with value/year readout (done); venue hotspots (stage/seats/booths/budget) with a hint line (done); live IST/CET clocks (done) + lead-path dot; editorial lane hotspots (done). Add: a small odometer for "48 h → 6 h" as the scene crosses its detent? (currently a class swap).
- Refuse: hover-index's photo preview card (no photography); rising-stats card grid (generic).

### 5. Crew & credits
- Sources: `hover-index` (lens, adopted), `marquee` (tools rack, adopted), `services-index` (structure, adopted).
- Adopt: keep. Add hover roll on crew names (label roll in a mask) so names react without moving layout.
- Refuse: preview-menu filmstrip (no imagery).

### 6. Contact
- Sources: `focus-text` (adopted), `background-fill-button` (GO), `dock-footer` (footer mechanics).
- Adopt: GO button hover = directional fill + cue dot standby blink (exists); stage-door link underline draw on hover (`text-underline` mechanics); keep the focus closer.
- Refuse: gradient-footer (banned light).

### 7. Floating menu + menu transitions
- Sources: `floating-navbar` (dock/hysteresis), `fullscreen-slide-menu` (icon morph, label roll, focus), `morphing-pill-menu` (label roller), `preview-menu` (hover dim + label roll).
- Adopt: pill appears after hero; hide on scroll down / reveal on scroll up after a start section (`floating-navbar` hysteresis); Menu/Close label roller + dot→X icon morph in the pill; on open, circle clip from the pill (done) + links rise; on link hover, others dim and the label rolls (`preview-menu`/`morphing-pill-menu`). Keep focus trap, ESC, inert.
- Refuse: glass/blur (flat world), floating-navbar's wordmark fold (we want the name always readable).

### 8. Micro-interactions
- Sources: `text-underline`, button fills, `typewriter` (cue prints, adopted).
- Adopt: underline draw on door links; chip/GO fills; keep the cue typewriter.

## Debate outcome (subagent, final)

**Adopted:** preloader hardened (no-JS hide, CSS safety valve, 1.6s cap, no scroll lock); hero half-house cue (real seat blocks, left lit, spot lands after the curtain, folio line); figure affordances (guided pulse on entry, tap-and-read, keyboard parity on hotspots); chapter grammar (numeral roll + drawn mark) replacing step-wipe headers; one lighting curtain at the work→blackout seam only; menu completion (label roller, dot→X, hover dim, name roll); nav hysteresis bounded by a 0.9s re-show; crew name roll; rising chip fill; drawn underlines; GO blackout exit.

**Refused:** hero ticker (chrome-on-chrome); beam coupled to scroll (two writers); section-stack over sticky scenes; step-wipe act headers; extra board counters; 48h odometer; glass/spring menus; filmstrip previews; goo preloader.

**Executed order:** hero cue → figure affordances → chapter grammar + curtain → menu/nav → preloader hardening → polish. Verification: detector 0 findings; first-viewport thesis/action pass at 390 and 1440; chapter numerals verified; seat blocks verified; preloader slate verified via a fresh browser capture.
1. Which three additions give the biggest perceived impact per risk? Rank them.
2. Is the hero ticker worth it, or does it duplicate the tools rack / weaken the playbill?
3. Section-stack on the tail (crew→credits→contact): worthwhile or scroll-trap risk?
4. Step-wipe for act headers: does it fight the sticky scenes or the existing masked reveals?
5. Any refusals above that should be reconsidered (e.g., a signature hero move from the corpus we're missing)?
6. Implementation order and guardrails (reduced motion, a11y, performance) for the approved set.

---
name: Arpita Lenka — Run of Show
description: A one-page portfolio staged as a live production: lighting states carry the palette, the calling strip prints the cue.
colors:
  stage-black: "#12160F"
  house-amber: "#231A0B"
  work-ground: "#E7E3D6"
  blackout: "#0C0E0A"
  spot-gold: "#E5A83C"
  spot-gold-lit: "#EFB23F"
  work-amber-ink: "#7C5110"
  cream: "#F3EEDF"
  work-ink: "#14160E"
  sage-muted: "#939C86"
  ash-gold-muted: "#C8B48A"
  work-muted: "#5B5E4C"
  black-muted: "#8C9480"
  tile-board: "#2C2211"
typography:
  display:
    fontFamily: "Bricolage Grotesque, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(2.2rem, 4.4vw, 3.8rem)"
    fontWeight: 700
    lineHeight: 1.06
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Bricolage Grotesque, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.65rem, 3.2vw, 2.6rem)"
    fontWeight: 700
    lineHeight: 1.04
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Bricolage Grotesque, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(1.8rem, 3.5vw, 2.9rem)"
    fontWeight: 700
    lineHeight: 1.06
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Hanken Grotesk, Segoe UI, system-ui, sans-serif"
    fontSize: "clamp(15px, 1.02vw, 17px)"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "Fragment Mono, ui-monospace, Consolas, monospace"
    fontSize: "0.7rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0.15em"
rounded:
  xs: "2px"
  sm: "3px"
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "48px"
  xl: "96px"
components:
  chip-primary:
    backgroundColor: "{colors.spot-gold}"
    textColor: "{colors.stage-black}"
    typography: "{typography.body}"
    rounded: "{rounded.sm}"
    padding: "1em 1.35em"
  go-button:
    backgroundColor: "transparent"
    textColor: "{colors.cream}"
    typography: "{typography.headline}"
    rounded: "{rounded.sm}"
    padding: "1.05rem 1.6rem 1.15rem"
---
# Design System: Arpita Lenka — Run of Show

## Overview

**Creative North Star: "The Calling Script"**

This is a portfolio staged as a production being called live. The page is one continuous show: four lighting states (house at half, spots up, work lights, blackout), a calling strip pinned along the bottom edge that prints the current cue, and a record typeset like a run-of-show — figures flip onto a split-flap board, acts hold the screen while their figures plot themselves, and the last cue belongs to the visitor: standby, then GO.

The material world is a working stage, not a theatre poster: flat lighting states, hairline plot drawings, mono cue labels, and type that behaves like a playbill. Nothing glows, nothing floats; depth is a matter of light, not shadow. The register is measured and senior — the drama comes from the sequence, not from decoration.

**Key Characteristics:**
- Four full-bleed lighting states; the background, ink, muted, and accent recolour together as one engine.
- One mechanical centrepiece: a five-row split-flap board with gravity-landing drums.
- Figures drawn as line plots with mono annotations and figure captions.
- A persistent calling strip that names the cue — the only chrome on the page.
- Hairline rules instead of shadows; accent used for cue states, numerals, and figures only.

## Colors

Four lighting states, each an audited palette (body ink ≥ 4.5:1 at every stop), plus one material colour for the board tiles.

### Primary
- **Spot Gold** (#E5A83C): the follow-spot accent on the house, spots, and blackout states. Used for cue dots, act numerals, figure strokes, and the primary chip. Never for body copy.
- **Work Amber Ink** (#7C5110): the same accent translated onto the light work-lights ground, where the gold would fail contrast.

### Secondary
- **Lit Amber** (#EFB23F): the hotter spot colour for the impact state, so the board panel sits in its own light.

### Neutral
- **Stage Black** (#12160F): house-at-half ground; the page's default background.
- **House Amber** (#231A0B): spots-up ground behind the board.
- **Work Ground** (#E7E3D6): the practical work-light ground that carries all four acts.
- **Blackout** (#0C0E0A): the closing ground.
- **Cream** (#F3EEDF) / **Work Ink** (#14160E): body ink per ground.
- **Sage, Ash Gold, Work Sage, Black Sage** (#939C86, #C8B48A, #5B5E4C, #8C9480): the muted tier per ground, always ≥ 4.5:1 against its own ground.
- **Tile Board** (#2C2211): the fixed material colour of the split-flap drums, independent of the live palette.

### Named Rules
**The One Engine Rule.** Ground, ink, muted, and accent are never styled independently; they are written from one palette value per scroll seam — blended for same-family states, cut through a blackout frame for ink flips. No element picks its own colours.

**The Crossfade Rule.** A seam that flips the ink family morphs the ground continuously; the ink holds the highest-contrast of the two palettes (or cream) and flips once at the crossing. The crossing transits the midtones in roughly a tenth of the viewport; the flip frame is the only sub-AA moment (~4:1), never a sustained mid-gray passage. Same-family seams only shift the wash.

**The Flat Light Rule.** No gradients, no glow, no blur on the page surface. "Lighting" is a flat colour state, nothing else.

## Typography

**Display Font:** Bricolage Grotesque (with Segoe UI, system-ui)
**Body Font:** Hanken Grotesk (with Segoe UI, system-ui)
**Label/Mono Font:** Fragment Mono (with ui-monospace, Consolas)

**Character:** A chunky, slightly eccentric grotesque for billing and act titles; a clean humanist grotesque for reading; a typewriter-leaning mono for cues, figures, and stage annotations. The pairing reads like a printed programme: expressive where it announces, quiet where it explains, mechanical where it measures.

### Hierarchy
- **Display** (700, clamp 2.2→3.8rem, 1.06, −0.025em): the three-line hero statement only.
- **Headline** (700, clamp 1.65→2.6rem, 1.04): act titles.
- **Title** (700, clamp 1.8→2.9rem, 1.06): section headings (impact, crew, credits).
- **Body** (400, 15–17px, 1.6): abstracts, beats, credits. Measures held at 56–66ch.
- **Label** (400 mono, 0.7rem, 0.15em tracking, uppercase): cue strip, figure captions, beat labels, stage-door rows, copy buttons.

### Named Rules
**The Cue Rule.** Uppercase mono is the scripting voice: cues, measurements, labels, and annotations. It never sets a paragraph.

**The One Big Line Rule.** Exactly one display line per viewport carries the largest type; act numerals are the only other oversized element, and they are graphics, not text.

## Layout

A single continuous scroll, no navigation. Content sits in a 1240px max wrap with fluid side padding (20–56px). The hero pairs a 1.3fr statement column with a 0.7fr stage plot; zones stack full-bleed with 96–150px vertical rhythm. Acts alternate the plot/beats split as a fixed two-column stage; the impact board is one framed object, rows separated by hairlines. A 48px calling strip is fixed to the bottom edge and is the page's only persistent chrome. Below 980px the hero and scenes collapse to one column and sticky scene tracks are not built — content renders in natural flow with figures in their final state.

## Elevation & Depth

There is no shadow vocabulary. Depth is lighting: the ground shifts between four values, and hairline rules (`rgba(ink, 0.18)`) mark structure like a plot drawing. Surfaces are flat at rest and in motion; the only layered element is the fixed calling strip, which sits on the live ground colour so it disappears into each state.

### Named Rules
**The Plot-Line Rule.** Structure is drawn with 1px hairlines in the current ink colour, never with boxes or shadows.

## Shapes

Compact, technical radii: 2px on copy buttons, 3px on chips, buttons, the board panel, and the split-flap tiles. Everything else is square-cornered. The recurring silhouette is the flap tile: a vertical drum, 0.74em by 1.3em, seam across the middle, each half a clipped glyph.

## Components

### Buttons
- **Shape:** compact rectangle, 3px radius, hairline border.
- **Primary (Book a 20-minute intro call):** solid spot gold, stage-black text, 1em × 1.35em padding. Hover inverts to transparent with an inset 1px gold ring.
- **Go (Start a conversation):** a bordered stage cue with a mono STANDBY line and a gold lifeline dot; hover raises the border to gold and blinks the dot; pressed fills gold and the label swaps to GO before the mailto fires.

### Chips
- **Style:** the hero CTA is the only solid chip; everything else is type.
- **State:** hover invert as above; focus-visible uses a 2px gold outline at 3px offset.

### Cards / Containers
- **Corner Style:** 3px on the board panel; sections are unboxed.
- **Background:** panels tint the live ground with 22% black; rows are separated by hairlines.
- **Border:** 1px hairline in the live ink at 18% alpha.
- **Internal Padding:** 18–40px on the board, 16–26px per row.

### Inputs / Fields
Not applicable — the page carries no form controls.

### Navigation
None by design. Wayfinding is the calling strip ("CUE 02 · WORK LIGHTS · ACT III") plus in-page landmarks. The skip link is the only navigation affordance.

### Signature Components
- **Split-flap board:** five figures as drum rows; tiles cascade left-to-right with per-row offsets; each drum falls under gravity, slams, rebounds ~6°, and drops; board fires once on entry; reduced motion paints final values.
- **Calling strip:** fixed 48px; cue label types on with a 0.12s cue-dot flash and a hairline sweep; aria-hidden (section headings carry the state for assistive tech).
- **Follow-spot:** a 30px gold disc + hairline ring that trails the pointer on fine pointers only; it reads the live `--accent`, so it recolours with each state.
- **Focus closer:** the closing statement's phrases are framed by four gold corner marks that glide phrase to phrase as the page scrolls, with the unframed phrases dimmed to 55%.
- **Stage cue (hero):** a plotted stage — proscenium, a spotlight that lands on the mark, and a house drawn as two seat blocks with the left half lit (the literal "house at half"). Pointer works the spot; touch gets a slow ambient sway; reduced motion lands it centred.
- **Preloader slate:** two black curtain panels, the name, the cue line, a small mono count and a hairline rule filling; ≤1.6s, once per tab, no scroll lock, CSS safety valve and a no-JS hide.
- **Floating pill:** appears from the top-right with hysteresis (recedes while scrolling down, returns on stop or scroll-up, always at the end); flat surface, accent Menu/Close label roller, dot→X icon morph; above the menu overlay as its single toggle.
- **Cue-sheet menu:** full-screen overlay clipped open from the pill's centre; six numbered section links in display type, hover dims the others and rolls the name; focus trap, ESC, inert page, backdrop close.
- **Figure instruments:** growth curve scrubs with a year/value readout (pointer, tap, keyboard); venue plan and lanes expose hotspots with a mono hint (pointer, focus, and a once-per-scene tour); the two clocks run live IST/CET time with real hands.
- **Chapter mark:** each act opens with a numeral rolling in a mask (· → I/II/III/IV) and a gold rule drawing left to right beneath it.
- **Seam curtain:** one black lighting sheet rises through the final seam (work lights → blackout), pointer-transparent, desktop-only, skipped under reduced motion.

### Named Rules (components)
**The Instrument Rule.** Figures are instruments: every plot answers a pointer, a tap, or a focus with a value. A chart that cannot be read is decoration.

**The One Cue Rule.** A seam gets one lighting change, not a stack of effects: the colour crossfade, the cue sweep, or the single curtain — never all three at once.

## Do's and Don'ts

### Do:
- **Do** drive `--bg`, `--ink`, `--muted`, and `--accent` from one seam value — blended for same-family states, cut through a blackout frame for ink flips; write all four in one place.
- **Do** keep every palette stop ≥ 4.5:1 for body ink and ≥ 3:1 for large display.
- **Do** use hairlines and flat grounds for structure; the world has no shadows.
- **Do** treat mono as the scripting voice and Bricolage as the billing voice.
- **Do** keep the calling strip as the only persistent chrome, sitting on the live ground.

### Don't:
- **Don't** add gradients, glows, blurs, or glass to the surface; light is a flat state.
- **Don't** use the gold accent for body copy on the work-lights ground — switch to Work Amber Ink.
- **Don't** introduce cards, bento boxes, or skill meters; the record is rows, figures, and rules.
- **Don't** let any entrance animation hide content from assistive tech or from reduced-motion users.
- **Don't** add top navigation; the strip and section headings are the wayfinding.

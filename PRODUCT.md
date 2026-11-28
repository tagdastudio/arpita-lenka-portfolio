# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS + JS (user-confirmed): one choreographed page, GSAP (ScrollTrigger, SplitText, CustomEase) loaded as ESM modules, no framework, no build step beyond asset hashing. Deploy target not yet decided by the user.

## Users

*(Inferred from the content brief; correct anytime.)* Senior operators evaluating Arpita Lenka for senior marketing, global events, or founders'-office roles — founders, hiring leads, and marketing/ops heads at global or remote-first teams across India, US, and Europe. They arrive cold from LinkedIn or a referral, skim for proof of seniority, and decide within one to two viewports whether to open a conversation. Secondary: sponsors and collaborators checking her track record.

## Product Purpose

A single-page portfolio whose job is to start conversations. The page turns Arpita's 2020–2026 record into one legible narrative — brand that compounds, events that convert, systems that hold — and lands on one action: **Book a 20-minute intro call** ("No deck required — bring the problem."). Success = a booked call / a started conversation.

## Positioning

One engine instead of three: brand, global events, and founders'-office operations run as a single system, evidenced by compounding, defensible figures — 17K → 70K LinkedIn (~80% organic), $205.5K sponsorship against a $250K flagship budget, 48h → 6h lead response, 30–45d → 7d editorial turnaround, 95% of the Slovakia participant database. A generalist marketer could not truthfully claim this span; a specialist could not claim the breadth.

## Operating Context

- Arpita works from Bengaluru (IST, UTC+5:30) across India, US, and Europe time zones; open to global and remote-first teams.
- The flagship work sits in clinical research — regulated scientific communication where credibility is the constraint. This is a feature of the narrative, not a limitation.
- `PORTFOLIO-CONTENT.md` is the single content source; its "Needs Verification" table (15 rows) lists figures where the two source CVs disagree. The draft uses the "Used in draft" column; every figure may be corrected before publish.
- No library of finished design screenshots or photography exists. All visual richness must be authored as bespoke in-code artifacts (typographic metric plates, editorial frames, system-flow diagrams) — never stock illustration, never fabricated screenshots.

## Capabilities and Constraints

- Single page, four narrative zones: Hero → Impact → Case Studies (capabilities and career arc fold in) → Contact.
- The user pinned the core mechanic: a scroll-driven background color-shift, with `--bg` / `--ink` / `--muted` driven by GSAP ScrollTrigger zone tweens, never CSS transitions. Contrast must stay legible at every stop; `prefers-reduced-motion` gets a clean still state.
- Banned tropes (user-pinned): dark-mode purple gradients, glowing SaaS bento boxes, skill-bar meters, stock illustrations, plain fade-up lists, basic carousels.
- Motion must obey gsap-craft L1–L7 and G1–G12 (interruptible, mask-based reveals, dt-based followers, `kill()` mirroring setup).
- Contact: email arpitalenka99@gmail.com, phone/WhatsApp +91 93488 59773, LinkedIn handle is a placeholder pending confirmation, based in Bengaluru.
- Undecided (recorded, not blocking design): whether the phone number may appear publicly, availability wording, testimonial/reference quote (content brief notes the page is noticeably stronger with one).

## Brand Commitments

- Voice: first person, senior, outcome-led. Every line of `PORTFOLIO-CONTENT.md` is written to be pasted onto the page as-is; the page must not rewrite her claims into agency-speak.
- Naming (user-confirmed): MS Clinical Research may be named with metrics attached; sponsors are described as counts ("16 global sponsors"), never logos or names. If sign-off changes this, the fallback is "a global clinical research organisation."
- No invented testimonials, client logos, or fabricated commercial claims.

## Evidence on Hand

- `PORTFOLIO-CONTENT.md` — full copy deck: hero positioning, impact strip (5 figures), 4 case studies (problem / system / outcome), capability clusters, career arc (8 roles 2019–2026, education, languages), contact block, and the needs-verification table.
- No photography, no logos, no screenshots. Absences future work must not fabricate: testimonials, sponsor identities, real event photography, real analytics screenshots.

## Product Principles

1. Outcome-led, never duty-led: every section lands on a defensible figure or a shipped result, not a responsibility.
2. One engine: the page's own architecture (one continuous surface, zones that hand off) mirrors the positioning claim — no three disconnected portfolio tabs wearing one URL.
3. Proof over adjectives: where a number exists, the number leads; where it doesn't, the system does.
4. Every figure must survive scrutiny: draft values ship only where the verification table allows, and anything unconfirmed is trivially swappable.
5. The interface recedes: this is an Experience surface — the artifact (her record, drawn well) leads; decoration earns nothing.

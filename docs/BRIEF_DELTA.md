# Phase 0.1 brief delta and reconciliation

This file records what Phase 0.1 changes relative to the original Phase 0 foundation. It does not approve sponsor scope, final branding, business mechanics, or individual assets.

## Binding delta

- One Next.js/React/TypeScript application at the repository root; no monorepo/workspace packages.
- Tailwind CSS plus centralized semantic design tokens.
- Synthetic sponsor-demo data only.
- Browser persistence behind a replaceable, versioned `ProgressStore`.
- Deterministic exercise evaluation in pure domain modules.
- PostgreSQL, Prisma, real authentication, NestJS, Redis, queues, and production infrastructure deferred to a separately approved pilot.
- Design starts at 360/390 px, supports down to 320 px, and adapts intentionally for desktop (since D-060: desktop shows the phone's screen as a 480 px column).
- The map is a vertically scrolling illustrated top-down journey with no free pan/zoom.
- Design Lab compares three directions through one shared selector before implementation tokens/checkpoints are frozen.

## Independent-review reconciliation

| Finding | Resolution | Source |
| --- | --- | --- |
| N-01 palette/contrast | The owner-confirmed teal/yellow/navy/cream palette supersedes Phase 0.1 forest/chartreuse candidates; semantic pairings remain measured | `DESIGN_SYSTEM.md`, D-015 |
| N-02 map ambiguity | Top-down single-axis vertical scroll, jump-to-current, no free pan/zoom | D-016, `docs/ARCHITECTURE.md` |
| N-03 podium/pill ambiguity | Podium is raised checkpoint/test landmark; pill is its label/action; three demo states and preview behavior defined | D-017, `DESIGN_SYSTEM.md` |
| N-04 original characters/rights | Original owner-supplied or commissioned Podi/human masters; asset register and AI boundary required | D-018, `DESIGN_SYSTEM.md` |
| N-05 imitation risk | Checkable avoid/use-instead table and mature typography/color/elevation constraints added | `DESIGN_SYSTEM.md` |
| N-06 iconography | Consistent custom 24 px vector system; emoji prohibited as UI icons | `DESIGN_SYSTEM.md` |
| N-07 age/tone | Standard and calm expression levels; practical Podi voice; adult/job contexts reduce mascot/game intensity | `DESIGN_SYSTEM.md` |
| N-08 database/workspace conflict | Single root app accepted; database/auth/infrastructure deferred; Prisma editor recommendation removed | ADR-0001, README |
| N-09 demo persistence contradiction | Local browser `ProgressStore` accepted; deterministic domain rules migrate to future server adapter | ADR-0002, D-005/D-019 |

## Additional review items

- N-10 is resolved for the engineering foundation: the owner authorized a narrow local commit while `/reference`, brand binaries and active `design/mockups/` work remain excluded. Remote creation and push remain unauthorized.
- N-11 is resolved by DL0, a 12-developer-day Design Lab plus owner review.
- N-12 is resolved through per-change, weekly/milestone, and release verification tiers in `AGENTS.md`.
- N-13 is resolved by making `AGENTS.md` canonical for engineering/testing and `DESIGN_SYSTEM.md` canonical for design; other documents reference them and add only scope-specific criteria.
- N-14 is addressed through proposed `/hu` and `/ro` routes/default behavior (D-020), mobile-first sponsor presentation, clearly labelled future concepts, and a 5–7-stop demo map.

## Still not approved

- Logo licensing/provenance, typography, supporting semantic colors, icon/character/map execution, and individual asset approval. The four official palette values and `pod_logo.png` as the official full-logo file are approved.
- Sponsor demo scope, metrics, claims, presentation copy, hosting, or deployment.
- XP, streak, test thresholds, review scheduling, ranking, eligibility, or rewards.
- Legal/consent decisions, production data processing, voice vendors, or browser support floor.

## Mascot direction update

The anthropomorphic-bridge mascot proposal is superseded. Podi is confirmed as a friendly original dinosaur built as a layered 2D SVG with reusable expressions and accessories. Design Lab must show the default form plus at least three accessory swaps. The application remains mature and premium; final character drawing, construction sheet, expressions, and asset rights remain pending approval.

## Phase 1 owner updates

- Official palette confirmed: `#127370`, `#FFC83D`, `#1E2A3B`, `#FBF8F3`.
- `pod_logo_icon.svg` and the official full logo `pod_logo.png` exist. The earlier WebP filename was incorrect and is no longer a blocker.
- `reference/podi_chat.html` adds age/audience and profession scenario dimensions, choice/typed dialogue, Hungarian assistance, explanations, and character cues. These inform a modular scripted conversation engine but do not automatically expand sponsor-demo scope or authorize AI/speech services.
- Podi's primary outfit behavior is automatic and contextual across age group, track, profession, and activity; manual cosmetics are future. Original human-recorded playback uses stable audio content IDs; AI speech, cloning, and recognition are excluded.
- Concept A Evolution is the preferred foundation. The learner avatar is the main character and Podi the companion across three reusable worlds (`ro_zero`, `school`, `job`), with Română de la 0 implemented first.
- Bridge/region evolution, one-time discoveries/cosmetics, atmospheric cycles, simulated-first weather and rare 2.5D events are deterministic reusable systems; Soft 3D/clay remains experimental pending art/performance/rights approval.

## Implementation gate

Do not initialize until DL0 exits or the owner explicitly waives that gate and separately authorizes initialization. When authorized, follow `README.md` exactly, pin actual tool versions/lockfile, and do not create the deferred infrastructure.

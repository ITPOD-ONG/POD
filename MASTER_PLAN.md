# POD master plan

## Planning assumptions

- Planning baseline: 2026-12-06.
- Sponsor demonstration deadline: 2027-03-31.
- Primary implementer: one developer supported by Codex and Claude Code.
- Demo scope is proposed, not approved, until the product owner/sponsor accepts `docs/DEMO_SCOPE.md`.
- Every UI milestone has a mobile acceptance gate before its desktop gate.
- Reference content is illustrative and requires pedagogical and native-Hungarian review before public use.

The schedule reserves the final two weeks for stabilization. Any delay in scope approval, brand assets, or bilingual content reduces demo breadth rather than eliminating mobile, accessibility, privacy, or test quality.

## Cross-cutting acceptance gates

Engineering/mobile/testing gates are canonical in `AGENTS.md`; visual and interaction gates are canonical in `DESIGN_SYSTEM.md`. Milestone reviews apply the tiered cadence there. Mobile passes first. PWA work is limited to manifest/icon/standalone readiness; complex offline synchronization and push notifications remain out of demo scope.

## Read-only Design Lab implementation assessment

Historical (Phase 0): the `design/mockups/` Design Lab was design evidence, not production code. Phase 7.1 kept the approved Opus variant as the prototype and archived the other variants outside the repository; the restructure (D-037) then ported the prototype to the Angular application's `/map` and removed it (2026-12-19).

Reuse as specifications/data/assets after approval:

- Concept A Evolution's mobile-first composition, three-world information architecture, avatar-leading/Podi-companion roles, vertical world map, region journey, bridge, surprise, weather, and rare-cinematic interaction studies.
- Shared bilingual copy coverage and state inventories, avatar/Podi layer catalogues, accessory slot/precedence ideas, checkpoint semantics, reduced-motion states, and simulated/live-provider weather contract.
- Approved optimized flat/Soft-3D visual exports after rights, budget, responsive, contrast, and real-device review.

Rebuild in the application (React/TypeScript in the Phase 0 plan; Angular since D-037):

- Application shell, routes, navigation, map/checkpoints, lesson/conversation flows, avatar studio, Podi renderer, weather presentation, reward UI, overlays/focus management, and cinematic controller.
- All global IIFE/window state, document-wide event delegation, string-generated HTML, prototype persistence, hardcoded XP/bridge thresholds, inline map geometry logic, and manual DOM rerendering.
- Convert prototype world/region/surprise data into validated content/domain definitions. Keep SVG geometry or sprite layers only as approved visual assets; semantic controls remain HTML.

The Design Lab selector remains a comparison/review harness and is never bundled into the application.

## Prioritized implementation backlog

| Priority | Item | Acceptance criteria | Required tests |
| --- | --- | --- | --- |
| P0 | Content schemas/import validation | Seven CSV formats parse; IDs/enums/RO-HU fields/relationships/example markers validate; runtime data generation rejects unapproved or broken input | Vitest fixtures for valid/invalid CSV and reference integrity |
| P0 | Domain IDs, events and `ProgressStore` v1 | Versioned state envelope, pure migrations, serialized browser writes, corruption/reset handling, stable operation/grant/event keys | Migration, corruption, quota/unavailable storage, duplicate command replay |
| P0 | Three-world definitions and `ro_zero` content slice | Shared world contract exposes `ro_zero`, `school`, `job`; only `ro_zero` is available; region projection contains no UI/weather inputs | World schema, unavailable-world, prerequisite and boundary tests |
| P0 | Lesson evaluation/completion and XP ledger | One approved lesson completes deterministically; first completion grants once; replay cannot duplicate XP or rewards | Accepted/rejected answers, diacritics, retries, duplicate operation IDs, threshold edges |
| P0 | Mobile shell and bilingual loading | 360/390-first HU/RO routes, safe-area navigation, keyboard-safe lesson shell, no 320 px overflow; desktop adapts intentionally | WebKit/Chromium mobile smoke, locale parity, a11y, reduced motion, overflow |
| P1 | Avatar profile/customization | Validated starter appearance persists across refresh/worlds; locked cosmetics cannot equip; withdrawn values fall back | Catalogue/property tests, persistence/migration, keyboard/touch studio |
| P1 | Contextual Podi outfit selector | Activity → profession → track → age → default precedence; deterministic layers; manual cosmetics absent initially | Table-driven precedence/conflict/fallback tests and visual states |
| P1 | Map, regions and progressive bridge | Semantic checkpoints/list fallback; unique contributions build stages; region unlock projection is deterministic and capped | Duplicate grants, stage maximum, map keyboard/touch, reduced-motion travel |
| P1 | Collectibles/cosmetics/achievements | Discoveries and grants occur once; inventory/equipment separate; unavailable-region collection rejected | Replay/concurrency-style reducer tests, accessible discovery flow |
| P1 | Cinematic event controller | Only rare approved event IDs enqueue; play/skip/failure/static paths consume once; no progress mutation | Trigger replay, refresh recovery, reduced motion, lazy-load failure |
| P1 | Simulated weather/day/season | Provider-independent snapshot, simulated deterministic default, neutral fallback; toggling/failure never changes learning state | Provider contract, seeded snapshots, failure/offline and state-independence tests |
| P1 | Human-recorded audio playback | Stable ID resolution, approved-manifest gate, transcript/text fallback, non-blocking lazy playback | Missing/failed/unsupported audio, locale match, keyboard controls, a11y |
| P2 | Approved flat Concept A visual integration | Original approved assets meet route budgets and remain clear at 320 px; interaction does not copy the Santa Tracker reference | Visual regression, Lighthouse/bundle checks, older Android/iPhone profiling |
| Future | Opt-in live weather | Separate provider behind explicit consent/setting and policy approval; city-level input; cached/fallback; removable without domain changes | Mocked API, timeout/cache/revocation/privacy and zero-progress-diff tests |

## Milestones to 2027-03-31

### M0.1 — Final foundation reconciliation · 2026-12-06 to 2026-12-07

Reconcile the independent review, accept the single-app/browser-demo architecture, define Design Lab, document initialization, verify repository exclusions, and preserve all unapproved product/brand/scope decisions as open.

Exit: review findings N-01 through N-09 are resolved in documentation; ADRs are accepted; no framework/dependency has been initialized.

### M0.2 — Engineering readiness and owner updates · 2026-12-06 to 2026-12-07

Audit Windows tooling and MCP configuration, verify repository/secret/reference integrity, incorporate the confirmed official palette and Podi direction, and map the conversational prototype into the modular architecture without expanding demo scope. Keep concurrent `design/mockups/` work outside the foundation commit.

Exit: environment and MCP status are recorded; the official PNG logo correction and remaining licensing blocker are explicit; Git staging commands exclude Design Lab work; conversation, contextual-outfit, stable-audio, and content-template boundaries are documented; no framework, dependency, remote, push, or deployment change has been made.

### DL0 — Interactive Design Lab · 2026-12-08 to 2027-01-05

Create the three shared-selector concepts defined in `DESIGN_SYSTEM.md`: A Flat Top-down Vector, B Isometric Podium, and C Premium Editorial. Use static HTML/CSS/SVG/JavaScript or an approved design tool; do not initialize the application framework for this milestone.

Time budget: **13 focused developer-days plus up to 3 owner/reviewer days** across the holiday calendar:

- 1 day: official-brand/asset inventory and missing-rights list;
- 6 days: three concepts at two days each, all using shared content/states;
- 2 days: shared interactive selector, locale/viewport/state controls, and comparison mode;
- 1 day: token/typography/icon/contrast study;
- 1 day: map/checkpoint/motion/reduced-motion refinement;
- 1 day: layered Podi dinosaur prototype, attachment anchors, default expression, and three accessory swaps;
- 1 day: owner review changes and decision package;
- up to 3 review days: asynchronous owner, content, and independent anti-imitation review.

Each concept includes the map, the default green dinosaur Podi, a human-character placeholder/approved study, mobile and desktop navigation, progress indicators, checkpoint preview, and sample lesson screen at 360/390 and 1440 px. The shared selector also demonstrates at least three interchangeable Podi accessories without duplicating the base character.

Exit: the owner selects or explicitly combines a direction; semantic use of the confirmed palette, typography, icon rules, map node model, checkpoint behavior, and asset-sourcing path are recorded in `DECISIONS.md`. Podi's default silhouette, layer anchors, expression set, and accessory rules are reviewed, while final artwork remains labelled pending brand/rights approval. Application initialization stays blocked until this exit or an explicit waiver.

### M1 — Application skeleton and quality gates · 2027-01-06 to 2027-01-17

Delivered first as one Next.js package and rebuilt in Angular and Express by D-037 (2026-12-17 to 2026-12-19; see `README.md`). The original plan: initialize one Next.js/React/TypeScript/Tailwind package, internal `src/` modules, synthetic content, `ProgressStore` browser adapter, deterministic lesson/conversation/outfit domain tests, stable recorded-audio manifest contracts, Vitest, Playwright smoke projects, and manifest/icon contract. Do not add a database, Prisma, authentication, workspace packages, or production infrastructure.

Mobile gate: the empty shell works at 360/390 first and reflows across the supported range with safe-area bottom navigation, no page overflow, correct focus, RO/HU routes, reduced motion, and a representative Lighthouse baseline.

Exit: lint, types, Vitest, production build, and per-change Playwright smoke tests pass; the browser store reset/version behavior is tested; no secrets or personal data exist.

### M2 — Student journey vertical slice · 2027-01-18 to 2027-02-12

Build bilingual onboarding, the mobile shell, a vertical top-down map region with 5–7 stops plus podium, the approved first 1–2 playable stops, one complete lesson with representative exercise types, deterministic evaluation/completion, browser-persisted progress, and recovery/error states.

An age/profession scripted conversation is included only if D-006 explicitly adds it. If approved, trade it against comparable breadth; implement one reviewed deterministic scenario with choices, typed input, Hungarian help, and explanations—never external AI or speech APIs.

Mobile gate: one-handed navigation, 44 px targets, immersive lesson behavior, portrait/landscape map use, virtual keyboard handling, and iPhone WebKit/Android Chromium journeys pass.

Exit: a new synthetic demo user can select a language, enter the path, finish the lesson, receive deterministic visible progress, resume after refresh, and reset in RO or HU.

### M3 — Sponsor narrative and desktop expansion · 2027-02-13 to 2027-02-26

Add the opportunity/camp story, demo-only progress summary, sponsor impact panel with clearly labelled synthetic aggregate data, desktop sidebar, expanded map/statistics layout, tablet adaptation, and keyboard/mouse interactions. Apply final approved POD branding and optimized illustration assets.

Mobile gate: sponsor additions do not regress the M2 journey or performance. Desktop gate follows with keyboard operation. (D-060, 2026-12-29: the desktop sidebar and the expanded map/statistics layout of this milestone are withdrawn; desktop and tablet show the phone's screen as a 480 px column.)

Exit: the approved 8–12 minute sponsor script runs end to end using deterministic resettable data, opening on a real/mirrored phone before the desktop composition. Clearly labelled future-concept screens may be included only if approved.

### M4 — Cross-browser, accessibility, and performance hardening · 2027-02-27 to 2027-03-16

Complete the Playwright matrix, accessibility review, responsive visual review, reduced-motion coverage, error/offline-readiness states, bundle and image optimization, privacy review, and content QA. Test representative flows on real Android and iPhone devices.

Exit: no open critical/high defects; mobile Lighthouse target is 90+ where practical on representative pages; documented exceptions have owners and approval.

### M5 — Sponsor release candidate · 2027-03-17 to 2027-03-31

Freeze scope. Run full regression, rehearse the sponsor script, verify the reset path, prepare a fallback recording/static narrative, and produce the release notes and known-limitations sheet. Deploy only with explicit approval.

Exit: sponsor-demo acceptance checklist passes twice from a clean session on the target presentation equipment and at least one real mobile device.

## Post-demo roadmap

### Phase 2 — Pilot-ready MVP

Replace demo identity and data adapters with approved authentication/consent flows; expand Level 1 content; add review scheduling, educator/guardian boundaries, observability, content workflow, and production-grade analytics. Complete DPIA and legal review before minor data is collected.

### Phase 3 — Engagement and opportunity features

Add approved streak/reward mechanics, voice with fallback, dialogues, certificates, rankings/eligibility only after fairness rules are approved, and richer teacher/guardian views.

### Phase 4 — Content expansion and PWA/offline discovery

Expand school and job tracks in the order supported by reviewed content. Validate offline demand, then design conflict-safe synchronization and selective lesson downloads. Evaluate push notifications only after consent, platform support, and benefit are established.

## Delivery controls

- Scope changes after 2027-02-26 require removing comparable work and explicit approval.
- The critical path is Design Lab approval → scope approval → reviewed bilingual lesson content → vertical slice → device testing → stabilization.
- Weekly reviews use evidence: working preview, test report, mobile captures, risks, and decision log updates.
- No production claim is based on synthetic demo data or client-only security.

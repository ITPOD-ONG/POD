# POD progress

Last updated: 2026-12-07

## Status

Phase 5A adds Podi's dragon evolution, travel, cinematic sequencing and v3 storage to the existing learning engine. The temporary bilingual lesson now records the first growth milestone after verified completion.

Stakeholders approved the Living Picture-Book Plus artistic direction and existing map arrangement (D-030), updating its earlier experimental status. New dragon illustrations, animation, and cinematics await approval and React integration.

The approved map has nine checkpoints, including the river level test at checkpoint 7. The Next.js catalogue currently binds only the illustrative greetings lesson to the first checkpoint. The remaining educational bindings and asset catalogue are pending.

Phase 5A validation passed lint, strict TypeScript, 84 unit tests, the production build, and six mobile Chromium/WebKit smoke tests. The browser flow verifies growth persistence and reset and confirms that two tabs completing the same lesson award XP and growth once.

## Completed

- Audited the supplied standalone HTML prototype without treating it as production code.
- Extracted and reviewed the supplied DOCX technical specification locally; source files remain unchanged.
- Consolidated the mobile-first mandate into shared engineering rules, requirements, architecture, design, roadmap, risk management, test strategy, and sponsor-demo acceptance criteria.
- Proposed a solo-developer-friendly TypeScript modular monolith and deferred unnecessary distributed infrastructure.
- Defined a proposed sponsor-demo vertical slice and measurable exit criteria.
- Added baseline repository hygiene configuration while keeping `/reference` ignored.
- Reconciled the independent review: single root Next.js app, browser `ProgressStore`, deterministic evaluation, top-down vertical map, checkpoint behavior, Design Lab, original-asset policy, anti-imitation/icon/tone rules, and tiered verification.
- Added ADRs and exact future initialization/developer-infrastructure instructions without executing them.
- Recorded the owner-confirmed palette (`#127370`, `#FFC83D`, `#1E2A3B`, `#FBF8F3`) and confirmed dinosaur Podi direction; final artwork and asset rights remain unapproved.
- Verified `pod_logo_icon.svg` and `podi_chat.html`; recorded the owner correction that `pod_logo.png` is the official full logo and no WebP logo is required.
- Audited the conversational prototype and documented a deterministic, versioned scenario-engine architecture without adding conversations, AI, or speech to sponsor-demo scope.
- Recorded contextual automatic Podi outfit selection as the primary behavior and original human-recorded audio through stable content IDs; AI speech, voice cloning, and recognition remain excluded.
- Recorded Concept A Evolution as the preferred foundation, three reusable worlds with Română de la 0 first, avatar-leading/Podi-companion roles, deterministic world/bridge/reward systems, simulated-first weather, rare cinematics, and experimental Soft 3D boundaries.
- Reviewed the active Design Lab implementation read-only and separated reusable specifications/assets from JavaScript/DOM code that must be rebuilt as typed React components.
- Added implementation contracts and a prioritized mobile-first backlog with idempotency, accessibility, and performance acceptance tests.
- Audited Windows tooling, project configuration, Codex/Claude MCP state, Git status/ignore rules, reference hashes, brand hashes, and likely credential patterns.
- Configured Codex Playwright, Context7 and Chrome DevTools MCP entries; configured Claude Context7 and Chrome DevTools without duplicating its existing Playwright entry. Context7 OAuth completed in both clients, and Claude reports all three requested servers connected.
- Added and relationship-validated seven spreadsheet-compatible content templates for lessons, vocabulary, exercises, accepted answers, conversations, conversation steps and human-recorded audio.
- Initialized Next.js 16.5, React 19.3, strict TypeScript 6.0, Tailwind CSS 4.3, pnpm, ESLint, Vitest and Playwright at the repository root.
- Implemented reusable worlds, learner/avatar schemas, bilingual lessons/exercises, deterministic evaluation, contextual Podi outfits, human-audio metadata gating and deterministic simulated weather.
- Implemented idempotent lesson completion, XP, bridge contribution, region unlocks, achievements, cosmetics, collectibles and cinematic eligibility; replay cannot duplicate grants.
- Implemented a versioned browser `ProgressStore` with runtime validation, migration, corrupted-state recovery and reset, separating learning from presentation state.
- Implemented a typed importer for all seven CSV templates with prerequisite-cycle, accepted-answer, conversation-branch/reachability, bilingual choice, review and audio-rights validation.
- Added a temporary HU/RO mobile-first engineering screen for lesson completion, XP/unlocks, reload persistence and local-profile reset.
- Verified lint, strict type checking, 11 Vitest tests, optimized production build, and four Playwright tests across 390 px Chromium and WebKit, including persistence/reset and automated accessibility checks.
- Live-invoked Context7 and verified Playwright through the installed runner. Playwright and Chrome DevTools MCP namespaces were not hot-loaded into this already-running session.
- Recorded the original flat Concept A Evolution as preferred over Soft 3D v2 Plush. Google Santa Tracker is an experience reference only; no external code/assets were imported and final artwork remains unapproved.
- Added deterministic and framework-independent world simulation, weather-safe daily NPC schedules and reusable region, checkpoint, building, discovery and bridge navigation.
- Added a browser audio mixer for music, ambience, effects and voice with persistent preferences, gesture activation, ramps, ducking, visibility handling and cleanup. Automated tests use mock sources and adapters.
- Added race-safe cinematic claims, a skippable state machine with reduced-motion summaries, and validated world-position restoration. Learning rewards continue to use the Phase 2 ledger.
- Added React hooks and renderer prop contracts for the map, avatar, Podi, NPCs, environments, buildings, lessons, achievements and audio controls.
- Phase 3 validation passed lint, strict type checking, 35 Vitest tests, the production build, and six Playwright smoke tests at 390 px Chromium and 375 px WebKit. Smoke coverage includes two-page lesson replay, region count, reload/reset and an automated accessibility check.
- Added typed evaluation for the expanded exercise formats, authored alternatives, case and punctuation policies, partial scores, and spelling hints that preserve semantic correctness.
- Added proficiency and exercise ranking, per-word mastery and scheduled review, authored dialogue with recovery branches and eligibility gates, learner statistics, and typed Podi feedback events.
- Added education schema v2 with version 0 and version 1 migration, partial-corruption recovery, and reset. The browser persists outcomes and stable IDs without answer text. XP, bridge and region rewards continue to use the original idempotent rules.
- Extended the CSV importer and linked the existing illustrative lesson to an existing vocabulary row. Dialogue publication, approved curriculum and audio delivery remain pending.
- Phase 4 validation passed lint, strict TypeScript checks, 53 Vitest tests, the production build and six mobile Chromium/WebKit Playwright tests. Browser coverage includes incorrect-answer recovery, learned vocabulary persistence, reset, two-page reward replay and automated accessibility scanning.

## Awaiting approval

- Proposed sponsor-demo scope and narrative.
- Hosting/deployment direction and sponsor access.
- Target audience/age band and legal/DPO decisions for minors.
- Supplied-logo ownership/licensing/provenance record; final flat Concept A Evolution treatment; approved dinosaur Podi construction sheet/accessories; original avatar/human/map art and rights; voice-talent releases and reviewed recordings if audio enters scope.
- Exact bilingual lesson content and named pedagogical/Hungarian reviewers.
- Proposed sponsor-demo scope and approved presentation script remain open even though synthetic browser data is now fixed technically.

## Next actions

1. Wire approved Living Picture-Book Plus components to the world and educational contracts in `docs/ARCHITECTURE.md`.
2. Review world topology, scheduling rules and milestone definitions with the approved content and design.
3. Replace illustrative CSV rows with reviewed curriculum through the validator.
4. Expand Playwright to the full required viewport/browser matrix and profile mobile performance after real visual assets arrive.
5. Add CI, a remote and deployment only after separate authorization.

## Blockers

Core foundation implementation is not blocked. Sponsor-facing UI and curriculum remain blocked on final design, content and asset-rights approval. Audio playback is blocked on recordings and releases. GitHub MCP, CI, remote creation, push and deployment remain intentionally deferred. Legal statements in the reference guide are not legal advice.

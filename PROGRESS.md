# POD progress

Last updated: 2026-12-17

## Restructure to Angular, Express and PostgreSQL (D-037, branch `restructure`)

- **Phase 0 (analysis):** done; the owner approved the plan on 2026-12-17.
- **Phase 1 (scaffold):** `Frontend/` (Angular 22.3, Vitest, Playwright, ESLint boundaries) and `Backend/` (Express 5.3, `pg`, zod, helmet, CORS, rate limiting, error middleware, migration runner, `GET /api/v1/health`), PostgreSQL 18.7 in Docker on port 5433. No product behaviour is migrated yet.
- **Phase 2 (schema and import):** `Backend/sql/001_initial_schema.sql` holds the content in 18 tables: worlds, regions, lessons with placements and prerequisites, vocabulary, exercises with options, correct options and vocabulary links, accepted answers, conversations with steps, choices and vocabulary links, the audio manifest and Podi's companion journey. The schema enforces answer groups, audio ownership, same-conversation branches, illustrative rows that cannot be approved and approval requirements through keys and checks. `npm run content:import` (or `content:import:test`, or `content:check` for validation only) validates `content/templates/*.csv` with every rule of the former importer and its domain schemas, then writes them in one transaction. Re-runs keep row IDs, and content that left the files is removed. The worlds, the journey and the development lesson's XP 100, 1 bridge unit and `ro_zero_village` placement, formerly hard-coded in TypeScript, now come from `content/world-structure.json`. Learner progress stays in the browser (D-037). The import refuses `NODE_ENV=production`. Migration 002 makes acceptance identical to the former importer (owner direction): `sequence_no` may repeat (exercises keep CSV order for ties), IDs may repeat inside list cells, and a malformed value in an optional column the former importer ignored becomes a warning and is stored empty.
- **Phase 3 (core):** `Frontend/src/styles.css` reproduces the former cascade exactly: Tailwind 4.3.5 theme variables, Preflight and `sr-only` in cascade layers, under the unlayered POD tokens and element styles taken from the compiled output of the former `globals.css`. `index.html` and `public/manifest.webmanifest` carry the former metadata (`lang="hu"`, title, description, `viewport-fit=cover`, theme colour). Routes: `/` redirects to `/hu` and drops the query string. `/hu` and `/ro` pass a `canMatch` locale guard to the lazy development feature, whose page is ported in Phase 5a. Every other path shows a copy of the Next.js 16.5 built-in 404 page. `ProgressStoreService` keeps `pod.progress.v1` v3 with the former recovery and migration, Web Locks and a read-only state signal. `ApiService` unwraps and validates the API envelope and maps failures. The Frontend uses zod 4.6, like the former browser bundle; it loads lazily, outside the 61 kB initial download. There is no HTTP interceptor yet: there is no authentication (D-037), so it has nothing to attach.
- **Next:** Phase 4 (shared UI primitives the pages need), then Phase 5a, the lesson page.
- The Next.js application and the prototype below are unchanged and remain the reference until parity is confirmed.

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
- Design Lab Phase 4.1 (Claude): added the experimental **Living Picture-Book Plus** variant in `design/mockups/concept-a-book-plus/` (Design Lab `?c=lp`, key 8). It is **experimental and pending visual approval** (D-029); `design/mockups/concept-a-book/` stayed byte-identical, and the only shared change was the Design Lab entry. It adds 14 residents (31 slots) with context rules, habitat animals, seasonal vegetation including a snowless winter, flash-free weather micro-events, a non-colour current-lesson signature, Podi personality cues, a discovery camera, nine no-XP tap reactions and a persistent Rich/Lite detail setting. Section 11 of the variant's `ART_BIBLE.md` holds the full lists, event matrix, performance figures, limitations and rollback steps.
- Phase 4.1 validation in headless Chrome passed:
  - 128 scenes with 0 JS errors
  - 17,474 resident-rule checks
  - 560 audio combinations
  - identical XP and unlocks over a nine-lesson run in both variants
  - calm mode with 0 map animations
  - HU/RO strings
  - 360, 390, 768 and 1280 px screenshots

  Rich mode holds 59–60 fps at 390 px. Compared with the original it uses about 50–65% more map nodes and up to about 40% more style time; Lite falls below the original's style cost.

  Follow-up investigation confirmed that avatar customisation reaches the map in both variants (a test-selector false alarm). It found and fixed a Plus-only defect where closing a discovery re-rendered the map and cut its 1.3 s zoom return; the fix also preserves the cinematic return. The verification frames confirm both eased returns and no movement in calm mode.

  Not done: real-device, listening and visual-approval testing. Backup: `D:\Development\POD-backups\20261207-155254-pre-phase4.1\`.

- Dragon variant, 8 Dec 2026 (experimental, pending visual approval): Phase 4.2 corrections; character anchoring; fewer, better-placed discovery chests; organic header/dock; plaque nameplates with system-serif titles; Living Seasons with a snow-covered winter and an optional festive preview. Details: `design/mockups/concept-a-book-dragon/ART_BIBLE.md` §14. A cold winter now implies snow cover in this variant only. Backups: `D:\Development\POD-backups\20261208-025340-pre-ui-polish-seasons\`.
- **Opus art-direction study, 8 Dec 2026 (Proposed, D-031):**
  - **What it is:** a new, isolated variant, `design/mockups/concept-a-book-dragon-opus/` (Design Lab `?c=ldo`, key 0), built on the pre-Phase 4.2 Dragon backup. It adds a seamless storybook landscape, enchanted-glass plaques, premium plinths, a glass HUD and liquid dock, fewer illustrated chests with a submerged river chest, layered rain and snow, a rich winter and lamp-lit nights.
  - **Unchanged:** earlier variants, shared files and `D:\Development\POD-DEMO`. An unpublished local export is in `D:\Development\POD-DEMO-OPUS\`.
  - **Verified in headless Chromium:**
    - collision checks in HU and RO at 360 and 390 px
    - seam checks across 12 conditions
    - static Calm mode and reduced motion
    - a real lesson completion followed by evolution, then travel
    - a chest discovery and the language switch
    - smart plaque placement (runtime collision scoring): no contact with plinths, characters, chests, ribbons, controls or other plaques, no clipping or overflow, at 360/390/1024/1366 px across progress, languages and weather
  - **Cozy UI correction, 8 Dec 2026:** the rejected metal/medieval checkpoints, nameplates and jump button were rebuilt.
    - What changed: soft pebbles, translucent cloud-glass nameplates, a teal-mint jelly jump button, a rounded humanist system font, and visible breathing, drift and elastic-press motion.
    - Placement solver and map unchanged; it now measures the new plate shapes exactly.
    - Checked at 360/390 px and on desktop, in HU and RO, for all three states, by day, dusk rain and night:
      - no collisions, clipping, overflow or JavaScript errors
      - the jump button and checkpoint taps work
      - Calm mode and reduced motion are static; Lite is reduced
    - Backup: `D:\Development\POD-backups\20261208-221745-opus-pre-cozy-ui\`.
    - The project owner has since visually approved the cozy plaques, stepping stones and primary CTA (stated 8 Dec 2026, recorded in D-031).
  - **Phase 4.4 cozy interface, 8 Dec 2026:** the HUD, dock, icons and persistent controls were rebuilt in the approved plaques' language.
    - What changed: light cream–mint glass HUD, dock, desktop rail and map control pills; an original illustrated icon family; a yellow slime selection; a contextual jump button with an up/down arrow; elastic XP and bridge gain feedback; Podi press reactions.
    - Plaques, checkpoints, map, placement, destinations and all learning logic unchanged: plaque and pebble geometry is identical to the previous export in 7 states.
    - Checked at 360/390/1366 px in HU and RO:
      - all five destinations, adjacent, far and rapid slime moves
      - HU/RO switching and one genuine XP gain
      - CTA visible, up and down cases, and hidden under overlays and during travel
      - Calm, reduced motion and Lite
      - day, dusk rain, fog, snow and night
      - no overflow or JavaScript errors
    - Backup: `D:\Development\POD-backups\20261208-231643-opus-pre-phase4.4\`.
  - **Evidence and details:** `design/reviews/opus/` (plaque before/after in `plaque-placement/`, cozy UI in `cozy-ui/`, interface in `phase-4.4/`) and section 15 of the variant's `ART_BIBLE.md`.
  - **Not done:** real-device and WebKit testing.
- **Phase 5 roleplay, Opus variant, 9 Dec 2026 (Design Lab, unapproved):**
  - **What it is:** the animated Mama Manu conversation (Podi button → conversation hub → six-step restaurant scene). It has its own roleplay storage and changes no XP or map state. Two targeted passes:
  - **Polish:**
    - Podi's legs are drawn behind the torso, with a half apron whose bow sits clear of the tail root and distinct near and far feet.
    - On portrait phones the answers sit directly under the dialogue, and the stage height follows the free viewport height.
    - Open layout limit: a two-line wrong-answer tip (steps 1 and 6) scrolls the scene up 15–41 px on 360×740 and 390×844, so the header partly leaves the screen. At 360×640 every tip does this (35–81 px). The answers always stay in view.
    - Evidence: `design/reviews/opus/roleplay-mama-manu/polish-2026-12-09/`.
  - **Audio (D-032, Proposed):**
    - The restaurant replaces the map's soundscape: fade-out about 0.45 s, then fade-in about 0.6 s, never both at once.
    - Map sounds are blocked inside the scene and scene cues outside it.
    - 28 procedural cues are tied to on-screen actions.
    - Mute and volumes are untouched.
    - Details are in §16 of the variant's `ART_BIBLE.md`.
  - **Verified in headless Chromium:**
    - 36 roleplay checks, with the evaluation keys unchanged
    - 360×640 and 390×844 layouts
    - 54 audio checks, using measured signal levels across entry, exit, replay, repeated switching, hidden tab, mute and host close. Two of them were corrected after the final run showed they measured headless timing, not the audio; the diagnosis is in `design/reviews/opus/roleplay-mama-manu/audio-2026-12-09/validation-log.txt`.
    - an outdoor-audio regression run
  - **Not done:**
    - listening, real-device and WebKit tests
    - human voice recordings (the scene is text-only)
    - a chopping animation (chopping exists only as distant kitchen ambience)
    - `D:\Development\POD-DEMO-OPUS\` predates Phase 5 and has not been regenerated
  - **Backups:** `D:\Development\POD-backups\20261209-142604-opus-roleplay-pre-polish\` and `D:\Development\POD-backups\20261209-150909-opus-roleplay-pre-audio\`.
- **Phase 6 premium illustrated game UI, Opus variant, 9 Dec 2026 (Design Lab, unapproved, D-033 Proposed):**
  - **What changed:**
    - a new original SVG icon library (`game-ui.js`) and style layer (`game-ui.css`)
    - tactile buttons in teal, yellow, leaf, cream, coral and stone
    - a compact cream HUD with a bridge `built/12` chip, the XP count-up, a tactile HU/RO switch and a settings gear
    - an illustrated cream dock, a teal CTA and cream map pills
    - leaf/honey/stone checkpoint stones and opaque illustrated nameplates
    - outlined chests with an anticipation beat and a collected token
    - cream panels with teal header plaques, a styled sound panel, lesson cards and a reward ribbon banner
  - **Typography:** system fallback only (Segoe UI Black/Bold on Windows, SF Pro Rounded on Apple, Roboto on Android). It is verified as real faces with full HU/RO coverage. No licensed rounded display font is bundled yet.
  - **Unchanged:** world, map, weather, NPCs, avatar, Podi, travel, bridge, XP/reward calculations, checkpoint positions and the solver, chest positions/discovery/rewards, map sounds, and the Mama Manu roleplay and its audio isolation.
  - **Verified in headless Chromium:**
    - 360×640, 390×844, 412×915, 1366 and 1440 px: no overflow and no page errors
    - 44 px HUD/dock targets
    - day, rain, dusk and night/snow
    - a full lesson run with XP/bridge gain
    - the chest flow, reduced motion and Mama Manu open/exit
    - roleplay audio suites 54/54
  - **Evidence:** `design/reviews/opus/phase-6-game-ui/` and §17 of the variant's `ART_BIBLE.md`.
  - **Not done:**
    - real-device and WebKit tests
    - a licensed display font
    - the Podi conversation hub and restaurant scene keep their Phase 5 styling
    - `D:\Development\POD-DEMO-OPUS\` was not regenerated (no reusable Opus export script exists)
  - **Backup:** `D:\Development\POD-backups\20261209-195312-opus-pre-phase6\`.
- **Phase 6.1 visual direction correction, Opus variant, 9 Dec 2026 (Design Lab, unapproved, D-033 still Proposed):**
  - **Why:** the owner did not approve Phase 6 ("still too similar to the previous UI").
  - **What changed:**
    - bundled **Baloo 2** (SIL OFL, licence in `fonts/`, full HU/RO coverage verified, no runtime font service)
    - outline rings and glossy gradients removed in favour of soft illustrated materials
    - illustrated checkpoint platforms (grassy done, scalloped honey current, cracked-rock locked, stacked level test)
    - organic cream nameplates with medal, star and disc badges
    - an illustrated HUD with bridge and star meters and textured fills
    - a teal game control panel dock with sockets and a raised honey tile
    - a fully redrawn chest (closed, open and token)
    - larger, more colourful map, book and signpost icons
    - illustrated region medals, goal ring, bridge card, surprise pockets and reward bridge
    - a thick cream map mount without gold lines
  - **Unchanged:** values, flows, checkpoint positions and the solver, chest anchors/discovery/rewards, travel, weather, audio and the Mama Manu roleplay.
  - **Verified in headless Chromium:**
    - 360/390/412/1366/1440 px: no overflow and no page errors
    - 44 px targets
    - day, rain, dusk and night/snow
    - a full lesson run with XP/bridge gain
    - the chest flow, reduced motion and Mama Manu open/exit
  - **Evidence:** `design/reviews/opus/phase-6.1-game-ui/` (same file names as `phase-6-game-ui/` for before/after) and §18 of the variant's `ART_BIBLE.md`.
  - **Not done:**
    - real-device and WebKit tests
    - the roleplay audio suites were not re-run (no audio code changed)
    - the Podi conversation hub and restaurant keep their Phase 5 styling
    - `D:\Development\POD-DEMO-OPUS\` was not regenerated
  - **Backup:** `D:\Development\POD-backups\20261209-230919-opus-pre-phase6.1\`.
- **Chest and number-badge polish, Opus variant, 10 Dec 2026 (Design Lab, unapproved, D-033 Proposed):**
  - **Chests:**
    - smaller (30 px; tokens 20 px; 44 px invisible tap area kept)
    - muted wood and antique gold, thin soft outline
    - no glow aura, one small sparkle, a seasonal grass/snow tuft
    - all 8 moved off houses, trees, people, seasonal decor and map-reaction hotspots into quiet spots beside their landmarks
    - the plaque solver now keeps plaques off the whole chest tap area
  - **Number badges:** numbers are now placed from their badge coordinates, and plates re-measure after the font loads. This fixes the 2–4 px offset on left-hand plaques and makes all states consistent.
  - **Unchanged:** map layout, lesson names, progression, discovery order and rewards, roleplay, audio, weather and Podi.
  - **Verified in headless Chromium:**
    - 360/390/1366 px: no overflow and no page errors
    - a clean overlap audit
    - 8/8 discoveries
    - reduced motion and Calm
  - **Evidence:** `design/reviews/opus/chest-polish/` and §18.1 of the variant's `ART_BIBLE.md`.
  - **Backup:** `D:\Development\POD-backups\20261210-004829-opus-pre-chest-polish\`.
- **Mobile animation setting, Opus variant, 10 Dec 2026 (Design Lab, unapproved):**
  - **Finding:** the map animates on mobile WebKit and Chromium unless the device asks for reduced motion (or a Lite detail is saved). In those cases it was still, with only a conditional note to turn motion back on.
  - **Change:**
    - The gear sheet now starts with an Animations setting: Automatic (default, follows the device), Rich (explicitly on; overrides reduced motion and Lite) and Calm (still).
    - The choice is saved on the device and kept in sync with the Profile Calm switch and the map note.
    - The shared core and gameplay are unchanged.
  - **Verified:** real element movement on iPhone WebKit, Pixel Chromium and desktop Chromium, including after reloads. No overflow at 360/390 px and no page errors.
  - **Not done:** the deployed Netlify site was not inspected or changed, and nothing was tested on a physical phone.
  - **Evidence:** `design/reviews/opus/mobile-motion/` and §18.2 of the variant's `ART_BIBLE.md`.
  - **Backup:** `D:\Development\POD-backups\20261210-014538-opus-pre-mobile-motion\`.
- **Phase 7 modular architecture, Opus variant, 11–12 Dec 2026 (Design Lab, D-034 Accepted):**
  - **Change:** the prototype is split into small modules on one namespace (`window.PODBOOK`), still without a build step: configuration, copy, icons, art, features (treasures, checkpoints, nameplates, avatar studio, Podi's growth and travel, the bridge cinematic, the marker, sound settings), interface parts and the roleplay engine's layers. `book.js` went from 3,236 to 1,408 lines and `roleplay/rp-engine.js` from 1,056 to 289.
  - **Unchanged:** visuals, motion, sound, gameplay, educational content, storage keys and value formats. `design/mockups/shared/` and `/reference` were not touched.
  - **Verified:** each batch against a read-only reference copy (49 A/B scenarios: markup, geometry and pixels), the browser suites (map flow, motion including WebKit, roleplay, roleplay audio) and the unit tests. The final standalone export (`D:\Development\POD-backups\20261212-phase7-standalone-export\`, outside the repository) passed every browser suite over HTTP and all 49 A/B scenarios over `file://`; over HTTP one nameplate's side varies from load to load in the reference too. Final results: the variant's `docs/REFACTOR_REPORT.md`.
  - **Added:** developer documentation in the variant's `docs/` (start with `START_HERE.md`), typed contracts in `contracts/`, the standalone export tool and the test suites.
  - **Not done:** real-device tests and a Lighthouse run. Nothing was merged, pushed or deployed, and the Netlify demos were not touched.
  - **Backup:** `D:\Development\POD-backups\20261211-171418-pre-phase7-modular\`.
- **Phase 7.1 project consolidation, 12 Dec 2026 (D-035 Accepted):**
  - **Change:** one clean project, built as a candidate in the Git worktree `D:\Development\POD-clean` (branch `refactor/phase-7.1-project-consolidation`). The playable prototype is in `prototype/` (what its page loads, its type contracts and a README), its guides in `docs/prototype/`, its tests in `tests/prototype/` and its tools in `tools/prototype/`. New commands: `pnpm.cmd run dev:prototype`, `test:prototype`, `test:prototype:unit`, `export:prototype`. The root `README.md` is the entry point for both implementations.
  - **Unchanged:** the Next.js application's code; the prototype's visuals, motion, sound, gameplay, dialogue, accepted answers, storage keys and value formats. Two runtime files changed, only in paths (`index.html`, `styles/game-ui.css`).
  - **Archived (verified copies; nothing deleted from the original folders):** the other Design Lab variants and hub, the design reviews, the Phase 7 extraction scripts, the Phase 5 prompt, the Phase 7 export and a private copy of `/reference`, in `D:\Development\POD-archive\`.
  - **Verified:** every batch against a read-only copy of the Phase 7 export: the unit tests, the 49 A/B scenarios (markup, geometry and pixels) and every browser suite, with the Phase 7 counts and no page error. The final candidate also passed them over its new development server. Of 38 before/after screenshots in HU and RO, 35 are pixel-identical; the other three vary between loads of the baseline itself. The new standalone export (`D:\Development\POD-backups\20261212-phase7.1-standalone-export\`, outside the repository) passed every browser suite over HTTP and all 49 A/B scenarios over `file://`. Over HTTP, lesson 6's nameplate changed sides once, as it does in the reference. The Next.js lint, typecheck, Vitest (84/84) and build pass.
  - **Reported:** `docs/PROJECT_CONSOLIDATION_REPORT.md` (results, path map, archive, rollback and the promotion plan, carried out in the next entry).
  - **Not done:** real-device tests. The consolidation itself merged, pushed and deployed nothing; the promotion followed (next entry).
  - **Backup:** `D:\Development\POD-backups\20261212-152446-pre-phase7.1-consolidation\` (restore tested).
- **Phase 7.1 promotion, 12 Dec 2026 (D-034 and D-035 Accepted):**
  - **Change:** the project owner approved the promotion plan (§18 of `docs/PROJECT_CONSOLIDATION_REPORT.md`). `main` in `D:\Development\POD` was fast-forwarded from `29169bd` to `3bd1d47`, with no merge commit and no rewritten history, so this folder is now the consolidated project. Every branch, tag and worktree is kept; `D:\Development\POD-clean` and `D:\Development\POD-phase7-refactor` stay registered worktrees.
  - **Kept, not discarded:** the two uncommitted pre-Phase 7.1 edits to `DECISIONS.md` and `PROGRESS.md` are in the stash "phase-7.2 promotion (2026-12-12): …" (`git stash list`); the same text is in commit `f4a0ddb`. The untracked `design/` folder (452 files) and the Phase 5 prompt were moved to `D:\Development\POD-archive\retired-working-files\` and match the archive's checksums.
  - **Verified (targeted, as the owner asked):** the recovery backups and a new bundle of every ref; the working tree matches the approved commit; prototype unit tests 190/190; six A/B scenarios against the Phase 7 baseline over `file://`, all identical; `pnpm.cmd run dev:prototype` serving nine pages in Chromium with no failed request or page error; the Next.js typecheck, Vitest 84/84, and `pnpm.cmd dev` answering `/hu` and `/ro`. The full suites were not repeated: these are the files already verified in the candidate.
  - **Backup and evidence:** `D:\Development\POD-backups\pre-promotion-all-refs.bundle` and `D:\Development\POD-backups\20261212-phase7.2-promotion\`. Rollback: §18 of the report.
- **Phase 7.2 private GitHub repository, 12 Dec 2026 (D-036 Accepted):**
  - **Change:** `main` is pushed to the private repository `https://github.com/borsosdenisz-dotcom/POD` (`origin`, the only remote); no other branch, tag or stash was pushed. The owner invites collaborators on GitHub. `README.md` now covers cloning, the Playwright browsers, the quick tests and the feature-branch workflow.
  - **Checked first:** a security audit of all 38 commits reachable from `main` found nothing to keep out (summary: `D:\Development\POD-backups\20261212-phase7.2-promotion\audit\00-SUMMARY.md`). After the push, GitHub reported the repository private and its `main` equal to the local one.
  - **Not done:** CI, branch protection, GitHub MCP access and deployment.

## Awaiting approval

- Proposed sponsor-demo scope and narrative.
- Hosting/deployment direction and sponsor access.
- Target audience/age band and legal/DPO decisions for minors.
- Supplied-logo ownership/licensing/provenance record; final flat Concept A Evolution treatment; approved dinosaur Podi construction sheet/accessories; original avatar/human/map art and rights; voice-talent releases and reviewed recordings if audio enters scope.
- Exact bilingual lesson content and named pedagogical/Hungarian reviewers.
- Proposed sponsor-demo scope and approved presentation script remain open even though synthetic browser data is now fixed technically.
- Living Picture-Book Plus (D-029), experimental, needs:
  - visual approval of its art, resident and animal set, cultural motifs (farmstead, town hall, neutral pennant), current-lesson signature, Podi encouragement wording and camera motion
  - a decision on whether Rich or Lite is the default after real-device testing
- Phase 5 roleplay (Opus variant) needs:
  - approval of its scene art and Podi's serving pose, the Mama Manu concept branding, and the restaurant soundscape and cues (D-032, Proposed)
  - listening tests
  - human Romanian recordings for its lines
- Phase 6/6.1 game UI (D-033, Proposed) needs visual approval of the Phase 6.1 direction: the Baloo 2 typography (bundled, OFL), the soft illustrated materials, the icon library, the HUD meters and gear, the control-panel dock, the checkpoint platforms and nameplates (which replace the 8 Dec approved versions for review), and the redrawn chest.
- Opus art-direction study (D-031, Proposed) needs approval of:
  - its typography (rounded humanist system sans on the cozy UI, system serif elsewhere)
  - the Phase 4.4 interface (glass HUD and dock, icon family, slime selection, contextual jump button) and its chest treatments
  - the separately listed behaviour differences
  - (The cozy nameplates, stepping stones and primary CTA were visually approved by the project owner on 8 Dec 2026.)

## Next actions

1. Wire approved Living Picture-Book Plus components to the world and educational contracts in `docs/ARCHITECTURE.md`.
2. Review world topology, scheduling rules and milestone definitions with the approved content and design.
3. Replace illustrative CSV rows with reviewed curriculum through the validator.
4. Expand Playwright to the full required viewport/browser matrix and profile mobile performance after real visual assets arrive.
5. Add CI and deployment only after separate authorization.

## Blockers

Core foundation implementation is not blocked. Sponsor-facing UI and curriculum remain blocked on final design, content and asset-rights approval. Audio playback is blocked on recordings and releases. GitHub MCP, CI and deployment remain intentionally deferred; the private GitHub repository (D-036) is the only remote. Legal statements in the reference guide are not legal advice.

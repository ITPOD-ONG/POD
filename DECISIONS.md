# POD decision log

Statuses: **Accepted**, **Proposed**, **Open**, **Superseded**. Proposed decisions guide planning but require owner approval before implementation if they materially affect scope, cost, data, or external systems.

## Current product decision

### D-030: Living Picture-Book Plus and evolving Podi

- Status: Stakeholders approved the Living Picture-Book Plus artistic direction and current map arrangement for Phase 5A. The new Podi dragon illustrations, movement, and evolution cinematics remain open for approval.
- Decision: Nine map checkpoints define Podi's growth from an intact egg to a flight-capable dragon. Checkpoint 7 is the river level test. Progression comes from verified prior lesson completions. Movement, viewing a ceremony, and replaying a lesson carry no additional reward.
- Engineering: Save growth and ceremony status separately. Play evolution before an eligible world or bridge scene and then travel. All travel uses existing lesson, region, and bridge restrictions. Environment and reduced-motion preferences only affect presentation.

## Accepted for Phase 0

### D-001 — Mobile-first is a release gate

- Status: Accepted by explicit requirement on 2026-12-06.
- Decision: Mobile is the primary UX. Every UI feature is evaluated at mobile widths before desktop, and mobile usability is mandatory acceptance criteria.
- Consequence: Backlog order, component APIs, layout tokens, tests, performance budgets, and review evidence begin with mobile. Desktop cannot waive mobile defects.

### D-001A — Phase 0 is documentation only

- Status: Accepted by the Phase 0 brief.
- Decision: Do not install dependencies, initialize application frameworks, implement functionality, push, or deploy during Phase 0.
- Consequence: Testing and PWA work in this phase are executable strategies and acceptance criteria, not application code.

## Accepted architecture and delivery decisions

### D-002 — TypeScript modular monolith

- Status: Superseded by D-037 on 2026-12-17. Previously accepted by explicit Phase 0.1 direction on 2026-12-06. See `docs/adr/0001-single-nextjs-application.md`.
- Decision: Use one Next.js App Router application at the repository root with React, TypeScript, Tailwind CSS, and internal `src/` modules. Do not create a monorepo or workspace packages.
- Rationale: One application/runtime minimizes solo-developer overhead while preserving domain boundaries and future adapter replacement.
- Revisit when: independent clients need a public API, background workloads dominate, teams split ownership, or measured scaling requires separate services.

### D-003 — Workspace package layout

- Status: Superseded by D-002 on 2026-12-06.
- Previous proposal: pnpm workspace with separate packages.
- Replacement: a single root package with import-boundary rules between `src/domain`, `src/content`, `src/config`, `src/i18n`, `src/storage`, `src/ui`, and `src/features`.

### D-004 — Styling and motion

- Status: Accepted by explicit Phase 0.1 direction; final token values and visual execution remain Design Lab decisions.
- Decision: Use semantic HTML, centralized CSS custom-property tokens, and Tailwind utilities. Use CSS/Web Animations for subtle effects; no general animation or 3D library by default.

### D-005 — Demo data mode

- Status: Accepted by explicit Phase 0.1 direction. See `docs/adr/0002-browser-demo-persistence.md`.
- Decision: Use deterministic synthetic data only. Store progress in browser storage behind a versioned, replaceable `ProgressStore` interface with reset/export-for-debug behavior and no personal data or secrets.
- Production boundary: PostgreSQL, Prisma, real authentication, server authority, NestJS, Redis, queues, and production infrastructure are deferred to an approved pilot phase.

### D-006 — Sponsor demo scope

- Status: Open; owner: product owner/sponsor; needed by 2026-12-18.
- Proposal: accept the vertical slice in `docs/DEMO_SCOPE.md`; defer production auth, real ranking, voice/STT, CMS, and offline sync. Present mobile first on a real or mirrored phone, then show the desktop composition. This remains unapproved scope.

### D-007 — Hosting and EU data region

- Status: Open; owner: product owner/technical owner/DPO; needed before hosted preview.
- Questions: budget, provider, EU region, domain, retention, access control, and sponsor access.

### D-008 — Content and visual approval

- Status: Open; owner: product/design/content owner; needed before M2.
- Confirmed: official palette is teal `#127370`, yellow `#FFC83D`, midnight navy `#1E2A3B`, and warm cream `#FBF8F3`; `design/assets/brand/pod_logo_icon.svg` and the official full logo `design/assets/brand/pod_logo.png` were supplied by the owner. No WebP logo is required at this stage.
- Open questions: ownership/licensing/provenance and final-use approval for supplied logos, original Podi/human/map art, presenter/voice/model releases, lesson content, teacher review, native Hungarian review, and sensitive-domain review still require records.

## Product/legal decisions retained as open

### D-009 — Audience, account age, and guardian consent

- Status: Open; owners: product owner, legal counsel, DPO.
- Do not encode the reference guide's suggested age threshold without jurisdiction-specific confirmation.

### D-010 — XP, streak, test, and review constants

- Status: Open; owners: product and pedagogy.
- Planning defaults may come from the prototype, but all values remain configurable and are not approved behavior.

### D-011 — Camp eligibility and fairness

- Status: Open; owners: sponsor/product/legal.
- Real ranking, cutoff, tie-breaking, anti-abuse, regional/age fairness, appeals, and publication dates require an explicit policy before implementation. The prototype's 60 XP daily cap makes committed learners converge on the same score, so an undefined tie-breaker would become the effective selection rule; no ranking work starts until this is resolved.

### D-012 — Human-recorded learning audio

- Status: Human-recorded direction accepted by the owner on 2026-12-06; recording workflow, performers, releases, pronunciation approval, formats, and demo inclusion remain Open.
- Decision: Learning and character playback audio uses original human recordings referenced by stable content IDs through a versioned audio manifest. File names and delivery formats may change without changing lesson/conversation records.
- Excluded: AI-generated or robotic speech, voice cloning, speech recognition, pronunciation scoring, and microphone capture. Every audio activity has a written alternative; no sponsor-demo flow depends on audio.

### D-013 — Offline demand and synchronization

- Status: Open; owner: product/technical owner; revisit after user research.
- Phase 0 prepares manifest/installability boundaries only. Complex offline content and progress synchronization are deferred.

### D-014 — Browser/device support floor

- Status: Open; owner: product/technical owner; needed before public pilot.
- The test strategy includes current Playwright engines plus real mid-range Android and an older supported iPhone; exact OS/browser minimums require audience analytics or field research.

## Accepted Design Lab constraints

### D-015 — Official palette and visual direction

- Status: Official palette accepted from the owner on 2026-12-06; remaining visual execution stays Open under D-008.
- Decision: Use primary teal `#127370`, accent yellow `#FFC83D`, midnight navy `#1E2A3B`, and warm cream `#FBF8F3`. These values supersede the Phase 0.1 forest/chartreuse candidates. Design Lab validates semantic usage, typography, radius, elevation, icon, and motion tokens without changing the official palette.
- Contrast: white on teal is 5.66:1; teal on cream is 5.34:1; navy on cream is 13.68:1; navy on yellow is 9.37:1. Yellow is not a text color on white/cream and needs navy text or a non-color boundary.
- Guardrails: no generic AI-generated appearance, childish overload, excessive emoji, or Duolingo imitation.

### D-016 — Learning-map interaction model

- Status: Accepted for the sponsor demo.
- Decision: Use a vertically scrolling, illustrated orthographic top-down map on mobile, widening the same composition on desktop. Provide auto-scroll/jump-to-current, touch/keyboard selection, and a list alternative. No free pan or zoom.
- Content model: show roughly 5–7 stops plus a level podium; only the approved first 1–2 stops need to be playable.

### D-017 — Checkpoint exploration

- Status: Accepted as a Design Lab exploration, not final visual approval.
- Decision: Compare raised podium lesson/test checkpoints with attached pill labels. `locked`, `current`, and `complete/replayable` are the demo states; do not imply peer rank. Tapping opens a bottom sheet on mobile and a side panel on desktop.

### D-018 — Podi dinosaur direction, original asset sourcing, and rights

- Status: Dinosaur direction confirmed by the owner; individual artwork and rights remain unapproved under D-008.
- Direction: Podi is a friendly, cute, original green dinosaur. Use a rounded recognizable silhouette, minimal facial detail, simple 2D vector construction, and restrained official teal/yellow accents. Podi adds personality without changing the application's mature, clean, premium tone.
- Modular system: one layered SVG base supports interchangeable expression, head, neck, torso, hand/back, and medal/accessory layers. Unlockable variants reuse the base rather than duplicate complete character files. Support subtle blink, breathe, wave, walk, and celebrate states with reduced-motion fallbacks.
- Primary behavior: a deterministic `PodiOutfitSelector` chooses approved layers from age group, learning track, profession, and current activity, with activity-specific overrides followed by profession, track, age, and default fallbacks. Manual cosmetic customization may be added later and must not replace the contextual default.
- Contexts: Podi may appear on the map, in lessons, dialogues, onboarding, and achievement screens. Presence and animation intensity follow the Standard/Calm rules in `DESIGN_SYSTEM.md`.
- Rights: Podi and human characters must be original owner-supplied or commissioned work with written ownership/license, source files, creator, permitted uses, attribution, model/presenter releases where applicable, and approval recorded before shipping.
- AI boundary: AI agents may produce UI geometry and implement/optimize approved assets. AI-generated character art is not shipped as final identity without explicit owner approval and documented commercial rights/provenance.
- Design Lab proof: show the default dinosaur plus at least three interchangeable accessories spanning different attachment slots. This validates modularity but does not approve final art.

### D-019 — Deterministic exercise evaluation

- Status: Accepted for the demo.
- Decision: Evaluation is a pure, deterministic function of versioned exercise content, normalized answer, and explicit rules. No network AI or random correctness decision is used. Vitest fixtures cover accepted/rejected answers and Romanian diacritics.
- Migration: the same domain evaluator moves behind authenticated server use cases for a real pilot.

### D-020 — Locale routes and first-run language

- Status: Proposed; owner: product owner; route structure may be implemented without deciding final default.
- Proposal: use `/hu/...` and `/ro/...` path segments. First visit honors a supported browser preference; otherwise default to Hungarian for the target audience, with Romanian one tap away. Persist only the selected locale in the demo preference store.

### D-021 — Modular scripted conversation engine

- Status: Architecture accepted; sponsor-demo inclusion and scenario content remain Open under D-006/D-008.
- Decision: Represent age-adapted and profession-specific conversations as versioned scenario data interpreted by a deterministic state machine. A scenario declares audience band, profession/track, localized turns, choice branches, typed-answer evaluation rules, Hungarian assistance, vocabulary/grammar explanations, expression/gesture cues, and explicit completion outcomes.
- Demo boundary: no generative AI, external speech recognition, speech synthesis, or network correctness service. If a conversation is approved for the demo, it is scripted, resettable, synthetic, and evaluated with the same pure rules as other exercises. Voice remains future work under D-012.
- UI boundary: renderers consume scenario state and character cues; content does not inject HTML or inline event handlers. Podi and human-character animation remains optional, lightweight, and reduced-motion safe.

### D-022 — Stable content IDs and CSV authoring exchange

- Status: Accepted for content-team preparation.
- Decision: Lessons, vocabulary, exercises, accepted answers, conversations, conversation steps, and human-recorded audio use stable lowercase identifiers and explicit content versions. The content team authors/imports UTF-8 CSV using the templates under `content/templates/`; application ingestion later validates relationships, enums, locale completeness, review status, and asset references before generating runtime content.
- Boundary: CSV is an authoring/interchange format, not a runtime database. Illustrative rows are marked `is_example=true` and cannot ship until replaced or explicitly approved.

### D-023 — Concept A Evolution, three worlds, and character roles

- Status: Product direction accepted on 2026-12-07; final Soft 3D artwork and detailed interaction polish remain Open.
- Decision: Concept A Evolution is the preferred UI foundation. POD contains three separate learning worlds—`ro_zero` (Română de la 0), `school` (Școală), and `job` (Job)—that reuse the same domain, avatar, Podi, localization, persistence, reward, media, and accessibility systems. Implement `ro_zero` first; the other worlds remain defined but unavailable until approved content exists.
- Character roles: the customizable learner avatar is the main character and persists across worlds. Podi is a friendly dinosaur companion whose contextual outfit resolves automatically under D-018.
- Prototype boundary: the Design Lab remains disposable implementation evidence. Production uses React/TypeScript components and pure domain contracts; it does not port global mutable state, generated `innerHTML`, document-wide event delegation, or prototype constants as approved business rules.

### D-024 — World evolution, rewards, weather, and cinematics

- Status: Product direction accepted; quantities, XP values, unlock thresholds, collectible catalogue, art, and final motion remain Open.
- Decision: learning can construct a bridge progressively, unlock/evolve regions, reveal discoverable surprises, and grant approved collectibles/cosmetics. Day/night, seasons, and weather alter atmosphere only; they never change correctness, XP, lesson access, or reward eligibility.
- Integrity: lesson completion, XP/reward grants, achievement triggers, bridge contributions, unlocks, and cinematic triggers are idempotent and recorded with stable unique keys. Replay cannot duplicate a one-time grant or event.
- Weather: use a `WeatherProvider` abstraction with deterministic simulation first. Future real-world weather is explicit opt-in, city-level rather than GPS by default, privacy/licensing reviewed, cached, failure-tolerant, and always falls back to simulation.
- Cinematics: rare milestones may enqueue a skippable 2.5D scene. The scene consumes a recorded domain event; animation completion never owns or mutates learning progress. Reduced motion receives a static summary.

### D-025 — Soft 3D/clay visual refinement

- Status: Superseded as the preferred direction by D-026; retained only as Design Lab research.
- Direction: evaluate pre-rendered/lightweight soft 3D or clay assets layered over accessible semantic controls, with flat/vector fallbacks where needed. Avoid runtime-heavy 3D, WebGL dependency, large sprite payloads, and presentation logic coupled to domain state.
- Gate: accept only after mobile asset budgets, contrast, reduced motion, responsive clarity, ownership/licensing, and older-device performance are measured.

### D-026 — Flat Concept A Evolution preference and experience reference

- Status: Product preference accepted on 2026-12-07; final visual design and artwork remain Open.
- Decision: prefer the original flat Concept A Evolution over Soft 3D v2 Plush. Use Google Santa Tracker only as a high-level experience reference for a cohesive illustrated world, discoverable activities, responsive mobile interaction, and restrained playful motion.
- Originality boundary: do not import, port, trace, or imitate Santa Tracker code, assets, characters, brand, copy, scene composition, or distinctive interactions. POD retains its official palette, original avatar/Podi identity, accessibility rules, and performance budgets.
- Engineering boundary: domain, content, persistence, progression, rewards, weather and media contracts remain renderer-independent while Claude researches the final visual treatment.

### D-027 — Living world application contracts

- Status: Implemented in Phase 3. Schedules, topology, ambience selection and scene artwork remain subject to content and visual approval.
- Decision: Environment snapshots derive NPC routines, lighting and ambience from explicit inputs and read-only progression gates. Navigation exposes validated destinations and interaction intents, with bridge access based on learning progress. Coordinates and animation remain renderer concerns.
- Audio uses four browser channels with separately persisted preferences and explicit activation. Client renderers resolve approved assets by ID. Cinematics claim a stable milestone cue in the presentation ledger before playback or a reduced-motion summary and retain the world position for return. Both consume domain outputs without granting educational rewards.

### D-028 — Adaptive learning and review evidence

- Status: Implemented in Phase 4 for synthetic local learning. Proficiency cutoffs and review intervals are initial defaults for pedagogical review.
- Decision: Select authored exercises deterministically from evaluated answer history, prior encounters, vocabulary due dates and estimated proficiency. Partial scores guide feedback and selection. Lesson completion requires full correctness for its required exercises and reuses the first-completion reward ledger.
- Persistence: Progress v2 adds educational attempt outcomes, vocabulary review state and completion dates. Only new activity contributes timestamps to the study streak. Historical mastery and rewards survive review mistakes.
- Content: Match text against authored alternatives under explicit punctuation and case rules. Spelling hints carry no correctness credit. Review and usage rights gate dialogue and audio selection.

### D-029: Living Picture-Book Plus experimental variant

- Status: **Experimental Design Lab proposal, pending visual approval** (recorded 2026-12-07). The variant is not approved art, motion or interaction design, and nothing has been validated on real devices or by listening tests. Final approval remains Open under D-008.
- **Scope:**
  - `design/mockups/concept-a-book-plus/` evolves the Living Picture-Book beside the unchanged original, `concept-a-book/`, for comparison.
  - It is exposed only through one Design Lab entry (`lp`, key 8); the Design Lab default stays Concept A.
  - Shared Design Lab components were not modified.
- **Proposal under review:**
  - 31 context-driven resident slots. Nobody is outside at night, and weather and season override schedules.
  - Animals by habitat and seasonal vegetation, including a distinct winter without snow.
  - Flash-free weather micro-events.
  - A current-lesson signature distinguishable without colour.
  - Restrained Podi encouragement after a first mistake.
  - A discovery camera peek with eased return.
  - Decorative tap reactions.
  - A persisted Rich/Lite detail setting.
- **Integrity:** everything is decorative. It never reads or writes lessons, XP, rewards, streaks or unlock rules. A nine-lesson comparison gave identical XP, tiers and unlock order to the original. Reactions and discoveries grant nothing. Calm mode and reduced motion stop map animation.
- **Open items:**
  - art and character identity
  - cultural motifs, with national flags deliberately avoided
  - encouragement wording
  - Rich or Lite default for low-end devices
  - real-device performance

  Measured cost and limitations are in section 11 of `concept-a-book-plus/ART_BIBLE.md`.
- **Production boundary:** as with D-023, this HTML/CSS/JS is disposable evidence. If approved, it is rebuilt as typed React renderers over the D-027 and D-028 contracts. No React integration has started.

### D-031: Opus art-direction study for the Dragon map

- **Status:** **Proposed**. This is an isolated Design Lab study recorded on 2026-12-08 and pending visual approval. Typography, art, checkpoint treatments and the behaviour differences below remain unapproved under D-008. They are not approved by D-030.
- **Owner visual approval (2026-12-08):** the project owner stated that the latest cozy redesign of the lesson plaques, checkpoint stepping stones and primary CTA has been visually approved. It is the artistic reference for the rest of the study's interface. Nothing else in this entry is approved by that statement.
- **Scope:**
  - `design/mockups/concept-a-book-dragon-opus/` is built from the pre-Phase 4.2 Dragon backup, with proven Phase 4.2/4.3 fixes ported.
  - It appears as its own Design Lab option (`ldo`, key 0).
  - Earlier variants, shared files, `D:\Development\POD-DEMO` and all backups are unchanged.
  - An unpublished local export is in `D:\Development\POD-DEMO-OPUS\`.
- **Proposal under review:**
  - one seamless landscape with no region bands or rectangular overlays
  - cozy UI correction (2026-12-08), which replaces the rejected metal/medieval treatment of checkpoints, nameplates and the jump button:
    - soft cloud-glass nameplates with distinct done, current and locked states (no frames, points or number medallions)
    - soft stepping-stone checkpoint pebbles
    - a teal-mint jelly-glass jump button
    - gentle breathing, drift and elastic-press motion, static in Calm mode and reduced motion
  - Phase 4.4 interface (2026-12-08), replacing the teal glass HUD and liquid dock:
    - light cream–mint glass HUD, dock, desktop rail and map control pills
    - an original POD picture-book icon family (adventure map, notebook, Podi's stage portrait with a press reaction, signpost, the learner's avatar portrait, bridge, star, arrow)
    - a yellow slime selection (two-edge spring motion, transform-only), also on the HU/RO knob
    - a contextual jump button shown only while today's lesson is out of view, pointing to it
  - fewer illustrated chests, including a submerged river chest
  - layered rain, storm and snow
  - a rich winter and lamp-lit nights
  - system font stacks, with no font downloads: a rounded humanist sans for checkpoints, nameplates, the jump button, the HUD, the dock and map controls (ui-rounded / SF Pro Rounded, Candara, Segoe UI), and a system serif elsewhere
- **Behaviour differences proposed separately:**
  - snow cover follows the configured conditions (winter, 4 °C or below, no rain)
  - one undiscovered chest per open region
  - two chest buttons moved
  - lesson plaques are placed by a runtime collision-scored solver (side and offset per plaque; plinths and coordinates unchanged), replacing the fixed per-lesson table
  - weather presentation changed (tint, atmosphere, particle counts, night lamp pools)
- **Integrity:** presentation only. Lessons, XP, completion, unlock order, dragon milestones and evolution, bridge progression, avatar customisation, audio, route geometry, checkpoint coordinates and navigation are unchanged. Verification and evidence are in section 15 of the variant's `ART_BIBLE.md` and in `design/reviews/opus/`.

### D-032: Roleplay scenes own their soundscape (Design Lab)

- **Status:** **Proposed** (2026-12-09). The project owner requested this behaviour for the Opus roleplay prototype. The sounds themselves are procedural placeholders and are not approved.
- **Decision:** an interior roleplay scene replaces the outdoor soundscape instead of layering on top of it.
  - **Entering:** map music, ambience and any map one-shots still ringing fade to silence (about 0.45 s) and stop. Only then does the interior ambience fade in (about 0.6 s).
  - **Leaving:** reverses this and restores the outdoor scape for the current weather, season and time of day.
  - **Scoping:** map one-shots are refused inside a scene, and scene cues outside it.
  - **Settings:** mute and channel volumes are never changed by a switch.
  - **Voice:** stays reserved for human recordings (D-012) and ducks ambience and music.
- **Integrity:** presentation only. Roleplay evaluation, progression, XP and map state are unchanged.
- **Production boundary:** production derives `ambientProfile` from the weather (`src/world/environment.ts`) and loops one asset per channel. It has no interior environment. If approved, add an interior environment and scene-scoped cue groups to the typed engine rather than porting the procedural prototype. Behaviour, cue map and measurements: §16 of `design/mockups/concept-a-book-dragon-opus/ART_BIBLE.md`.

### D-033: Premium illustrated game UI for the Opus variant (Design Lab)

- **Status:** **Proposed** (2026-12-09). The project owner requested this direction for the Opus prototype. It is not visually approved. It supersedes, for review only, the cloud-glass nameplates and stepping stones approved on 8 Dec 2026 and the Phase 4.4 glass HUD/dock. The previous version is kept in `D:\Development\POD-backups\20261209-195312-opus-pre-phase6\`.
- **Decision (proposed):**
  - **Materials:** tactile game UI in the confirmed palette, with leaf/honey/stone/coral/wood as supporting roles. Every control has an outline and a darker lower edge, and presses down onto it.
  - **Icons:** one original illustrated SVG library (`game-ui.js`). No asset from the supplied reference kit is used.
  - **Typography:** a heavy system display stack (SF Pro Rounded / Segoe UI Black and Bold / Roboto) as a **temporary fallback**. A licensed rounded display face remains open. No font service is called.
  - **HUD gear:** the sound button moves into the HUD as a settings gear. It is the single entry point to the existing sound settings, with no new destination.
  - **Bridge chip:** the HUD bridge chip shows the existing `built / 12` plank count instead of the streak number.
  - **Chests:** a short anticipation beat precedes the existing discovery flow (skipped in Calm and reduced motion). A collected chest shows a token with a check.
- **Integrity:** presentation only. Lessons, XP and reward values, bridge progression, unlock order, checkpoint positions and the placement solver are unchanged, and so are chest positions, discovery and rewards, travel, weather, map sounds and the Mama Manu roleplay and its audio isolation.
- **Production boundary:** if approved, rebuild as typed React components and design tokens (`DESIGN_SYSTEM.md`). Do not port the DOM/JS prototype. Details: §17 of `design/mockups/concept-a-book-dragon-opus/ART_BIBLE.md`; evidence in `design/reviews/opus/phase-6-game-ui/`.
- **Phase 6.1 correction (2026-12-09, still Proposed):** the owner rejected Phase 6 as too close to the previous UI. Phase 6.1 proposes:
  - **Typography:** Baloo 2 (SIL OFL 1.1), bundled at `fonts/Baloo2-Variable.ttf` with its licence. It was fetched once from the official google/fonts repository, with no runtime font service, and its full HU/RO coverage is verified. It replaces the system fallback. Selecting Baloo 2 for the Opus prototype is proposed; the project-wide typography decision stays open.
  - **Materials:** soft illustrated surfaces (flat base, a flat lower shade, a lower edge, a soft shadow) replace outlined, glossy ones. Thin gold and outline rings are removed throughout, including the map frame.
  - **Checkpoints and nameplates:** illustrated platforms (a grassy green disc, a scalloped honey cookie, a cracked rock) and organic cream plaques with medal, star or disc badges.
  - **HUD:** illustrated meters (a bridge icon with a wood-plank fill; a star with a honey fill for today's goal progress, beside the existing total XP).
  - **Dock:** a teal game control panel with sockets.
  - **Other art:** a fully redrawn chest, larger and more colourful nav icons, and illustrated region medals, bridge card and reward bridge.
  - **Integrity:** values, flows, the solver, chest anchors and the roleplay are unchanged.
  - **Details:** §18 of the variant's `ART_BIBLE.md`. Evidence is in `design/reviews/opus/phase-6.1-game-ui/`, and the backup in `D:\Development\POD-backups\20261209-230919-opus-pre-phase6.1\`.
- **Chest and badge polish (2026-12-10, still Proposed):** chests are now small, muted, hidden finds (30 px art in an unchanged 44 px tap area). They are moved to quiet spots beside their landmarks, and plaques avoid their tap areas. Lesson-number badges are aligned from one coordinate source. Details: §18.1 of the variant's `ART_BIBLE.md`.
- **Animation setting (2026-12-10, Proposed):** the gear sheet offers Automatic, Rich and Calm, saved per device. Automatic stays the default, so a device reduced-motion request is still honoured until the learner explicitly picks Rich. Details: §18.2 of the variant's `ART_BIBLE.md`.

### D-034: Modular architecture for the Opus prototype, Phase 7 (Design Lab)

- **Status:** **Accepted** (2026-12-12). Merged into `main` with the Phase 7.1 promotion that the project owner approved (D-035), which contains this branch. Proposed the same day as an engineering change on the local branch `refactor/phase-7-modular-architecture` (Git worktree `D:\Development\POD-phase7-refactor`). Not deployed.
- **Decision:**
  - **Modules without a build step:** the prototype stays plain HTML, CSS and classic scripts that open from `file://`. Code is split into small modules registered on one namespace, `window.PODBOOK` (`define` and `require`; a wrong load order fails loudly). No bundler, framework or new dependency.
  - **Verbatim moves:** every move is made by a script in the variant's `tools/phase7/`. Each step is compared with a read-only reference copy (markup, geometry and pixels of 49 scenarios) and run through the browser suites before a local commit.
  - **Frozen shared runtime:** `design/mockups/shared/` is not changed, because the other variants use it.
  - **Roleplay layers:** the conversation engine is split into its layers behind an unchanged `window.PODRP`, scenario format and storage key. Mama Manu is the reference scenario for new conversations.
  - **Contracts:** `contracts/*.d.ts` type the public browser objects and the five stored values. Types only: no runtime code, network calls, authentication or personal data.
  - **Left whole (recorded debt):** `audio.js` (one closure) and one cycle of mutual dependencies in `book.js` (map art and weather scene, trees, reactions, camera, render, actions). Splitting either would be a rewrite, not a move.
- **Integrity:** no visual, behavioural, sound or content change. Storage keys and value formats are unchanged. Evidence per batch is in the variant's `docs/REFACTOR_REPORT.md` and `docs/REFACTOR_CHECKLIST.md`.
- **Production boundary:** none. Production keeps rebuilding the approved direction as typed React components (D-030). The variant's `docs/BACKEND_INTEGRATION.md` maps the prototype's stored data to the production `ProgressStore` and lists the open decisions.

### D-035: One clean project, with the prototype in `prototype/` (Phase 7.1)

- **Status:** **Accepted** (2026-12-12). The project owner approved the promotion plan in §18 of `docs/PROJECT_CONSOLIDATION_REPORT.md`: `main` in `D:\Development\POD` was fast-forwarded to the candidate commit `3bd1d47`, built on the branch `refactor/phase-7.1-project-consolidation` (Git worktree `D:\Development\POD-clean`), which continues the Phase 7 branch (D-034). No history was rewritten. Not deployed.
- **Decision:**
  - **The prototype at the root:** the Opus variant moves from `design/mockups/concept-a-book-dragon-opus/` to `prototype/`, together with everything its page loads: the shared Design Lab core (`design/mockups/shared/` → `prototype/shared/`, unchanged and still frozen), the logo files (`design/assets/brand/` → `prototype/assets/brand/`), the font (`prototype/assets/fonts/`), the six engine scripts (`prototype/engines/`) and the five world stylesheets (`prototype/styles/`). `prototype/` holds what the page loads, its type contracts and a README; the shared core keeps its weather notes and plush build tool.
  - **Developer files beside the application's:** the prototype's guides → `docs/prototype/` (the Phase 7 records → `docs/prototype/history/`), its tests → `tests/prototype/`, its tools → `tools/prototype/`. Commands: `pnpm.cmd run dev:prototype`, `test:prototype`, `test:prototype:unit` and `export:prototype`. The root `README.md` is the single entry point for both implementations.
  - **Archived, not deleted:** the other Design Lab variants and their hub, the design reviews, the one-off Phase 7 extraction scripts, the Phase 5 prompt and the earlier prototype export are kept as verified copies in `D:\Development\POD-archive\`. At the promotion, the original folder's untracked `design/` and the Phase 5 prompt were moved (not deleted) to `D:\Development\POD-archive\retired-working-files\`. `/reference` stays private and out of Git.
  - **Deliberately unchanged:** storage keys (including the ones still named "design-lab") and value formats, dialogue, accepted answers, art, motion durations and CSS values. Only two runtime files change, and only in paths: `index.html` (script, stylesheet and favicon paths, and `<html data-brand="assets/brand/">`, the shared core's own setting for the logo folder) and `styles/game-ui.css` (the font's `url()` and a comment). Comments in the other runtime files keep their Design Lab paths, so those files stay byte-identical.
  - **Known limitations, documented:** the Design Lab panel's three comparison links still point to `../concept-a-evolution/`, which is archived (a missing page, as before in exports); the plush build page in `prototype/shared/plush/` only runs in the archived Design Lab layout; browser storage belongs to the page's address, so settings saved while the prototype opened from its `design/mockups/…` address do not carry over to `prototype/…` (keys and formats are unchanged).
- **Integrity:** every runtime file except those two is byte-identical to the Phase 7 baseline export. The unit tests, the browser suites and the 49-scenario A/B check (markup, geometry and pixels against a read-only copy of the baseline; the candidate's logo folder is read as the reference's, and every logo must load) decide each batch. Evidence and the old → new path map: `docs/PROJECT_CONSOLIDATION_REPORT.md`.
- **Production boundary:** none. The Next.js application's code is unchanged; its ESLint and TypeScript ignore lists follow the prototype, and `package.json` gains the four prototype scripts. Paths named in earlier decisions (`design/mockups/…`, `design/assets/brand/…`, `design/reviews/…`) are the locations before Phase 7.1; the report's path map gives their new places.

### D-036: A private GitHub repository for the code (Phase 7.2)

- **Status:** **Accepted** (2026-12-12) by the project owner.
- **Decision:** the code is hosted in the private GitHub repository `borsosdenisz-dotcom/POD` (`https://github.com/borsosdenisz-dotcom/POD`), the only remote (`origin`). Only `main` is pushed. The local refactor branches, the tag `phase-7-baseline`, stashes, worktrees, `/reference`, internal prompts, the archive and the backups stay local. The owner invites collaborators; the contributor workflow is in `README.md`.
- **Checked before the first push:** a security audit of all 38 commits then reachable from `main` found no secrets or credentials, personal data, confidential reference material, internal prompts, generated files or dependencies. Commits use the owner's GitHub noreply address. The logo files' provenance record is still pending.
- **Not decided here:** CI (GitHub Actions), branch protection, GitHub MCP access and deployment. Application hosting remains D-007 (Open).

### D-037: Angular, Express and PostgreSQL replace Next.js (restructure)

- **Status:** **Accepted** (2026-12-17) by the project owner. Implemented on the local branch `restructure`; the owner confirmed parity and the cleanup was done on 2026-12-19. Not pushed, not deployed. Supersedes D-002 and ADR-0001; see `docs/adr/0003-angular-express-postgresql.md`.
- **Decision:**
  - **Stack:** an Angular 22 frontend (`Frontend/`: strict TypeScript, standalone components, signals, plain CSS with design tokens, no SSR) and an Express 5 API (`Backend/`: strict TypeScript, ES modules, `pg` with parameterized SQL, zod, no ORM) on PostgreSQL 18. Node.js 26.14.0 LTS. npm, with two independent projects (no workspace).
  - **A migration, not a redesign:** behaviour, design and data stay the same; nothing is added, dropped or improved without the owner's approval. The reset button keeps working without a confirmation dialog, and there is no dark mode (`DESIGN_SYSTEM.md`).
  - **Saving stays local:** learning progress stays in the browser (`pod.progress.v1`, schema version 3, and the prototype's five keys, unchanged). PostgreSQL holds the versioned content. Full accounts are planned for later; authentication, roles and server-side progress are not built until they are approved, and D-009 stays open.
  - **The prototype is ported:** the Opus prototype (`prototype/`) is rebuilt in Angular with the same look, sound and behaviour, proven against a read-only reference export. The owner's approval of the port covers rewriting the frozen shared core (`prototype/shared/`) in Angular; the original files stay unchanged until cleanup. Unavoidable: the Angular version opens through a web server, not from `file://`.
  - **Unused logic is deleted:** only the logic the pages use is ported. `src/` modules that no page uses (conversation, statistics, outfits, world navigation, travel, cinematics, environment, weather, the audio engine) are not ported; the prototype's own versions provide what is visible and audible.
  - **Cleanup last:** the Next.js application, `src/`, `prototype/`, `tests/prototype/` and `tools/prototype/` stay unchanged and runnable until the owner confirms parity. Then they are removed (the prototype and its tests, tools and docs are first copied to an archive outside the repository), and the Next.js-specific documentation is rewritten.
  - **Local database:** PostgreSQL runs in Docker (`Backend/docker-compose.yml`) on host port 5433, because a native PostgreSQL already uses 5432 on the development computer.
  - **Port technique (Phase 5b):** the map keeps the prototype's stylesheets unchanged as one lazily linked global bundle instead of per-component styles, and its components reproduce the prototype's markup exactly (unwrapped hosts, generated art inserted as-is), so the same CSS applies and the result can be compared node by node and pixel by pixel. Bridge planks count the keystone when any level test is done (the prototype named lesson `p1`; identical for this content). Weather and time depend on the clock and the time zone, so the map parity checks fix both (2026-04-15 10:30 by default, Europe/Bucharest). The scene follows the prototype's slice plan, except that the living world's rules and drawings came forward into slice 2: the picture cannot be drawn without them. Slice 3 adds what reacts to the learner. The Design Lab's comparison row goes with its three links (its text only introduces them). From slice 4a, layout-dependent markup (the nameplates) is compared per engine against the reference captured in that engine, with the map's animations paused in both apps during the comparison; every redraw recomputes the map picture, as the prototype's re-render did. The parity tools lived in `Frontend/tools/parity` (owner direction, 2026-12-18) and were removed at cleanup; the map's parity scenarios stay as reference snapshots (`Frontend/e2e/map/map-snapshots.spec.ts`). Approved difference (2026-12-18): Podi's spring and autumn lines get HU/RO wording where the prototype showed the key itself. The treasures' content stays in the frontend for now (owner, 2026-12-18), unlike the map lessons, which are in the database. The avatar studio (slice 8) keeps the prototype's behaviour as it is: the learner's name, look, age group and job last for the visit only (the prototype never stored them), and a typed name reaches the page at its next drawing. The sound (slice 9) is ported with the same rules and keys: sound starts only when the learner turns it on, and a returning learner's first click resumes it; that first click, when it lands on the gear's icon, does not also open the settings, as in the prototype. Map scenarios that need Web Audio run in Chromium only, because Playwright's WebKit on Windows has none. Talk with Podi's dialogs and the roleplay's scenario stay in the frontend, next to the code that plays them (owner, 2026-12-18); like the prototype, neither changes the map's progress (the roleplay keeps its own completions under its own key, as before). The roleplay is ported as the imperative island it was: its engine and its interface (a DOM layer the engine updates frame by frame) are framework-free TypeScript modules hosted in one persistent root by a thin overlay component, not Angular templates.
- **Changes to earlier decisions:** D-002 and ADR-0001 are superseded. D-005 and ADR-0002 stay in force for progress (browser, synthetic, resettable); the deferral of PostgreSQL ends for content only. The React and Tailwind rules in `AGENTS.md` and `CLAUDE.md` were rewritten at cleanup (2026-12-19).
- **Cleanup (2026-12-19):** after the owner confirmed parity, the Next.js application, the prototype with its tests, tools and docs, and the parity tools were removed (commit `627611a`) and archived outside the repository (`POD-archive/2026-12-19-restructure-cleanup/`). Earlier decisions keep their wording; their `prototype/`, `src/` and `pnpm` paths now refer to that archive and git history.

### D-038: The learning path in the Angular application (Phase 8 port)

- **Status:** **Proposed** (2026-12-19). Ported at the project owner's request from the Design Lab prototype (the legacy project, commit `b59cf7c`) on the local branch `feature/phase-8-angular-port` from `9c4591f`. Not merged, pushed or deployed. The prototype's own record of this feature was numbered D-037 in the legacy project, where this log already has a D-037 (the Angular restructure); it is recorded here under the next free number and no existing decision was renumbered.
- **Accepted by the owner (2026-12-16, on the prototype) and carried over unchanged:**
  - the stones' design on all eight chapters: placement on the original road at equal steps, the size per screen width, 1–5 numbering, engraved checks;
  - difficulty colours, configured apart from state (levels 1–5 `#FFC83D`, `#F4B34D`, `#EF9859`, `#E77B62`, `#D96363`): the current lesson in full colour with the glow, a locked one muted toward grey with a lock, a finished one in its colour with a check. State is never told by colour alone;
  - mint (`#75BCA3`) for all five stones of a finished chapter, with a short stone-by-stone wave the first time only (none on a later drawing, in Calm mode or with reduced motion);
  - wording: a chapter is "Fejezet" / "Capitol", its lessons "Lecke" / "Lecție", numbered 1–5. Internal ids are unchanged.
- **Still proposed (built, not approved):**
  - the structure and rules below;
  - the stretched map (400 × 1,770 units instead of 400 × 1,400) and the world polish (scenery clusters, the hamlets between checkpoints, the added animals);
  - the chapter teaching page with its two tabs, its Start gate, the teaching-content schema and the media handling. They were in the prototype at `b59cf7c` without a decision record;
  - the learning path as the map's default, with `?path=classic` for the map before it.
- **Decision (proposed):**
  - **A port, not a redesign.** The prototype is the reference for look and behaviour. The map's `path-*` reference snapshots were captured from the prototype itself and the port matches them in Chromium and WebKit.
  - **Structure:** 8 chapters × 5 lessons = 40 stable lesson ids (`l1.1` … `l8.5`), walked in one line. The level test `p1` and the bridge stay between chapters 6 and 7.
  - **Rules:** strictly sequential, enforced in the domain engine (`core/domain/map/lesson-progress.ts`), which every action goes through: a locked lesson can neither start nor be recorded, whatever a button shows. A chapter's lessons open after the Start on its teaching page; no video has to be watched, and starting awards nothing.
  - **Rewards, existing behaviour kept:** lesson 5 is the chapter's existing lesson, so the existing milestone (+30 XP, a plank, Podi's growth when due, the walk on) runs exactly once per chapter. A replay stays +5 XP. Lessons 1–4 award nothing.
  - **Content:** lessons 1–4 of every chapter and all eight teaching pages are pending placeholders. No curriculum, translation, video or recording was written or generated. Approved content must carry its source (owner, reviewer, licence, approval date) to be shown.
  - **Data:** lesson records stay in memory, versioned (`{ v: 2, done, legacy, intro }`), like the map's lesson progress. No storage key was added or changed. No backend, database or API change.
  - **Where it is:** `docs/LEARNING_PATH.md`.
- **Differences from the prototype (deliberate):**
  - the prototype's unused meadow-band mechanism (rejected on 2026-12-15) was not ported;
  - a pronunciation recording stops when another starts, when the video plays, when the tab changes and when the page closes (the prototype let recordings overlap and outlive the page). This needed one added method in the audio engine (`stopVoice`);
  - the jump button and the focus after the bridge cinematic go to the current lesson's stone in every chapter. In the prototype they went to the chapter's checkpoint in chapters 2–6 and 8, against its own description;
  - a WebM source, when given, is validated like the MP4.
- **Kept from the prototype as a proposed integration point:** approved content can be handed to the page as a content pack (`window.POD_CONTENT_PACK`), now read through one injection token (`CHAPTER_PACK`) that an API call can replace.
- **Open for the owner:**
  1. the stretched map and the world polish;
  2. the chapter teaching page and its gate;
  3. a reward for lessons 1–4 (none as now; a small first-time reward; or a chapter medal);
  4. the curriculum of the 32 pending lessons and the teaching content of the eight chapters, and whether lesson 5 stays the existing lesson;
  5. a player for a lesson's own questions;
  6. storing lesson progress (the prototype proposed the key `pod.design-lab.book-dragon.lesson-path.v1`);
  7. a native-speaker review of the new Hungarian and Romanian text, including the Romanian tab label "Materia" (the port request names it "Material de studiu");
  8. whether every started chapter gets the open plaque (today chapters 1 and 7 only, as in the prototype).
- **Verified (2026-12-19):** `npm run check` in `Frontend/` passes (lint, typecheck, 1,507 unit tests in 58 files, production build). Browser tests, Chromium 390 px: 266 of 266 pass (169 classic references with `path=classic`, 52 learning-path references captured from the prototype, 35 flow tests, 10 tests of the other pages). WebKit 375 px: 261 pass and 5 are skipped (four need Web Audio, which Playwright's WebKit on Windows lacks; one is the development page's existing Tab-focus skip). Screenshots of 25 map states at 320 to 1,366 px (day, night, rain, snow, Hungarian, Romanian), animations stilled, differ from the prototype's in at most 0.02 % of pixels. Details and commands: `PROGRESS.md`. Not verified: real devices, a screen reader, real media files (none exist).
- **Integrity:** the classic map (`?path=classic`) matches all of its original reference snapshots, unchanged, in both engines. XP, planks, Podi's growth, the bridge, the treasures, the roleplay, weather and sound are unchanged.

### D-039: Accounts, sign-in and progress saved per account

- **Status:** **Accepted** (2026-12-20) by the project owner. Implemented on the local branch `auth` and merged into the local `main` on 2026-12-21, together with the learning path (D-038). Not pushed, not deployed.
- **Number:** recorded as D-038 on the branch `auth`. `main` had meanwhile recorded the learning path under D-038, so at the merge this decision took the next free number and no decision on `main` was renumbered. The commit `6f6d31c` and the first line of migrations 005 and 006 still say D-038: an applied migration is checksummed and must not change.
- **Decision:**
  - **Accounts:** a learner registers with a first name and a last name (stored separately), an email address, a password typed twice and an optional phone number, and must be signed in to use the app. A new password needs at least 8 characters, at least one uppercase letter and at least one special character (anything that is not a letter, a digit or a space); the app and the API both check it. No birthday and no sex are collected. Resetting a forgotten password is announced on the sign-in page as coming soon and is not built. There is one kind of user: no roles.
  - **Passwords and sessions:** passwords are stored only as salted scrypt hashes (Node's own `crypto`, no dependency). A session is an opaque random token in an HTTP-only, `SameSite=Strict` cookie scoped to `/api` (and `Secure` in production); the database holds only the token's SHA-256. Sessions last 30 days and are renewed on use. Requests that change something must come from the app's own origin. Registration and sign-in share a strict rate limit (`AUTH_RATE_LIMIT`, 20 per 15 minutes per client by default). Nothing about the account or the session is kept in browser storage.
  - **Progress follows the account:** the learning map (lessons, XP, goal, streak, bridge week, medal, the form of Podi seen, treasures, owned items, the character, name, age group, job, outfit), the development lesson (`pod.progress.v1`) and the roleplay completions are saved per account in `user_progress`, one JSON document per area, and loaded on any device after sign-in. The two browser keys keep their names and formats and become the device's working copy: filled from the account after sign-in, sent after each write, cleared at sign-out. Device settings (sound, motion, detail) stay on the device. A new account starts from nothing: no lesson done, no XP, no streak, Podi still an egg, and none of the progress the device held before. The map's former starting state (three lessons done, 340 XP) is now only the Design Lab's "today" preview, and the saved state of the tests' synthetic learner. A Design Lab progress preview is shown but never saved.
  - **Leaving:** the map's Profile tab ends with an account section: Log out and Delete account, each behind a dialog. Deleting asks for a sentence to be typed first (in the page's language) and removes the account, its sessions and its progress for good.
  - **After sign-in:** the page that was asked for, else the learning map (`/map`).
  - **Languages of the sign-in pages:** the sign-in and registration pages are in English, Romanian and Hungarian, chosen from a menu that shows each language's own name and its flag (drawn as vector art: flag emoji do not render on Windows). English is the default; the choice is remembered on the device and stored as the account's language. This is an exception to the RO/HU rule of `AGENTS.md`, for these two pages only: the learning pages and the map's account section stay Hungarian and Romanian, so an English account opens the map in the map's own default language.
- **Limits accepted for now:** the server stores the progress the app reports and does not re-check answers (server authority, SEC-001, is still to come before a pilot); with two devices open at once the last save wins; email addresses are not verified; registration tells when an email already has an account.
- **Still open:** D-009 (audience, account age, guardian consent). No age gate was added and no age is collected. Legal counsel and the DPO have not reviewed the collection of names, email addresses and phone numbers: until they have, only synthetic or the team's own accounts may be created.
- **Changes to earlier decisions:** this ends the deferral of authentication and server-side progress in D-037, D-005 and ADR-0002 (the browser is no longer the only place progress is kept). The identity-provider preference in `docs/SECURITY_PRIVACY.md` stays a recommendation for a pilot; the owner chose email and password for now.
- **Existing accounts (migration 006):** an account created with one name gets it split: the last word becomes the last name, the rest the first name (a one-word name is used for both). Passwords set before the rules stay valid: the rules apply to new passwords.
- **With the learning path (D-038):** the learning path's own record (which of a chapter's lessons 1–4 are done, which chapters were started on their teaching page) is not part of the saved document: it stays in memory, as D-038 decided, and storing it is D-038's open point 6. The chapters' lessons, XP and the rest are saved as above. So after a reload a finished chapter shows all five lessons done, and the chapter under way waits for its Start again with its lessons 1–4 not done.
- **Approved change to the map's references:** the Profile tab's snapshots gained the account section (`e2e/map/golden*/`), and nothing else changed in them.

### D-040: Practice hub with nine mini games; practice gives no XP (Phase 9)

- **Status:** **Accepted** (2026-12-21) by the project owner for the architecture and the limits below. Implemented on the local branch `feature/phase-9-practice-minigames`; not committed, not pushed, not deployed. The games' content, wording and artwork are drafts and are **not approved**.
- **Decision:**
  - **Where:** Practice lives in the map feature, behind the existing second navigation tab. The hub of nine game cards replaces the two placeholder panels of that tab (the review set that only showed a concept note, and "endless practice, soon"). The Talk with Podi card stays below the hub, unchanged.
  - **The games:** the team's nine mini games (`pisica`, `fire`, `traseu`, `piata`, `silabe`, `culori`, `radio`, `mesaj`, `scris`) are rebuilt as Angular components on typed data. Nothing of the supplied prototype's engine, markup or editor is in the application, and no iframe.
  - **Shell:** a game opens full screen over the map, inside the existing application shell. The open game is in the address (`practice=<id>`), so the browser's Back button returns to the hub; focus returns to the game's card; the map's state is untouched. A game is never entered by its address.
  - **Sessions:** sets of ten rounds, a neutral summary, continue or leave at any time. A session is kept in memory only: nothing is stored in the browser or sent to the API.
  - **Difficulty:** levels 1 to 5, automatic, moved only by results (four of the last five rounds without a mistake: up; one or none: down).
  - **No XP:** practice gives no XP, streak, bridge plank, reward or map progress, and saves nothing. The practice code cannot reach the map's state (lint rule), and tests prove it on the running page.
  - **Languages:** what is practised follows the world ("Română de la 0": Romanian for Hungarian speakers), never the interface language.
  - **Voice:** no speech synthesis (D-012). Radio Podi says that it has no recordings and offers its word list as text; a port is ready for approved recordings.
  - **Typed answers** follow D-028 (diacritics count). The supplied prototype and the map's own lessons are more lenient; neither was changed. `docs/PRACTICE.md` lists the differences.
  - **Reference snapshots:** only the references that show the Practice tab were re-recorded (`tab-practice`, `tab-practice-ro`, `talk-escape`, `talk-lang-inside`, both engines); `act-concept` was removed with the button it pressed.
- **Limits accepted for now:** the 80 supplied rounds are few (one or two per game and level), so further rounds are recombined from the team's own word tables; Radio Podi is a reading exercise until recordings exist; the artwork is placeholder vector art.
- **Still open:** review and approval of the rounds and word tables by the teaching team (CNT-002); native-speaker review of the Hungarian and Romanian interface text; art approval; recordings; whether the map's lessons should also follow D-028; an API for practice content (the app is ready for it, `docs/PRACTICE.md`).

### D-041: The map without its Design Lab controls; the bridge is the one progress panel

- **Status:** **Accepted** (2026-12-22) by the project owner. Implemented on the local branch `feature/phase-9-practice-minigames`; not committed, not pushed, not deployed.
- **Decision:**
  - **Removed from what learners see:** the Design Lab card (time of day, weather, season, festive days, city and live weather, detail, progress and Podi previews, evolution and cinematic replays, its sound row), the map's time-of-day button and its weather pill ("simulated"), and the "design experiment · synthetic data" notes.
  - **One progress panel:** the bridge card ("A híd épül" / "Podul se construiește") stays as it was: plank count, streak badge, picture, animations and completion message, fed by real progress. Removed: the level card (its heading stays for screen readers), today's goal and plank minis, the daily goal card, the journey card ("Az utad") and the Surprises count. The header keeps its XP meter; its plank meter (the bridge card's number again) is removed, so the header fits a 320 px window.
  - **Unchanged:** progress, XP, streaks, rewards, treasures, Podi's growth and evolution, the learning path, saved data and the account's progress. Season, weather and time of day stay automatic. Calm mode stays in Profile. Practice and its nine games are unchanged.
  - **Internal tool:** the Design Lab and the map's time and weather controls are kept for the reference scenarios. They are shown only with `?lab` in a development build (the dev server, the browser tests), never in a production build. The other address parameters (`time`, `wx`, `season`, `stage`, `done`, `calm`, …) are unchanged.
  - **References:** the map's references were re-recorded where only these removals changed them (reviewed: each changed reference lost the removed panels and nothing else); the 31 scenarios that press a Design Lab control open the map with `?lab`.
- **Still open:** whether learners should see a level, a daily goal or the journey elsewhere later (a product decision); deleting the Design Lab's code once the references no longer need it.

### D-042: Picture-book Practice games; the interface in Hungarian, Romanian and English

- **Status:** **Accepted** (2026-12-22) by the project owner as a request. Implemented on the local branch `feature/phase-9-practice-minigames`; not committed, not pushed, not deployed. Frontend only.
- **Decision, Practice:**
  - The hub, the shared game layer and the nine games are redrawn in the Living Picture-Book direction: each game has its own illustrated place and accent colour over one shared set of parts (progress stones, Podi's instruction bubble, feedback line, summary). All drawings are original inline vector art in the POD palette; no external or licensed asset, no new dependency.
  - Podi is in every game through one shared component (`practice/podi`), drawn by the canonical renderer (`art/dragon.ts`): idle, thinking, a cheer for a right answer, a gentle nod for a wrong one, a celebration at the end. Podi walks the map in Follow Podi and hosts Radio Podi. Podi never points at an answer.
  - Rules, content and correctness are unchanged: nine games open at once, automatic difficulty 1–5, ten-round sessions with reviews, in-memory state, all 80 draft rounds, D-028 answer checking. Practice still gives no XP, planks, streak, treasure, evolution or map progress.
  - Radio Podi stays honest: no recording exists, so it says so and offers the words as text; no synthetic speech, no playback animation, no waveform.
  - Calm mode and the device's reduced-motion request stop every animation of the layer.
- **Decision, languages:**
  - The interface languages are Hungarian, Romanian and English (`core/domain/locale.ts`: `LOCALES`). Every interface table is typed `Record<Locale, …>`, so a missing language is a compile error; `interface-languages.spec.ts` and `practice.i18n.spec.ts` check that no text is empty, placeholders match, and none is left in another language.
  - **English is an interface language only.** Authored content (lesson and chapter titles, treasures, role-play and Talk scenes with their explanations, the rounds of the games, the API's lesson text) exists in Hungarian and Romanian and is typed `Record<ContentLocale, …>`. In the Romanian world the target language stays Romanian and the familiar language Hungarian: an English interface shows the Hungarian of authored content (`contentLocale()`). Nothing authored was translated.
  - **Choice and persistence:** the switch offers HU / RO / EN in the header, the world selection and Talk, and Magyar / Română / English in Profile. The choice applies at once, sets `<html lang>`, and is saved on the device under `pod.locale.v1`, the key the sign-in pages already used (`core/services/interface-locale.service.ts`). The map opens in: `?lang=` from the address, else the saved choice, else the language the account was registered in, else Hungarian.
  - The 404 page is in the saved language (English without one, as before). `/en` is now the engineering page in English; it used to be a 404. That page's header wraps, because three language links and its title do not fit one line at 375 px.
- **Backend limitation (reported, not changed):** the API stores an account language (`en`, `hu` or `ro`) at registration and returns it with the session, but has no endpoint to change it afterwards. A language chosen later is therefore remembered per device, not per account. Changing that needs an API change and Norbi's approval.
- **Intended changes to existing tests:** `/en` is no longer an unknown address (`app.routes.spec.ts`, `e2e/shell.spec.ts` now use `/de`); an account registered in English opens the map in English, on the device it registered on and on another one, so its sign-out and delete dialogs are checked in the language of the visit (`e2e/auth.spec.ts`: the first lesson is played with `?lang=hu`, and the sign-in page after signing out is then Hungarian; the delete dialog is English); the store accepts `en`; the header switch has three buttons. No assertion was removed.
- **Still open:** review of the English wording by an editor (it is a draft, like the Hungarian and Romanian Practice text); whether scenario and lesson titles should get English wording (a content decision); an account-level language setting (needs the API); final artwork approval.

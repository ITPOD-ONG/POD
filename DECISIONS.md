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
- Weather: use a `WeatherProvider` abstraction with deterministic simulation first. Future real-world weather is explicit opt-in, city-level rather than GPS by default, privacy/licensing reviewed, cached, failure-tolerant, and always falls back to simulation. (Since 2026-12-22 the map shows the real weather by default: see D-044, which replaces this sentence's "simulation first" and "explicit opt-in"; the privacy and licensing reviews are still open.)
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

### D-040: All progress follows the account, on every device

- **Status:** **Accepted in principle** (2026-12-22). The project owner asked that every account keep its own progress (profile changes, exercise completion, map progress, XP and the rest) and find it again on any device. The points under "Decision" are how the branch `auth` does that; the owner has not reviewed them one by one. Merged into the local `main` on 2026-12-22 at the owner's request; not pushed, not deployed.
- **Context:** D-039 saved the map, the development lesson and the roleplay per account. An audit of what a learner can earn or change found six things that did not reliably follow the account:
  1. the learning path's record (a chapter started, its lessons 1–4 done) lived in memory only (D-038, open point 6): a reload or another device lost it;
  2. a completed lesson and a found treasure were saved only once their reward screen or sheet was closed: a learner who left the app on that screen lost them;
  3. a change waited 0.4 s before it was sent, and a page that was hidden or closed in that time might never send it;
  4. a save that failed (no network, a busy server) was not sent again until the learner changed something else;
  5. the last save won: a phone left open on the map with yesterday's progress replaced what a laptop had saved since, as soon as anything changed on the phone;
  6. the language chosen on the map (Hungarian or Romanian) was kept nowhere: every visit opened in Hungarian.
- **Decision:**
  - **The learning path is saved with the account,** inside the map's document (`path`, the engine's own record `{ v: 2, done, legacy, intro }`); no browser key was added. Read back, the engine makes it true for the lessons' states (`PATH.migrate`), so a forged or outdated record cannot open a locked lesson. This decides D-038's open point 6. A path preview in the address (`?steps=`, `?chapter=start`) is shown and, like every preview, never saved.
  - **Earned means saved:** a lesson is saved when it is completed and a treasure when it is found, not when their screen is closed.
  - **Nothing waits on a page that is going away:** when the page is hidden or left, what waits is sent at once.
  - **A failed save is sent again** by itself (after 2, 5, 15, 30, then every 60 seconds) while the page is open; a refusal that would not change (the session ended, an unknown format) is not repeated.
  - **The account is the truth; a device that is behind gives way.** Every saved document counts its saves (`user_progress.revision`, migration 007). `GET /progress/:scope` returns the revision, `PUT` says which revision the device's copy was read at (`baseRevision`), and the API answers 409 when the account has moved on. The device then reads the account again and continues from it, with a short message; what it did on top of the older progress since it last read the account is dropped (no merge). When a page is shown again it asks the account whether another device saved (at most once in 15 seconds), so in the usual case the learner sees the newer progress before doing anything. The same holds for the development lesson and the roleplay.
  - **The map's language is the learner's choice** and is saved in the map's document (`lang`) once they switch; a language in the address still decides that visit. Until they switch, the map opens in its own default, as D-039 says.
  - **Unchanged:** the device's settings (sound, motion, detail, weather, time of day) stay on the device (D-039); the document formats keep their versions (the two new parts of the map's document are optional, so documents saved before are read as they are); a Design Lab preview is never saved.
- **Limits accepted for now:**
  - no merging: of two devices that both changed something from the same progress, the one that saves second loses its change (one lesson or one profile change at most, since each device reads the account whenever its page is shown again);
  - the map keeps no copy in the browser, so a lesson finished with no network is saved only if the network returns while the page is still open;
  - a change other than a lesson, made less than 0.4 s before the tab is closed outright, can still be lost (the request is sent as the page is hidden, but a browser may cancel it on closing);
  - a `PUT` without `baseRevision` still replaces the document whatever it is; the app always sends one;
  - the server still stores what the app reports and does not re-check answers (SEC-001), as in D-039.
- **Changes to earlier decisions:** D-038's "lesson records stay in memory" and open point 6; D-039's limit "with two devices open at once the last save wins" and its paragraph "With the learning path". Nothing else in D-038 or D-039 changes.
- **Map references:** no reference snapshot changed.

### D-041: Settings follow the account, and playing goes on with no network

- **Status:** **Accepted in principle** (2026-12-22). The project owner asked that settings be saved with the account too, and that learners can play with no network: the progress is kept on the device, saved in the database once the network is reached, and the device's copy then deleted to free its space. The points under "Decision" are how the branch `auth` does that; the owner has not reviewed them one by one. Merged into the local `main` on 2026-12-22 at the owner's request; not pushed, not deployed.
- **Decision:**
  - **Settings are the learner's, not the device's.** Sound (turned on or not, mute, the four volumes), the animation choice (automatic, on, calm) and the map's detail are saved in the map's document (`settings`) and applied on every device the learner signs in on. The browser keys they lived under keep their names and formats and are the device's working copy; they are removed at sign-out, so the next account on the device starts with its own. Sound that the account has on is not started by itself (a browser starts sound only inside a click): it resumes at the learner's first click or tap, as for any returning learner. This ends D-039's "device settings stay on the device". The Design Lab's weather, season and time of day are not settings: they last for a visit, as before.
  - **Every change is kept on the device from the moment it is made, and removed once the account has it.** One record per area (`pod.progress.pending.map.v1`, `.lesson.v1`, `.roleplay.v1`), tagged with the account's id so it is never shown to, or sent for, another account. The map's record holds its unsent document; the development lesson and the roleplay already keep theirs in their own keys, so their record only marks the key as unsent. This also closes D-040's gap of a change lost when a tab is closed within 0.4 s.
  - **With no network the learner plays on.** The map says once that the progress is kept on the device. It is sent again with growing pauses, at once when the network returns or the page is shown again, and by the next visit if the page was closed first; the map then says it was saved. A map that could not be loaded is loaded again when the network returns.
  - **Nothing earned is lost between devices.** D-040 dropped what a device did on top of older progress. Now, when the account moved on while a device held unsent changes, the two are put together (`mergeMapSaves`): the lessons of whichever is further, the higher XP, daily count, streak and medal (never added up, so a lesson done on both counts once), the later form of Podi, and the treasures, items and learning-path lessons of both. What the learner chose (character, language, settings) is the device's where the device changed it, the account's otherwise. The roleplay's completions of both are kept the same way.
- **Limits accepted for now:**
  - **Opening the app with no network is not built.** The app's files and the lessons come from the server, so a learner must have opened the app online; from then on they can play through an outage. Starting offline needs a service worker that keeps the app's files, the lessons and the last progress on the device (several megabytes, the opposite of freeing space) and a way to know who is signed in without the server. `@angular/service-worker` is not installed, and adding a dependency needs the owner's approval. Open question for the owner;
  - the development lesson (`/hu`, `/ro`) is not merged: if another device saved its progress before a device's unsent progress arrived, the account's stands and the device's is dropped;
  - the two small working copies of the development lesson and the roleplay stay on the device while the learner is signed in (those pages read them), and are removed at sign-out. What is removed after sending is the unsent record;
  - signing out, or a session that ends, removes what was not sent yet (a shared device must not keep a learner's progress). With no network, signing out therefore loses what was played since the network went;
  - while it waits, the map's record holds the character's name, age group and job with the progress, in the browser's storage. This is the one exception to "nothing about the learner is stored in the browser", for as long as the record exists;
  - settings chosen on a device before this change reach the account with its next save;
  - the server still stores what the app reports and does not re-check answers (SEC-001).
- **Changes to earlier decisions:** D-039's "Device settings (sound, motion, detail) stay on the device"; D-040's "no merge" rule and its limits on a lesson finished with no network and on a change made 0.4 s before a tab is closed. `AGENTS.md` says browser storage holds nothing personal and that complex offline synchronization is not built in Phase 0: the pending record and its later sending are the owner's instruction of 2026-12-22, recorded here, and `AGENTS.md` now points to this decision.
- **Database and API:** unchanged (D-040's revisions are what tells a device that the account moved on).
- **Map references:** no reference snapshot changed.

### D-042: The app opens with no network

- **Status:** **Accepted** (2026-12-22) by the project owner: "users should be able to play the game even offline", with the approval to add `@angular/service-worker` and to keep the app's files, the lessons and a copy of the last progress on each device. How it is built, below, has not been reviewed point by point. Built on the branch `auth` and merged into the local `main` on 2026-12-22 at the owner's request; not pushed, not deployed.
- **Context:** D-041 let a learner play through an outage, but the app still had to be opened online: its files and lessons came from the server, and only the server could say who was signed in.
- **Decision:**
  - **A service worker keeps the app on the device.** Angular's own (`@angular/service-worker` 22.3, the one new dependency), in the production build only (`ngsw-config.json`, registered in `app.config.ts`). It fetches every file of the app at the first visit (about 2.6 MB today) and keeps the two lesson documents (`GET /map/lessons`, `GET /development-lesson`) each time they are read, for 60 days; with a network it still asks the server first. It keeps nothing of an account: not the session, not the progress.
  - **The device knows who was signed in by one opaque id.** `pod.progress.owner.v1` (D-039: written at sign-in, removed at sign-out) is the id of the account whose progress the device holds. When the server cannot be reached, the app opens for that account (`AuthService.offline`), knowing nothing else of it: no name, no email. On a device that holds no account, the app's pages still lead to the sign-in page, which needs the network. When the network returns the server is asked (`confirm`): it names the account, or, if the session ended meanwhile, the app signs out.
  - **The map starts from the device's copy.** The account's map document as the device last knew it is kept (`pod.progress.snapshot.map.v1`, a few kilobytes, tagged with the account's id) and follows every read and save. A visit that cannot read the account starts from it and from what an earlier visit left unsent, says that the progress is kept on the device, and goes on as after any outage (D-041): what is played is kept, sent when the network returns, put together with what another device saved, and its unsent copy removed.
  - **The development lesson and the roleplay** start from their browser keys, as always. The device remembers the revision each key was last filled or saved at (`pod.progress.synced.v1`), so what is written after a start with no network is known to be made on top of it and is not mistaken for a conflict.
  - **This replaces part of D-041:** "the local save is deleted to free space" now means the unsent record. The copy to start from stays on the device until sign-out, as the owner approved on 2026-12-22.
- **Limits accepted for now:**
  - the first visit needs the network, and so do signing in, registering, and deleting the account. In the WebKit test, a page that goes offline during the very load in which the worker was installed stays blank: the app opens offline from its next load on;
  - the development lesson opens offline only if it was opened online once on that device (its content is kept when read); the map's lessons are kept as soon as the map was opened;
  - while offline the session cannot be checked. If it ended meanwhile (30 days without use, or deleted elsewhere), the app signs out when the network returns, and what was not sent yet leaves the device with the account;
  - a new version of the app is fetched in the background and used from the next load, as Angular's service worker does;
  - every file under `assets/` is fetched at the first visit. That is right for today's 2.6 MB; when chapter videos and recordings are approved, they must be fetched on demand instead (`installMode: lazy`);
  - not deployed, so the host's part is untested: `ngsw-worker.js`, `ngsw.json` and `index.html` must be served without caching, over HTTPS, and every page address must answer with `index.html`. The app is not yet installable from the browser's menu (the manifest has no icons: the artwork is not approved);
  - verified in emulated mobile Chromium and WebKit against the production build, not on a phone.
- **Changes to earlier decisions:** D-041's limit "opening the app with no network is not built" and its open question; `AGENTS.md`'s "do not implement complex offline synchronization in Phase 0" and its statement that there is no service worker. ADR-0003's "no SSR" and the two-project structure are unchanged.
- **Database and API:** unchanged.
- **Map references:** no reference snapshot changed.


### D-043: One interface language, chosen at sign-in or in Settings

- **Status:** **Accepted** (2026-12-22): the owner asked for it. Built on the branch `app-cleanup` and merged into the local `main` on 2026-12-22 at the owner's request, together with D-040 to D-042. Not pushed.
- **Decision (owner):** the interface language (Hungarian, Romanian, English) is changed inside the settings, with the same menu as on the sign-in page. The two are linked: a language chosen at sign-in is the app's, and one chosen in the app is the next sign-in's. Someone who has never chosen one gets English.
- **How it was carried out (implementation choices, for the owner to confirm):**
  - "Settings" is the Settings panel of the map's Profile tab, which already had the language row.
  - The HU/RO switches in the map's header, sidebar, world selection and Talk with Podi are removed.
  - The language in use is remembered on the device (`pod.locale.v1`) and survives signing out.
  - **With the account's language (D-040, D-041), the last choice wins.** A language chosen on the sign-in pages waits on the device (`pod.locale.choice.v1`) for the account that signs in, replaces the one it had, and is saved with it. When none was chosen there, the account's language is used and becomes the device's. A change made on another device is followed as before. The saved `lang` now also accepts English. `users.locale` stays the one from registration.
  - Lesson content (lesson titles, treasures, conversations, roleplay scenes) exists only in Hungarian and Romanian. Under the English interface it is shown in Hungarian; no English content was invented.
- **Changes to earlier decisions:** replaces D-039's rule that English is for the sign-in pages only, and D-040's "Hungarian or Romanian" for the saved language.
- **Open:** a review of the map's new English interface text; whether learning content gets English.
- **Approved change to the map's references:** the language switches are gone from all of them, the Profile tab's show the menu, `talk-lang-inside` became `talk-chat-ro` (the conversation opened in Romanian), and `path-finish-wave-lang` changes the language in the settings. Nothing else changed in them.

### D-044: The map shows the real time and the real weather

- **Status:** **Accepted** (2026-12-22): the owner asked for it. Built on the branch `live-weather`. Not merged, not pushed. The privacy and licensing points under "Open" are **not approved** and are needed before real learners use it.
- **Decision (owner):** the map shows the time and the weather live, from the device's information. It is no longer a simulation: it represents the real time and the real weather.
- **How it was carried out (implementation choices, for the owner to confirm):**
  - **Time.** The map follows the device's clock: it is read twice a minute while the page is visible, and at once when the page is shown again. Dawn, day, dusk and night come from that day's real sunrise and sunset at the place. The season comes from the date (turned round south of the equator).
  - **Weather.** The real current conditions at the place: one of the map's seven conditions, the real temperature and wind. Read when the map opens, every 15 minutes, when the page is shown again, and when the network comes back; after a failure it is tried again after 2 minutes. The villagers' life and Podi's gear follow it, as they followed the simulation.
  - **Place.** The device's position if the learner lets the browser share it (the browser's own question, asked once in a visit, when the map itself is first shown); otherwise the chosen city (Cluj-Napoca until another is chosen in the Design Lab). A city can be chosen in place of the device's position. While the browser gives the position, the map follows a device that travels; when the learner takes the permission back, the position is let go of.
  - **Source.** Open-Meteo (`api.open-meteo.com`, no key), read by the POD API: `GET /api/v1/weather?lat=&lon=`, for signed-in accounts only. The learner's browser never talks to the weather source, which sees the API server and a rounded position, not the learner. `WEATHER_API_URL` names the source.
  - **Privacy.** The position is rounded to a tenth of a degree (about 8 to 11 km) in the browser before anything uses it, and again by the API. It is not stored on the device, not saved with the account and not written to a log. The API keeps readings in memory per rounded position (10 minutes; up to an hour when the source fails; at most 2,000 positions) and no record of who asked.
  - **When the real weather cannot be read** (no network, the source down): the last reading of the same place stays for up to an hour; after that the map shows its estimate, the former simulation, named "Simulated · live unavailable", with estimated sun times (within about 15 minutes). The same estimate shows for the moment before the first reading arrives. Nothing about the weather is kept on the device, so D-042 is unchanged: with no network the map shows the estimate.
  - **Turning it off.** The Design Lab's "Live weather" switch, or `live=off` in the address: the map shows the estimate and asks the network and the device for nothing.
  - **What still overrides it, for a visit:** the time button on the map, and the Design Lab's time, condition and season (and `time`, `wx`, `season` in the address). They are named "Manual". Whether learners keep the time button is the owner's call.
  - Weather and time stay atmosphere only (D-024): they never change correctness, XP, access or rewards.
- **Changes to earlier decisions:** replaces D-024's "deterministic simulation first" and its "explicit opt-in, city-level rather than GPS by default" for the weather: live weather is on by default, and the device's position is used only with the browser's permission, rounded. PRIV-005 moves from Future to built, with its reviews open. `docs/DEMO_SCOPE.md` no longer excludes live weather. R-19's mitigations are restated.
- **Open:**
  - Legal/DPO review of using a device's position where learners may be minors (D-009), and of the wording shown before the browser's question (there is none of our own yet).
  - Open-Meteo's terms. As far as known, its free API is for non-commercial use within a daily request limit and its data asks for attribution (CC BY 4.0). The attribution is shown in the Design Lab's live-weather description only. A licensing decision (the free API, a paid plan, or another source) is needed.
  - A native-speaker review of the new Hungarian and Romanian text.
  - Real devices: how the browser's question reads on iOS and Android, and battery use.
- **Approved change to the map's references:** none was captured again. Every reference scenario runs with `live=off`, which shows the weather the references were captured with. The Design Lab's live-weather description and its place label are replaced by the new text when compared (`APPROVED_CHANGES`). The real weather has its own tests (`Frontend/e2e/map/map-weather.spec.ts`).

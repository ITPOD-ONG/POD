# POD engineering instructions

## Mission and source of truth

POD is a Romanian–Hungarian learning platform for the Hungarian-speaking community in Romania. The sponsor demonstration is due on 2027-03-31. Build only approved scope and never present a proposal, mock, placeholder, or partially implemented flow as complete.

Use the following precedence when requirements conflict:

1. Explicit current user instructions.
2. Accepted decisions in `DECISIONS.md` and accepted ADRs in `docs/adr/`.
3. Requirements in `docs/REQUIREMENTS.md`, architecture in `docs/ARCHITECTURE.md`, and approved acceptance criteria in `docs/DEMO_SCOPE.md`.
4. `DESIGN_SYSTEM.md` for canonical visual and interaction rules.
5. The original files in `/reference`, which are read-only source material rather than production code.

Record material product or architecture changes in `DECISIONS.md`. Keep `PROGRESS.md` factual and current.

## Non-negotiable mobile-first contract

Mobile is POD's primary experience. Every UI change must be designed, implemented, and reviewed at mobile widths before tablet or desktop. A feature that works only on desktop is incomplete.

- Design and review first at 360 px and 390 px, while supporting small mobile down to 320 px, large mobile through 480 px, tablet 768–1024 px, and desktop 1280–1920 px.
- Begin CSS with the narrow/mobile composition and add content-driven `min-width` queries; do not make a desktop canvas shrink into a phone.
- Use bottom navigation on mobile with `env(safe-area-inset-bottom)`. Use a sidebar on desktop. Keep the information architecture and routes shared.
- Interactive targets must be at least 44 × 44 CSS px, including icon-only controls and map checkpoints.
- Design primary actions for one-handed use. Place frequent and progression actions within comfortable thumb reach where practical.
- Lessons are immersive, full-screen flows. Handle safe areas, browser chrome, portrait/landscape changes, and the virtual keyboard without hiding the focused control or primary action.
- The demo map is an illustrated orthographic top-down journey with vertical page scrolling on mobile. It supports touch, keyboard, and pointer selection, auto-scroll/jump-to-current, and an accessible list alternative. Do not add free pan or zoom. Raised podium checkpoints and attached pill labels are Design Lab candidates, not approved final branding.
- Never require hover to discover information or complete an action. Hover may only enhance an already visible and operable control.
- Prevent unintended page-level horizontal scrolling at 320 px. Intentional horizontal regions must be labelled, bounded, and keyboard operable.
- Use accessible type, visible focus, WCAG 2.2 AA contrast, semantic controls, and text/non-color feedback.
- Motion must be lightweight and optional. Respect `prefers-reduced-motion`; no essential information may depend on animation.
- Mobile and desktop share design tokens, domain logic, localization, and reusable components. Desktop receives purpose-built layouts, expanded map/statistics panels, sidebar navigation, and full keyboard/mouse support.

Use the tiered verification cadence below rather than running the full matrix for every small change. Test long Romanian and Hungarian strings and virtual-keyboard-sensitive inputs whenever the affected flow includes text entry.

## Mandatory design direction

`DESIGN_SYSTEM.md` is the canonical design specification. Preserve the owner-confirmed POD palette and supplied logo artwork, but never treat unapproved typography, character artwork, illustrations, checkpoint styling, asset rights, or sponsor-facing claims as final.

- Use the confirmed brand colors through semantic tokens: primary teal `#127370`, accent yellow `#FFC83D`, midnight navy `#1E2A3B`, and warm cream `#FBF8F3`. Do not reintroduce the superseded forest/chartreuse candidates or embed raw colors in components.
- Podi is an original evolving dragon companion. Preserve the same identity from egg to adult. Keep character art and animation separate from the learner's earned growth stage. Claude owns the visual design, and the new illustrations and animation still require brand and rights approval.
- Podi's primary outfit behavior is contextual and automatic: select approved accessories from the learner's age group, learning track, profession, and current activity. Keep selection rules deterministic and data-driven with an explicit precedence/fallback; manual cosmetic customization is future work.
- Use original Podi and human-character art with documented ownership, license, source, and approval. AI agents may implement and optimize approved assets but do not silently originate final character identity.
- Avoid a generic AI-generated appearance, childish overload, Duolingo imitation, excessive emoji, and inconsistent platform glyphs. UI icons use a consistent vector system.
- Progressive bridge construction is accepted product direction; exact contribution sources, streak mapping, counts, thresholds, and rewards remain configurable and unapproved.
- Concept A Evolution is the preferred implementation foundation. The product has three reusable learning worlds—`ro_zero`, `school`, and `job`—and implementation begins with `ro_zero` (Română de la 0). The customizable learner avatar is the main character; Podi is the companion.
- Progressive bridge construction, region unlocks/evolution, discoverable surprises, cosmetic rewards, deterministic day/night/seasons/weather, and rare milestone cinematics are product direction. Keep learning rules independent from all presentation/environment effects.
- Living Picture-Book Plus is the approved artistic direction and map arrangement. Preserve its checkpoint order and existing educational access rules. Google Santa Tracker remains a high-level experience reference. Use original POD assets.

## Architecture guardrails

- Use one Next.js App Router application at the repository root with React, TypeScript, Tailwind CSS, and centralized CSS-variable design tokens. Use internal `src/` modules, not a monorepo or `pnpm-workspace.yaml`.
- Keep exercise evaluation and progression rules deterministic and pure in framework-independent domain modules.
- Grant XP, achievements, bridge progress, collectibles, region unlocks, cosmetics, and cinematic events through idempotent domain commands and unique ledgers. Replaying a lesson or reprocessing an event must not duplicate value or retrigger one-time milestones.
- The sponsor demo uses synthetic data only. Persist demo progress in browser storage behind a replaceable `ProgressStore` interface with a versioned schema and reset path. Browser storage must contain no secrets or personal data.
- Defer PostgreSQL, Prisma, real authentication, NestJS, Redis, queues, and production infrastructure. In a real multi-user pilot, replace the browser adapter with authenticated server persistence and make the server authoritative without rewriting domain rules or UI consumers.
- Keep UI state, server state, and domain rules separate. Do not duplicate business constants in components.
- Store all user-facing copy in RO/HU localization resources. Lesson content is versioned content, not UI copy.
- Model conversational learning as versioned scenario content interpreted by a small state machine: audience/age band, profession, localized dialogue turns, choices, typed-answer rules, explanations, character cues, and deterministic outcomes stay separate from rendering. For the sponsor demo, use only explicitly approved scripted scenarios; do not call external AI, speech recognition, or speech-synthesis APIs.
- Use original human-recorded playback audio identified by stable content/asset IDs and described in a versioned manifest. UI/content references IDs, never filenames. Do not implement AI-generated speech, voice cloning, or speech recognition.
- Use feature flags or explicit demo adapters for unfinished integrations. Mock data must be unmistakably labelled and must never mix with real personal data.
- Build PWA-ready boundaries (manifest/icons, installable shell, versioned content, idempotent writes), but do not implement complex offline synchronization in Phase 0.
- Prefer semantic HTML, CSS, and lightweight SVG. Avoid heavy 3D rendering and animation libraries unless an approved, measured need exists.
- Use optimized AVIF/WebP raster assets, explicit dimensions/aspect ratios, and lazy loading for non-critical media. Avoid layout shifts.

## Prototype: Opus variant (`prototype/`)

`prototype/` is the playable static design prototype of the learning map (the Opus variant from the Design Lab), not production code. `docs/prototype/START_HERE.md` is its entry point; its other guides are in `docs/prototype/`, its tests in `tests/prototype/` and its tools in `tools/prototype/`. Open it with `pnpm.cmd run dev:prototype`, test it with `pnpm.cmd run test:prototype`, and export it with `pnpm.cmd run export:prototype --out <a new folder outside the repository>`.

- Keep it build-free: classic scripts that run from `file://`, with no framework, bundler, runtime dependency, network call, tracking or analytics. New code goes into a small module registered with `PODBOOK.define` (about 100–300 lines; see `docs/prototype/EDITING_GUIDE.md`).
- `prototype/` holds only what the page loads, its type contracts and its README (the frozen `shared/` core also keeps its weather notes and plush build tool). Documentation, tests and tools belong in `docs/prototype/`, `tests/prototype/` and `tools/prototype/`. A new runtime file is also listed in `tools/prototype/export-allowlist.mjs`.
- Treat `prototype/shared/` as frozen: it is the former Design Lab core, moved unchanged in Phase 7.1, and changing it needs the owner's approval.
- A refactor must change nothing visible or audible: run the prototype's unit tests, its browser suites and the A/B equivalence check against a read-only reference copy (`docs/prototype/TESTING.md`). An intended visual change needs approval and a new reference copy.
- Never rename its browser-storage keys or change their formats without a migration (`prototype/config/storage.js`), even where a key still has its Design Lab name. Never add credentials, personal data or placeholder authentication.
- Production rebuilds approved behaviour as typed React components; the prototype's `prototype/contracts/*.d.ts` and `docs/prototype/BACKEND_INTEGRATION.md` describe what it does for that rebuild (D-030, D-034).
- The older Design Lab variants and the design reviews are archived outside the repository (`docs/PROJECT_CONSOLIDATION_REPORT.md`); do not bring them back into the project.

## Required verification

Run the smallest relevant checks during development and the complete affected suite before milestone/release handoff. Once initialized, lint, TypeScript, Vitest, production build, and the applicable Playwright tier are required.

### Per-change checks

- Relevant lint, type, and Vitest checks.
- Mobile WebKit at 360/375 px and mobile Chromium at 390 px for affected UI journeys.
- Romanian and Hungarian affected states, automated accessibility scan, reduced-motion state when animation changes, and no unintended horizontal overflow.

### Weekly or milestone checks

- Full emulated viewport/browser matrix, production build, representative Lighthouse run, map/lesson journeys, portrait/landscape, and desktop composition.

### Sponsor release checks

- Full automated matrix plus manual keyboard, representative screen-reader, virtual keyboard, and real-device checks on mid-range Android and an older supported iPhone.

Playwright coverage must include:

- iPhone Safari/WebKit and representative 320/375/390/430 px viewports.
- Android Chrome on a mid-range mobile profile.
- Tablet portrait and landscape.
- Desktop Chromium/Chrome, Firefox, and Edge.
- Touch interactions, bottom navigation, learning-map scroll/selection/jump-to-current, lesson completion, and virtual-keyboard-sensitive forms.
- Romanian and Hungarian, including overflow-prone strings.
- Keyboard-only use, automated accessibility checks, focus order, and reduced motion.

Mobile Lighthouse on representative pages targets 90+ performance where practical. Measure on throttled mobile profiles and verify important flows on real mid-range Android hardware and an older supported iPhone before sponsor acceptance. Browser emulation is necessary but not sufficient.

## Privacy and security

- Treat the audience as potentially including minors. Minimize data, use pseudonyms in leaderboards, and never put personal data in fixtures, screenshots, analytics payloads, logs, or sponsor reports.
- Do not infer legal approval. Consent age, lawful basis, retention, voice processing, and guardian flows require legal/DPO confirmation.
- Never send correct-answer authority, XP authority, eligibility rules, secrets, or privileged data to an untrusted client.
- Validate authorization per resource, not only per route. Use secure, HTTP-only cookies, CSRF protection where applicable, rate limits, idempotency, and audit trails for sensitive changes.
- Audio capture requires explicit user action, clear recording state, a non-voice fallback, and deletion after processing unless separately consented retention is approved.
- Do not access or modify BH Stays or unrelated projects. Do not expose or transmit confidential reference materials, secrets, credentials, or personal data.
- `/reference`, private design files, and environment secrets stay out of Git by default.

## Collaboration and change discipline

Codex leads architecture, backend, database, security, testing, and technical review. Claude Code leads frontend, UI/UX, illustration, animation, and visual implementation. Ownership is a coordination default, not permission to ignore shared contracts.

- Read this file before work and make `CLAUDE.md` defer to it.
- Use isolated branches or worktrees for parallel changes. Never overwrite another agent's uncommitted changes.
- Keep changes narrowly scoped; use Conventional Commits and small reviewable pull requests.
- Do not install dependencies, initialize frameworks, create remotes, push, deploy, or change global settings without explicit approval for that phase.
- Preserve the original reference files unchanged.
- State assumptions and blockers. Run relevant checks. Update docs in the same change when behavior or architecture changes.
- UI pull requests include mobile-first screenshots or recordings at a mobile viewport and at the affected desktop/tablet viewport, plus testing notes.

## Definition of done

A task is done only when the approved acceptance criteria pass; RO/HU behavior is covered; mobile usability has been verified before desktop; accessibility, privacy, security, performance, reduced motion, and error/loading/empty states are addressed; relevant tests pass; and documentation is current. Desktop success cannot waive a mobile failure.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

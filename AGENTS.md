# POD engineering instructions

## Mission and source of truth

POD is a Romanian–Hungarian learning platform for the Hungarian-speaking community in Romania. The sponsor demonstration is due on 2027-03-31. Build only approved scope and never present a proposal, mock, placeholder, or partially implemented flow as complete.

Use the following precedence when requirements conflict:

1. Explicit current user instructions.
2. Accepted decisions in `docs/decisions/` (indexed in `DECISIONS.md`) and accepted ADRs in `docs/adr/`.
3. Requirements in `docs/REQUIREMENTS.md`, architecture in `docs/ARCHITECTURE.md`, and approved acceptance criteria in `docs/DEMO_SCOPE.md`.
4. `DESIGN_SYSTEM.md` for canonical visual and interaction rules.
5. The original files in `/reference`, which are read-only source material rather than production code.

Record material product or architecture changes as `docs/decisions/D-<number>.md`, with a line in `DECISIONS.md`. Keep `PROGRESS.md` factual and current: it is a status page of under 60 lines that is overwritten, never a log. What changed and how it was verified goes in the commit message or pull request.

Read only what the task needs: this file, `PROGRESS.md`, the guide of the folder you work in (`Backend/CLAUDE.md`, `Frontend/src/app/core/CLAUDE.md`, `Frontend/src/app/features/map/CLAUDE.md`), then the decision records and specifications the task touches. `docs/history/` is an archive; do not read it by default.

## Non-negotiable mobile-first contract

Mobile is POD's primary experience, and since D-060 its only layout: the app is the phone's screen at every size. A window wider than the widest phone (480 px) shows that screen as a 480 px column in its middle. Every UI change is designed, implemented, and reviewed at mobile widths; there is no separate tablet or desktop arrangement to build.

- Design and review first at 360 px and 390 px, while supporting small mobile down to 320 px and large mobile through 480 px. On tablet (768–1024 px) and desktop (1280–1920 px) check that the same screen stands in the column, with nothing beside it.
- Write CSS for the phone. Do not add a rule for a window wider than 480 px, or one that asks for the window's orientation: such a rule would change the column's content with the window around it. What stays fixed on the screen (`position: fixed`) must be kept over the column: add it to `Frontend/src/app/features/map/styles/frame.css`.
- Use bottom navigation with `env(safe-area-inset-bottom)` at every size. There is no sidebar (D-060).
- Interactive targets must be at least 44 × 44 CSS px, including icon-only controls and map checkpoints.
- Design primary actions for one-handed use. Place frequent and progression actions within comfortable thumb reach where practical.
- Lessons are immersive, full-screen flows. Handle safe areas, browser chrome, portrait/landscape changes, and the virtual keyboard without hiding the focused control or primary action.
- The demo map is an illustrated orthographic top-down journey with vertical page scrolling on mobile. It supports touch, keyboard, and pointer selection, auto-scroll/jump-to-current, and an accessible list alternative. Do not add free pan or zoom. Raised podium checkpoints and attached pill labels are Design Lab candidates, not approved final branding.
- Never require hover to discover information or complete an action. Hover may only enhance an already visible and operable control.
- Prevent unintended page-level horizontal scrolling at 320 px. Intentional horizontal regions must be labelled, bounded, and keyboard operable.
- Use accessible type, visible focus, WCAG 2.2 AA contrast, semantic controls, and text/non-color feedback.
- Motion must be lightweight and optional. Respect `prefers-reduced-motion`; no essential information may depend on animation.
- Every screen size shares one layout, and with it the design tokens, domain logic, localization, and components. Desktop adds full keyboard and mouse support to it, not another arrangement (D-060).

Use the tiered verification cadence below rather than running the full matrix for every small change. Test long Romanian and Hungarian strings and virtual-keyboard-sensitive inputs whenever the affected flow includes text entry.

## Mandatory design direction

`DESIGN_SYSTEM.md` is the canonical design specification. Preserve the owner-confirmed POD palette and supplied logo artwork, but never treat unapproved typography, character artwork, illustrations, checkpoint styling, asset rights, or sponsor-facing claims as final.

- Use the confirmed brand colors through semantic tokens: primary teal `#127370`, accent yellow `#FFC83D`, midnight navy `#1E2A3B`, and warm cream `#FBF8F3`. Do not reintroduce the superseded forest/chartreuse candidates or embed raw colors in components.
- Podi is an original evolving dragon companion. Preserve the same identity from egg to adult. Keep character art and animation separate from the learner's earned growth stage. Claude owns the visual design, and the new illustrations and animation still require brand and rights approval.
- Podi's primary outfit behavior is contextual and automatic: select approved accessories from the learner's age group, learning track, profession, and current activity. Keep selection rules deterministic and data-driven with an explicit precedence/fallback; manual cosmetic customization is future work.
- Use original Podi and human-character art with documented ownership, license, source, and approval. AI agents may implement and optimize approved assets but do not silently originate final character identity.
- Avoid a generic AI-generated appearance, childish overload, Duolingo imitation, excessive emoji, and inconsistent platform glyphs. UI icons use a consistent vector system.
- Progressive bridge construction is accepted product direction; exact contribution sources, streak mapping, counts, thresholds, and rewards remain configurable and unapproved.
- Concept A Evolution is the preferred implementation foundation. The product has three reusable learning worlds—`ro_zero`, `school`, and `job`—and implementation begins with `ro_zero` (Română de la 0). The world selection also shows a fourth, Hungarian from zero, as a "coming soon" card only: the model does not have it yet (D-076). The customizable learner avatar is the main character; Podi is the companion.
- Progressive bridge construction, region unlocks/evolution, discoverable surprises, cosmetic rewards, day/night/seasons/weather (the real ones for the device since D-044, with a deterministic estimate as fallback), and rare milestone cinematics are product direction. Keep learning rules independent from all presentation/environment effects.
- Living Picture-Book Plus is the approved artistic direction and map arrangement. Preserve its checkpoint order and existing educational access rules. Google Santa Tracker remains a high-level experience reference. Use original POD assets.

## Architecture guardrails

- Two separate npm projects (ADR-0003, D-037): `Frontend/`, an Angular 22 application, and `Backend/`, an Express 5 API on Node.js 26 with PostgreSQL. No monorepo tooling, no SSR.
- Frontend: strict TypeScript, standalone components, signals, zoneless, `OnPush`, plain CSS with centralized CSS-variable design tokens (no Tailwind, no component kit). The dependency direction features → shared → core is enforced by ESLint; every feature is lazy loaded. Pages are containers and their children are presentational; only services call the API; private signals are exposed with `asReadonly()`; guards and interceptors are functional; templates use `@if` / `@for` with `track`; subscriptions end with `takeUntilDestroyed`; no `any`. Each feature has a typed HU/RO dictionary; the sign-in pages and the map also have an English one.
- Backend: route → middleware (rate limit, validation) → controller → service → repository → PostgreSQL. `pg` with parameterized SQL and no ORM, zod validation, the `{ success, payload }` / `{ success: false, message }` envelope everywhere, and a configuration that fails fast. No logic in controllers.
- Database: numbered, forward-only SQL migrations (`Backend/sql/`), UUID keys, `TIMESTAMPTZ`, snake_case. Content is imported from `content/`; production data is never touched by development tools.
- Keep exercise evaluation and progression rules deterministic and pure in framework-independent domain modules.
- Grant XP, achievements, bridge progress, collectibles, region unlocks, cosmetics, and cinematic events through idempotent domain commands and unique ledgers. Replaying a lesson or reprocessing an event must not duplicate value or retrigger one-time milestones.
- The sponsor demo uses synthetic data only. PostgreSQL holds the versioned content and, since D-039, the accounts and each account's saved progress (`user_progress`, one versioned JSON document per area). The existing browser keys keep their names and formats and are the device's working copy of the account's progress. Never rename a storage key or change its format without a migration. Browser storage must contain no secrets or personal data: the session is an HTTP-only cookie, and nothing about the account is stored in the browser. Two exceptions, by D-041 and D-042, both tagged with the account's opaque id and removed at sign-out: what a device has not sent yet (a pending record per area, removed once the account has it), and the copy of the map's progress the app starts from with no network.
- Accounts, sign-in and progress saved per account are approved and built (D-039): every page except signing in, registering and the 404 page needs a session, and so does every API route except the health check and signing in. Defer roles, password reset, email verification, an ORM, NestJS, Redis, queues, and production infrastructure until approved. The server stores the progress the app reports; before a real multi-user pilot, make the server authoritative without rewriting domain rules or UI consumers. D-009 is open: do not add an age gate, and create only synthetic or team accounts until legal counsel and the DPO have reviewed the data collected.
- Keep UI state, server state, and domain rules separate. Do not duplicate business constants in components.
- Store all user-facing copy in RO/HU localization resources. Lesson content is versioned content, not UI copy. The sign-in pages and the learning map's interface are also in English, the default until a language is chosen (D-043); lesson content is not. Everything that names or explains content (titles, labels, descriptions, hints, explanations, notes) is interface text and follows the interface in all three languages; an English interface never falls back to Hungarian. Only learning material (exercise sentences, the vocabulary and its Hungarian meaning, studied dialogue lines, expected answers, audio) keeps its teaching language, marked with its own `lang` (D-052). `e2e/localization` checks this on every screen: a new screen or overlay joins its list. The interface has one language, `InterfaceLocaleService`, chosen on the sign-in pages or in the map's Settings and nowhere else.
- Model conversational learning as versioned scenario content interpreted by a small state machine: audience/age band, profession, localized dialogue turns, choices, typed-answer rules, explanations, character cues, and deterministic outcomes stay separate from rendering. For the sponsor demo, use only explicitly approved scripted scenarios; do not call external AI, speech recognition, or speech-synthesis APIs.
- Use original human-recorded playback audio identified by stable content/asset IDs and described in a versioned manifest. UI/content references IDs, never filenames. Do not implement AI-generated speech, voice cloning, or speech recognition.
- Use feature flags or explicit demo adapters for unfinished integrations. Mock data must be unmistakably labelled and must never mix with real personal data.
- Build PWA-ready boundaries (manifest/icons, installable shell, versioned content, idempotent writes), but do not implement complex offline synchronization in Phase 0. D-041 and D-042 added this much: unsent progress is kept on the device and sent when the network returns, two devices' progress is put together by pure rules, and the production build's service worker (`Frontend/ngsw-config.json`) lets the app open with no network for the account the device last held. A change to what the worker keeps, or to what is stored on the device, needs a decision.
- Prefer semantic HTML, CSS, and lightweight SVG. Avoid heavy 3D rendering and animation libraries unless an approved, measured need exists.
- Use optimized AVIF/WebP raster assets, explicit dimensions/aspect ratios, and lazy loading for non-critical media. Avoid layout shifts.

## The learning map (`Frontend/src/app/features/map/`)

The map was ported from the Design Lab prototype (Opus · Living Picture-Book Dragon) state by state; the prototype was removed once the owner confirmed parity (D-037) and is kept in git history and an archive outside the repository.

- Its stylesheets are the prototype's, less their rules for a wide window (D-060), and its components reproduce that markup, without the side rail, so the same CSS applies. The map's own additions are in their own stylesheets, loaded after the prototype's (`styles/map.css` lists them). Generated art comes from string builders in `art/` and `scene/` inserted with the `podArt` directive; the roleplay (`roleplay/`) is an imperative engine hosted by a thin overlay component.
- `Frontend/e2e/map/map-snapshots.spec.ts` compares every scenario in `e2e/map/scenarios.ts` with its reference snapshot in each engine. A difference is a change of the map's behaviour or look: fix it, or, for an approved change, update the reference (`UPDATE_MAP_SNAPSHOTS=1`) and review its diff.
- Learners see no Design Lab controls and no progress panel around the map (D-050): the bridge's planks are a small meter beside the XP in the header (D-055). On the Learn tab the map fills the screen and scrolls inside its own frame, the map card; the page itself must not scroll there (D-055). The Design Lab card and the map's time and weather controls remain an internal tool for the reference scenarios, shown only with `?lab` in a development build.
- Its storage keys keep their Design Lab names (`pod.book-dragon.*`, `pod.design-lab.*`, `pod.audio-settings.v1`); the same migration rule applies.
- The learning path (D-038, `docs/LEARNING_PATH.md`: eight chapters of lessons, the chapter teaching page) is the map's default; a chapter's number of lessons is data (five; three in Greetings, D-061), never a constant in a rule or a component; `?path=classic` shows the map before it. The classic scenarios run with `path=classic` against their original references, and the `path-*` scenarios against references captured from the Phase 8 prototype. A change must keep both sets passing. Chapter and lesson rules belong in `core/domain/map/` (`lesson-path.ts`, `lesson-progress.ts`, `chapter-content.ts`), never in a component; teaching content is shown only when it is approved and sourced, and none is invented.
- Course lessons (D-061, `docs/COURSE.md`) are data: a pack of terms and lessons in `features/map/course/content/`, played by the rules in `core/domain/course/` and the exercise components in `features/map/course/`. A new chapter adds a pack, its recordings (`src/assets/<Pnn_Chapter>/Lectia_<nn>/`, listed by stable id in `audio-manifest.ts`) and its illustrations; it does not add a component or a rule for itself. The course has no reward engine: a finished lesson goes through `MapStore.finishCourse` and the path's existing rules. Recordings are human only and each has a written alternative; a learner's own recording is started by them, kept in memory, and never sent, stored or scored.

## Required verification

Run the smallest relevant checks during development and the complete affected suite before milestone/release handoff: in each project `npm run check` (lint, typecheck, tests, build) and `npm run format:check`, and in `Frontend/` the applicable Playwright tier (`npx playwright test`). CI (`.github/workflows/ci.yml`) runs them on every push to `main` and every pull request that changes more than documents, and the full browser matrix weekly (D-058); CD (`.github/workflows/cd.yml`) deploys staging.

### Per-change checks

- Relevant lint, type, and Vitest checks.
- Mobile WebKit at 360/375 px and mobile Chromium at 390 px for affected UI journeys.
- Hungarian, Romanian and English affected states, automated accessibility scan, reduced-motion state when animation changes, and no unintended horizontal overflow.

### Weekly or milestone checks

- Full emulated viewport/browser matrix, production build, representative Lighthouse run, map/lesson journeys, portrait/landscape, and the column on tablet and desktop widths (D-060).

### Sponsor release checks

- Full automated matrix plus manual keyboard, representative screen-reader, virtual keyboard, and real-device checks on mid-range Android and an older supported iPhone.

Playwright coverage must include:

- iPhone Safari/WebKit and representative 320/375/390/430 px viewports.
- Android Chrome on a mid-range mobile profile.
- Tablet portrait and landscape.
- Desktop Chromium/Chrome, Firefox, and Edge.
- Touch interactions, bottom navigation, learning-map scroll/selection/jump-to-current, lesson completion, and virtual-keyboard-sensitive forms.
- Hungarian, Romanian and English, including overflow-prone strings.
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

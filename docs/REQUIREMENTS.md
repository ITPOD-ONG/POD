# POD consolidated requirements

This document separates binding foundation requirements from proposed demo/product behavior. IDs provide traceability into architecture, planning, tests, and sponsor acceptance.

## Priority and status

- **Must** — required for the applicable phase; cannot be waived informally.
- **Should** — expected unless an accepted decision records why not.
- **Future** — architecture must not block it, but it is outside Phase 0/demo implementation.
- Proposed product mechanics remain unapproved until recorded as accepted in `DECISIONS.md`.

## Experience and responsive requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| UX-001 | Design and review every UI feature at mobile width before tablet/desktop; mobile usability is an acceptance gate. | Must |
| UX-002 | Design first at 360 and 390 px; support 320–480, 768–1024, and 1280–1920 CSS px without unintended page-level horizontal scroll. | Must |
| UX-003 | Provide native-app-like mobile navigation with safe-area-aware bottom navigation and one-handed primary actions. | Must |
| UX-004 | Make all interactive targets at least 44 × 44 CSS px. | Must |
| UX-005 | Lessons use an immersive full-screen shell that handles dynamic viewport changes, browser chrome, portrait/landscape, and the virtual keyboard. | Must |
| UX-006 | The demo learning map is illustrated top-down and vertically scrolling on mobile, with no free pan/zoom; it provides non-trapping smooth scroll (instant under reduced motion), touch/keyboard/pointer selection, jump-to-current, and a non-spatial list alternative. | Must |
| UX-007 | No action or information may depend on hover. | Must |
| UX-008 | Tablet and desktop show the phone's layout as a 480 px column in the middle of the window (D-060, which replaced sidebar navigation and expanded panels); desktop has keyboard and mouse support. | Must |
| UX-009 | Mobile and desktop share tokens, routes, business logic, localization, and reusable components. | Must |
| UX-010 | Transitions are lightweight, do not block input, and respect `prefers-reduced-motion`. | Must |

## Learning and demo requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| LRN-001 | Provide HU/RO/EN interface-language selection and preserve the selection across visits on the device (D-051). | Demo Must |
| LRN-002 | Present a 5–7-stop map region plus podium with locked, current, and complete/replayable states; only approved stops are playable. | Demo Must |
| LRN-003 | Provide at least one approved, end-to-end lesson with presentation, representative interaction, feedback, and completion. | Demo Must |
| LRN-004 | Completion is calculated deterministically by pure domain rules and stored through the demo `ProgressStore`; no unapproved XP/ranking claim is made. | Demo Must |
| LRN-005 | Correct/incorrect feedback uses text/icon plus color and is announced accessibly. | Demo Must |
| LRN-006 | Language switching does not corrupt or silently discard current progress. | Demo Must |
| LRN-007 | Review, endless practice, voice, dialogues, streaks, badges, certificates, rankings, and real eligibility are future modules unless explicitly added to approved demo scope. | Future |
| LRN-008 | Business constants are centralized/configurable and never duplicated in UI components. | Must |
| LRN-009 | Exercise correctness is deterministic over versioned content, normalization, and explicit accepted-answer rules; network AI does not decide correctness. | Demo Must |
| LRN-010 | The architecture can express age-adapted and profession-specific scripted conversations with choices, typed answers, Hungarian assistance, vocabulary/grammar explanations, and character cues through versioned content and a shared state machine. | Must architecture |
| LRN-011 | Conversation inclusion in the sponsor demo requires scope/content approval; any included conversation is deterministic and uses no external AI, speech recognition, or speech-synthesis API. | Demo gate |
| LRN-012 | Podi automatically selects an approved contextual outfit from age group, learning track, profession, and current activity using deterministic precedence and a default fallback; manual cosmetics are future. | Must architecture |
| LRN-013 | Provide three reusable world definitions (`ro_zero`, `school`, `job`) while implementing Română de la 0 first; unavailable worlds are labelled honestly and do not contain pretend progress. The selection also shows Hungarian from zero as an unavailable card, with no definition yet (D-076). | Must architecture |
| LRN-014 | Lesson completion, XP, bridge contributions, region unlocks, achievements, collectibles, cosmetics, and cinematic events use stable idempotency/grant keys; replay or retry cannot duplicate one-time value. | Must |
| LRN-015 | The learner avatar is the persistent main character across worlds; Podi is the contextual companion. Avatar appearance and owned/equipped cosmetics are validated against a versioned catalogue. | Must architecture |
| LRN-016 | Bridge stages and region states are deterministic projections of learning progress; animation completion, weather, local time, and presentation state never grant or gate learning value. | Must |
| LRN-017 | Discoverable surprises and cosmetic rewards are versioned, accessible without precision interaction, and collected once through stable item/source keys. | Should |
| LRN-018 | Practice (D-049): nine mini games behind the Practice tab, playable at once, with automatic difficulty, sessions kept in memory, and no effect on XP, streaks, rewards, map progress or saved data. Content is typed, validated and marked draft until reviewed; a listening game says when it has no recordings. See `docs/PRACTICE.md`. | Must |
| LRN-019 | Course lessons (D-061): a chapter of the learning path teaches approved terms through data-driven lessons played by one engine: word cards, sound → picture, text → picture, picture → word, matching pairs, missing letter, writing, missing word, word replacement and an unscored, local-only recording of oneself. A lesson has a fixed number of assessed answers (20 in a two-term lesson); score = first-attempt answers ÷ that number; missed terms return after two and after four further questions. Human recordings only, each with a written alternative; rewards are the path's existing ones. Greetings (three lessons, six terms) is the first chapter. See `docs/COURSE.md`. | Must |

## Localization and content

| ID | Requirement | Priority |
| --- | --- | --- |
| I18N-001 | No user-facing UI string is hardcoded in a component; HU, RO and EN resources have stable keys and parameter/plural support, and no text is left in another language (D-051). | Must |
| I18N-002 | Use correct Romanian and Hungarian Unicode; format dates/numbers/durations by locale. | Must |
| I18N-003 | Published lesson content has pedagogical Romanian review and native-Hungarian review; sensitive domains also have specialist review. | Production Must |
| I18N-004 | Components tolerate realistic Hungarian expansion, zoom, and OS font scaling without clipping. | Must |
| I18N-005 | The interface language never selects or translates learning content: English is an interface language only, and each world keeps its target and familiar languages (D-051). | Must |
| CNT-001 | Content is versioned and separated from UI translations; media carries language, dimensions/duration, license, and accessibility metadata. | Should/Demo |
| CNT-002 | Synthetic or unreviewed content/data is visibly labelled and never presented as measured impact or approved curriculum. | Must |
| CNT-003 | Every shipped brand, character, map, icon, font, photo, media, testimonial, and likeness has documented owner/source, license/assignment, permitted uses, attribution/release needs, version, and approval. | Must |
| CNT-004 | Official brand roles use `#127370`, `#FFC83D`, `#1E2A3B`, and `#FBF8F3`; supporting semantic colors are measured and centralized rather than invented per component. | Must |
| CNT-005 | Content records and media use stable lowercase IDs and explicit versions; CSV imports validate uniqueness, references, enums, locale fields, review status, and example markers. | Must architecture |
| CNT-006 | Learning audio uses original human recordings through a versioned manifest; content references stable audio IDs rather than filenames. AI speech, voice cloning, and speech recognition are excluded. | Must architecture |

## Accessibility

| ID | Requirement | Priority |
| --- | --- | --- |
| A11Y-001 | Target WCAG 2.2 AA: semantic structure, logical focus, visible focus, contrast, keyboard use, zoom/reflow, labels, and status announcements. | Must |
| A11Y-002 | Video has RO/HU captions and a transcript; audio/voice activities have a written alternative. | Production Must |
| A11Y-003 | The map, lesson exercises, dialogs, and navigation work with keyboard and assistive technology; color and motion are never sole carriers of meaning. | Must |
| A11Y-004 | Automated checks are supplemented by manual keyboard, screen-reader, zoom/reflow, touch, and reduced-motion review. | Must |

## Performance and assets

| ID | Requirement | Priority |
| --- | --- | --- |
| PERF-001 | Optimize for mid-range Android devices and older supported iPhones; representative mobile Lighthouse performance targets 90+ where practical. | Must |
| PERF-002 | Prefer lightweight SVG; deliver responsive AVIF/WebP raster assets with dimensions/aspect ratios. | Must |
| PERF-003 | Lazy-load non-critical illustrations/media, avoid layout shifts, and code-split non-critical routes/features. | Must |
| PERF-004 | Avoid unnecessary animation libraries, heavy 3D, and oversized client bundles; establish and monitor route budgets during M1. | Must |
| PERF-005 | Test important sponsor flows on real mobile devices in addition to emulation. | Must |
| PERF-006 | UI icons use a consistent lightweight vector system; emoji are not UI icons. | Must |
| PERF-007 | Soft 3D/clay and 2.5D scenes use optimized pre-rendered/SVG assets and bounded lazy-loaded payloads; no runtime-heavy 3D is required. | Must |

## PWA readiness

| ID | Requirement | Priority |
| --- | --- | --- |
| PWA-001 | Architecture supports a web app manifest, application icons, safe areas, standalone display, and installability on supporting Android/iOS browsers. | Demo Should |
| PWA-002 | Model versioned lesson content and idempotent progress writes so future selective offline learning/sync is possible. | Must architecture |
| PWA-003 | Do not implement complex offline synchronization in Phase 0 or the sponsor demo. | Must |
| PWA-004 | Treat push notifications as future, consent-based, support-dependent functionality. | Future |

## Security, privacy, and integrity

| ID | Requirement | Priority |
| --- | --- | --- |
| SEC-001 | The server is authoritative for answers, progression, XP, streaks, eligibility, and ranking in any real multi-user environment. | Must |
| SEC-002 | Enforce per-resource authorization, safe sessions/cookies, input validation, idempotency, rate limits, secure headers/CSP, and auditable privileged changes. | Production Must |
| SEC-003 | Demo browser storage contains versioned synthetic state only, validates/migrates/resets safely, and contains no secrets, authentication material, personal data, or authoritative eligibility/ranking state. | Demo Must |
| PRIV-001 | Minimize and pseudonymize data; never use real minor/personal data in demo fixtures, screenshots, logs, analytics, or sponsor reports. | Must |
| PRIV-002 | Guardian consent, legal basis, retention, rights handling, vendor processing, and DPIA require qualified legal/DPO approval before public minor-data processing. | Must |
| PRIV-003 | Voice capture is explicit and bounded, provides fallback, and is deleted after processing unless separate approved consent permits retention. | Production Must |
| PRIV-004 | No advertising trackers or sponsor access to identifiable learner data. | Must |
| PRIV-005 | Real-world weather (D-044) uses a coarse location only: the device's position with the browser's permission, rounded to a tenth of a degree, or a chosen city. The position is never stored or logged, the weather source is asked by the API and not by the learner's browser, readings are cached, live weather can be turned off, and it never affects learning outcomes. Vendor/licensing and legal/DPO review are still required before real learners use it. | Built; reviews open |

## Testing and quality

| ID | Requirement | Priority |
| --- | --- | --- |
| TEST-001 | Playwright projects cover iPhone/WebKit, Android/Chromium, tablet portrait/landscape, desktop Chrome/Chromium, Firefox, and Edge. | Must strategy |
| TEST-002 | E2E covers touch, navigation, map interaction, lesson completion, RO/HU, keyboard, accessibility, reduced motion, and virtual-keyboard-sensitive layouts. | Must |
| TEST-003 | Vitest covers deterministic domain rules, localization contracts, content validation, and browser-store validation/migration/reset; authorization/idempotency/server-authority integration begins with the pilot backend. | Must by phase |
| TEST-004 | Apply the canonical tiered matrix in `AGENTS.md`: 360/375 WebKit and 390 Chromium per affected change; full viewport/browser matrix by milestone/release. | Must |
| TEST-005 | CI blocks merge on formatting/lint, type safety, tests, build, and the agreed E2E smoke suite after initialization. | Must |
| TEST-006 | Domain tests replay every completion/reward/achievement/cinematic command and prove the second application is a no-op; property/boundary tests cover thresholds and maximum bridge stages. | Must |
| TEST-007 | Weather/audio/presentation failure tests prove lessons, progress, locale switching, and rewards remain functional and unchanged. | Must |

## Design Lab requirements

| ID | Requirement | Priority |
| --- | --- | --- |
| DL-001 | Compare A Flat Top-down Vector, B Isometric Podium, and C Premium Editorial through one shared interactive selector, not three applications. | Must |
| DL-002 | Every concept includes map, Podi and human character, mobile/desktop navigation, progress, checkpoint preview, and sample lesson screen at 360/390 and 1440 px in HU/RO. | Must |
| DL-003 | Final tokens have measured contrast; type has complete HU/RO glyphs and acceptable file size; icon, radius, elevation, and motion rules are recorded. | Must |
| DL-004 | Owner approval is recorded before final tokens/checkpoints/character direction are treated as implementation-ready. | Must |
| DL-005 | Podi is explored as an original friendly green dinosaur with a rounded minimal 2D vector silhouette; the Design Lab shows the default form and at least three interchangeable layered-SVG accessories without duplicating the base asset. | Must |
| DL-006 | Podi supports reusable expression/accessory slots and subtle blink, breathe, wave, walk, and celebrate states with static reduced-motion fallbacks; final art remains pending brand approval. | Must |

## Operational constraints

- Do not modify or commit `/reference`.
- Do not access unrelated projects or expose confidential materials/secrets.
- Do not initialize frameworks, install dependencies, create/push remotes, or deploy during Phase 0 without explicit approval.
- The demo deadline is 2027-03-31; reduce breadth before reducing mobile quality, accessibility, privacy, security, or test evidence.

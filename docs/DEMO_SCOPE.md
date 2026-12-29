# Proposed sponsor demonstration scope

Status: **Proposal requiring approval before implementation**

Target date: **2027-03-31**
Target size: approximately 15% of the envisioned product, expressed as one polished vertical slice rather than 15% of every module.

## Sponsor narrative

In an 8–12 minute resettable demonstration, the presenter starts on a real or mirrored phone, chooses Hungarian or Romanian UI, selects the “from zero” path, explores a vertically scrolling top-down POD map, opens a current checkpoint, completes one short bilingual lesson, receives deterministic accessible feedback and visible browser-persisted progress, and returns to the updated map. The presenter then shows the camp/opportunity story and clearly labelled synthetic impact panel before switching to the desktop composition. This narrative remains a proposal requiring approval.

## Included

- App shell: bottom navigation with safe areas at every size; on tablet and desktop the phone's screen is a 480 px column in the middle of the window (D-060, which withdrew the desktop sidebar).
- RO/HU localization and language switching.
- Short onboarding with purpose/daily-goal copy limited to what the demo actually uses.
- One illustrated top-down map region with 5–7 lesson stops plus a level podium; locked, current, and complete/replayable states; first 1–2 stops playable as approved.
- One pedagogically reviewed sample lesson with a stable full-screen shell and a small set of representative interactions (for example choice and typed/diacritic-aware response).
- Deterministic evaluation, feedback, retry, completion, and visible progress stored through a versioned browser `ProgressStore`, with reset/resume and storage-error recovery.
- Opportunity/camp narrative using approved copy without claiming unapproved eligibility.
- A sponsor impact/story panel using conspicuously synthetic aggregate data—never a claim of real outcomes.
- PWA-ready manifest/icon/standalone shell if achievable within M1; no offline progress synchronization.
- Loading, empty, offline/unavailable, and recoverable error states needed by included journeys.
- Automated responsive/cross-browser/accessibility/reduced-motion coverage and real-device checks.

## Explicitly excluded

- Production registration/login, guardian consent, real minors, or personal data.
- Real leaderboard, camp selection, eligibility, anti-abuse adjudication, or fairness policy.
- AI/robotic speech, voice cloning, speech recognition, pronunciation scoring, or microphone capture. Approved human-recorded playback may be added only as non-blocking enhancement with a written alternative.
- Full Level 1, school/job curricula, endless mode, review algorithm, conversational scenarios/dialogues, avatar wardrobe, certificates, messaging, notifications, or CMS. A single scripted conversation may enter scope only through explicit approval that removes comparable breadth; it must remain deterministic and use no external AI or speech APIs.
- Full Școală/Job worlds, broad cosmetic catalogue, or multiple cinematics. (Live weather was excluded here until the owner asked for it on 2026-12-22: D-044.) Concept A Evolution may supply the approved visual foundation without implying all evolution systems are demo scope.
- Real teacher/parent accounts and production sponsor reporting/export.
- Complex offline lesson/progress synchronization and push notifications.
- Separate NestJS API, Redis, queues, multi-service deployment, or heavy 3D/animation systems.

Excluded features may be represented in 2–3 clearly labelled future-concept screens (for example Podi dialogue or camp) only if approved, if they do not consume critical-path quality time, and if they do not imply working/approved functionality.

## Acceptance criteria

### Functional narrative

- From a clean/reset state, the approved demo script completes end to end without developer tools or manual data repair.
- Refresh/resume behavior is deterministic, and the presenter can reset safely.
- Lesson completion is derived by deterministic tested domain rules, not an arbitrary UI-only XP edit; browser persistence makes no production-security claim.
- Every claim and metric is either approved fact or visibly marked synthetic/demo data.

### Mobile-first mandatory gate

- The journey is designed and reviewed first at 360 and 390 px, then passes at 320, 375, 430, and 480 CSS px with no unintended page-level horizontal scrolling.
- Bottom navigation and sticky actions respect safe-area insets; every target is at least 44 × 44 CSS px.
- Primary journey actions are practical one-handed; no action/information depends on hover.
- The lesson is immersive and usable in portrait and landscape. Opening a text field with the virtual keyboard does not hide the field, feedback, or required action.
- The map uses normal vertical scrolling, jump-to-current, and touch selection without precision gestures or free pan/zoom; checkpoints expose state/name/action and have a keyboard/list alternative.
- iPhone Safari/WebKit and Android Chrome Playwright journeys pass, followed by checks on one real mid-range Android device and one older supported iPhone.
- Mobile usability failure blocks acceptance even if desktop passes.

### Tablet and desktop

- At 768 px and wider (tablet portrait and landscape, desktop to 1920 px) the phone's screen stands as a 480 px column in the middle of the window, with nothing beside it (D-060, which replaced the sidebar, expanded map and statistics panel planned here).
- Chrome/Chromium, Firefox, and Edge desktop journeys pass with keyboard, mouse, and visible focus.

### Localization and content

- The included journey works in Romanian and Hungarian; switching language preserves the safe journey state.
- No clipped/overlapping strings at target viewports or 200% zoom.
- Lesson content is approved by a Romanian-language pedagogy reviewer and native Hungarian reviewer; asset rights are documented.

### Accessibility and motion

- Included routes meet the agreed WCAG 2.2 AA review: semantics, labels, focus, contrast, reflow, keyboard, and status feedback.
- Correct/error/locked/current states never use color alone.
- `prefers-reduced-motion` removes non-essential movement without losing state or meaning.
- Automated accessibility checks have no untriaged serious/critical findings; manual keyboard and representative screen-reader checks are documented.

### Brand and assets

- Confirmed palette roles use `#127370`, `#FFC83D`, `#1E2A3B`, and `#FBF8F3` with measured WCAG 2.2 AA pairings.
- Only owner-approved logo exports and original/cleared character, map, icon, font, and media assets ship; each has a recorded source, owner/license, permitted use, and approval.
- The supplied `pod_logo.png` (in `Frontend/public/assets/brand/`; formerly `prototype/assets/brand/` and `design/assets/brand/`) is the official full logo; its commercial rights/provenance and final-use approval are recorded before shipping.

### Performance and reliability

- Representative mobile pages target Lighthouse performance 90+ where practical under the agreed mobile profile; any exception is measured, explained, and approved.
- No material layout shift from fonts, map, or media. Non-critical art/media is lazy-loaded and raster assets use AVIF/WebP where appropriate.
- The production build and agreed lint/type/unit/E2E suites pass. No open critical/high sponsor-journey defects remain.
- A rehearsed fallback (recording or static walkthrough) exists for venue/network failure without misrepresenting live functionality.

### Privacy and security

- Demo uses synthetic data only and collects no personal/minor data.
- Browser storage contains no secrets, identities, or personal/minor data; synthetic local state is editable by design and is not presented as secure or authoritative production progress.
- Security headers and a CSP-compatible no-inline-handler implementation are verified on the hosted preview.

## Approval checklist

Before implementation, record approval for:

- the included/excluded feature list and sponsor story;
- the sample lesson and reviewers;
- brand/map/Podi assets and licenses;
- original human-character assets, presenter/model releases, and the asset register;
- synthetic impact metrics and disclaimer language;
- hosting/access approach and budget;
- target phone/mirroring method, desktop/projector equipment, and venue connectivity.

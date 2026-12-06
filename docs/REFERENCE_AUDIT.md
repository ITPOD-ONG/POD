# Reference audit

Audit date: 2026-12-06. Files inspected locally and preserved unchanged:

- `reference/POD – Aplicația.html` — 84,977-byte standalone interactive prototype.
- `reference/POD_Ghid_Tehnic_Dezvoltare.docx` — 52,307-byte internal draft technical/project guide, version 0.1, November 2026.
- `reference/podi_chat.html` — 42,423-byte standalone conversational-learning prototype.

The DOCX was read as document XML from its ZIP container. Both HTML files were inspected as text and were not treated as trusted production code. No reference content was uploaded to an external service.

## Product and functional findings

The references describe three learning tracks:

1. Romanian from zero, with levels, sequential lessons, and a final test.
2. School/exam support for grades VI, VIII, and XII.
3. Job language across eight professions and multiple branches.

The prototype demonstrates a much wider product than the March sponsor demo should attempt: bilingual onboarding; RO/HU switching; a lesson path; choice, reverse-choice, fill, typing, ordering, listening, and speech concepts; daily challenge; review; endless practice; dialogues with Podi; XP, streak, badges, avatar/wardrobe, certificates; camp eligibility and a synthetic leaderboard; and a teacher/parent dashboard with sponsor-export messaging.

The technical guide adds proposed server domains, data entities, APIs, content workflow, security/privacy practices, analytics, media rules, and a phased product plan. It explicitly calls itself a draft and marks important product/legal choices as open.

## Prototype implementation audit

### What it proves well

- The POD value proposition and RO/HU pairing can be communicated interactively.
- The learning loop—show, ask, answer, feedback, progress—is understandable.
- Sequential lesson unlocking, map/checkpoint presentation, daily/review cards, and opportunity framing support a coherent sponsor narrative.
- It includes a mobile viewport declaration, a mobile bottom navigation below 860 px, safe-area padding, a 44 px avatar control, a full-screen lesson overlay, a reduced-motion media query, focus-visible styling, and a voice fallback concept.
- It provides broad sample content and configurable-rule candidates that can seed product conversations.

### Production limitations

- All UI, content, translations, business rules, and demo data are embedded in one HTML file.
- State persists in `localStorage` under `pod.app.v2`; there is no user identity, authorization, server persistence, versioned content, migration path, or concurrency model.
- Correctness, XP, daily cap, streak, eligibility, and ranking calculations are client-side and therefore untrusted.
- Navigation is in-memory tab switching rather than addressable routes; refresh/deep links and route-level loading/error boundaries do not exist.
- The file uses extensive string-generated HTML and 64 inline event handlers. That impedes strict Content Security Policy, type safety, component testing, and maintainability.
- Only five explicit `aria-label` occurrences were found across 62 literal button tags; many generated controls rely on visible text but complex map/lesson states need stronger semantics and announcements.
- One broad `max-width: 860px` media query collapses most layouts. There are no explicit 320 px, large-mobile, tablet portrait/landscape, or desktop-wide composition rules.
- Several target sizes are below the 44 px contract (for example 40 px close/swatch controls, small chips/segmented controls), and minimum height is inconsistent.
- The teacher table intentionally scrolls horizontally; this needs a mobile card/table strategy, explicit accessibility, and containment verification.
- The current path is a vertically indented list rather than the specified interactive illustrated map. Touch pan/zoom, keyboard map navigation, and a list alternative are not demonstrated.
- The lesson uses fixed/minimum heights and full-screen overflow without evidence for iOS dynamic viewport units or virtual-keyboard behavior.
- Reduced motion disables animation globally, which is directionally good but needs explicit final-state behavior and automated verification.
- Runtime-generated content and inline handlers make a strong CSP difficult. External Google Fonts add availability/privacy/performance considerations.
- Synthetic leaderboard and camp calculations can look real unless clearly labelled; they must never be confused with fair or approved eligibility policy.
- No manifest, icons, service worker, offline boundary, code splitting, asset pipeline, test suite, CI, or performance measurement exists.

## Technical-guide assessment

### Sound recommendations to retain

- Modular application boundaries, deterministic evaluation, versioned content, and configurable business constants.
- Server authority, PostgreSQL, idempotent attempts, and auditability as production/pilot requirements rather than sponsor-demo prerequisites.
- Bilingual content review, captions/transcripts, voice fallback, and privacy-conscious audio deletion.
- WCAG 2.2 AA direction, 44 px touch targets, optimized SVG/WebP/AVIF, lazy loading, and a 250 KB compressed initial-JS aspiration.
- EU-region/vendor review, pseudonymous leaderboards, no advertising trackers, and role/resource-level authorization.

### Recommendations to simplify or qualify

- A separate React SPA, NestJS API, admin app, Redis, BullMQ, Terraform, HLS pipeline, Storybook, and multiple observability services together are too much initial operational surface for one developer and a 15% sponsor demo.
- Use one root Next.js application first with browser persistence for synthetic demo state. Add authenticated database/server adapters, Redis/queues, or separate services only when approved production needs justify them.
- The guide's suggested digital-consent age and GDPR implementation details require legal/DPO validation; they are not accepted legal conclusions.
- PWA lesson caching and offline attempt synchronization are production features with conflict, privacy, and integrity risk. Phase 0 should preserve architectural seams and manifest readiness only.
- AI should not be described as autonomously deciding language correctness. Accepted variants remain authored/reviewed; any later semantic assistance requires an auditable, bounded design.

## Content audit

Level 1 has ten sample lessons with four words each. The police job track is considerably more detailed than the others; many other areas are outlines. The guide itself says prototype phrases were AI-assisted and need teacher, native-Hungarian, and domain-specialist review—especially medicine, police, gendarmerie, and domestic-violence content.

For the sponsor demo, use one small, reviewed, non-sensitive lesson rather than implying full curriculum coverage. Treat all existing names, dates, camp places, XP thresholds, rankings, certificates, testimonials, and reports as placeholders unless separately approved.

## Conversational prototype audit

`podi_chat.html` demonstrates useful modular content dimensions: child (7–12), teenager (13–19), and adult/job audiences; waiter and police profession examples; dialogue choices; typed answers; optional Hungarian assistance; vocabulary/grammar explanation cards; and Podi expression/gesture cues. Its inline dinosaur study also shows that one base character can change hats/outfits and react with blink, breathe, wave, point, think, nod, shrug, and celebration states.

The prototype is self-contained and makes no generative-AI request, but it does use browser speech recognition and speech synthesis for voice concepts. Those APIs vary by browser, may invoke platform/network services, and are excluded from the approved deterministic demo architecture. The reusable product idea is the scripted scenario/state model, not the voice implementation.

Implementation concerns that must not be copied:

- extensive `innerHTML` and inline handlers, including user-entered names rendered into generated markup, create DOM-XSS/CSP risk;
- answer checking normalizes text and then accepts substring matches, which can create false positives; authored whole-answer/token rules are required;
- voice scoring is a simple word-overlap threshold and is not pedagogically validated;
- external Google Fonts, emoji-like controls, limited ARIA coverage, and a fixed full-height/overflow shell need replacement for privacy, icon consistency, accessibility, and virtual-keyboard behavior;
- content, rendering, state, evaluation, and animation are coupled in one script; there is no versioned schema, persistence boundary, routing, or automated test suite.

Map the useful capabilities into `ScenarioDefinition`, `ScenarioStep`, `ConversationSession`, deterministic `ScenarioEvaluator`, and a separate accessible renderer as specified in `docs/ARCHITECTURE.md`. Age/profession differences stay in versioned synthetic content. A sponsor-demo scenario is added only after scope and content approval; it remains scripted, resettable, and independent of external AI or speech APIs.

## Audit conclusion

The references are valuable as a product narrative and requirements source, but the prototype must not be evolved directly into production. Rebuild the approved vertical slice with component, localization, deterministic domain, replaceable storage, test, privacy, and mobile-first boundaries; introduce server authority before any real multi-user pilot. Keep the original artifacts read-only.

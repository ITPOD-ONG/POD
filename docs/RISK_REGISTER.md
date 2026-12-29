# POD risk register

Scale: probability and impact are Low/Medium/High. Owners are roles until named individuals are assigned.

| ID | Risk | P | I | Mitigation / trigger | Owner |
| --- | --- | --- | --- | --- | --- |
| R-01 | Demo scope remains unapproved or expands late | H | H | Approve `DEMO_SCOPE.md` by 2026-12-18; after 2027-02-26 trade scope one-for-one and protect stabilization | Product owner |
| R-02 | Solo-developer capacity cannot cover the reference guide's breadth | H | H | Deliver one vertical slice; single deployable architecture; defer NestJS/Redis/queues/CMS/voice/offline | Product + tech |
| R-03 | Mobile becomes a late desktop adaptation | M | H | Binding mobile-first DoD, mobile evidence in every UI PR, mobile Playwright projects and real-device gate first | Frontend/QA |
| R-04 | 320 px, safe-area, landscape, or virtual-keyboard defects block lesson use | M | H | Dedicated responsive/keyboard scenarios; dynamic viewport strategy; real iOS/Android testing by M4 | Frontend/QA |
| R-05 | Interactive map is slow or inaccessible | M | H | Single-axis top-down scroll, no free pan/zoom, bounded SVG/tiles, semantic checkpoints, list alternative, profiling | Design/frontend |
| R-06 | Unreviewed AI-assisted RO/HU content harms trust | H | H | One small approved lesson; teacher + native Hungarian review; specialist review for sensitive domains | Content owner |
| R-07 | Final brand/Podi/human/map assets or rights arrive late | M | H | Asset register in DL0; owner-supplied/commissioned originals; labelled placeholders; freeze approved direction before M1 | Design/product |
| R-08 | Demo metrics/leaderboard are mistaken for real impact or fair policy | M | H | Use explicit synthetic labels; exclude real ranking/eligibility; review sponsor script and reset state | Product/legal |
| R-09 | Minor-data/guardian rules are implemented from assumptions | M | H | Synthetic demo only; legal/DPO decision before real identity; DPIA/data inventory before pilot | Legal/DPO |
| R-10 | Recorded audio lacks performer rights, pronunciation approval, accessible fallback, or efficient delivery | M | H | Stable audio manifest; signed releases; RO/HU review; written alternative; optimized files; exclude AI speech, cloning, recognition, and microphone capture | Product/content/accessibility/legal |
| R-11 | Browser demo state is edited or corrupted | M | M | Synthetic/no-value state only, versioned validation/migration/reset, deterministic rules, storage failure tests; server authority required before pilot | Frontend/security |
| R-12 | Performance degrades from art, fonts, JavaScript, or animation | M | H | Budgets in M1, SVG/AVIF/WebP, code splitting/lazy loading, CSS motion, Lighthouse and real-device profiling | Frontend |
| R-13 | Cross-browser gaps, especially iOS WebKit | M | H | WebKit and Android Playwright from M1; real-device checks before release; feature detection/fallbacks | QA/frontend |
| R-14 | Accessibility defects are discovered at the end | M | H | Semantic primitives, automated checks per PR, manual keyboard/screen-reader/zoom reviews during M2–M4 | Frontend/QA |
| R-15 | Offline/PWA ambition causes data conflicts or schedule loss | M | H | Manifest/installability only; defer complex offline sync; document version/idempotency/privacy seams | Tech/product |
| R-16 | Sponsor venue network/device fails | M | H | Rehearse target equipment, deterministic local/reset mode where approved, fallback recording/static walkthrough | Demo owner |
| R-17 | Soft 3D/clay assets or cinematics exceed mobile memory/bundle budgets | H | H | Asset budgets, lazy loading, pre-rendered layers, flat fallback, reduced-motion/static summary, real older-device profiling | Design + frontend |
| R-18 | Retried events duplicate XP, bridge planks, cosmetics, or milestone scenes | M | H | Stable operation/grant/event keys, append-only ledgers, idempotent reducers, replay tests and migration tests | Domain + testing |
| R-19 | Live weather leaks location or makes learning depend on a vendor | M | H | Since D-044 live weather is on by default: the device's position only with the browser's permission, rounded to a tenth of a degree, never stored or logged; the API asks the vendor, not the learner's browser; caching and a labelled estimate as fallback; can be turned off; no progress coupling. **Still open:** DPO review (minors) and vendor licensing | Product + DPO + tech |
| R-17 | Confidential references or secrets enter Git/services | L | H | Ignore `/reference` and env files, local inspection only, secret scanning and diff review | All/security |
| R-18 | Prototype's inline/client-only architecture is reused directly | M | H | Treat it as specification only; rebuild with CSP-compatible components, typed modules, routes, and tests | Tech lead |
| R-19 | Desktop composition is merely stretched mobile UI | M | M | Closed by D-060: there is no desktop composition; the phone's screen is shown at its own width (a 480 px column), never stretched | Design/frontend |
| R-20 | Timeline has insufficient stabilization | M | H | Feature freeze 2027-03-16, two-week M5, weekly critical-path review, remove breadth before quality gates | Product/tech |
| R-21 | Three Design Lab concepts become three maintained implementations | M | H | One shared selector/content/state model; concept-specific tokens/renderers only; select and freeze one direction at DL0 exit | Design/tech |
| R-22 | Visual direction imitates a competitor or looks generically AI-made | M | H | Anti-imitation checklist, original-asset policy, independent review, owner approval before implementation | Design/product |

## Escalation thresholds

- Any high-impact risk that becomes likely or blocks the critical path is reviewed in the next working session, not deferred to sprint end.
- Security/privacy incidents, accidental personal data, secret exposure, or reference-material transmission stop affected work immediately and follow the incident process.
- If reviewed bilingual lesson content or scope approval is not available by M1 exit, replace breadth with a smaller explicitly provisional story; do not fabricate approval.
- If real-device access is unavailable by 2027-03-01, record it as a release blocker and arrange devices/testing service rather than treating emulation as equivalent.

## Review cadence

Review weekly through the sponsor demo. Close a risk only with evidence; when a risk materializes, create a tracked issue/decision and update probability, impact, owner, and mitigation.

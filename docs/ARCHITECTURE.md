# POD target architecture

## Architecture decision summary

POD is two independent npm projects (D-037, ADR-0003): an **Angular 22 application** in `Frontend/` (strict TypeScript, standalone components, signals, zoneless, plain CSS with centralized design tokens, no SSR) and an **Express 5 API** in `Backend/` (strict TypeScript, ES modules, `pg` with parameterized SQL, zod, no ORM) on **PostgreSQL 18**. Domain rules are framework-independent TypeScript modules.

The demo uses synthetic data only. PostgreSQL holds the versioned content, imported from `content/`, and since D-039 the accounts and each account's saved progress. Learners sign in with an email address and a password; the session is an HTTP-only cookie. Roles, password reset, server-side checking of answers, NestJS, Redis, queues, a separate admin app, production infrastructure, and complex offline synchronization are deferred.

## Context

```text
Mobile / tablet / desktop browser
        |
        | HTTPS, accessible responsive UI
        v
Angular application (Frontend/)
  - mobile-first shell, HU/RO/EN interface, the learning map
  - pure deterministic evaluation/progression (core/domain)
  - ProgressStoreService (browser storage, synthetic only)
        |
        | /api/v1, JSON { success, payload }
        v
Express API (Backend/)
  - route -> middleware -> controller -> service -> repository
        |
        v
PostgreSQL (versioned synthetic content; accounts, sessions and saved progress)
```

### Accounts and saved progress (D-039, D-040, D-041, D-042)

- **Session:** signing in sets `pod_session`, an opaque token in an HTTP-only, `SameSite=Strict` cookie scoped to `/api` (`Secure` in production). The API keeps only its SHA-256 (`user_sessions`), extends it on use and forgets it at sign-out. `requireAuth` guards every route except the health check and signing in; `sameOrigin` refuses changes started by another site.
- **App:** `AuthService` (core) asks `GET /auth/me` once at startup; `authGuard` admits signed-in learners and sends everyone else to `/login?returnUrl=…`; the interceptor signs the app out on a 401. Nothing about the account is written to browser storage.
- **Progress:** `user_progress` holds one JSON document per account and area, with the count of its saves (`revision`). The map (`MapStore`) loads its document with its lessons and saves changes after a short delay, and at once when the page is hidden; the document holds the lessons, XP, streak, Podi, treasures, the character, the learning path's record, the language chosen, the learning time of the last day learned on (D-048) and the learner's settings (sound, animations, detail: their browser keys are the device's working copy, filled from the account and removed at sign-out). A new account's map starts from nothing (`startProgress`). The development lesson (its page is removed, D-056; its document is still kept) and the roleplay keep their browser keys and formats: `ProgressSyncService` fills them from the account after sign-in, sends each write, and clears them at sign-out; whatever the device held that is not this account's own (from before accounts, or another account's) is removed, never shown or saved.
- **Several devices (D-040):** the account's document is the truth. `GET /progress/:scope` returns `{ state, revision }` (revision 0: nothing saved); `PUT` sends `{ state, baseRevision }`, the revision the device last read or saved, and is answered with the new revision, or with 409 when another device saved since. A refused device reads the account again and continues from it: the map through `MapStore.takeAccount()` (the page applies it once no overlay is open, with a toast), the two browser keys through `ProgressSyncService` (which tells `ProgressStoreService` to read its key again). A page that is shown again asks the account whether it moved on (`refresh`, at most once in 15 seconds). A save the server could not be reached for is sent again with growing pauses while the page is open.
- **No network (D-041):** every change is written to the device at once and removed when the account has it: one record per area (`PendingProgressService`, keys `pod.progress.pending.<area>.v1`, tagged with the account's id). The map's record holds its unsent document, the account's revision and document it was made on; the lesson's and the roleplay's only mark their browser key as unsent. What waits is sent when the network returns (`online`), when the page is shown again, on a growing timer, and by the next visit (`MapStore` at load, `ProgressSyncService.hydrate`). When the account moved on meanwhile, the map's two documents are put together by `mergeMapSaves` (`features/map/services/map-save.ts`: nothing earned is lost, XP and a day's learning time are never added up, the learner's own choices win where this device changed them) and the roleplay's by `mergeRoleplayProgress`; for the development lesson the account's stands.
- **Opening with no network (D-042):** the production build registers Angular's service worker (`Frontend/ngsw-config.json`, `provideServiceWorker` in `app.config.ts`; not in development). It prefetches the app's files and keeps `GET /map/lessons` when read (network first, the kept copy after 5 s or with no network). It keeps nothing of an account. With no network it answers an API request with 504, which the app treats like no answer (`isUnreachable`). `AuthService.restore()` then opens the app for the account whose id the device holds (`pod.progress.owner.v1`), with `offline` set and no other detail; `confirm()`, called by the shell when the browser is online again, asks the server, and a 401 on any other request signs the app out as always. `MapStore` starts from `PendingProgressService.mapSnapshot` (the account's document at its last known revision) when the account cannot be read, and from the pending record on top of it; the two browser keys carry their last synced revision (`syncedRevision`). A host must serve `ngsw-worker.js`, `ngsw.json` and `index.html` uncached, over HTTPS, and answer every page address with `index.html`.
- **Trust:** the documents are the app's own versioned formats and are validated again when read, like values from browser storage. The server stores what the app reports and does not yet re-check answers. A real multi-user pilot makes the server authoritative for attempts and progress while reusing the domain contracts.

### Interface language (D-043)

- `InterfaceLocaleService` (core) holds the one language of the sign-in pages and the learning map: English, Romanian or Hungarian, stored on the device as `pod.locale.v1`. English applies until one is chosen. An address's `?lang=` decides that visit only and is not stored.
- The map's saved document carries the learner's choice (`lang`). A choice made on the sign-in pages waits as `pod.locale.choice.v1` until `MapStore` takes it for the account; otherwise the account's language replaces the device's.
- `LanguageMenuComponent` (shared) is the only control: on the sign-in pages and in the map's settings sheet, which the gear opens (D-047).
- Lesson content exists in Hungarian and Romanian only. `contentLocale()` gives the language to read it in (Hungarian under the English interface), and the content is marked with its own `lang`.
- The map's world selection and each tab of a world have an address (D-059): `core/domain/map/map-address.ts` names them, one route serves them all so the visit survives a change of address, and `MapAddressService` keeps the page and the browser's history together. Whatever opens over the map has no address. A new page address also goes in the edge's `PAGES`.
- No address decides the language: the development lesson's `/hu` and `/ro` pages are removed (D-056).

## Repository shape

```text
Frontend/
  src/app/core/        domain rules (domain/), guards, API and progress services
  src/app/features/    lazy-loaded pages: auth (/login, /register), map (/worlds, the home page, and /ro-zero/<tab>), not-found
  public/              approved fonts, icons and brand files
  e2e/                 Playwright journeys and the map's reference snapshots
Backend/
  src/                 routes, middleware, controllers, services, repositories, validators
  sql/                 numbered, forward-only migrations
  scripts/             migrate and content import
  tests/               API and repository tests against a test database
Edge/                  the one public address (D-053, proposed): a Cloudflare Worker that serves the frontend's build
                       and passes /api on to the API
content/               synthetic versioned content imported by the API
```

The frontend's dependency direction (features -> shared -> core) is enforced by ESLint. There is no monorepo tooling or workspace; `Edge/` is a third npm project.

## Module boundaries

| Module | Responsibility | Must not own |
| --- | --- | --- |
| Demo shell/preferences | Locale, synthetic persona selection, reset | Authentication or personal data |
| Content | Tracks, levels, lessons, exercise definitions, translations, media metadata, versions | Per-user progress |
| Learning | Sessions, attempts, evaluation, lesson completion, review scheduling | Authentication or presentation |
| Conversation | Scenario state machine, branching, typed-answer rules, assistance/explanations, character cues | Generative AI calls, speech APIs, or rendering |
| Podi outfit | Pure contextual layer selection from age/track/profession/activity | Character drawing or manual wardrobe UI |
| Audio | Stable content IDs, recording metadata, rights/review state, delivery-asset resolution | AI speech, voice cloning, speech recognition, or raw filename coupling |
| Avatar | Validated appearance, equipped/owned cosmetics and cross-world persistence | Learning correctness or Podi outfit rules |
| Worlds/regions | World definitions, prerequisites and deterministic region projections | Weather, animation or navigation state |
| Rewards/achievements | Idempotent XP, bridge, collectible, cosmetic, achievement and event ledgers | Toasts, cinematics, confetti or rendering |
| Weather/presentation | Atmospheric snapshots and preferences | Learning, XP, completion or unlock decisions |
| Progress | Deterministic demo projection and `ProgressStore` port | Production security claims or unapproved mechanics |
| Opportunities | Approved camp/opportunity information and later eligibility | Unapproved fairness policy |
| Reporting | Aggregated, disclosure-controlled impact views | Raw learner exports to sponsors |
| Notifications | Template/preferences/delivery adapters | Learning-state decisions |

Domain modules expose typed functions/use cases. UI and storage adapters depend on those contracts, never the reverse. UI components receive view models, not storage records. API endpoints are added only when the demo has a real server-side need.

## Frontend architecture

### Shared composition

- Small/standard/large mobile (320–375, 375–430, and 430–480 px): safe-area bottom navigation, compact header, single-column prioritized content, immersive lessons, and controls with at least 44 × 44 CSS px interaction areas.
- Tablet and desktop (481 px and wider): the same screen as a 480 px column in the middle of the window (D-060). The page (`body`) is the column (`Frontend/src/styles.css`); what stays fixed on the screen is kept over it (`Frontend/src/app/features/map/styles/frame.css`).

Routes and domain use cases remain the same. There is one layout, not a mobile and a desktop application.

### State

- `/hu/...` and `/ro/...` URL segments own shareable locale/navigation state; the proposed first visit honors a supported browser language and otherwise falls back to HU pending D-020 approval.
- Synthetic content is validated on import into PostgreSQL and served by the API; the frontend reads it only through its services.
- Local component state represents ephemeral interaction.
- A lesson-session state machine manages the active exercise, feedback, and retry flow and calls deterministic domain evaluation.
- A conversation-session state machine interprets versioned scenario steps and emits render-neutral turns, available actions, assistance, explanations, and expression/gesture cues.
- The selected locale and progress are persisted through the demo storage adapter; no identity/session token exists.

### Interface languages (D-051)

- **Two types, on purpose.** `Locale` (`hu`, `ro`, `en`) is the interface language; `ContentLocale` (`hu`, `ro`) is a language authored content exists in (`core/domain/locale.ts`). Interface tables are `Record<Locale, …>`; content records are `Record<ContentLocale, …>` and are read with `contentLocale(locale)`, which maps English to Hungarian, the familiar language of the Romanian world. The compiler rejects an interface language used to index content.
- **One choice for the whole app.** `InterfaceLocaleService` (core) holds the language asked for in the address (`?lang=`) or chosen earlier on the device (`pod.locale.v1`). The sign-in pages default to English without a choice; the map falls back to the account's registered language, then Hungarian. `MapStore.setLang()` and the sign-in pages' menu both save through it; `MapDocumentService` and `authPage()` keep `<html lang>` in step.
- **Account language.** The API stores `en`, `hu` or `ro` at registration and has no endpoint to change it; the frontend never writes it after registration.

### Learning map

Use a vertically scrolling orthographic top-down map. Lightweight SVG/optimized tiles provide terrain; real semantic buttons provide 5–7 lesson stops plus a level podium. Keep node data (`id`, coordinates, state, content reference) separate from geometry and render a list alternative from the same model. Provide auto-scroll/jump-to-current. Do not implement free pan, zoom, canvas, WebGL, or heavy 3D for the demo.

The learning path (D-038, Proposed) divides each of the eight lesson checkpoints into a chapter of lessons, drawn as stones on the road, with a teaching page per chapter. A chapter's number of lessons is data (five; three in Greetings since D-061). Its rules are framework-free modules in `Frontend/src/app/core/domain/map/` (`lesson-path.ts` structure, `lesson-progress.ts` order and unlock, `world-space.ts` coordinates, `chapter-content.ts` the teaching-content schema); the map's state service applies them and the components only draw. `?path=classic` keeps the former map. The path's record is saved with the account in the map's document (D-040). Where each part is, how to extend it and the notes for a later server side are in `docs/LEARNING_PATH.md`.

### Viewport and input

Use mobile-first styles, dynamic viewport units with fallbacks, safe-area insets, scroll-padding for sticky regions, and resilient input placement. Never infer touch from viewport alone; support coarse/fine pointer, keyboard, and touch concurrently. No capability depends on hover.

## Modular conversation engine

The audited `reference/podi_chat.html` is a product/interaction study, not reusable production code. Preserve its useful content dimensions without copying its inline-script architecture:

- `ScenarioDefinition`: stable ID/version, audience band (`child`, `teen`, `adult`), optional profession/track, supported locales, learning objectives, and ordered/branched steps.
- `ScenarioStep`: localized Podi/human turn, choice, typed response, vocabulary/grammar explanation, assistance, or completion; optional expression/gesture cue is presentation metadata.
- `ConversationSession`: current step, deterministic attempt count, selected choices, normalized typed answers, and completion outcome. It contains no HTML and invokes no network model.
- `ScenarioEvaluator`: reuses explicit normalization and accepted-answer rules from the lesson domain. Match whole normalized answers/tokens or declared patterns; never use unchecked substring matching.
- `ConversationRenderer`: mobile-first dialogue/lesson UI with semantic buttons/fields, keyboard-safe layout, accessible status announcements, and static reduced-motion character states.

Audience and profession variations are content/configuration, not separate applications or forks. Hungarian help is a localized assistance field, not machine translation. For the sponsor demo, an approved scenario is fully scripted and synthetic; choice and typed-answer transitions are deterministic. Browser speech recognition, speech synthesis, external AI, voice cloning, and microphone capture are excluded. Optional human-recorded playback resolves through the stable media manifest and always has a text alternative.

## Podi outfit and recorded-audio contracts

`PodiOutfitSelector` is a pure function of approved context (`ageGroup`, `trackId`, optional `professionId`, `activityId`) plus a versioned outfit catalogue. Precedence is activity override → profession → track → age group → default. It returns layer/accessory IDs, never SVG markup, and always has a reviewed fallback. Manual cosmetics may later provide an explicit override, but contextual automatic selection remains the default behavior.

Human-recorded audio is addressed through stable IDs such as `audio_example_greeting_ro_001`. Lesson, vocabulary, exercise, and conversation content store only `audio_asset_id`. A versioned manifest resolves that ID to locale, script, speaker/voice-talent reference, rights/release status, pronunciation and technical review status, source master, delivery filename, format, duration, and checksum. Missing/unapproved audio degrades to visible text; playback never gates progress. The architecture excludes AI speech generation, voice cloning, speech recognition, microphone capture, and pronunciation scoring.

## Core progression contracts

These are framework-independent domain contracts. Exact XP, bridge, threshold, and reward values remain versioned configuration rather than component constants.

```ts
type WorldId = 'ro_zero' | 'school' | 'job'
type Locale = 'ro' | 'hu'

interface AvatarProfile {
  version: number
  appearance: Record<string, string>
  equippedCosmeticIds: string[]
}

interface WorldProgress {
  completedLessonIds: string[]
  xp: number
  bridgeContributionIds: string[]
}

interface RewardGrant {
  grantKey: string
  sourceEventId: string
  kind: 'xp' | 'bridge' | 'collectible' | 'cosmetic' | 'region'
  targetId: string
  amount?: number
}

interface ProgressState {
  schemaVersion: number
  contentVersion: string
  locale: Locale
  avatar: AvatarProfile
  worlds: Partial<Record<WorldId, WorldProgress>>
  rewardLedger: Record<string, RewardGrant>
  achievementIds: string[]
  consumedCinematicEventIds: string[]
  collectedItemIds: string[]
}
```

### Avatar customization and persistence

- Validate appearance/cosmetic keys against a versioned catalogue; unknown or withdrawn values fall back without corrupting progress.
- Persist one avatar at profile scope so all worlds share it. Weather gear is derived presentation and is not saved as ownership/equipment.
- Equipping requires ownership unless the item is in the approved starter catalogue. Unlocking and equipping are separate commands.

### Lesson completion and XP

- `completeLesson({ operationId, worldId, lessonId, contentVersion, result })` is a pure transition over prior state plus versioned rules.
- A stable completion/event key makes retrying the same operation safe. Replays may update explicitly approved best-attempt fields but cannot repeat first-completion XP, bridge, unlock, collectible, cosmetic, achievement, or cinematic grants.
- Correctness and completion are calculated before presentation. XP configuration consumes domain results; animation, weather, local time, and render state are never inputs.

### Worlds, regions, and bridge

- `WorldDefinition` owns ordered regions and lesson references. Each `RegionDefinition` declares deterministic prerequisites such as completed lesson/test IDs or bridge stage—not UI coordinates.
- Region state (`locked`, `available`, `current`, `complete`) is projected from progress and content. Maps render that projection and cannot directly unlock regions.
- Bridge construction is a projection of unique `bridge` grants. Each plank/contribution has a stable ID and source; counts cannot exceed the configured stage and do not depend on animation completion.

### Rewards, collectibles, achievements, and cinematics

- Every grant has a stable `grantKey`, for example `lesson:first_complete:ro_zero:lesson_001:v1`. The reward reducer ignores an existing key.
- Achievement rules are pure predicates over the new domain state and triggering event. A recorded achievement ID prevents repeated triggers.
- Discoverable surprise collection is a command with a stable item/source key and region-availability check. Cosmetic ownership is a set; duplicates are no-ops.
- A rare achievement may emit a `CinematicEvent` with a stable event ID. The UI records it as consumed before or atomically with acknowledgement; played, skipped, failed, reduced-motion, and static-summary paths consume the same event without changing the achievement.

### WeatherProvider

```ts
interface WeatherProvider {
  getWeather(regionId: string, now?: Date): Promise<WeatherSnapshot>
}
```

Start with a seeded `SimulatedWeatherProvider` and neutral fallback. A future live provider is enabled only by explicit opt-in and policy approval, uses coarse city choice rather than GPS by default, is cached/time-bounded, and never writes learning progress. Day/night and season are presentation snapshots that render independently of provider availability.

**The learning map's weather since D-044** (the interface above is the earlier Next.js design and no longer exists):

- **Rules:** `Frontend/src/app/core/domain/map/weather.ts`, pure functions over an immutable state. It holds the estimate (the former simulation), the real reading when one is known, the place (the device's rounded position, or a chosen city) and which of them the map shows: `live`, `simulated`, `manual`, or `fallback` (live wanted, not readable). `conditionOf` maps the weather source's WMO codes to the map's seven conditions.
- **Device:** `DeviceLocationService` asks the browser for the position and returns it rounded to a tenth of a degree; nothing finer leaves it. `MapWeatherApiService` reads `GET /api/v1/weather`. `MapStore` owns the state: it asks at start, every 15 minutes, on return of the page or the network, and takes a reading only for the place it was asked for. `MapDocumentService` reads the device's clock every 30 seconds while the page is visible. The weather signals compare by value, so a clock tick that changes nothing does not draw the map again.
- **API:** route → `WeatherController` → `WeatherService` (rounds the position, caches per rounded position in memory, serves a stale reading for up to an hour when the source fails, else 503) → `WeatherRepository` (the only code that calls the weather source, Open-Meteo, with a 5 s limit). Signed-in accounts only. Coordinates are never logged.
- **Never stored:** no weather or position in browser storage, in the saved progress or in the service worker's cache. With no network the map shows the estimate.
- **Never an input to learning:** unchanged from D-024.

### Phase 3 world integration

1. Define a typed `WorldMap` per learning world. Each region has an entrance, and transitions refer to destination entrances by stable ID. A client container calls `enterWorld` and passes the result and the current learning snapshot to `useWorldNavigation`. Render the same location restrictions for the map and its accessible list. Interpret returned movement, lesson, building, discovery and transition intents by ID. Discovery IDs are stable and deduplicated within the navigation session. Persistent reward consumers should use the event ID as their idempotency key.
2. Call `selectWorldScene` with that position, current progress, and explicit local minute, season, weather and resident definitions. The simulation derives time of day unless a caller supplies it. Schedule and temperature thresholds are illustrative configuration. Rain, snow, temperature extremes and explicit hazards send scheduled outdoor activity indoors. The simulation projects lighting and ambience IDs and only reads the location and lesson gates. XP, lesson access and rewards stay with the education domain.
3. Use `selectCinematicCues` after milestones and on load to find eligible, unconsumed events. Freeze navigation from the call to `start` until the scene resolves. `useCinematic` records the claim in `ProgressStore` before presentation. Use its summary phase for reduced motion. Report finish, skip or failure and apply `useWorldNavigation.restore` to the captured anchor before acknowledging `restored`. If progress was reset, initialize navigation at an available entrance. A reload after claiming an event consumes it even when the scene had not finished.
4. Create one browser audio service per mounted application shell using `createBrowserAudio`. Supply a resolver for approved local assets and use `resolvePlayableAudio` to verify voice metadata first. Bind `useAudioSettings` to the controls and invoke activation from a direct gesture. The mixer keeps one track per channel, persists volumes and mute separately from progress, ducks non-voice audio during a recording, pauses long audio on tab hide and drops transient effects. Dispose the service with its shell. Missing or blocked audio leaves the experience usable with text.

Use the prop types in `src/features/world/contracts.ts` for renderers. The existing development lesson is the live browser integration for progress writes. World, audio and cinematic renderers can attach to these contracts when approved. Browser progress mutations use transactional read–reduce–write through `ProgressStore.update` and a shared Web Lock where supported. The synchronous fallback serializes calls in the same JavaScript context. Cross-tab serialization on browsers without Web Locks and server authority for a real pilot remain outside the synthetic store's guarantees.

### Phase 4 educational integration

1. Use `importContentTemplates` to validate all seven authoring CSVs. It compiles validated exercises and conversation graphs and exports eligible audio metadata. The development route renders the explicitly illustrative lesson. Reviewed content must pass its own publication and asset approval process.
2. Use `selectNextExercise` with the available exercise pool, progress and an injected clock. Pass solved exercise IDs for the current session to exclude them from the next selection. Proficiency, review urgency, mistake history and prior encounters affect ranking. Ties follow authored exercise order.
3. Use `recordExerciseAttempt` and `completeEducationalLesson` inside `ProgressStore.update`. Use a new opaque session ID per run and reuse an attempt ID when retrying the same write. The commands evaluate authored responses and scope evidence to the same lesson, version and session. The existing progression ledger owns XP, bridge and region rewards. Raw text responses are discarded. The synthetic browser store is client-controlled. A real pilot must evaluate trusted content and issue rewards server-side.
4. Use `selectLearningStatistics` and `selectReviewFeedback` for progress views. Accuracy is the share of fully correct attempts. Streaks use the Europe/Bucharest study day. The scheduler uses configurable review intervals, defaults to repeat review sooner after mistakes, and preserves historical mastery. Version 2 preserves the prior profile, unlocks, rewards and seen cinematics. Historical activity dates and vocabulary data were absent from older saves.
5. Select dialogue by world, age band, proficiency and optional category with `selectConversations`. Open only eligible authored scenarios and pass the current turn into `advanceConversation`. Use the step's Hungarian help or bilingual hint for recovery. Use the approved audio manifest for voice or listening and retain text guidance. Dialogue playback, a mastery dashboard and the full set of exercise renderers remain future UI integration.

The development lesson uses the existing choice and text controls. Exercise feedback carries authored RO/HU explanations, optional spelling guidance and partial scores for structured answers. Podi feedback events are available from the educational commands and review selector. They carry content IDs and outcomes for future renderers.

### Phase 5A dragon asset integration

1. Keep the approved map and its nine ordered slots. The verified prototype order is `l1,l2,l3` in the village, `l4,l5,l6` in the fields, `p1` at the river and `l7,l8` in town. Camp has no lesson checkpoint. These are map slots rather than application lesson IDs. Bind reviewed runtime lessons with `bindRoZeroCompanionJourney`. Use the same catalogue for `BrowserProgressStore` and `completeEducationalLesson`. The app currently binds only `l1` to the illustrative greetings lesson. Growth at checkpoint N follows verified completion of checkpoint N−1. The level test therefore precedes rideable wings, and completing town checkpoint 8 unlocks flight at checkpoint 9. Keep the runtime bridge and lesson predicates as the authority for access.
2. Use `selectCompanionScene`, `CompanionRendererProps` and `companionChoreography` in `src/features/world/companion.ts`. Register one approved art variant for each `EvolutionStage`. Keep the persistent character ID `podi` and learner avatar config. Supply hands, arms, ground, saddle or back, and camera focus anchors in a shared world coordinate system for the chosen pose. The egg and hatchling still use the same educational helper events. During a transformation use the cue's `fromStage` and `stage` for the two appearances.
3. Use one `useCompanionSequence` per mounted map. After the verified lesson transaction, pass current navigation, the existing `WorldMap`, eligible achievement scene definitions, and the next checkpoint request. For cross-region travel supply actual bridge or transition location IDs in `via`. Supply `checkpointOrder` using real map location IDs in verified journey order, and optionally pass an approved `routeGeometryId`. Keep the origin until the runner returns `arrived`, then apply its validated position and dispatch its navigation intents. A blocked or cancelled trip keeps the origin. Flight uses the same access checks as walking.
4. Bind renderer callbacks by cue ID or `podi.evolve.<stage>` and by `podi.travel.<mode>`. Optional travel animation overrides are set per mode. Return a promise that resolves when the scene or static summary finishes and stop all effects when its signal aborts. Use `summary` for reduced motion. Pass `environment.animations.outdoorActivities` as `outdoorsAllowed`. Skip settles the current scene and continues. Cancel aborts the sequence. A missing, failed, or timed-out travel renderer yields static arrival when access is still valid. Configure playback timeout to the approved timings.
5. Register approved sound assets as a `CompanionAudioAssets` map and pass each cue and playback signal to `playCompanionCue` on the existing audio engine. The service uses the effects channel and its existing mute, gain, and voice ducking. Aborting a scene cleans up its own effects. Unregistered cues are silent.
6. Progress v3 saves the earned stage and one ceremony record per reached stage. A pending ceremony can be claimed once. If a browser closes after claiming, the next load renders the earned stage immediately and exposes the interrupted claim through `recoverable` without replaying it automatically. After showing a static acknowledgement, use `settleEvolution` with that claim ID and `interrupted`. An explicit replay of a settled ceremony carries no learning side effects. Migration backfills prior earned stages from the completed-lesson ledger and marks ceremonies historical.

### Bilingual content and audio loading

- `ContentRepository.loadWorld(worldId, contentVersion)` returns schema-validated locale-neutral records with RO/HU fields; `LocalizedContentView` selects a locale and reports missing keys instead of silently accepting gaps in approved content.
- IDs remain stable across translations. Locale switching changes presentation only and does not create attempts or rewards.
- `AudioAssetResolver.resolve(audioAssetId, locale)` returns only approved manifest entries and an optional delivery URL. Playback failure returns text/transcript and never blocks completion.

### Versioned persistence and idempotency

`ProgressStore` persists a validated envelope and serializes writes. Migrations are ordered pure functions by `schemaVersion`; incompatible/corrupt synthetic demo state can be backed up for diagnostics and reset visibly. Store domain ledgers and user choices, not derived region states, bridge percentages, weather snapshots, animation queues, or asset URLs.

All state-changing domain commands accept an operation/event ID. Apply a transition once, save the resulting state, then render effects from emitted events. Unit tests replay every command/event at least twice and assert identical state after the first application.

## Demo persistence and deterministic integrity

`ProgressStoreService` (`Frontend/src/app/core/services/`) is asynchronous so callers do not depend on Web Storage:

```ts
class ProgressStoreService {
  load(): Promise<ProgressState>
  update(reducer: (state: ProgressState) => ProgressState): Promise<ProgressState>
  reset(): Promise<ProgressState>
}
```

It uses a namespaced/versioned key, validates reads, migrates or resets incompatible state, handles unavailable/quota-failed storage, and serializes writes. It stores locale, content version, completed demo lesson IDs, current lesson, and approved demo-only progress fields—never secrets, email, names, audio, analytics identifiers, or real learner data.

Exercise and scripted-conversation evaluation are pure deterministic functions of versioned content, normalized answer, and explicit rules. Randomized option order uses a seeded presentation helper and does not change correctness. Vitest fixtures cover accepted/rejected answers, diacritic normalization, conversation branches/retries, completion, corrupted storage, migration, and reset.

For a real pilot, add authenticated server use cases that select/validate exercises, record idempotent attempts, complete lessons transactionally, and derive valuable state. Implement a server-backed store against the approved auth stack; browser callers and domain rules retain their contracts.

## PWA evolution seams

M1 may include manifest metadata, icons, theme colors, standalone-safe layouts, and an installability check. Do not cache authenticated HTML or progress writes casually.

Future offline learning requires:

- versioned downloadable lesson bundles with integrity/expiry metadata;
- a device-local queue with unique operation/idempotency IDs;
- server conflict and revocation rules;
- clear offline/unsynced UI and storage controls;
- privacy analysis for shared devices and minors;
- tests for retries, ordering, duplicate submission, logout, and content withdrawal.

Push notifications remain behind capability detection, user/guardian preference, consent, and provider review.

## Performance architecture

- Lazy-load every feature (lesson, map, later sponsor panels and media/voice features); keep the initial bundle within its budget (`Frontend/angular.json`).
- Prefer CSS/SVG motion; tree-shake icons; self-host/subset fonts when licensing permits.
- Serve responsive AVIF/WebP, reserve media space, lazy-load below-fold media, and avoid autoplay.
- Establish per-route JavaScript and image budgets in M1 based on a measured baseline; investigate any material regression.
- Target stable Core Web Vitals and mobile Lighthouse 90+ where practical, with real-device verification.

## Security and privacy architecture

Accounts exist since D-039 (see "Accounts and saved progress" above), with synthetic or team accounts only until the legal review D-009 asks for. Built: HTTP-only same-site session cookies, an origin check for state changes, strict input validation, per-account authorization of saved progress, rate limits, and logs without personal data. The remaining items below are requirements for a real pilot/production system.

- Secure HTTP-only, same-site cookies; CSRF defense for state changes; strict input/output validation.
- Resource-level authorization and least privilege; staff MFA before production.
- CSP compatible with no inline event handlers/scripts, security headers, dependency/secret scanning, rate limits, and structured redacted logs.
- Separate synthetic demo mode from production configuration and databases.
- Pseudonymous public/peer views; minimum aggregation thresholds for sponsor reporting.
- Voice/audio passes through a bounded server adapter and is deleted after processing by default.

See `docs/SECURITY_PRIVACY.md` for the fuller control plan.

## Practice (Phase 9, D-049)

The nine mini games are an island beside the map, in the Angular application (`Frontend/`):

- **Rules** in `src/app/core/domain/practice`: plain TypeScript. Each game is a pair of pure functions (start, act) over a typed round and state; `run.ts` is the only place that tells the games apart; `session.ts` and `difficulty.ts` decide what comes next. Randomness is injected.
- **Interface** in `src/app/features/map/practice`: a full-screen layer with its own session service (created when a game opens, destroyed when it closes), one presentational component per game, typed HU/RO/EN text (D-051: English is an interface language only; rounds stay Romanian and Hungarian). The open game is a query parameter of `/ro-zero/practice`.
- **Boundary:** Practice cannot import the map's state, progress, saves, sounds or the API (lint rule). The map page passes the language and Podi's form in, and plays the answer sounds. Practice writes nothing anywhere.
- **Seams for the backend:** `PRACTICE_CONTENT` (where packs come from; today a bundled draft pack, validated like outside data), `PRACTICE_VOICE` (approved recordings; none today), `PRACTICE_RANDOM`.

Details, the content contract and the hand-over notes are in `docs/PRACTICE.md`.

## Course lessons (Phase 10, D-061)

The lessons a chapter of the learning path teaches. Greetings (chapter 1) is the first; later chapters add content, not code.

- **Rules** in `src/app/core/domain/course`: plain TypeScript. `types.ts` is the content contract (a pack of terms and lessons; a lesson is a list of exercises of ten kinds), `validate.ts` its executable definition, `session.ts` the pure session (order, feedback, spaced reviews, the guided card, the first-attempt score), `answers.ts` the answer rules (D-028), `plan.ts` the standard two-term lesson. Randomness is injected.
- **Interface** in `src/app/features/map/course`: a full-screen layer over the map with its own session service (one per map visit; a lesson left half-way is kept in memory), one presentational component per mechanism, typed HU/RO/EN text. Content, recordings and illustrations are in `content/` and `art/`.
- **Boundary:** the course knows nothing of XP, the path or saving. The layer emits the finished lesson's result; `MapStore.finishCourse` applies the path's existing rules (`lesson-progress.ts`, `completeLesson`), so there is one reward engine. The path maps a stone to a course lesson in `COURSE_STEPS` (`core/domain/map/lesson-path.ts`).
- **Sound:** recordings are files under `src/assets`, named by stable ids in `content/audio-manifest.ts` and played on the map engine's voice channel (`MapAudioService.lessonSay`). There is no synthetic voice. The learner's own voice is recorded only at their request, kept in memory and never sent.
- **Seams:** `COURSE_CONTENT` (where packs come from; today shipped with the app and validated like outside data), `COURSE_PLAYER` (what plays a recording), `COURSE_RECORDER` (the microphone), `COURSE_RANDOM`.
- **Backend:** no contract changed. Progress is the map document's existing `path` part.

Details, the content contract, the recordings' convention and the source coverage are in `docs/COURSE.md`.

## Testing architecture

### Unit and integration

Vitest covers deterministic normalization/evaluation, lesson and conversation schemas, every scripted branch, RO/HU parity, avatar catalogue validation, contextual Podi outfits, world/region projections, XP/bridge/reward idempotency, achievement/cinematic replay, weather independence, audio resolution, and storage validation/migration/reset. Production authorization, transaction, and idempotency integration tests begin with the pilot backend, not the synthetic demo.

### Playwright projects

The Playwright configuration (`Frontend/playwright.config.ts`) runs `mobile-chromium` (390 px) and `mobile-webkit` (iPhone). The full matrix should add at least:

- `mobile-webkit-small`: WebKit, 320 × 568 and an iPhone preset for Safari behavior.
- `mobile-webkit-standard`: representative iPhone portrait plus landscape.
- `mobile-chromium-android`: Chromium with touch and a mid-range Android viewport/profile.
- `tablet-webkit` and/or `tablet-chromium`: 768/1024 portrait and landscape.
- `desktop-chromium`, `desktop-firefox`, `desktop-edge`: 1280+; Edge uses its channel where available.
- A reduced-motion variant and locale projects/data for RO and HU.

Core journeys: onboarding, language switch, bottom navigation, map vertical scroll/selection/jump/list fallback, full lesson, typing with keyboard-visible layout, deterministic completion/resume/reset, storage-unavailable recovery, focus order, reduced motion, and no horizontal overflow. If a conversation enters approved demo scope, add all choice/typed branches, Hungarian assistance, age/profession variants included in the script, and static reduced-motion character cues. Apply the per-change, milestone, and release tiers in `AGENTS.md`.

## Deployment evolution

Phase/demo: the Angular application served as static files, the API, and a PostgreSQL database holding synthetic content, the accounts and their saved progress (D-039). No production analytics. The app and the API must be served from one origin (the session cookie is same-site and the app calls `/api` on its own origin). Hosting requirements are in `Frontend/README.md` and `Backend/README.md`. A preview must be access-controlled as appropriate and must not imply production security.

Hosting foundation (D-053, proposed; nothing deployed, D-007 open): the API builds as one container image that also applies the migrations (`Backend/Dockerfile`); `Edge/` is the one origin, serving the build and passing `/api` on; and an API configured with `ORIGIN_SECRET` answers only requests that came through the edge, taking the browser's address for its rate limit from the edge. The proposal these come from, with the options compared, is `docs/proposed-arhitecture.md`.

Pilot/production adds approved identity, database persistence, environment separation, backups/restore tests, observability, incident response, and vendor agreements. Introduce an ORM, Redis, queues, or NestJS only through new decisions backed by real requirements.

# POD progress

Last updated: 2026-12-19

## Learning path in Angular (D-038 Proposed, branch `feature/phase-8-angular-port`)

- **Change:** the Phase 8 features of the Design Lab prototype (legacy project, commit `b59cf7c`) are ported into the Angular map: eight chapters of five lessons drawn as stones on the road, difficulty colours, the mint completion wave, the chapter teaching page with its Start gate and media handling, the stretched world (400 × 1,770) with its hamlets, scenery and animals. The learning path is the map's default; `/map?…&path=classic` shows the map before it. Guide: `docs/LEARNING_PATH.md`.
- **Status:** built and verified locally from `9c4591f`; not merged, pushed or deployed. The stones' design, the colours, the mint wave and the wording were accepted by the owner on the prototype (2026-12-16); everything else is proposed (D-038).
- **Unchanged:** the backend, the database schema, the API, every storage key, and the classic map. No dependency was added.
- **Content:** lessons 1–4 of every chapter and all teaching pages are pending placeholders; nothing was invented.
- **Verified (2026-12-19, Windows, headless Chromium and WebKit, against the running development API):**
  - `npm run check` (lint, typecheck, unit tests, build): passes. Unit tests 1,507 in 58 files (1,389 in 50 before the port).
  - Chromium 390 px, all browser specs: 266 of 266 pass. `map-snapshots` 221 (the 169 classic scenarios with `path=classic` against their unchanged references, and 52 `path-*` scenarios against references captured from the Phase 8 prototype), `map-flow` 18, `map-path-flow` 17, `development-flow` 6, `shell` 4.
  - WebKit 375 px: 261 pass, 5 skipped. `map-snapshots` 219 pass (2 sound scenarios are Chromium-only, as before); `map-flow` 18; `map-path-flow` 15 (2 pronunciation tests need Web Audio); `development-flow` 5 (1 existing skip); `shell` 4.
  - Run with the installed browser builds against the running `ng serve` (port 4200) and development API, one engine per 15-minute window because of the API's rate limit, through a configuration outside the repository. Three `map-path-flow` tests (mint at once in Calm mode and with reduced motion; the level test, the bridge cinematic and Podi's growth on the path) were added after the full run and ran with their spec in both engines. The repository's own `playwright.config.ts` was not used: it needs browser builds that are not installed, and none were downloaded.
  - Pixels: 25 map states (360, 390, 412 and 1,366 px for day, night, rain and snow in Hungarian and Romanian; 320 and 768 px; seven learner stages from a fresh learner to a finished map) captured from the prototype and from the Angular map with animations stilled (calm mode): same size, at most 0.02 % of pixels differ, none by more than an anti-aliasing step. The chapter page and the lesson sheets at 360, 390 and 1,366 px: 0 to 21 pixels differ. With animations running, two captures of the prototype itself differ by 1 to 13 %, so moving states were compared by markup (the reference snapshots), not by pixels.
  - Size: the map's lazy chunk grows from 656 kB to 745 kB (181 kB to 203 kB transferred) and `map.css` from 230 kB to 247 kB (39 kB to 41 kB transferred). No budget warning.
- **Not verified:** real devices, a screen reader, real video or audio files (none exist; the media tests answer the requests themselves with test data), Firefox and Edge.
- **Known limits:** the API's rate limit makes a full browser run of both engines need two 15-minute windows; `npm run format:check` fails on a Windows checkout with `core.autocrlf` (line endings only), as before this work.

## Restructure to Angular, Express and PostgreSQL (D-037, branch `restructure`)

- **Phase 0 (analysis):** done; the owner approved the plan on 2026-12-17.
- **Phase 1 (scaffold):** `Frontend/` (Angular 22.3, Vitest, Playwright, ESLint boundaries) and `Backend/` (Express 5.3, `pg`, zod, helmet, CORS, rate limiting, error middleware, migration runner, `GET /api/v1/health`), PostgreSQL 18.7 in Docker on port 5433. No product behaviour is migrated yet.
- **Phase 2 (schema and import):** `Backend/sql/001_initial_schema.sql` holds the content in 18 tables: worlds, regions, lessons with placements and prerequisites, vocabulary, exercises with options, correct options and vocabulary links, accepted answers, conversations with steps, choices and vocabulary links, the audio manifest and Podi's companion journey. The schema enforces answer groups, audio ownership, same-conversation branches, illustrative rows that cannot be approved and approval requirements through keys and checks. `npm run content:import` (or `content:import:test`, or `content:check` for validation only) validates `content/templates/*.csv` with every rule of the former importer and its domain schemas, then writes them in one transaction. Re-runs keep row IDs, and content that left the files is removed. The worlds, the journey and the development lesson's XP 100, 1 bridge unit and `ro_zero_village` placement, formerly hard-coded in TypeScript, now come from `content/world-structure.json`. Learner progress stays in the browser (D-037). The import refuses `NODE_ENV=production`. Migration 002 makes acceptance identical to the former importer (owner direction): `sequence_no` may repeat (exercises keep CSV order for ties), IDs may repeat inside list cells, and a malformed value in an optional column the former importer ignored becomes a warning and is stored empty.
- **Phase 3 (core):** `Frontend/src/styles.css` reproduces the former cascade exactly: Tailwind 4.3.5 theme variables, Preflight and `sr-only` in cascade layers, under the unlayered POD tokens and element styles taken from the compiled output of the former `globals.css`. `index.html` and `public/manifest.webmanifest` carry the former metadata (`lang="hu"`, title, description, `viewport-fit=cover`, theme colour). Routes: `/` redirects to `/hu` and drops the query string. `/hu` and `/ro` pass a `canMatch` locale guard to the lazy development feature, whose page is ported in Phase 5a. Every other path shows a copy of the Next.js 16.5 built-in 404 page. `ProgressStoreService` keeps `pod.progress.v1` v3 with the former recovery and migration, Web Locks and a read-only state signal. `ApiService` unwraps and validates the API envelope and maps failures. The Frontend uses zod 4.6, like the former browser bundle; it loads lazily, outside the 61 kB initial download. There is no HTTP interceptor yet: there is no authentication (D-037), so it has nothing to attach.
- **Phase 4 (shared UI primitives):** nothing to share yet. The lesson page is the only page, and a component moves to `shared/` only once a second feature needs it.
- **Phase 5a (development lesson page):** `GET /api/v1/development-lesson` returns the lesson and worlds in one SQL statement, so both come from a single snapshot. The lesson is the first illustrative lesson with exercises, the former importer's rule, looked up through migration 003's partial index. A contract test imports the real content and checks the payload against `Backend/tests/fixtures/former-development-lesson.json`, the exact object the former app built, generated by the former code itself. The page at `/hu` and `/ro` (`features/development`) has:
  - the former evaluation, adaptive selection, spaced repetition, reward and companion rules in `core/domain/`, ported verbatim; functions nothing called were dropped
  - a component-scoped `LessonSessionService` holding the former panel's state and rules, two presentational children, and a typed HU/RO dictionary
  - the former page CSS, unencapsulated so its cascade is unchanged
  
  As in Next.js, a HU↔RO switch recreates the page (`RemountOnParamChangeStrategy`), and the shell has Next's route announcer. Parity with the former production build (scratchpad probes, Chromium and WebKit, at 360, 375, 390 and 1280 px): identical ARIA trees, boxes, computed styles, tab order, saved progress and console output at every step of a full lesson. Screenshots of the idle, feedback and completed states are pixel-identical. The new browser suite also passes against the former app, apart from one HTTP-status check (see below).
  - New, because the lesson now comes from the API: a loading state until both the lesson and the progress are in, and a failure message with a retry button. Its HU/RO wording ("A lecke nem tölthető be." / "Próbáld újra", "Lecția nu a putut fi încărcată." / "Încearcă din nou") needs the owner's review.
  - Kept as before, worth fixing later: `lang="hu"` on `/ro`, and checking an answer disables the button while saving, which drops keyboard focus to the page.
  - Known differences: the empty announcer sits after the page instead of before it after a client-side navigation. Unknown paths show the same 404 page, but the dev server answers them with HTTP 200 where Next.js sent 404; the production host must return 404 (Phase 6).
  - The former app stays runnable: its `tsconfig.json`, `vitest.config.ts` and `eslint.config.mjs` now exclude `Frontend/` and `Backend/`, which they had started to pick up. Its own unit tests already failed on this computer before the restructure: the `@` alias in `vitest.config.ts` breaks on a path that contains a space. With that alias fixed in a scratch config, all 84 pass.
  - The dev server proxies `/api` to the API (`Frontend/src/proxy.conf.json`), so the app calls its own origin in development as in production. The browser tests start the API, which needs the database migrated and the content imported.
- **Phase 5b, slice 1 (map shell; reviewed):** the prototype opens at `/map`, with the same address parameters.
  - **Content:** migration 004 adds `map_lessons` and `map_lesson_words` (UUID keys, cascading words, deferrable order constraints). `content/map-lessons.json` holds the prototype's nine checkpoints and 32 words, validated with zod and imported by `content:import`, which keeps ids and removes what the file drops, in one transaction. `GET /api/v1/map/lessons` serves them in one query (404 before import). Tests check field-for-field equality with the prototype's `LESSONS`, the rejected inputs, the 404, re-import and a rejected POST.
  - **Frontend (`features/map`):** a page container with `MapStore` (the prototype's S and W state, private signals), `MapDocumentService` (html/body classes, lang, theme colour, icon, the reduced-motion query, Design Lab frame messages, all undone on leave) and `MapMotionService` (the dock's selection slime, the tab `is-arrive` pop and Podi's press). Presentational parts: world selection, header meters, HU/RO switch, sound gear, dock and side rail, world bar, the Practice, Opportunities and Profile tabs (wardrobe, calm switch), the daily goal card and the Learn tab frame. The art (dragon, avatar, illustrated icons, people, ring, world cards) is ported as typed string builders, proved equal to the prototype's output by golden tests, and inserted by `ArtDirective` without wrappers. All 504 map strings and 48 roleplay strings match the running prototype.
  - **Styles:** the prototype's stylesheets are copied byte for byte into a lazy `map.css` bundle, linked while the map is open. The lesson page's global styles are scoped with `:where(html:not(.pod-map))` (no specificity change); the lesson page is still pixel-identical to the former app.
  - **Parity (read-only export, Chromium 390 and 1280 px, HU and RO):** the normalized markup and document state are identical in all compared states. World selection and Profile are pixel-identical; Practice and Opportunities differ by 51 pixels at the dock edge only while animations run (identical with reduced motion; computed styles identical; recheck when the map arrives). On desktop only the rail column differs, because its later cards are missing. `Frontend/e2e/map` keeps 15 prototype snapshots as fixtures, which pass in Chromium and WebKit.
  - **Not yet (later slices):** the map and Podi's greeting on the Learn tab, the rail's bridge, journey, treasure and Design Lab cards, and the actions of the sound gear, talk (roleplay hub), Practice talk card and character studio buttons, which do nothing yet.
  - **Known differences:** Angular updates in place, so focus stays on the pressed language, calm or outfit control where the prototype's full re-render dropped it to the page; `main` keeps `tabindex="-1"` after a tab change; a released dock icon plays its CSS jelly transition, which the re-render used to cut. Loading and error states are new: wording "A térkép betöltése…" / "A térkép nem tölthető be." / "Próbáld újra" (HU) and "Se încarcă harta…" / "Harta nu a putut fi încărcată." / "Încearcă din nou" (RO), approved by the owner on 2026-12-17.
- **Phase 5b, slice 2 (map art and weather; reviewed):** the Learn tab shows the prototype's map card: the time-of-day button, the weather pill and the illustrated map with its light, weather and sky layers.
  - **Domain (`core/domain/map`):** the simulated weather (`weather.ts`, from `shared/weather.js`), the living-world rules (`life.ts`, from `engines/life.js` and `life-plus.js`) and the world map's geometry, regions and landmark positions (`world-map.ts`, `geometry.ts`), ported verbatim and typed. Golden tests compare them with the prototype's own output: 432 weather cases (nine cities, every month, four times of day, in the Europe/Bucharest time zone) and 115 world states for all 31 inhabitants.
  - **Scene (`features/map/scene`):** the map picture and its layers (`book.js` mapArt and mapLayers, with the Plus art, scene kit, landmarks, inhabitants and atmosphere), ported verbatim as typed string builders. `MapSceneService` builds them from the store's state, keeping the prototype's between-render memory (people walking out of doors, shutters, lights switching on, freshly grown regions).
  - **State:** `MapStore` adds the weather (from `?wx`, `?season`), the time of day (`?time`, or the sun's position), the festive preview (`?festive`) and the world visit count. `MapDocumentService` refreshes the weather every 30 minutes while the page is visible. `MapIdleDirective` pauses the map's animations when it or a vignette scrolls out of view (the prototype's IntersectionObserver, rootMargin 80 px).
  - **Parity:** in 16 new scenarios (seasons, every condition, every time of day, festive, RO, the lite detail setting, calm motion, the time button), the card's markup, the full picture and every layer are identical to the read-only export, in Chromium and WebKit. Screenshots of the card match pixel for pixel except where slice 4's jump button sits over the map, and faint gradient dithering (at most 4 levels), which the export shows too when it is moved by one pixel.
  - **Not yet (later slices):** Podi's greeting, the map's reactions and the Design Lab card (slice 3); the checkpoints, nameplates, marker and jump button (slice 4). Live weather is not ported: as in the prototype's default, the live provider refuses and the simulation is used.
  - **Known differences:** the paused state of each vignette depends on the page above the map, which differs until the later slices complete it, so the parity snapshots leave the `is-idle` and `is-offscreen` classes out. The weather refresh is synchronous (the simulation needs no network). The time of day is re-read on the 30-minute refresh and on the time and weather actions, not on every unrelated re-render.
- **Phase 5b, slice 3 (living world; reviewed):** what in the world answers the learner, and the Design Lab's controls for it.
  - **Podi's greeting** above the level card (`HelloCardComponent`): Podi as a button that answers each press with the next animation (wave, nod, celebrate, point), with the living world's companion state (class and cue icon, and its line); the learner's character dressed for the weather; Podi's line (home, the next lesson, or all done); the growth pips and the lessons to the next form; the character button (opens the avatar studio, slice 8).
  - **Tappable reactions** on the map: 14 kinds, each only in a region grown far enough and while its subject is there (the prototype's rules, ported into the scene). A tap bounces the drawn thing and shows its sign for 1.5 s; nothing else changes.
  - **Design Lab card** (`LabCardComponent`), in the desktop rail and below the map on mobile (ids `…-m`): time of day, weather mode, condition, season, festive decorations, city, live weather (refused, as before), the weather and sun-time readout, the villagers' readout (how many are out, sheltering or in, and why, with the list), the detail level (saved) and the progress previews. Its dragon, sound and cinematic rows are shown and act with slices 6, 9 and 7. The comparison row is not ported: its text only introduces the three links to the prototype's former art styles, whose removal was approved in Phase 0.
  - **Announcements:** a drawing that opened regions or completed the bridge says so in a toast, and the map settles in (not in calm mode). A bridge completed by learning plays the bridge cinematic instead (slice 7); previews never do.
  - **Translation fallback:** keys built from the living world's results (activities, villagers, Podi's state) fall back to the key itself, as the prototype's `t()` did, instead of failing.
  - **Parity:** 30 map scenarios (14 new: presses on Podi, reactions, every Design Lab control at 390 and 1280 px, stage previews with and without calm) are identical to the read-only export in Chromium and WebKit, the greeting card and the Design Lab card included. Screenshots: the greeting card is pixel-identical; the Design Lab card is identical once both are on the same pixel grid, apart from what later slices add around it (the jump button over it, the cards above it).
  - **Podi's spring and autumn lines:** the prototype showed the untranslated keys "podi_bloom" and "podi_leaf" in these two states. On 2026-12-18 the owner asked for HU/RO wording instead: "Podi a virágokat szagolgatja. Jöhet egy lecke?" / "Podi miroase florile. Facem o lecție?" (spring) and "Podi a falevelekkel játszik, de egy leckére mindig kész." / "Podi se joacă printre frunze, dar e mereu gata de o lecție." (autumn). The parity goldens stay the prototype's capture; the spec applies this approved change (`APPROVED_CHANGES` in `e2e/map/scenarios.ts`).
  - **Known differences:** Angular updates in place, so the Design Lab's open villager list stays open after a change, where the prototype's re-render closed it.
- **Phase 5b, slice 4a (the map's lesson layer; committed; review together with 4b):** the checkpoints, their nameplates, the learner's marker, the jump button and the bridge and journey cards.
  - **Checkpoints** (`MapNodesComponent`, art in `art/checkpoints.ts`): one button per lesson inside the map, with the prototype's platform art per state (done, current with its honey glow and motes, locked; the level test's cairn carries its medal tier), the label with the number (no leading zero, or "Szint"/"Nivel"), the name and the state in words and icon, the east-half flip and `aria-current="step"`. Pressing one opens the lesson sheet with 4b.
  - **Nameplates** (`art/nameplates.ts`, `MapPlatesService`, `NameplatesDirective`): the plaques and badges, and the prototype's placement solver, ported verbatim. They are solved after every redraw, on a map width change (180 ms debounce) and when the display font arrives. To place them as the prototype did, the solver measures each fresh drawing as the prototype's after-render pass left it at that moment: outline state icons, no checkpoint burst, the map not settling in.
  - **Marker** (`art/marker.ts`): the learner with Podi in the form they have seen (the egg forms carried, Podi walking beside with the living world's cue from the hatchling on, the winged form ridden), on the current checkpoint's top face. As in the prototype it is drawn afresh on every redraw, so a lift change never animates; a tapped reaction makes Podi cheer (`podiNotice`). The walk arrives with 4b.
  - **Jump button** (`JumpButtonComponent`, `MapJumpService`): shown while today's lesson is out of view (below 45 % visible, hidden past 90 %), pointing to it, checked once per frame on scroll and resize and after each redraw; it scrolls the lesson into view smoothly and focuses it. Entering the world, changing tabs and a progress preview scroll today's lesson to the middle, unless `?noscroll`.
  - **Bridge and journey cards** (`BridgeCardComponent`, `JourneyCardComponent`, art in `art/progress-cards.ts`): below the map on mobile and in the desktop rail; planks laid this drawing animate in.
  - **Behaviour made closer to the prototype on the way:** every redraw now recomputes the map picture against the previous one, as the prototype's re-render did, so what one drawing laid, grew or finished (new planks, growing trees, the burst, the settle) is no longer new in the next one (slice 3 kept it until the picture changed). A checkpoint whose state changes is drawn afresh: WebKit otherwise kept the label's old padding after the class change.
  - **Parity:** 53 scenarios (8 new for 4a; every map scenario now also compares the checkpoints, nameplates, marker, jump button and both cards) are identical to the read-only export, in Chromium and in WebKit. Each engine is compared with the reference captured in that engine and device (`e2e/map/golden/`, `golden-webkit/`), because the plaques are sized and placed from layout. The scenarios pause the map's CSS animations in both apps (the prototype's own placement depends on where the sails and trees are when it measures, so it varies with load timing), wait for the display font, and let the page settle after scrolling to a control before clicking it. Until slice 5 they also hide the prototype's treasure chests, which the plaques avoid. Element screenshots (reduced motion, fixed clock) of the map card at 360, 390 and 1280 px, the jump button and both cards at 390 and 1440 px are pixel-identical (0 differing pixels); the slice-2 difference where the jump button sits is gone.
  - **Tests:** 203 golden cases of the new art against the prototype's output, component tests for the checkpoints, cards and marker, the store's scroll rule, the scene's one-drawing freshness, and browser tests for entry scroll, the jump button from the keyboard and plaques that stay inside the map without overlapping.
  - **Parity tools moved into the project:** the comparison scripts that lived outside the repository are now in `Frontend/tools/parity` (owner direction, 2026-12-18), with paths relative to the project and their output in the git-ignored `out/`. They go with the prototype at cleanup.
  - **Known differences:** none found in the compared states. Not compared yet: the walk, the lesson overlays and the chip gains (4b).
- **Phase 5b, slice 4b (the lesson flow; awaiting review):** a checkpoint opens its lesson, and finishing it moves the learner on.
  - **Rules (`core/domain/map/lesson-session.ts`):** the prototype's lesson engine and `complete()`, ported verbatim and pure: questions seeded per lesson (two choices and one typed word, a word with a diacritic if there is one; the level test asks five words of lessons 1–6), answers compared without case, extra spaces or diacritics (cedillas count as commas), two attempts then the answer shown, and completion: 30 XP (50 for the level test, 5 for a replay), the level test's medal (gold for 5 answers right at the first attempt, silver for 4, else bronze), the next lesson opened, and today's plank once a day.
  - **Overlay (`LessonOverlayComponent`):** the sheet (words or the test's medal tiers, minutes, reward, presenter, start, or why it is locked), the lesson (choices with their number keys, the typed answer with the diacritic keys, feedback with Podi's encouragement after a first miss) and the reward screen (Podi celebrating, the XP counting up, first-attempt answers, today's goal ring, the streak bridge). It is a modal dialog: the page stops scrolling, Tab stays inside, Escape and the backdrop close it, and focus moves as in the prototype (the title, the option chosen, the check or next button, the field after a miss) and returns to the checkpoint on close. As in the prototype, the overlay is drawn afresh on every action, so nothing in it animates from one state to the next.
  - **Back on the map:** the page shows the new progress only once the reward screen closes (the prototype redrew it then). The marker walks from the lesson finished to the next one along the road and across the bridge (`MapWalkService`; instant with reduced motion), the lesson reached pops, the page scrolls it into view, the finished checkpoint bursts, and the header's XP and plank meters count up with a "+N" (`HudMetersComponent`, not under an overlay, not with reduced motion; progress previews count up too, as in the prototype).
  - **Parity:** 73 scenarios (20 new: every sheet, each answer outcome, the keyboard, the reward screens, the walk with and without motion, a replay) identical to the read-only export in Chromium and WebKit. Screenshots of nine overlay states (sheets at 390 and 1280 px, misses, reveal, right, the typed answer, both reward screens) are pixel-identical. The nameplate solver now finds the map controls exactly as the prototype's selector did (it counts the header's sound buttons), which mattered after a walk.
  - **Tests:** the lesson rules (questions, comparison, attempts, completion, medals, a rejected start of a locked lesson), the store's flow, the overlay's keyboard and content, and browser tests for a whole lesson from the keyboard (focus returned, marker walked, XP shown) and a locked sheet closed with Escape.
  - **Deferred, as planned:** Podi's evolution sheet and the winged flight (slice 6: until then Podi keeps its form after a lesson that would make it grow, and walks at once instead of after the evolution), the bridge cinematic after the level test (slice 7: until then that milestone shows neither the cinematic nor a toast), and the lesson and walk sounds (slice 9).
- **Phase 5b, slice 5 (treasures; awaiting review):** the discoverable surprises on the map.
  - **Rules and data (`core/domain/map/treasures.ts`):** the prototype's eight treasures (bonus words, a culture fact, the river chest's dialogue, three cosmetics) and its discovery rule, verbatim: chests appear only in open regions, and in each region the found ones stay as keepsakes while only the next unfound one is offered. What was found and what is owned lasts the visit, as in the prototype.
  - **On the map:** the chests (art in `art/treasure-art.ts`, verbatim: closed, opening once on the first discovery, then a keepsake token; the river chest half under water) sit in `.w-spots` before the reactions. Pressing an unfound chest makes it wobble a moment (not in calm mode); then the landmark bounces, Podi cheers, the map leans towards the chest and the treasure's sheet opens. When the sheet closes the page is drawn again: the chest opens, the next chest of the region appears, and the map eases back from the chest (laid out at rest first, so the nameplates are placed as in the prototype).
  - **Sheet:** in the overlay: the kind and region, the title in both languages, the words, the dialogue line by line, or the fact; a cosmetic shows the item tried on the learner's character with "wear it", which puts it on, closes the sheet and says so in a toast. Focus returns to the chest.
  - **Surprises card** (`TreasureCardComponent`): how many were found, each found one by title and kind, the others by region; below the map on mobile and in the rail between the journey and Design Lab cards.
  - **Behaviour made closer to the prototype on the way:** a redraw now ends what a tap left on the map (reaction signs and bounces), as the prototype's rebuilt map did; a visit that opens on the map re-measures the nameplates once the display font has arrived even when it arrived before the first drawing (the prototype's font always arrived after it).
  - **Parity:** 80 scenarios (7 new: the wobble and camera, each kind of sheet, the chest opening and the next one appearing, a found chest pressed again, wearing an item, the river chest, the rail at 1280 px) identical to the read-only export in Chromium and WebKit; the scenarios no longer hide the prototype's chests, and every map scenario now compares the chests and the Surprises card. Screenshots: the map card at 390 and 1280 px (with its chests), the Surprises card and three treasure sheets are pixel-identical. At 360 px the map card differs only by gradient dithering on a different sub-pixel grid (174 pixels by more than 4 levels): Podi's approved spring line takes two lines there, where the prototype's key took one, so the map sits 17.5 px lower.
  - **Tests:** the discovery rule, 20 golden cases of the chest art, the store's discovery and wearing (an unknown treasure refused, no camera in calm mode), the card and the sheet, and a browser test from the keyboard (find, wear, focus back on the chest).
  - **Treasure content:** the treasures' words and texts live in the frontend (`core/domain/map/treasures.ts`), as the prototype's config did; the owner decided on 2026-12-18 to keep them there for now rather than move them to the database like the map lessons.
  - **Deferred, as planned:** the discovery and tap sounds (slice 9).
- **Phase 5b, slice 6 (Podi's growth and travel; awaiting review):** Podi grows with the lessons, and the winged form flies.
  - **Growing after a lesson:** when a finished lesson makes Podi grow, the marker waits on that lesson and the evolution sheet opens 450 ms after the map is drawn (at once with reduced motion): the old form, a bloom, the new form (the hatchling breaks its shell), the growth track and how far the next form is; still with reduced motion. Closing it shows the new form arriving on the map, and then the walk (or flight) to the next lesson, as in the prototype. An evolution that waits on its own opens 600 ms after a drawing (not after a major milestone, whose cinematic arrives with slice 7). Podi catches up with the progress after every redraw, as the prototype's `syncDragon()` did in every render.
  - **Flying:** in the winged form the learner rides Podi to the next lesson (take-off, an eased flight, landing), and once every lesson is done a move onto the same lesson is a victory lap over the town (`MapWalkService`, verbatim from `companion-growth.js`).
  - **Design Lab:** the three Podi rows act: a form (the lesson count where it first appears, Podi in it at once), an evolution replay (the sheet only, nothing changes), and "replay the last move" (the walk or flight from the lesson before).
  - **Behaviour made closer to the prototype on the way:** the jump button is re-checked after page redraws, on scroll and resize and when an overlay closes, not after every Angular render (opening an overlay hid it where the prototype kept it); a progress preview's "no milestone" flag now lasts one drawing (it stayed set until the bridge was next completed).
  - **Parity:** 90 scenarios (10 new: the Lab's forms at 390 and 1280 px, evolution replays open and closed, a lesson that makes Podi grow with and without motion and the walk after it, the flight after a lesson, "replay the move" flying and the victory lap) identical to the read-only export in Chromium and WebKit.
  - **Tests:** the store's growth flow (the walk held for the evolution, not when the lesson completes the bridge, replays and form jumps), the evolution sheet, and a browser test (the sheet after a lesson, focus, Escape, the new form, the walk).
  - **Deferred, as planned:** the bridge cinematic, after which the prototype opens a waiting evolution (slice 7); the evolution and flight sounds (slice 9).
- **Phase 5b, slice 7 (the bridge cinematic; awaiting review):** the major milestone of the journey.
  - **Cinematic** (`scene/cinematic.ts`, verbatim from `bridge-cinematic.js`, drawn with the map's own scene kit, trees and weather): when a lesson completes the bridge (the level test), the walk ends, the map zooms onto the learner and the illustrated scene plays: the keystone plank, the crossing, the town revealed and its welcome, the celebration with the achievements (the bridge, the test's medal, the town opened). The second shot starts at 8.6 s and the end at 10.4 s, with Continue focused; Skip, Continue and Escape close it at any moment, and focus returns to today's lesson. Reduced motion shows the final frame at once. The timeline changes the scene without drawing it again, as the prototype did.
  - **After it:** the camera returns from the zoom, and a waiting evolution of Podi opens 500 ms later (at once with reduced motion), as in the prototype. The jump button stays hidden while the cinematic plays or a walk waits for Podi's evolution.
  - **Design Lab:** the cinematic row plays it.
  - **Parity:** 98 scenarios (8 new: the Lab's cinematic calm and with motion, its first shot and its end, Skip and Continue, at night in the snow in Romanian at 1280 px, and the level test's milestone with the walk before it and the evolution after it) identical to the read-only export in Chromium and WebKit. Screenshots of the final frame at 390 px and of the night-snow scene at 1280 px are pixel-identical.
  - **Tests:** the store's cinematic (only on the world, one overlay at a time, the final frame with reduced motion, the camera's return) and a browser test (the Lab's cinematic, focus, Escape, focus back on today's lesson).
  - **Deferred, as planned:** the cinematic's music and sounds and the ambience crossing into the town (slice 9).
- **Phase 5b, slice 8 (the avatar studio; awaiting review):** the learner's character.
  - **Studio** (`StudioOverlayComponent`, verbatim from `avatar-studio.js` and book.js's studio actions): the "edit character" buttons on Podi's greeting and the Profile tab open it, with its title focused. The character (named) and Podi wave on a stage lit for the time of day, above the name field and the shuffle; four tabs: look (skin, hair, hair colour), clothes (top, bottom and their colours), extras (hats, eyewear and items) and "about me" (age group and job, and the rules of the outfit Podi would wear). Each option is tried on the character.
  - **Choices:** each one draws the page and the studio again, with focus kept on the pressed control, so the character behind it changes at once. A hat or item still to be found on the map (straw hat, bandana, star pin) is shown locked and only says where to find it; a found one can be chosen. The shuffle picks any look but never a locked item. The tab chosen is kept between openings.
  - **Name:** spaces collapse, at most 16 characters, and an empty name is the default one (Bence). Typing changes only the character's label; the page shows the new name from its next drawing on, so a name typed with no other choice appears once something is drawn again, as in the prototype. Like the rest of the visit, the name, look, age group and job are not stored (D-037).
  - **Closing:** Ready, the close button and Escape close it, and focus returns to the button that opened it. After a choice the page is drawn again on close.
  - **Behaviour made closer to the prototype on the way:** the page content no longer keeps the focus target a tab change gives it (`tabindex` on `main`) after the next drawing, since the prototype rebuilt it.
  - **Parity:** 114 scenarios (16 new: each tab and its choices, a locked item and a found one, the name field (drawn, tidied, empty, and closed with Ready), the Profile tab's button with Escape, the tab kept between openings, at 1280 px at night, at 360 px calm, in Romanian) identical to the read-only export in Chromium and WebKit. Screenshots of the studio at 390, 360 and 1280 px, on every tab, are pixel-identical. A scenario step can now force a click on an `aria-disabled` control.
  - **Tests:** the store's studio rules (tabs, choices, locked items, age and job, the shuffle, the name), the studio component, a page test (focus, a choice redrawing the greeting, the refusal, the name, Escape and Ready) and a browser test (keyboard, Tab kept inside, the refusal, the name after closing).
- **Phase 5b, slice 9 (sound and the settings sheet; awaiting review):** the map's sound and its settings.
  - **Engine** (`features/map/audio/audio-engine.ts`, ported call for call from `engines/audio.js`; its pure rules, the soundscape resolver and the saved settings, in `core/domain/map/audio.ts`): every sound is synthesised in the browser (no files, no network, no speech synthesis); channels music, ambience, effects and voice; settings saved under `pod.audio-settings.v1` in the same format, and the prototype's opt-in key; the other channels duck while the voice plays; a hidden page is silent. The interior scenes and their cues are ported with it for the roleplay (slice 10).
  - **Soundscape:** follows the map after each drawing: the time of day, season and weather, and the region of today's lesson (the camp on the Opportunities tab; the town once the cinematic crosses the bridge).
  - **Sounds:** button taps; the lesson's answer, reward and medal sounds (read from the lesson state around each click or Enter, as in the prototype); footsteps (on wood across the bridge) and the wings of the winged form; chests (a discovery, or a tap for a found one) and the map's reactions; planks laid, regions opened and the bridge completed; Podi's evolution; the cinematic's music and effects in one group that stops at once when it closes.
  - **Settings sheet** (`AudioOverlayComponent`, verbatim from `audioHTML()`): opened by the gear in the header and side rail and by the Design Lab's sound row, title focused. Animations (Automatic, Rich, Calm; saved; Rich also restores the full map detail; the page is drawn again when the sheet closes), turning sound on (inside the click, as browsers require) and off, mute, the four volumes (keyboard sliders) with the ducking test, and what plays now. Closing returns focus to the button that opened it. The gear shows on, muted or off at once; the Lab row's icon follows at the page's next drawing.
  - **Kept as the prototype does it:** a learner who turned sound on in an earlier visit hears it again from their first click; when that first click is on the gear's icon, it only resumes the sound and does not open the settings (the prototype redrew the icon under the pointer, so the click lost its target). A click on the gear's edge, or a second click, opens them.
  - **Parity:** 139 scenarios (25 new: the sheet off, on, muted, unmuted and off again, in Romanian, from the Lab row and the side rail at 1280 px, the volumes from the keyboard and kept by the next drawing, the three animation modes and their redraw on closing, what plays at night in the snow and at the camp, a returning learner, saved volumes, calm at 360 px) identical to the read-only export in Chromium, and the 137 that WebKit can run identical there (Playwright's WebKit on Windows has no Web Audio, so there sound never turns on, in either app; the scenarios that need it run in Chromium only). The engine is compared with the prototype's by `tools/parity/audio-graph.mjs`: on a recording fake of Web Audio with the same random numbers and clock, every node, connection, start, stop, parameter change, timer and noise buffer is the same over a script of settings, soundscapes, the whole catalogue, the cinematic, an interior and the voice test, and so are the soundscape for every situation and the saved settings read back.
  - **Browser suite and the API's rate limit:** with these scenarios the full Playwright run (330 tests) makes more page loads than the API's limit of 300 requests per 15 minutes allows; the last tests then time out loading the page, and pass when run again (`--last-failed`) against a fresh API. Nothing was changed for it; the owner decides.
  - **Tests:** the soundscape and saved settings, the engine (on a fake Web Audio), the service (states, taps, the answer sounds, a returning learner), the store's settings and animation modes, the sheet component, a page test (gear and Lab row, focus, sound on and muted, Calm redrawing, the returning learner's first press) and a browser test (keyboard, Tab kept inside, Calm, a slider, sound on in Chromium, the next visit keeping them).
- **Phase 5b, slice 10a (Talk with Podi; awaiting review):** the Practice tab's scripted conversations.
  - **Talk** (`MapTalkService` and `TalkOverlayComponent`, verbatim from `shared/talk.js` and core.js `renderTalk()`; the dialogs, interface text and icons in `features/map/talk/talk-content.ts`, the matching rules in `core/domain/map/talk.ts`): the Practice tab's "start a conversation" opens it full-screen, title focused. The setup offers three audiences (each with its register, tu or dumneavoastră; the Hungarian help on by default except for adults), four situations (shop and doctor for everyone, police and restaurant for teens and adults) and the Hungarian help switch. Podi's lines come after a short typing pause (none in calm mode), with vocabulary and grammar cards; the learner picks an answer (keys 1–3; a miss is crossed out and explained) or types one (accepted without diacritics, with a note on them; a hint; after two misses Podi gives the model answer and Continue). The end shows a synthetic reward and the words learned; nothing is stored or added to the progress. The conversation stays where it was between openings during the visit; the language switch inside changes the page's too; Escape and the close buttons return focus to the card.
  - **Content:** the four dialogs stay in the frontend, next to the code that plays them (owner, 2026-12-18).
  - **Behaviour made closer to the prototype on the way:** the lesson's answer field (slice 4b) and the studio's name field (slice 8) no longer move the caret to the end when they are drawn again: like the prototype's, it is at the start (so after a miss in a typed lesson question, typing goes in front of the old answer). Talk's field behaves the same.
  - **Parity:** 16 new scenarios (the setup for each audience, the police for adults and the fall-back for children, a miss by click and by key, typed answers right, without diacritics, missed twice, the hint and the diacritic keys, the end, the language switched inside, Escape and reopening, with motion, in Romanian at 1280 px) identical to the read-only export in Chromium and WebKit; Talk's screenshots at 390 and 1280 px are pixel-identical. The scenarios that press keys wait for the answers to be offered, as a learner would.
  - **Tests:** the matching rules, the component with the real service (setup, the whole shop dialog, the model answer, the diacritic keys, reopening, language and close), a page test (opening, the language, Escape back to the card) and a browser test (keyboard, keys 1–3, the caret after a drawing, Escape).
- **Phase 5b, slice 10b (the roleplay; awaiting review):** "Beszélgetés Podival" / "Conversații cu Podi".
  - **Roleplay** (`features/map/roleplay/`, ported call for call from `roleplay/*.js`, one module per prototype file: kernel, rig, scene, director, store, interface, controller, art and the Mama Manu scenario; hosted by `MapRoleplayService` and `RoleplayOverlayComponent`): the dock's Podi button opens the hub (the scenario card with its completions, the earlier scripted dialogues, which open Talk, and the Design Lab's brand choice and reset). Its card starts the animated restaurant scene: Podi serves the learner, whose character is drawn from their look; six questions, answered by click or A–C / 1–3; a miss is acted out, explained and tidied away, a third miss highlights the answer; help with the words, the Hungarian translation, tap to hurry; the completion card with the phrases learned. Escape asks before leaving a conversation; closing returns focus to the dock's Podi. Calm mode shows still frames. The scene has its own interior sound (the map's music, ambience and sounds stop) and its cues, with answer feedback sounding also in calm mode. `?rp=mama-manu` opens the scene once on entry, as before.
  - **Kept as it was:** the roleplay's own progress (`pod.design-lab.book-dragon.roleplay.v1`: completions with their day, the brand, the translation), never the map's XP or bridge; the scenario's content stays in the frontend (owner, 2026-12-18).
  - **How it is ported:** like the prototype, the roleplay is an imperative island: its interface stays a DOM layer that the engine updates frame by frame, in one persistent root the overlay hosts, rather than Angular templates (D-037). The scenario's review-only extras (its recording manifest and line index, the unplaced world link, a version number) and the engine's test hooks (`PODRP.debug`) are not ported: nothing in the app used them.
  - **Parity:** 14 new scenarios in calm mode, where the scene clock is instant (the hub in both languages, with the neutral brand and at 1280 px; the scene's first question, a miss with its tip, a right answer, the whole conversation to its completion card, the completion recorded on the card, Escape asking and Stay, help and translation, Talk from the hub, the address that opens the scene, closing the hub), identical to the read-only export in Chromium and WebKit, the rigs' transforms included. Screenshots of the hub and the scene at 390 and 1280 px are pixel-identical. With motion, `tools/parity/rp-motion.mjs` plays the whole conversation in both apps: the same 29 controller states in the same time (62.7 s in Chromium), the same end and the same record; in Playwright's WebKit the prototype's animation timeout fallback fires three times, and the port's the same three.
  - **Tests:** the kernel (matrices, easing, instant tweens), the progress store, the controller with the real scenario (the whole conversation in calm mode with a miss, recorded once, no animation falling back; Escape asking; Talk from the hub; closing), a page test (the dock, the hub, the scene, closing) and a browser test (keyboard, A–C and 1–3, Escape asking first, Stay, Exit, back to the dock's Podi).
- **Phase 6 (CI and README; awaiting review):**
  - **CI** (`.github/workflows/ci.yml`, on pushes to `main` and `restructure` and on pull requests; read-only permissions; it deploys nothing and needs no secret): the backend on Ubuntu with a throwaway PostgreSQL 18 service (lint, typecheck, format, content check, migrations and import, tests, build); the frontend on Ubuntu (lint, typecheck, format, unit tests, build); then the browser tests on Windows, where the map's parity references were captured, with the runner's own PostgreSQL, one engine per run so that each run's fresh API stays within its rate limit. **Not run yet:** it runs once the branch is pushed, which needs the owner's approval; its YAML is checked (it parses), its steps are the local commands.
  - **READMEs:** `Frontend/README.md` and `Backend/README.md` (running, checking, layout, conventions; the frontend's lists what the production host must do: `index.html` with 200 for `/`, `/hu`, `/ro` and `/map`, with **404** for any other path, as the former app answered, and `/api/` forwarded); the root README now starts with the new application and the API, and marks the Next.js plan and setup sections as the former foundation, kept until the cleanup.
  - **Left for the cleanup (after parity is confirmed):** removing the former application and the prototype, rewriting the Next.js-specific docs and the React and Tailwind rules in `AGENTS.md` and `CLAUDE.md` (D-037), and deleting the parity tools. Choosing a production host stays a separate approval.
- **Local start (2026-12-19):** `docker compose up -d` in `Backend/` starts the database, and `npm start` starts the API (from source, restarting on change; `npm run start:prod` runs the build) and, in `Frontend/`, the app.
- **Cleanup (2026-12-19; awaiting review):** the owner confirmed parity.
  - **Removed** (commit `627611a`): the Next.js application (`src/`, `public/`, `tests/e2e/`, the root `package.json`, `pnpm-lock.yaml` and configs), the prototype (`prototype/`, `tests/prototype/`, `tools/prototype/`, `docs/prototype/`), the Phase 0 review of the Next.js plan (`docs/CLAUDE_REVIEW.md`), the Phase 7.1 consolidation report and checklist, and the parity tools (`Frontend/tools/parity/`). Everything removed, and the earlier versions of the rewritten docs, is archived outside the repository (`POD-archive/2026-12-19-restructure-cleanup/`, next to the project folder) and stays in git history. The logo files were already in `Frontend/public/assets/brand/`, byte for byte.
  - **The map's references stay as its regression guard:** the parity spec is now `Frontend/e2e/map/map-snapshots.spec.ts`; its 169 scenarios compare the map with the snapshots the port matched, and `UPDATE_MAP_SNAPSHOTS=1` rewrites them after an approved change.
  - **Docs rewritten for the new stack:** `AGENTS.md` (architecture rules for Angular, Express and PostgreSQL; the prototype section replaced by the learning map's rules; the Next.js agent blocks removed), `CLAUDE.md`, the root `README.md` (the Next.js plan, setup and branch plan removed), `docs/ARCHITECTURE.md`, and the prototype and logo references in `MASTER_PLAN.md`, `DESIGN_SYSTEM.md` and `docs/DEMO_SCOPE.md`. Dated records (`DECISIONS.md`, the history below, ADR-0001) keep their wording.
- **Next:** the owner's review of slices 4a to 10, Phase 6 and the cleanup; pushing (CI runs on the first push) needs the owner's approval.
- The sections below are the project's history before the restructure: their Next.js and prototype paths no longer exist.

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
- The learning path in Angular (D-038, Proposed) needs:
  - approval of the stretched map and the world polish, and of the chapter teaching page and its Start gate (the stones' design, the difficulty colours, the mint wave and the wording were accepted on 16 Dec)
  - a reward decision for lessons 1–4, approved curriculum for the 32 pending lessons and teaching content for the eight chapters, and decisions on the lesson player and on storing lesson progress
  - a native-speaker review of the new Hungarian and Romanian text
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

Core foundation implementation is not blocked. Sponsor-facing UI and curriculum remain blocked on final design, content and asset-rights approval. Audio playback is blocked on recordings and releases. GitHub MCP and deployment remain intentionally deferred; CI is written but has not run, because nothing is pushed yet. The private GitHub repository (D-036) is the only remote. Legal statements in the reference guide are not legal advice.

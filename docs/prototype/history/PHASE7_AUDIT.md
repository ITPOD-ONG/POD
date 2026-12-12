# Phase 7.1 architecture audit: Opus prototype

> **Historical record of Phase 7.** This audit was step 7.1 of Phase 7, not the Phase 7.1 consolidation. It was moved
> here from the prototype's `docs/` folder in Phase 7.1 and is otherwise unchanged. Paths in it are those of the
> Design Lab layout at the time: the prototype was `design/mockups/concept-a-book-dragon-opus/` (now `prototype/`),
> with its engines and stylesheets at its top level (now `prototype/engines/` and `prototype/styles/`), its font in
> `fonts/` (now `prototype/assets/fonts/`) and its `docs/`, `tests/` and `tools/` inside it (now `docs/prototype/`,
> `tests/prototype/`, `tools/prototype/`); the shared runtime was `design/mockups/shared/` (now `prototype/shared/`)
> and the brand files `design/assets/brand/` (now `prototype/assets/brand/`). The Phase 7 scripts in `tools/phase7/`
> are kept in Git history (`d4efbc8`) and in the project archive. The full old → new path map is in
> `docs/PROJECT_CONSOLIDATION_REPORT.md`.

Audited state: tag `phase-7-baseline` (commit `f4a0ddb`) on branch `refactor/phase-7-modular-architecture`, which is the
working copy of `design/mockups/concept-a-book-dragon-opus/` and `design/mockups/shared/` as it was on 2026-12-11.
Measured numbers come from `node tools/audit-inventory.mjs`. That tool works on the source text, so its counts are
indicators, not exact call counts. Line ranges point at the baseline commit.

Facts are stated plainly. Anything inferred and not measured is marked **(assumption)**.

## 1. Entry point and load order

There is one entry point: `index.html`. It needs no build step, server or network. It runs from `file://` and from any
static host. All scripts are classic scripts. They load synchronously in this order, and each one publishes one
global:

| # | Script | Publishes | Reads at load time | Owner |
|--:|---|---|---|---|
| 1 | `../shared/podi.js` | `PODI` (Podi rig, plush art paths) | – | shared, frozen |
| 2 | `dragon.js` | `DRAGON` (six growth-stage rigs) | `PODI` | Opus |
| 3 | `../shared/avatar.js` | `AVATAR` (learner avatar rig) | – | shared, frozen |
| 4 | `../shared/weather.js` | `PODWEATHER` (simulated weather service, no network) | – | shared, frozen |
| 5 | `../shared/talk.js` | `PODTALK` (legacy talk overlay) | `PODI` | shared, frozen |
| 6 | `../shared/core.js` | `POD` (lesson engine, copy, state, render loop, overlay host) | `PODI`, `PODTALK` | shared, frozen |
| 7 | `life.js` | `PODLIFE` (pure NPC/ambient activity resolver) | – | Opus |
| 8 | `life-plus.js` | `PODLIFE` (extended: wraps the object from #7) | `PODLIFE` | Opus |
| 9 | `audio.js` | `PODAUDIO` (Web Audio engine, procedural sounds) | – | Opus |
| 10 | `plus-art.js` | `PODPLUS` (vegetation/animal/prop art library) | – | Opus |
| 11 | `game-ui.js` | `PODGUI` (illustrated icon library) | – | Opus |
| 12 | `roleplay/rp-engine.js` | `PODRP` (clock, rigs, director, controller, UI, store) | – | Opus |
| 13 | `roleplay/rp-art.js` | adds art to `PODRP` | `PODRP`, `AVATAR` | Opus |
| 14 | `roleplay/scenario-mama-manu.js` | registers a scenario on `PODRP` | `PODRP` | Opus |
| 15 | `book.js` | calls `POD.register({...})` (the concept adapter) | all of the above | Opus |

The stylesheets cascade in this order: `../shared/core.css`, `../shared/talk.css`, an inline `<style>` (Concept A base,
66 lines), `book.css`, `plus.css`, `dragon.css`, `opus.css`, `game-ui.css`, `roleplay/rp.css`.
`fonts/Baloo2-Variable.ttf` (SIL OFL, licence in `fonts/OFL-Baloo2.txt`) is loaded through `@font-face` in
`game-ui.css` (line 14) as the family `"POD Baloo"`.

`design/mockups/shared/*` is also used by the historical Design Lab variants. Phase 7 treats it as **frozen**, so
every refactoring happens in Opus-owned files.

## 2. Size inventory (baseline)

JavaScript: 850.7 KB in 9,677 lines. CSS: 281.5 KB in 3,001 lines.

| File | KB | Lines | Avg/max line | Listeners | setTimeout | setInterval | rAF | Observers | Storage keys |
|---|--:|--:|--:|--:|--:|--:|--:|--:|---|
| shared/podi.js | 28.2 | 360 | 80/395 | 0 | 0 | 0 | 0 | 0 | – |
| dragon.js | 17.4 | 207 | 86/264 | 0 | 0 | 0 | 0 | 0 | – |
| shared/avatar.js | 25.6 | 260 | 101/483 | 0 | 0 | 0 | 0 | 0 | – |
| shared/weather.js | 11.2 | 187 | 61/238 | 1 | 1 | 1 | 0 | 0 | – |
| shared/talk.js | 44.2 | 559 | 81/365 | 3 | 1 | 0 | 0 | 0 | – |
| shared/core.js | 50.7 | 747 | 69/390 | 7 | 4 | 0 | 4 | 0 | – (motion key is passed in by the adapter) |
| life.js | 13.3 | 251 | 54/148 | 0 | 0 | 0 | 0 | 0 | – |
| life-plus.js | 10.7 | 189 | 58/178 | 0 | 0 | 0 | 0 | 0 | – |
| audio.js | 48.2 | 626 | 79/247 | 5 | 5 | 1 | 0 | 0 | `pod.audio-settings.v1`, `pod.design-lab.audio-optin.v1` |
| plus-art.js | 40.9 | 339 | 123/347 | 0 | 0 | 0 | 0 | 0 | – |
| game-ui.js | 25.5 | 248 | 105/331 | 0 | 0 | 0 | 0 | 0 | – |
| roleplay/rp-engine.js | 74.5 | 1056 | 72/457 | 5 | 4 | 0 | 4 | 1 | `pod.design-lab.book-dragon.roleplay.v1` |
| roleplay/rp-art.js | 70.4 | 538 | 134/509 | 0 | 0 | 0 | 0 | 0 | – |
| roleplay/scenario-mama-manu.js | 61.3 | 874 | 72/324 | 0 | 0 | 0 | 0 | 0 | – |
| **book.js** | **328.5** | **3236** | **104/557** | 13 | 35 | 0 | 7 | 2 | `pod.design-lab.book-dragon.detail`, `pod.book-dragon.motion` |

| CSS file | KB | Lines | Rule blocks | @media | @keyframes | `infinite` | filter | backdrop-filter | !important | custom props |
|---|--:|--:|--:|--:|--:|--:|--:|--:|--:|--:|
| shared/core.css | 27.0 | 314 | 316 | 6 | 20 | 14 | 0 | 0 | 9 | 26 |
| shared/talk.css | 16.6 | 202 | 188 | 4 | 2 | 1 | 0 | 0 | 6 | 0 |
| book.css | 77.5 | 882 | 1010 | 12 | 122 | 88 | 5 | 2 | 12 | 93 |
| plus.css | 16.1 | 168 | 238 | 1 | 44 | 41 | 0 | 0 | 3 | 2 |
| dragon.css | 17.2 | 187 | 258 | 1 | 42 | 20 | 1 | 0 | 6 | 10 |
| opus.css | 54.4 | 509 | 486 | 6 | 53 | 36 | 9 | 18 | 15 | 67 |
| game-ui.css | 41.6 | 415 | 310 | 8 | 4 | 0 | 17 | 10 | 5 | 68 |
| roleplay/rp.css | 31.1 | 324 | 228 | 6 | 7 | 1 | 3 | 0 | 20 | 19 |

### Overloaded files

- **`book.js` is the main maintainability risk.** It is one 3,236-line IIFE, 39% of all JavaScript, with long lines
  (average 104 characters, maximum 557). It covers roughly twenty concerns (section 3). Most of its functions read
  and write the same mutable `W` object and the shared core handle `P`.
- `rp-engine.js` (1,056 lines) is large, but its layers are named and ordered (clock, rig, props, director,
  controller, UI, store). It is cohesive enough to split later along those seams.
- `scenario-mama-manu.js` (874 lines) is content and choreography data. Its size comes from the six steps and 18
  reactions, so it is not a code smell.
- `book.css` (882 lines, 122 keyframe sets) and `opus.css` (509 lines) carry most of the map and HUD styling. They are
  layered on purpose: Opus overrides Plus, and Plus overrides Book.

## 3. Concerns inside `book.js` (baseline line ranges)

| Lines | Concern | Kind |
|---|---|---|
| 16–272 | HU/RO interface copy that extends the shared strings (`STR`) | content/i18n |
| 274–318 | Worlds, map size, lesson node coordinates, route, regions, plank count, landmarks, fields, lamps, discoverable spots (`SPOTS`) | config + content |
| 320–383 | World state `W`, weather service, time of day, weather gear, region info, bridge count, Podi's outfit | state + domain |
| 385–429 | Outline icon set and mapping to the Game UI library | assets |
| 431–1407 | Picture-book art system: palettes, buildings, folk, animals, landmarks, trees, flowers, fog, puddles, labels, NPC schedule placement, Plus extras, festive/winter scenes, ground, river, top layers, life simulation, tap reactions | rendering |
| 1408–1692 | Map composition (`mapArt`), camp, map layers (weather particles), Podi cue, marker, map extras | rendering |
| 1693–1779 | Treasure chest art (body, lid, lock, river-submerged variant) | rendering (treasure) |
| 1780–1815 | Marker walk animation (`walk`) | animation |
| 1816–1923 | Checkpoints: palette, shapes, discs, podium, `checkpoint()` | rendering (checkpoints) |
| 1924–2096 | Cards: bridge, region medal, journey, surprises, Design Lab, life panel, weather pill/controls, hello, world bar, worlds screen | UI |
| 2097–2165 | Avatar studio and spot (treasure) sheet | UI |
| 2166–2304 | Bridge milestone cinematic | animation/UI |
| 2305–2338 | Progression snapshot diff (new planks, opened regions, grown plants) | domain |
| 2339–2472 | `render()` (screen layout), tabs, HUD meters, navigation, language button | UI |
| 2473–2580 | Slime/XP count-up, UI motion, poke, sticky call-to-action watcher | UI/animation |
| 2581–2799 | Automatic nameplate placement, plaque/badge SVG, core icon swap, overlay watcher | layout |
| 2800–2839 | `afterRender()` (observers, progression sounds) | lifecycle |
| 2840–2974 | `actions` (data-action handlers), spot discovery, poke, Podi notice, camera peek, encouragement | interaction |
| 2975–3093 | Audio glue (region soundscape), sound button, settings sheet, motion setting | audio/settings |
| 3094–3202 | Dragon growth stages, evolution sheet, Design Lab evolution preview, flight/travel (`walkD`) | companion |
| 3204–3236 | Reduced-motion note and `POD.register({...})` (the adapter contract) | wiring |

## 4. State ownership

| State | Where | Persistence | Notes |
|---|---|---|---|
| `S` = `POD.state` | `shared/core.js` | none (in memory) | lang, tab, lesson status, xp, today/goal, streak, week, tier, calm, outfit, overlay, lesson, motion. Seeded from the URL (`lang`, `calm`, `done`, …). |
| `W` (world) | `book.js` | partly (see below) | 48 distinct fields: 21 initial ones, the rest added during the session from many places (screen, name, avatar, age, job, time, style, wx, cine, stage, found/owned (Sets), festive, fresh, bridge, evo, detail, life, ui, …). There are no ownership boundaries: any function can change any field. |
| Module `let`s | `book.js` | none | `P` (core handle), `pokeBound`, `ctaRAF`, `plW`/`plT` (nameplate measuring), `coreIcons`, `io` (IntersectionObserver), `TREES` |
| Roleplay | `rp-engine.js` | `pod.design-lab.book-dragon.roleplay.v1` | `CTL` (controller), `clock`, `tweens`, `UI`; completion store `{v:1, done:{id:{n,at}}, brand, tr}` |
| Audio | `audio.js` | `pod.audio-settings.v1`, `pod.design-lab.audio-optin.v1` | `{version:1, muted, volumes}` and an opt-in flag. One `AudioContext`, created lazily after a user gesture. |
| Detail level | `book.js` | `pod.design-lab.book-dragon.detail` | `'lite'` or `'rich'` |
| Motion | `book.js` + core | `pod.book-dragon.motion` | `'auto'`, `'on'` or `'calm'`. The adapter passes the key to the core as `motionOverride.key`. |

**Learning progress (status, XP, streak, found treasures, avatar) is not persisted.** Every reload starts from the URL
seed (`done=0–9`, `stage=…`). This is the baseline behaviour and Phase 7 keeps it. `src/storage/*` in the Next.js
foundation is the persistence target for production (section 9).

## 5. DOM ownership and lifecycle

- `#app`: `core.render()` replaces its `innerHTML` on every render through the adapter's `render()`. Then `book.js`
  `afterRender()` decorates the result: nameplate placement, icon swap, IntersectionObserver, progression sounds.
- `#pod-overlay`: created by the core and holds one overlay at a time. The core draws the lesson and sheet overlays.
  The adapter draws `studio`, `spot`, `cine`, `audio`, `evo` and `rp`. The roleplay mounts `.rp-root` inside it.
  `afterClose` in the adapter tears down the roleplay clock, ends the cinematic, finishes evolution and re-renders.
- `.pod-toast`: owned by the core.
- Event delegation: the core listens once for `click` (dispatches `[data-action]` to core actions, then to adapter
  actions), `keydown` (overlay focus trap, Escape, lesson keys), `input` and `message`. The `message` handler accepts
  Design Lab selector messages (`lang`, `reset`, `calm`) **from any origin**. That is harmless in the prototype, but
  a production app must not copy it (`docs/SECURITY_PRIVACY.md`).
- `book.js` adds document- and window-level listeners: `pointerdown` (poke), `scroll` and `resize` (CTA, passive),
  `resize` and `fonts.loadingdone` (nameplates, debounced 60 ms), capture-phase `click`/`keydown` (encouragement and
  observation), and `change`/`input` (settings sheets). None of them is ever removed. That is fine for a
  single-page prototype that never unmounts, but it is a constraint for any future framework port.
- `audio.js` listens to `visibilitychange`, `pagehide` and `pageshow`: it suspends sound when the tab is hidden.
  `rp-engine.js` listens to `visibilitychange` (pauses the scene clock) and to `keydown` in the capture phase (Escape).

## 6. Loops, timers, observers, animation

| Source | What runs | Bounds |
|---|---|---|
| `rp-engine.js` | One `requestAnimationFrame` scene clock | Runs only while a roleplay scene is open. Stopped by `hostClosed()`, a hidden tab, or calm/reduced motion (instant mode). |
| `audio.js` | `setInterval` soundscape tick | Only while sound is activated (user gesture), the tab is visible and sound is not muted (`running()`). Otherwise the interval is cleared and the `AudioContext` is suspended 250 ms later. |
| `book.js` | 7 rAF call sites (walk, flight, XP count-up, CTA check) | One-shot animations that end on completion |
| `book.js` | 35 `setTimeout` sites | Sequencing for cinematics, evolution, sounds, nameplate debounce, camera ease |
| `book.js` | `IntersectionObserver` | Pauses off-screen map card animations (`is-offscreen`/`is-idle`), rootMargin 80 px |
| `book.js` | `MutationObserver` on the overlay host | Swaps core icons for Game UI icons when an overlay renders |
| `shared/weather.js` | `setInterval` refresh, every 30 minutes (`ttlMs`) | Always scheduled. Each tick refreshes the simulated provider while the tab is visible, which calls `onChange`. On the world screen that re-renders the whole world once per 30 minutes. The live provider needs an explicit opt-in and is network-disabled in the prototype. |
| CSS | 201 `infinite` animation references (book 88, plus 41, opus 36, dragon 20, core 14, talk 1, rp 1) | Paused off-screen: `.w-mapcard.is-offscreen *` and `.w-vig.is-idle *` set `animation-play-state: paused` (book.css 445, 482, 842). Calm or reduced motion stop them through the `pod-motion` class. |
| CSS | 30 `backdrop-filter` (opus 18, game-ui 10, book 2) and 35 `filter` (game-ui 17, opus 9, book 5, rp 3, dragon 1) | Cost depends on the GPU. Not measured on devices (see the performance document). |

## 7. Cross-module contracts

- **Core ↔ adapter** (`POD.register`): the adapter supplies `id`, `podiVariant`, `bridgeVariant`, `motionOverride`,
  `mapSize`, `nodes`, `strings`, `mapArt`, `checkpoint`, `render`, `afterRender`, `mapLayers`, `marker`,
  `mapExtras`, `walk`, `actions`, `overlays`, `podiExtras`, `outfitFor`, `talkOptions`, `learnerName`,
  `profileAvatar`, `afterClose` and `people`. The core hands back `P`: `t`, `S`, `esc`, `icon`, `LESSONS`,
  `LESSON_COUNT`, `smooth`, `distPoly`, `scatter`, `rng`, `name`, `other`, `person`, `podi`, `map`, `bridge`, `ring`,
  `currentLesson`, `currentIdx`, `doneCount`, `progressPct`, `podiLine`, `langToggle`, `xpChip`, `streakChip`, `nav`,
  `talkCard`, `logo`, `rerender`, `reduced`, `deviceReduce`, `motionOn`, `toast`, `openOverlay`, `closeOverlay`,
  `jumpBtn` and `tabBody`.
- **`book.js` → engines**: `PODLIFE.context/resolve/ambient` (pure), `PODPLUS.init(kit)` plus art calls,
  `DRAGON.render`, `PODI.info/render`, `AVATAR.render/clean`, `PODWEATHER.createWeatherService`,
  `PODGUI.icon/has`, `PODAUDIO.play/scape/setScape/enterScene/exitScene/...`, and `PODRP.overlay/hostClosed/open`.
- **Debug and test surface (keep stable)**: `window.POD.state`; `PODRP.debug.{state, choose, jump, clock, rigs, SC}`;
  `PODRP.scenarios/evaluate/store/CTL/hostClosed/open/txl`; `PODAUDIO.{levels, stats, play, getSettings,
  SETTINGS_KEY, scape, setScape, soundscape, enterScene, exitScene, setMuted, setVolume, env}`. The regression suites
  depend on all of these.
- **URL parameters**: `world`, `time`, `festive`, `wx`, `season`, `done` (0–9), `stage`
  (`start|today|bridge|town|end`), `rp`, `rpquick`, `rpbrand`, `lang`, `calm`, `noscroll`.

## 8. Logic that does not depend on the framework

These pieces are already pure, or nearly pure. They are the best candidates for typed modules that both the
prototype and Next.js could share later:

- `life.js` / `life-plus.js`: a deterministic activity resolver with no DOM, timers or randomness.
- In `book.js`: `regionInfo`, `bridgeCount`, `outfitReason`, `stageOf`, `nextIn`, `regionAt`, the snapshot diff, and
  the treasure eligibility rule (one unfound chest per open region).
- In the core (frozen): `complete()` scoring (30 the first time, 50 on the podium, 5 for a replay), medal tiers, and
  the seeded question generator `rng(les.n*97 + (les.kind?7:13))`.
- `rp-engine.js`: `evaluate()` and the store schema.

## 9. Overlap with the Next.js foundation (`src/`)

The production foundation (Next.js, React, TypeScript) already holds typed versions of several prototype concepts.
It passes `pnpm lint`, `pnpm typecheck` and `pnpm test` (14 files, 84 tests) on 2026-12-11.

| Prototype | Next.js module | Relationship |
|---|---|---|
| core lesson scoring/progression | `src/domain/progression.ts`, `educational-progress.ts`, `evaluation.ts` | Parallel implementations. Rules must be reconciled before production; not part of Phase 7. |
| `audio.js` | `src/media/audio-engine.ts`, `browser-audio.ts` | `audio.js` mirrors the production engine API and settings key (`pod.audio-settings.v1`) |
| Podi evolution (`DSTAGE_AT`, `FIRST_AT`) | `src/domain/companion-evolution.ts`, `src/world/companion-*.ts` | Parallel. Stage thresholds should be compared before porting (assumption: they match; not verified). |
| weather/environment | `src/world/environment.ts`, `src/presentation/weather.ts` | Parallel |
| map navigation | `src/world/navigation.ts` | Parallel |
| roleplay evaluation | `src/domain/conversation.ts`, `evaluation.ts` | Parallel; the prototype is the reference implementation for the roleplay UX |
| persistence | `src/storage/*` (versioned, with migration) | The prototype persists settings only (section 4) |

Phase 7 does not merge these implementations. It documents the seams (`docs/BACKEND_INTEGRATION.md`, Batch F).

## 10. Tests and baseline (before any extraction)

| Suite | Runner | Baseline result |
|---|---|---|
| `tests/regression/roleplay.plan.cjs` | `tests/harness/drive.cjs` (Playwright, Chromium) | 32/32 |
| `tests/regression/roleplay-audio.plan.cjs` | same | 54/54 |
| `tests/regression/map-flow.plan.cjs` | same | 51/51 |
| `tests/regression/motion.plan.cjs` | same | 23/23 on Chromium. WebKit run SKIPPED: the local WebKit build fails to launch (exit 0xC0E90002), even unsandboxed. |
| `tests/equivalence/compare.cjs --self` | Playwright, Chromium | about 50 scenarios, all SAME (markup, geometry rounded to 0.5 px, pixels with animations disabled). Roleplay scenarios compare markup after removing per-frame transforms. |
| Next.js `pnpm lint` / `typecheck` / `test` | ESLint / tsc / Vitest | pass / pass / 84 of 84 |

Reliability notes: map states are fully deterministic, including pixels. Roleplay scenes are driven by `rAF` and
`performance.now()`, so their transforms differ between runs. Batch E should add a frozen, seeded clock so roleplay
snapshots can be compared exactly.

## 11. Regression risks for the refactoring

1. **Load order.** Every module reads its globals when it loads. A new file in the wrong place in `index.html`
   throws at startup. Mitigation: a namespace with `require()` that fails loudly with the missing module's name, and
   the export allowlist validator.
2. **Shared closure state in `book.js`.** Moving a function out also moves its implicit reads of `W`, `P`, `K`, `RP`
   and others. Mitigation: extract pure data first (Batch B), then functions with explicit dependency injection.
3. **CSS cascade.** Moving rules between files changes their order and therefore their specificity ties. Mitigation:
   keep stylesheet order. Move only whole files or blocks into a file linked at the same cascade position.
4. **Regex post-processing.** `book.js` rewrites core HTML with string replacement (navigation and language button).
   Markup changes in either side can silently break it. Mitigation: markup equivalence checks.
5. **Timing.** Cinematics and evolution are `setTimeout` chains. Changing the order of side effects in
   `afterRender`/`afterClose` can change audio or animation sequencing. Mitigation: the roleplay-audio and map-flow
   suites assert sequences.
6. **`file://` compatibility.** Native ES modules would break `file://` launches and the regression harness, so new
   modules stay classic scripts.
7. **Shared files.** Other variants use `design/mockups/shared/*`, so edits there would change them too.
   Mitigation: shared files stay frozen.

## 12. Decisions for the extraction batches

- New Opus modules are classic IIFE scripts registered in **one** namespace, `window.PODBOOK`, through
  `PODBOOK.define(name, value)` and `PODBOOK.require(name)`. `require` throws with the module name when the load order
  is wrong.
- Existing file paths stay where they are (docs, demos and tests refer to them). New files go into `app/`,
  `config/`, `i18n/`, and later `features/`.
- Values are moved verbatim. Equivalence and regression suites must stay SAME and green after every batch.
- Shared runtime, `/reference`, other variants and the Next.js app are not modified.

# Codebase map (Opus prototype)

Every file of the prototype: what it does, its size, what it publishes and who uses it. Files are listed in the order
`index.html` loads them, which is also the dependency order. Line counts are from the end of Phase 7 (Phase 7.1 moved
files without changing their code). Runtime paths are relative to `prototype/`. For the big picture read
`ARCHITECTURE.md` (beside this file) first.

## Folders

Inside `prototype/` (everything the page loads, plus its type contracts):

| Folder | What is in it |
|---|---|
| `index.html`, `book.js` | The page and its composition root. |
| `app/` | The module namespace (`window.PODBOOK`). |
| `i18n/` | All interface text, Hungarian and Romanian. |
| `config/` | Data and settings: map layout, treasures, colours, Podi's growth thresholds, storage keys. No logic. |
| `ui/` | Interface pieces: icons, header and dock, progress cards, world selection. |
| `art/` | Map illustration: drawing helpers, buildings, landmarks, villagers, animated layers. |
| `features/` | One feature each: treasures, checkpoints, nameplates, avatar studio, Podi's growth and travel, bridge cinematic, the learner's marker, sound settings. |
| `roleplay/` | The conversation engine (layers), its art, its stylesheet and the scenarios. |
| `engines/` | The classic-script engines and art libraries, one global each: Podi's dragon art, the living world, audio, the Phase 4.1 art library, the game-interface icons. |
| `styles/` | The prototype's own stylesheets, in load order after the shared ones. |
| `assets/brand/` | The POD logo files (`pod_logo_icon.svg`, `pod_logo.png`). The shared core finds them through `<html data-brand="assets/brand/">`. |
| `assets/fonts/` | Baloo 2 (variable) and its licence (SIL OFL 1.1). |
| `shared/` | The former Design Lab core (the shared runtime and the plush sprites), moved unchanged. **Frozen: changing it needs the owner's approval.** |
| `contracts/` | TypeScript types of the browser APIs and stored data. Types only: never loaded, never exported. |

Outside `prototype/` (never loaded by the page, never exported):

| Folder | What is in it |
|---|---|
| `docs/prototype/` | These guides; `history/` holds the Phase 7 records. |
| `tests/prototype/` | Unit tests, browser suites, the A/B equivalence check. |
| `tools/prototype/` | The local server, the standalone export and its allowlist, the inventory and load measurement. |

**Reading old paths in comments.** The runtime files were moved without editing them, so their comments still use
the Design Lab layout: `docs/X.md` is now `docs/prototype/X.md` (the Phase 7 records are in `docs/prototype/history/`),
`tests/…` is `tests/prototype/…`, `ART_BIBLE.md` is `docs/prototype/ART_BIBLE.md`, `fonts/` is `assets/fonts/`, and the
engine and style files named without a folder are in `engines/` and `styles/`. `../shared/` written in a file inside
`prototype/` still points at `prototype/shared/`. Comments that name other Design Lab variants (`concept-a-book`,
`concept-a-evolution` …) describe history: those variants are archived (`docs/PROJECT_CONSOLIDATION_REPORT.md`).

## Load order and files

### Shared runtime (`shared/`, frozen)

| File | Lines | Publishes | What it does |
|---|--:|---|---|
| `core.css` | 314 | | Shared structural styles and the palette tokens; each concept overrides them. |
| `talk.css` | 202 | | The "Talk with Podi" scripted dialogue overlay. |
| `podi.js` | 360 | `window.PODI` | The Podi mascot rig (layered SVG, Design Lab proposal). |
| `avatar.js` | 260 | `window.AVATAR` | The learner's avatar: options, `clean()`, `render()`. |
| `weather.js` | 187 | `window.PODWEATHER` | Simulated weather, seasons, sun times; the live provider is disabled. |
| `talk.js` | 559 | `window.PODTALK` | "Talk with Podi": scripted dialogues (no AI, no microphone, no network). |
| `core.js` | 747 | `window.POD` | The shared core: data, HU/RO copy, state (`POD.state`), the map and checkpoint shell, the lesson flow, overlays, calm and motion. A concept plugs in its visuals with `POD.register({ … })`. |

`shared/plush/` holds the 69 plush sprites that `podi.js` and `avatar.js` load from beside themselves, and the Design
Lab page that baked them (`build.html`, `bake.js`, `build.sh`, `README.md`). That page expects the archived Design
Lab layout (it loads `concept-a-evolution/`), so rebuilding sprites means working in the archived copy.
`shared/WEATHER.md` documents the weather service.

### Opus styles (`styles/`)

| File | Lines | What it styles |
|---|--:|---|
| `styles/book.css` | 882 | The Living Picture-Book world. |
| `styles/plus.css` | 168 | Phase 4.1 motion and polish. |
| `styles/dragon.css` | 187 | Podi's growth arc. |
| `styles/opus.css` | 509 | The Opus art direction (loaded last among the world styles). |
| `styles/game-ui.css` | 415 | The illustrated game interface (proposed, pending visual approval). |
| `roleplay/rp.css` | 324 | The conversations. |

### Modules (`PODBOOK.define`)

| File | Lines | Module | Exports | Used by |
|---|--:|---|---|---|
| `app/namespace.js` | 35 | (`window.PODBOOK`) | `define`, `require`, `list` | every module |
| `i18n/strings.js` | 272 | `i18n/strings` | `{ hu, ro }` | `book.js` |
| `config/world-map.js` | 62 | `config/world-map` | `WORLDS`, `MW`, `MH`, `N`, `ROUTE`, `RIDX`, `REGIONS`, `regionAt`, `PLANKS`, landmark spots | most features, `ui/*`, `book.js` |
| `config/treasures.js` | 40 | `config/treasures` | `SPOTS` | `features/treasure.js`, `book.js` |
| `config/art-palette.js` | 31 | `config/art-palette` | `K`, `RP` | `art/*`, `features/bridge-cinematic.js`, `book.js` |
| `config/evolution.js` | 23 | `config/evolution` | `DSTAGE_AT`, `FIRST_AT`, `MOVE` | `features/companion-growth.js`, `features/marker.js` |
| `config/storage.js` | 27 | `config/storage` | the five storage keys | `features/audio-settings.js`, `book.js` |
| `ui/icons.js` | 62 | `ui/icons` | `IC`, `GI`, `icon`, `TIME_IC`, `WX_IC` | features, `ui/world-select.js`, `book.js` |
| `art/draw-kit.js` | 19 | `art/draw-kit` | `rd`, `gStops`, `STAR_D` | art, features, `ui/*`, `book.js` |
| `art/scene-kit.js` | 145 | `art/scene-kit` | `create` → snow and ground helpers, buildings, villagers, animals | `book.js` |
| `art/landmarks.js` | 182 | `art/landmarks` | `create` → the named landmarks, the top-down bridge | `book.js` |
| `art/inhabitants.js` | 102 | `art/inhabitants` | `create` → the villagers' schedule, places and poses | `book.js` |
| `art/atmosphere.js` | 158 | `art/atmosphere` | `FLIES`, `BFLY`, `snowFlakes`, `rainDrops`, `roofDrips`, `create` | `book.js` |
| `features/treasure.js` | 190 | `features/treasure` | `IC_KIND`, `chestArt`, `visibleSpots`, `create` | `book.js` |
| `features/checkpoints.js` | 145 | `features/checkpoints` | `create` → checkpoint art | `book.js` |
| `features/nameplates.js` | 243 | `features/nameplates` | `PLATE_AT`, `dressMap`, `PL`, `badgeD`, `plateSVG`, `create` | `ui/progress-cards.js`, `book.js` |
| `features/avatar-studio.js` | 76 | `features/avatar-studio` | `create` → the avatar studio overlay | `book.js` |
| `features/companion-growth.js` | 161 | `features/companion-growth` | `stageOf`, `nextIn`, `create` → growth, evolution sheet, travel, Design Lab rows | `book.js` |
| `features/bridge-cinematic.js` | 188 | `features/bridge-cinematic` | `create` → `startCine`, `endCine`, `cineHTML` | `book.js` |
| `features/marker.js` | 81 | `features/marker` | `podiCue`, `podiMood`, `create` → `marker`, `walk` | `book.js` |
| `features/audio-settings.js` | 155 | `features/audio-settings` | `create` → `updateScape`, `soundState`, `soundBtn`, `audioHTML` | `book.js` |
| `ui/hud.js` | 117 | `ui/hud` | `TABS`, `uic`, `create` → header, dock, meters | `book.js` |
| `ui/progress-cards.js` | 98 | `ui/progress-cards` | `regionMedal`, `create` → bridge card, region medals, journey card | `book.js` |
| `ui/world-select.js` | 61 | `ui/world-select` | `worldArt`, `create` → the world selection screen | `book.js` |

### Engines and art libraries (`engines/`, classic scripts with one global each)

| File | Lines | Publishes | What it does |
|---|--:|---|---|
| `engines/dragon.js` | 207 | `window.DRAGON` | Podi as a growing dragon: the art of each stage, riding. |
| `engines/life.js` | 251 | `window.PODLIFE` | The living world's activity resolver: pure and deterministic (no DOM, timers or randomness); what each villager does at a given time, season and weather. |
| `engines/life-plus.js` | 189 | `window.PODLIFE` (extends) | Phase 4.1 additions to the resolver (`engines/life.js` stays unchanged). |
| `engines/audio.js` | 626 | `window.PODAUDIO` | The audio engine (`AUDIO_ENGINE.md`). |
| `engines/plus-art.js` | 339 | `window.PODPLUS` | Phase 4.1 art library. |
| `engines/game-ui.js` | 248 | `window.PODGUI` | The illustrated game-interface asset library (icons, frames). |

### Roleplay (`ROLEPLAY_ENGINE.md`)

| File | Lines | Module / global | What it does |
|---|--:|---|---|
| `roleplay/rp-kernel.js` | 92 | `roleplay/kernel` | The shared `RP` object, helpers, matrices, easing, the scene clock and tweens. |
| `roleplay/rp-rig.js` | 180 | `roleplay/rig` | The character rig and movable props. |
| `roleplay/rp-scene.js` | 72 | `roleplay/scene` | The mounted scene and its camera. |
| `roleplay/rp-director.js` | 191 | `roleplay/director` | The director's action vocabulary. |
| `roleplay/rp-store.js` | 35 | `roleplay/store` | Roleplay progress in the browser. |
| `roleplay/rp-ui-text.js` | 49 | `roleplay/ui-text` | Interface text (HU/RO) and icons. |
| `roleplay/rp-ui.js` | 336 | `roleplay/ui` | Hub, scene chrome, bubbles, answers, completion, exit question. |
| `roleplay/rp-engine.js` | 289 | `window.PODRP` | Scene sound links, the registry, the controller, the host integration. |
| `roleplay/rp-art.js` | 538 | `PODRP.art` | Placeholder art drawn in code: the restaurant, Podi's and the learner's rigs, props. |
| `roleplay/scenario-mama-manu.js` | 874 | `PODRP.define(…)` | The reference conversation (6 steps, 18 answers). |

### The orchestrator

| File | Lines | What it does |
|---|--:|---|
| `book.js` | 1408 | Creates the world state `W`, connects the shared core (concept hooks: render the map, overlays, actions), creates every feature module and wires them together, and still holds the parts that form one cycle of mutual dependencies: the map art and weather scene (`mapArt`), trees, the living world's reactions, the camera, `render` and `actions` (see `history/REFACTOR_REPORT.md`, debt). |

## Not loaded by the page

Paths from the repository root.

| Path | What it is |
|---|---|
| `prototype/contracts/*.d.ts` | Types of the browser APIs and stored data (`BACKEND_INTEGRATION.md`). |
| `tests/prototype/unit/*.unit.mjs` | Unit tests (Node, no browser). `load.mjs` loads the classic scripts into a VM. |
| `tests/prototype/regression/*.plan.cjs` | Browser suites: map flow, motion, roleplay, roleplay audio. |
| `tests/prototype/equivalence/` | The A/B check against the reference copy (markup, geometry, pixels). |
| `tests/prototype/run-all.mjs` | Runs everything and prints a summary table (`pnpm.cmd run test:prototype`). |
| `tools/prototype/serve.mjs` | A minimal local static server (127.0.0.1 only, read-only) for reviewing the prototype or an export over HTTP (`pnpm.cmd run dev:prototype`). |
| `tools/prototype/export-standalone.mjs`, `tools/prototype/export-allowlist.mjs` | The standalone export and its allowlist (`pnpm.cmd run export:prototype`). |
| `tools/prototype/audit-inventory.mjs` | The size inventory used by the audit. |
| `tools/prototype/measure-load.mjs` | Load measurement in headless Chromium, optionally against the reference copy (`PERFORMANCE.md`). |
| `docs/prototype/ART_BIBLE.md` | The art direction notes. |

The scripts that made every Phase 7 move (`tools/phase7/` until Phase 7.1) only run against the pre-Phase 7 layout.
They left the working tree in Phase 7.1 and are kept in Git history (commit `d4efbc8`) and in the project archive.

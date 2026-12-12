# Editing guide: common changes, step by step

This guide is for developers who need to change the Opus prototype by hand: text, map positions, treasures, growth,
colours, illustrations, Podi's art, sounds, conversations, lessons, or a new module. Each recipe names the file to
open, what to change, what must stay true, and which check proves it. Read `START_HERE.md` first if you have not run
the prototype yet.

Runtime paths are relative to `prototype/`. Paths that start with `tests/`, `tools/` or `docs/` are relative to the
repository root, and every command below runs from the repository root (on macOS, `pnpm` instead of `pnpm.cmd`).

## Before you change anything

- **Run the unit tests once** so you know they pass before your change:
  `pnpm.cmd run test:prototype:unit` (about a second, no browser).
- **Treat `shared/` as frozen.** `core.js`, `core.css`, `talk.js`, `podi.js`, `avatar.js` and `weather.js` are the
  former Design Lab core, moved unchanged in Phase 7.1. Override shared styles in `styles/opus.css` instead.
  Shared changes need an approved decision first.
- **Never edit `/reference` or the reference copy** used by the equivalence check.
- **No build step, no framework, no network.** The page must keep working from a double-click (`file://`). Do not add
  `import`, `fetch`, CDN links, npm packages or analytics.
- **Never rename a storage key** (see [Storage keys](#storage-keys)).

## Which check proves what

| You changed | Run | It tells you |
|---|---|---|
| Data or copy (`config/`, `i18n/`, scenario) | `pnpm.cmd run test:prototype:unit` | the content rules still hold (geometry, parity, keys) |
| Behaviour | `node tests/prototype/run-all.mjs --only map-flow` (or `motion`, `roleplay`, `roleplay-audio`) | features still work |
| Code structure only (a refactor) | the equivalence check (`TESTING.md`) | nothing visible changed, to the pixel |

The equivalence check compares the app with a frozen reference copy. **An intended visual change will fail it:
that is expected.** Do not edit the comparison to make it pass. Get the change reviewed and approved, then make a
new reference copy from the approved commit (`TESTING.md`, "Making a reference copy") for later refactors.

Most screens can be opened in a known state with URL parameters, which makes before/after screenshots easy:

| Parameter | Values | Effect |
|---|---|---|
| `world` | `ro0` | open the map directly, skipping world selection |
| `done` | `0`–`9` | number of lessons completed |
| `stage` | `start`, `today`, `bridge`, `town`, `end` | jump to a story moment |
| `time` | `dawn`, `day`, `dusk`, `night` | time of day (default: follows the simulated clock) |
| `wx` | `sunny`, `cloudy`, `rain`, `snow`, `wind`, `fog`, `storm` | weather |
| `season` | `spring`, `summer`, `autumn`, `winter` | season |
| `festive` | `on`, `off` | festive decorations |
| `lang` | `ro` (default `hu`) | interface language |
| `calm` | present | calm mode (less motion) |
| `rp` | `mama-manu` | open the roleplay on load (`rpquick` adds fast mode) |
| `rpbrand` | `off`/`neutral`, `on`/`concept` | roleplay branding, overriding the saved choice |

Example: `index.html?world=ro0&done=4&time=dusk&wx=rain&lang=ro`.

---

## Change interface text

**File:** `i18n/strings.js`. It has two tables, `hu` and `ro`, with the same keys. Code shows a string with
`P.t('key')`, so search for the key to see where it appears.

1. Find the key. Searching the visible Hungarian or Romanian text in `i18n/strings.js` is usually quickest.
2. Change the text in **both** languages.
3. Keep placeholders: `{0}`, `{1}` are filled in by code (`'Szia, {0}!'`). Both languages must use the same ones.
4. Use the correct letters: Romanian `ș ț` with a comma below (U+0219, U+021B), not the cedilla look-alikes `ş ţ`.
   Hungarian `ő ű` with the double acute. The Baloo 2 font in `assets/fonts/` covers all of them.
5. Run the unit tests. `config.unit.mjs` checks key parity, placeholders and the Romanian letters.

A missing key in Romanian silently falls back to Hungarian, and a missing key in both shows the key itself. The
parity test catches both.

**Not here:** lesson titles and lesson words (`LESSONS` in `shared/core.js`, frozen: see "Add a lesson"), the shared
interface copy (also in `shared/core.js`), and the roleplay texts (the scenario file and `roleplay/rp-ui-text.js`,
see `ROLEPLAY_ENGINE.md`).

## Move a checkpoint or a landmark

**File:** `config/world-map.js`. Coordinates are map units: the map is 400 × 1400 (`MW`, `MH`), x grows to the
east, y to the south. The village is at the bottom (high y), the camp at the top.

- **Checkpoints** are `N`, in lesson order: `l1`–`l6`, the level test `p1` (at the river), `l7`, `l8`.
- **The road** is `ROUTE`. It reuses the checkpoint points (`...N.slice(0, 7)`, `N[7]`, `N[8]`), so moving a
  checkpoint moves the road with it. `RIDX[i]` says where checkpoint `i` sits on the road; if you add or remove road
  points, update `RIDX` too.
- **Regions** (`REGIONS`) are horizontal bands `y0 ≤ y < y1`. A checkpoint must stay inside its region's band.
- **Landmarks** (`WELL`, `BAKERY`, `MILL` …) are `[x, y]` ground points. Treasures point at these arrays, so change
  the numbers inside the array and keep the array itself.

The art, the hit area and the nameplate move together. Nameplates are placed automatically at runtime
(`features/nameplates.js`). `PLATE_AT` there is only a first guess: `['r'|'l'|'b', dx, dy]` per lesson.

**Check:** unit tests (on the road, inside the region, inside the map), then look at the map at 360 px and 390 px wide
with `?world=ro0&done=9` and `done=0`.

## Add a lesson

Lessons are data of the shared core: `LESSONS` in `shared/core.js` holds each lesson's id, number, titles in both
languages, length and words. The core is frozen, so **a new lesson, or new words in an existing one, needs the owner's
approval first.** The map is built around exactly nine checkpoints (eight lessons and the level test `p1`), so a new
lesson is one change across these files:

1. `shared/core.js`: the new entry in `LESSONS`, in map order (only with approval).
2. `config/world-map.js`: its point in `N` at the same index, the road (`ROUTE`, and `RIDX` for every checkpoint after
   it), and the region that owns it (`REGIONS[].nodes`).
3. `config/evolution.js`: `DSTAGE_AT` has one entry per number of completed lessons, from none to all; `FIRST_AT`
   must agree with it.
4. `features/nameplates.js`: a first guess for the new id in `PLATE_AT`.
5. The unit tests that fix today's numbers on purpose: `config.unit.mjs` (nine checkpoints, ten growth entries, the
   river holds only the level test), `nameplates.unit.mjs` (the list of ids) and `companion-growth.unit.mjs`. Change
   them deliberately and say so in the commit.
6. Search for `LESSONS`, `LESSON_COUNT` and `N.length` to find the code that counts lessons (`book.js`,
   `features/companion-growth.js`, `ui/world-select.js`).

**Check:** the unit tests, `--only map-flow`, and the map with `done=0` up to the new maximum. The equivalence
scenarios that open the map with `done=<n>` will differ: that is a visible change, so it needs review and then a new
reference copy.

## Add or change a treasure

**File:** `config/treasures.js`. The header lists every field. Each entry in `SPOTS` is one chest:

```js
{ id: 'bakery', at: BAKERY, btn: [362, 1226], kind: 'words',
  title: { hu: 'A pékségben', ro: 'La brutărie' }, words: [['brutărie', 'pékség'], …] }
```

Rules the unit tests enforce: unique `id`; `kind` is `words`, `culture`, `dialog` or `cosmetic`; `at` is one of the
landmark arrays imported from `config/world-map.js` (the same object, not a copy); the chest is on the map and in a
region that can be opened; title and body exist in both languages; exactly one chest is `wet`, and it is in the river.

Only one unfound chest per open region is shown at a time (`features/treasure.js`). A new chest in a region therefore
appears after the earlier chests of that region are found. The `treasure.unit.mjs` tests assume eight chests: if you
add one, update those expectations on purpose and say so in the commit.

## Change when Podi grows

**File:** `config/evolution.js`.

- `DSTAGE_AT[lessonsDone]` gives the growth stage for 0–9 completed lessons. It must never go down.
- `FIRST_AT[stage]` gives the lesson count where a stage first appears. It must agree with `DSTAGE_AT`.
- `MOVE[stage]` is the marker pose (CSS class `mv-<name>`), one per stage.

Growth is decorative: it never changes XP, rewards or unlocks. **Check:** unit tests, then
`?world=ro0&done=<n>` for each value you changed.

## Change Podi's art

**File:** `engines/dragon.js` (`window.DRAGON`). Podi has six growth stages with one drawing each, `STAGES[0]` to
`STAGES[5]`: egg, cracked egg with a head, egg with head and legs, hatchling, young dragon, winged dragon. All six share
one 120 × 120 box with the ground at y ≈ 110. The same file draws Podi from behind (`render({ view: 'back' })`), the
flying pose with the learner riding (`ride()`) and the split shell of the hatch moment (`halves()`). Its colours are
the `K` table at the top of the file. The art is a placeholder: Podi's final art needs approval (D-018).

- Keep the part classes (`d-*`, `p-all`, `p-head`). `styles/dragon.css` animates them, and the calm and
  reduced-motion rules stop those animations.
- Keep the box and the ground line, or the marker, the evolution sheet and the riding pose will sit wrong.
- When a stage appears is not decided here: see "Change when Podi grows" (`config/evolution.js`). The growth moment
  and the travel are in `features/companion-growth.js`; the marker that carries Podi is `features/marker.js`.
- `shared/podi.js`, the older mascot rig, is frozen. `engines/dragon.js` only reroutes `PODI.render` for the
  `dragon` variant.
- Podi in the conversations is drawn separately, in `roleplay/rp-art.js`.

**Check:** `?world=ro0&done=<n>` for every stage (`config/evolution.js` gives the lesson counts), with and without
`calm`, the bridge cinematic, and the unit tests. The equivalence check fails on purpose: get screenshots reviewed.

## Change an illustration

Everything on the map is drawn in code as SVG; apart from the logo and the plush sprites there are no image files.
Find the file by what you see:

| You see | File |
|---|---|
| houses, villagers, animals, snow and ground details | `art/scene-kit.js` |
| a named landmark (the well, the mill …) or the top-down bridge | `art/landmarks.js` |
| where villagers are and how they pose | `art/inhabitants.js`; what they do at a given time, season and weather comes from `engines/life.js` and `engines/life-plus.js` |
| fireflies, butterflies, rain, snow, roof drips | `art/atmosphere.js` |
| the Phase 4.1 buildings, props, animals and plants | `engines/plus-art.js` (`window.PODPLUS`) |
| the ground, water, trees and the weather scene | `mapArt` and the tree helpers in `book.js` |
| a checkpoint, a treasure chest, a nameplate | `features/checkpoints.js`, `features/treasure.js`, `features/nameplates.js` |
| interface icons and frames | `engines/game-ui.js` (`window.PODGUI`) and `ui/icons.js` |
| the restaurant and its characters | `roleplay/rp-art.js` |

1. Keep the art rules (`ART_BIBLE.md`): flat two-tone shapes, a lit tone and a shade tone from
   `config/art-palette.js`, one light from the top-left, no outlines, gradients or filters.
2. Change the drawing, not the structure around it: keep the function, its parameters and the class names, because
   the CSS animations and the calm and reduced-motion rules hook onto them.
3. Look at it at 360 px and 390 px and on desktop, by day and by night (`time=night`), in winter
   (`season=winter`), in rain (`wx=rain`) and with `calm`.

**Check:** the unit tests and `--only map-flow`. The equivalence check fails on purpose, because the change is
visible: get screenshots reviewed, then make a new reference copy. All art is a placeholder until final art is
approved (`DECISIONS.md`).

## Change colours

- **Map illustration colours:** `config/art-palette.js`. `K` is the two-tone drawing palette (lit tone, and an `S`
  shade tone). `RP` holds the ground and roof colours per region. Do not change the four official POD colours
  (`K.teal`, `K.yel`, `K.ink`, `K.cream`); the unit tests check them.
- **Interface colours:** CSS custom properties. Change them in the prototype's own stylesheets (`styles/book.css`,
  `styles/plus.css`, `styles/dragon.css`, `styles/opus.css`, `styles/game-ui.css`, `roleplay/rp.css`), never in
  `shared/core.css`. They load in that order after the shared styles, so a later file wins.
- Keep text contrast at WCAG AA or better, and never carry a state by colour alone.

## Change or add a sound

All sound is in `engines/audio.js` (`PODAUDIO`). Effects, ambience and music are synthesised in code, so the prototype ships
no sound files. Voice lines are meant to be human recordings from the same origin; none exist yet. Follow
`AUDIO_ENGINE.md`, which lists the effect ids, the lifecycle (ambience fades, ducking under a voice line) and the
checks. Sound must stay off until the learner turns it on, and the mute and volume settings must keep working.

## Add or change a conversation (roleplay)

Follow `ROLEPLAY_ENGINE.md`. A conversation is one scenario file (template: `roleplay/scenario-mama-manu.js`): a
scene, then steps, each with answer options and their reactions. Answers are evaluated by option id
(`step.accept`), never by the displayed text. The director API (`D.say`, `D.walk`, `D.grab` …) moves the characters.
The scenario shape is typed in `contracts/roleplay.d.ts`, and `tests/prototype/unit/contracts.unit.mjs` checks every
scenario against it.

## Storage keys

`config/storage.js` lists every key the prototype stores in the browser and the format of each value. Learning
progress is **not** stored: every reload starts from the URL. A key is a published format. Renaming one silently
resets that setting for every learner, so a new format needs a new key and a migration that reads the old one. The
unit tests fail if a key changes. `BACKEND_INTEGRATION.md` explains what may later move to a server.

## Add a JavaScript module

Modules are classic scripts that register themselves on `PODBOOK`. There is no `import`, so the order of the
`<script>` tags is the dependency order.

1. **Create the file**, for example `features/my-feature.js`, with a header comment (what it does, what `create`
   takes and returns) and this shape:

   ```js
   (function () {
     'use strict';
     const { MW, MH } = PODBOOK.require('config/world-map');   // modules it needs, loaded earlier

     function create({ core, W }) {
       const P = core();          // only call core() inside functions that run after the first render
       …
       return { myThing };
     }
     PODBOOK.define('features/my-feature', { create });
   })();
   ```

   Pure data and pure functions are exported directly. Code that needs the running app gets it through `create()`.
   Pass the shared core as a getter (`core: () => P`), because `P` does not exist yet when `book.js` loads.
2. **Add a `<script>` tag to `index.html`** after every module it requires and before `book.js`.
3. **Add the file to `tools/prototype/export-allowlist.mjs`**, or the standalone export will not include it.
4. **Add it to `ALL_MODULES` in `tests/prototype/unit/load.mjs`**, in `index.html` order.
5. **Add its name to the list in `tests/prototype/unit/namespace.unit.mjs`**. That test fails if a module is missing
   or loads in the wrong order.
6. **Write `tests/prototype/unit/my-feature.unit.mjs`** (not `.test.` or `.spec.`), using `loadModules()` from
   `tests/prototype/unit/load.mjs`.

Then use it in `book.js`: `const { myThing } = PODBOOK.require('features/my-feature').create({ core: () => P, W });`.
Anything you pass to `create()` must already exist on that line of `book.js`: a `const` defined further down throws
an error on load.

Keep a module to about 100–300 lines. If it grows past that, split it the same way.

## Edit `book.js`

`book.js` is the composition root: it holds the world state `W`, registers the map with the shared core, and wires
the modules together. Most behaviour now lives in the modules it requires (`CODEBASE_MAP.md` lists them). Before you
add code to `book.js`, check whether it belongs in an existing module. `CODEBASE_MAP.md` lists what each module
exports and who uses it.

## When you are done

1. `pnpm.cmd run test:prototype:unit`
2. The regression suite for the area you touched, or `pnpm.cmd run test:prototype` for everything.
3. Look at the result at 360 px and 390 px wide, then on desktop, in Hungarian and Romanian, with calm mode on.
4. For a refactor: the equivalence check must report no differences. For an intended visual change: screenshots for
   review instead.
5. Update the affected guide in `docs/prototype/` and, if the change is a decision, record it for approval.

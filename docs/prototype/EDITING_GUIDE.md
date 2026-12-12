# Editing guide: common changes, step by step

This guide is for developers who need to change the Opus prototype by hand: text, map positions, treasures, growth,
colours, sounds, conversations, or a new module. Each recipe names the file to open, what to change, what must stay
true, and which check proves it. Read `START_HERE.md` first if you have not run the prototype yet.

Paths are relative to `design/mockups/concept-a-book-dragon-opus/` unless they start with `../shared/`.

## Before you change anything

- **Run the unit tests once** so you know they pass before your change:
  `node --test "tests/unit/*.unit.mjs"` (about a second, no browser).
- **Never edit `../shared/`.** `core.js`, `core.css`, `talk.js`, `podi.js`, `avatar.js` and `weather.js` are shared
  with the other Design Lab variants. A change there changes them too. Override shared styles in `opus.css` instead.
  Shared changes need an approved decision first.
- **Never edit `/reference` or the reference copy** used by the equivalence check.
- **No build step, no framework, no network.** The page must keep working from a double-click (`file://`). Do not add
  `import`, `fetch`, CDN links, npm packages or analytics.
- **Never rename a storage key** (see [Storage keys](#storage-keys)).

## Which check proves what

| You changed | Run | It tells you |
|---|---|---|
| Data or copy (`config/`, `i18n/`, scenario) | `node --test "tests/unit/*.unit.mjs"` | the content rules still hold (geometry, parity, keys) |
| Behaviour | `node tests/run-all.mjs --only map-flow` (or `motion`, `roleplay`, `roleplay-audio`) | features still work |
| Code structure only (a refactor) | the equivalence check (`docs/TESTING.md`) | nothing visible changed, to the pixel |

The equivalence check compares the app with a frozen reference copy. **An intended visual change will fail it:
that is expected.** Do not edit the comparison to make it pass. Get the change reviewed and approved, then make a
new reference copy from the approved commit (`docs/TESTING.md`, "Making a reference copy") for later refactors.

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
   Hungarian `ő ű` with the double acute. The Baloo 2 font in `fonts/` covers all of them.
5. Run the unit tests. `config.unit.mjs` checks key parity, placeholders and the Romanian letters.

A missing key in Romanian silently falls back to Hungarian, and a missing key in both shows the key itself. The
parity test catches both.

**Not here:** lesson titles and lesson words (`LESSONS` in `../shared/core.js`, shared and frozen), the shared
interface copy (also in `../shared/core.js`), and the roleplay texts (the scenario file and `roleplay/rp-ui-text.js`,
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

## Change colours

- **Map illustration colours:** `config/art-palette.js`. `K` is the two-tone drawing palette (lit tone, and an `S`
  shade tone). `RP` holds the ground and roof colours per region. Do not change the four official POD colours
  (`K.teal`, `K.yel`, `K.ink`, `K.cream`); the unit tests check them.
- **Interface colours:** CSS custom properties. Change them in the prototype's own stylesheets (`book.css`,
  `plus.css`, `dragon.css`, `opus.css`, `game-ui.css`, `roleplay/rp.css`), never in `../shared/core.css`. They load
  in that order after the shared styles, so a later file wins.
- Keep text contrast at WCAG AA or better, and never carry a state by colour alone.

## Change or add a sound

All sound is in `audio.js` (`PODAUDIO`). Effects, ambience and music are synthesised in code, so the prototype ships
no sound files. Voice lines are meant to be human recordings from the same origin; none exist yet. Follow
`AUDIO_ENGINE.md`, which lists the effect ids, the lifecycle (ambience fades, ducking under a voice line) and the
checks. Sound must stay off until the learner turns it on, and the mute and volume settings must keep working.

## Add or change a conversation (roleplay)

Follow `ROLEPLAY_ENGINE.md`. A conversation is one scenario file (template: `roleplay/scenario-mama-manu.js`): a
scene, then steps, each with answer options and their reactions. Answers are evaluated by option id
(`step.accept`), never by the displayed text. The director API (`D.say`, `D.walk`, `D.grab` …) moves the characters.
The scenario shape is typed in `contracts/roleplay.d.ts`, and `tests/unit/contracts.unit.mjs` checks every scenario
against it.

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
3. **Add the file to `tools/export-allowlist.mjs`**, or the standalone export will not include it.
4. **Add it to `ALL_MODULES` in `tests/unit/load.mjs`**, in `index.html` order.
5. **Add its name to the list in `tests/unit/namespace.unit.mjs`**. That test fails if a module is missing or loads
   in the wrong order.
6. **Write `tests/unit/my-feature.unit.mjs`** (not `.test.` or `.spec.`), using `loadModules()` from
   `tests/unit/load.mjs`.

Then use it in `book.js`: `const { myThing } = PODBOOK.require('features/my-feature').create({ core: () => P, W });`.
Anything you pass to `create()` must already exist on that line of `book.js`: a `const` defined further down throws
an error on load.

Keep a module to about 100–300 lines. If it grows past that, split it the same way.

## Edit `book.js`

`book.js` is the composition root: it holds the world state `W`, registers the map with the shared core, and wires
the modules together. Most behaviour now lives in the modules it requires (`CODEBASE_MAP.md` lists them). Before you
add code to `book.js`, check whether it belongs in an existing module. `docs/CODEBASE_MAP.md` lists what each module
exports and who uses it.

## When you are done

1. `node --test "tests/unit/*.unit.mjs"`
2. The regression suite for the area you touched, or `node tests/run-all.mjs` for everything.
3. Look at the result at 360 px and 390 px wide, then on desktop, in Hungarian and Romanian, with calm mode on.
4. For a refactor: the equivalence check must report no differences. For an intended visual change: screenshots for
   review instead.
5. Update the affected doc in `docs/` and, if the change is a decision, record it for approval.

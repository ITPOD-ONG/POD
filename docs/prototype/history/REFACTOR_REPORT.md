# Phase 7 report: modular architecture of the Opus prototype

> **Historical record of Phase 7.** Moved here from the prototype's `docs/` folder in Phase 7.1 and otherwise
> unchanged. Paths in it are those of the Design Lab layout at the time: the prototype was
> `design/mockups/concept-a-book-dragon-opus/` (now `prototype/`), with its engines and stylesheets at its top level
> (now `prototype/engines/` and `prototype/styles/`), its font in `fonts/` (now `prototype/assets/fonts/`) and its
> `docs/`, `tests/` and `tools/` inside it (now `docs/prototype/`, `tests/prototype/`, `tools/prototype/`); the shared
> runtime was `design/mockups/shared/` (now `prototype/shared/`) and the brand files `design/assets/brand/` (now
> `prototype/assets/brand/`). The Phase 7 scripts in `tools/phase7/` are kept in Git history (`d4efbc8`) and in the
> project archive. The full old → new path map is in `docs/PROJECT_CONSOLIDATION_REPORT.md`.

For the project owner, who decides whether to accept this work, and for the developers who continue it. The goal of
Phase 7 was to split the Opus prototype into documented modules that several developers can work on, with **no
visible, audible or functional change**. This report states what was done and what was measured, and what was not
done. Statements are facts that were checked, unless marked **(assumption)** or listed under open items.

Status: **ready for review, not merged**. Everything is on a local branch. Nothing was pushed, merged or deployed.

## 1. Backups

| What | Where |
|---|---|
| Full copy of the original checkout, including `.git` and the uncommitted work, with SHA-256 of all 1,175 files | `D:\Development\POD-backups\20261211-171418-pre-phase7-modular\repo\`, `SHA256SUMS.txt` |
| Git bundle of every ref (`main` at `29169bd`), verified | same folder, `pod-all-refs.bundle` |
| Patch of the uncommitted edits to `DECISIONS.md` and `PROGRESS.md` | same folder, `tracked-changes.patch` |
| Read-only reference copy of the prototype before Phase 7, with a hash manifest | same folder, `reference-app\` |
| Restore instructions | same folder, `RESTORE.md` |
| Test logs of every batch | `D:\Development\POD-backups\20261212-phase7-evidence\logs\` |

## 2. Branch and commits

- Worktree `D:\Development\POD-phase7-refactor`, branch `refactor/phase-7-modular-architecture`, started from `main`
  at `29169bd`. The baseline commit `f4a0ddb` (tag `phase-7-baseline`) snapshots the prototype, `design/mockups/shared/`,
  the brand assets and the working copies of `DECISIONS.md` and `PROGRESS.md`.
- The original checkout `D:\Development\POD` was not modified: `main` and every working file, including its own
  uncommitted work, are unchanged. Its `.git` folder, which a worktree shares, now also stores the branch, its commits
  and the tag (section 9, integrity).
- Commits, oldest first:

| Commit | What |
|---|---|
| `f4a0ddb` | Baseline snapshot |
| `9be11cb` | Export tool, test harness, regression suites, A/B equivalence check |
| `cb52208` | Architecture audit, inventory tool, refactor checklist |
| `a69a5e2` | Batch B: HU/RO copy → `i18n/strings.js` |
| `c0de5db` | Batch B: world map, treasures, palette, growth and storage config → `config/` |
| `928b25d`, `012dbb0` | Batch C: treasure feature, checkpoint art |
| `95417f8` | Test: freeze the bridge hook in one scenario (pixel noise) |
| `4da4a61`, `cfe16a8`, `40a5cec` | Batch C: nameplates, header and dock, progress cards |
| `8b23ccf` | Test: re-capture roleplay scenes that caught a blink |
| `31bab88` | Checklist: Batch C done |
| `10a1c60`, `688fc21` | Batch D: icons, drawing kit, landmarks; inhabitants, animated layers, world selection, avatar studio |
| `b513a76` | Checklist: Batch D done |
| `be38b46` | Batch E: Podi's growth and travel, bridge cinematic, the marker |
| `b5918b9` | Batch E: roleplay engine split into layers |
| `fbd78fc` | Batch F: typed contracts |
| `696c808` | Batch F: sound and animation settings; audio and backend guides |
| `c538ec9` | Fix: contract tests independent of line endings |
| `f394aef` | Batch G: developer guides, `AGENTS.md`, `CLAUDE.md`, `DECISIONS.md` (D-034), `PROGRESS.md` |
| `9a370f0` | Batch G: performance guide, report draft (the standalone export was made from this commit) |
| last commit | Batch G: export, HTTP verification and integrity results; launch, review and rollback instructions |

## 3. Findings of the audit

`docs/PHASE7_AUDIT.md` has the full audit. The main findings were:

- **`book.js` was the main risk:** one 3,236-line function scope, 39% of all JavaScript, about twenty concerns (copy,
  config, state, art, rendering, animation, interaction, audio glue, companion), all reading and writing one shared
  state object.
- **`roleplay/rp-engine.js` (1,056 lines)** was large but already layered (clock, rig, props, director, controller,
  UI, store), so it could be split along those seams.
- **No unit tests**, and no automated way to prove that a refactor changed nothing visible.
- **The shared runtime** (`design/mockups/shared/`) is used by other variants, so it had to stay frozen.
- **Learning progress is not stored** (each load starts from URL presets), and only five settings are kept in the
  browser. Phase 7 kept both on purpose.

## 4. The architecture now

`docs/ARCHITECTURE.md` explains it. In short:

- Still plain HTML, CSS and classic scripts, with no build and no framework. It opens from `file://`.
- 30 modules register on one namespace, `window.PODBOOK` (`define`, `require`). `require` fails loudly when a
  script is missing or in the wrong order, and a unit test checks the order against `index.html`.
- Pure modules (data, rules, art) export values. Feature modules export `create(deps)` and receive what they need
  from `book.js`, which is now the composition root.
- The roleplay engine is seven layers behind the unchanged `window.PODRP`.
- `contracts/*.d.ts` type the public objects and stored values. The page never loads them.

## 5. Sizes before and after

Measured on the reference copy (before) and on the branch (after).

| Measure | Before | After |
|---|--:|--:|
| `book.js` | 3,236 lines | 1,408 lines |
| `roleplay/rp-engine.js` | 1,056 lines | 289 lines |
| Prototype JavaScript files loaded by the page | 10 | 41 |
| Their total lines | 7,564 | 8,597 |
| Their total size | 691 KB | 748 KB |
| Median file length | 538 lines | 155 lines |
| Files over 300 lines | 6 | 6 (`book.js` 1,408, `scenario-mama-manu.js` 874, `audio.js` 626, `rp-art.js` 538, `plus-art.js` 339, `rp-ui.js` 336) |
| CSS | 6 files, 2,485 lines | unchanged |
| Files in a standalone export | 97 (2,513 KB) | 128 (2,572 KB) |
| Unit tests | 0 | 190 |

The extra 1,033 lines and 57 KB are module headers and documentation comments; no logic was added. The export grew by
31 files, one per new module. 69 of its files are the plush art images, in both versions.

## 6. The modules

| Area | Modules |
|---|---|
| Namespace | `app/namespace.js` |
| Copy | `i18n/strings.js` |
| Configuration | `config/world-map.js`, `config/treasures.js`, `config/art-palette.js`, `config/evolution.js`, `config/storage.js` |
| Interface | `ui/icons.js`, `ui/hud.js`, `ui/progress-cards.js`, `ui/world-select.js` |
| Art | `art/draw-kit.js`, `art/scene-kit.js`, `art/landmarks.js`, `art/inhabitants.js`, `art/atmosphere.js` |
| Features | `features/treasure.js`, `features/checkpoints.js`, `features/nameplates.js`, `features/avatar-studio.js`, `features/companion-growth.js`, `features/bridge-cinematic.js`, `features/marker.js`, `features/audio-settings.js` |
| Roleplay | `roleplay/rp-kernel.js`, `rp-rig.js`, `rp-scene.js`, `rp-director.js`, `rp-store.js`, `rp-ui-text.js`, `rp-ui.js`, then `rp-engine.js` (`window.PODRP`) |

Every move was made by a script in `tools/phase7/`. The scripts copy code verbatim and stop on any dependency they
were not told about. `docs/CODEBASE_MAP.md` lists every file with its size, exports and users.

## 7. Technical debt and limitations

Left as they are, on purpose:

- **One cycle in `book.js` (1,408 lines).** The map art and weather scene (`mapArt`, about 500 lines depending on 79
  names), trees, the living world's reactions (`REACT`, `simulate`), the camera, `render`, `actions` and the cards
  that read Podi's growth depend on each other. Splitting them needs a shared world-state object. That is a rewrite,
  not a move, and needs its own approval and tests.
- **`audio.js` (626 lines)** is one closure. A later split could start with the effect table and the soundscape
  resolver (`docs/AUDIO_ENGINE.md`).
- **Large content and art files:** `scenario-mama-manu.js` (874 lines, conversation content), `rp-art.js` (538,
  placeholder art), `plus-art.js` (339, art library) and `rp-ui.js` (336). They are content or one coherent screen,
  not mixed concerns.
- **The shared core is frozen.** It has no lesson-event hooks, so `features/audio-settings.js` reads the lesson state
  around each click to play answer sounds. It also accepts `postMessage` commands (language, calm, reload) without an
  origin check. Neither was changed, because `design/mockups/shared/` is out of scope.
- **The Design Lab's three comparison links** open `design/mockups/concept-a-evolution/`, which is not on this branch
  or in an export (only the original checkout's untracked `design/` folder has it). There they lead to a missing page,
  in the reference copy too. Changing the links or adding that variant is outside Phase 7.

Limits of the verification:

- **Roleplay scenes** are compared after removing per-frame transforms, because their clock runs on
  `requestAnimationFrame`. A seeded, frozen clock would allow exact comparison. Adding one would change the engine.
- **Pixel noise:** a few scenarios sometimes differ by a few anti-aliased pixels on a first capture. The comparison
  captures again only when markup and geometry already match, and every recovered attempt is logged (section 9).
- **The nameplate solver** places one plaque differently after a window resize in some runs, in the reference too.
  Served over HTTP it also varies from load to load: at 1366 px the plaque of lesson 6 lands left or right of its
  checkpoint. The reference compared with itself over HTTP differed in 3 of 5 runs; over `file://` both copies were
  alike in 8 of 8 loads. The likely cause, from the code (not proven), is that the solver measures moving villagers
  and solves again when the font arrives. This was not fixed, because fixing it would change behaviour; the
  equivalence check is exact over `file://`.
- **WebKit** sometimes fails to launch on this Windows machine. Headless WebKit is not Safari, and nothing was tested
  on a real phone.
- **No Lighthouse run and no real-device measurement** (`docs/PERFORMANCE.md`).
- **Line endings:** the repository has no `.gitattributes`. The tests pass with LF and CRLF files. A repository-wide
  `* text=auto eol=lf` rule is recommended (owner decision).

## 8. Preserved functionality

| Feature | Proven by |
|---|---|
| World selection, the other tabs | `map-flow` (`worlds`); equivalence `worlds-390` and the Practice, Opportunities and Profile tabs |
| Map art and geometry, checkpoints, nameplates | equivalence: 24 map scenarios from 360 to 1440 px (markup, element boxes and pixels) and 3 checkpoint sheets; `map-flow` layout runs at 360, 390, 412 px and desktop |
| Badges, region medals, bridge, unlocking | `map-flow` (`lesson-xp`, `regions`); equivalence map states after 0, 3, 6, 7 and 9 lessons and `map-stage-bridge-390` |
| Chests | `map-flow` (`chests`: 44 px tap areas, one per open region, all 8 found with their sheets); equivalence `chest-sheet-390`, `chest-cosmetic-sheet-390`, `chest-collected-390` |
| XP and lessons | `map-flow` (`lesson-xp`, `replay-xp`); equivalence: a question, a wrong answer, the lesson end, back on the map |
| Podi's evolution and travel | `map-flow` (`evolution`); equivalence `evolution-preview-390`, `dragon-stage5-390` and the map states; unit tests (growth 14, marker 6) |
| Bridge cinematic | unit tests (11: structure, reduced-motion final frame, timeline, its sound group, skip and finish); the final frame side by side in the evidence (section 10). No browser suite plays it from start to end. |
| NPC schedules, weather, seasons, day and night | equivalence: night snow, dusk rain, dawn fog, storm, wind, cloudy, four seasons; `map-flow` weather runs |
| HU/RO, Baloo 2 | `map-flow` (`language`: both languages, glyph coverage); unit tests (key and placeholder parity, Romanian comma-below letters) |
| Reduced motion, Rich, Lite, Calm | `motion` (33 checks, Chromium and WebKit); `map-flow` (`reduced-motion`) |
| Keyboard and focus | `map-flow` (`keyboard`); `roleplay` (`entry`) |
| Sound, music, ambience | `roleplay-audio` (54 checks: levels before and after each switch) |
| Mama Manu roleplay: 6 steps, 18 reactions, evaluation | `roleplay` (32 checks: evaluation keys, wrong answers, completion, replay, persistence, neutral branding, reload); unit scenario contract; equivalence roleplay scenes |
| Restaurant audio isolation | `roleplay-audio` (`flow`, `edge`: map silent inside, no doubled loops, hidden tab) |
| Future voice support | unit tests (the voice channel and its saved volume, the voice-test button); `roleplay-audio` (voices cleared when a scene ends); `contracts/audio.d.ts` (`playVoice`). Ducking under a real recording is not tested: no recordings exist yet. |
| Browser persistence (keys and formats) | unit tests (storage keys, contracts, audio settings, roleplay store); `motion` (settings survive reloads); `roleplay` (`data`) |
| Avatar studio, sound and animation settings | equivalence `studio-390`, `settings-sound-motion-390`, `settings-desktop-1366`; unit tests (studio 5, settings 16) |

## 9. Test results

Every batch was verified the same way before its commit: unit tests, the A/B equivalence check against the reference
copy (49 scenarios), and the four browser suites. **Every committed batch passed all of them, with one exception in
batch C:** one roleplay capture caught a random eye blink; after the test fix (`8b23ccf`) the six roleplay scenarios
were identical in two runs, but the full equivalence check was not repeated for that batch. Batch D step 1 and every
later batch passed it in full. The full logs are in `D:\Development\POD-backups\20261212-phase7-evidence\logs\`.

| Batch | Unit | Equivalence | map-flow | motion | roleplay | roleplay-audio |
|---|--:|--:|--:|--:|--:|--:|
| A (baseline) | – | self-check all identical | 51/51 | 23/23, WebKit skipped | 32/32 | 54/54 |
| B | 26/26 | 49/49 | 51/51 | 23/23, WebKit skipped | 32/32 | 54/54 |
| C | 63/63 | 48/49; after a test fix the 6 roleplay scenarios were identical in two runs | 51/51 | 23/23, WebKit skipped | 32/32 | 54/54 |
| D step 1 | 75/75 | 49/49 | 51/51 | 23/23, WebKit skipped | 32/32 | 54/54 |
| D step 2 | 92/92 | 49/49 | 51/51 | 33/33 | 32/32 | 54/54 |
| E steps 1–2 | 123/123 | 49/49 | 51/51 | 33/33 | 32/32 | 54/54 |
| E step 3 | 158/158 | 49/49 (one pixel retry) | 51/51 | 33/33 | 32/32 | 54/54 |
| Contracts | 164/164 | – | – | – | – | – |
| F | 190/190 | 49/49 | 51/51 | 33/33 | 32/32 | 54/54 |
| Final: the export, served over HTTP | 190/190 | 48/49 (see below) | 51/51 | 33/33 | 32/32 | 54/54 |
| Final: the export folder, over `file://` | – | 49/49 | – | – | – | – |

The two final runs tested the standalone export itself (section 14). Served over HTTP, every browser suite passed;
the unit tests read the branch's source files, which are byte-identical to the export. The equivalence check found
one difference, the side of one nameplate, which varies over HTTP in the reference too (last row below); one other
scenario needed a second capture for 2 pixels of rendering noise. Compared over `file://`, where that placement is
stable, the export folder was identical to the reference in all 49 scenarios, with no second captures. No run had a
page error. The Next.js baseline (lint, type check, Vitest 84/84) was recorded before Phase 7. Phase 7 changed no
file it checks.

Problems found on the way, and what was done:

| Found | Cause | Action |
|---|---|---|
| `map-done9-night-1440` differed by 18–37 pixels (B) | Two infinite animations rasterize in one of two ways; the reference differs from itself the same way | Scenario freezes them; pixel-only differences are captured again (test change, `c0de5db`) |
| `rp-retry-390` differed (C) | The capture caught a random 120 ms eye blink | Compare re-captures when the only difference is a closed eye (`8b23ccf`) |
| `map-done3-day-1366` passed on a second capture (C) | Rasterization noise (10 px) in the bridge card's two infinite animations | The scenario freezes them (`95417f8`): then identical 8 of 8 times, the reference 3 of 3 |
| `window.PODRP` listed `store` before `director` (E step 3, before the commit) | The split moved one assignment | Assignment kept in place; a unit test checks the order. Public shape identical to the reference. |
| `worlds-390` passed on a second capture (E step 3) | Rasterization noise under load (19 px) | Re-measured without retries: identical 8 of 8, reference 4 of 4 |
| 5 contract tests failed on a CRLF copy (G) | The test split files on `\n` only | Fixed (`c538ec9`); 190/190 with LF and CRLF |
| WebKit did not launch (A–D step 1) | Local Playwright WebKit build (exit `0xC0E90002`) | Reported as skipped, never as passed; it launched from D step 2 on |
| `map-done3-day-1366` differed in the final run over HTTP (G) | Served over HTTP, the nameplate solver puts lesson 6's plaque left or right of its checkpoint from load to load, in the reference too: compared with itself over HTTP the reference differed in 3 of 5 runs, and 8 loads of each copy found both sides in both. Over `file://` all 8 loads of each copy were alike. | Recorded as a limitation (section 7, `docs/TESTING.md`). The export folder compared over `file://`: 49/49 identical |

Integrity checks at the end, all passed (`scripts\integrity.mjs` in the evidence folder; its output is
`integrity.txt` there):

- `main` is still at `29169bd`. The original checkout's `git status` shows the same four entries as before Phase 7,
  and all 550 of its working files match the SHA-256 list taken before Phase 7. Of the 625 files inside its `.git`
  in that list, three were changed or replaced: `gk\config` and two commit-graph files, which Git and Git clients
  update on their own.
- No Git remote is configured; nothing was pushed.
- `design/mockups/shared/` is unchanged since `phase-7-baseline`; no file checked by the Next.js lint, type check or
  tests changed; every change since the baseline is inside the Opus folder or the four root documents; nothing under
  `/reference` is tracked.
- No secrets or personal data in the 217 files the branch adds or changes against `main` (e-mail addresses,
  credential assignments, private keys, user-folder paths, the local account name).
- The reference copy still matches its manifest (97 files).
- The export matches its manifest (128 files), holds nothing else besides its start page and the manifest, contains
  no docs, tests, tools, contracts or Git data, and was made from a clean commit (`9a370f0`). Every exported file
  equals its source on the branch, and no exported file changed after that commit.
- Served over HTTP, the export answered 404 for the prototype's docs, tools, tests and contracts, for `.git` and for
  the missing `concept-a-evolution` variant. Ten attempts to read a file next to the export folder, with raw,
  percent-encoded and backslash paths, were all refused (403 or 404; `logs\batch-g-export-http-paths.txt`).

## 10. Visual evidence

The equivalence check compares 49 scenarios pixel by pixel (viewport screenshots, animations frozen). It saves
images only when something differs, and in the committed batches nothing did.

For a human look, nine key screens were captured from the reference and from the export in headless Chromium (390 px
wide unless stated), once over `file://` (`screenshots\`) and once over HTTP (`screenshots-http\`), both in
`D:\Development\POD-backups\20261212-phase7-evidence\`:

1. world selection
2. the map at the start
3. the map after six lessons
4. the map after nine lessons, on a snowy winter night
5. the map after nine lessons, 1440 px
6. the map in Romanian, 360 px
7. the bridge cinematic's final frame
8. the roleplay scene
9. the live-weather switch turned on

In both runs 8 of 9 pairs are pixel-identical. The roleplay scene differs because its characters move on their own
clock; the equivalence check compares its markup after removing that motion. `RESULTS.txt` in each folder lists every
pair, the requests each page made and its page errors (none).

## 11. Performance

`docs/PERFORMANCE.md` has the tables, the method and the raw samples' location. Measured with
`tools/measure-load.mjs` in headless Chromium on the development machine, from `file://`, 7 loads per screen and copy,
alternating the reference and the refactored copy:

- The refactored page does the same work but loads 46 script files instead of 15. No page errors in either copy.
- **Full speed:** first paint 24–68 ms later and DOMContentLoaded 30–57 ms later (first paint +3% to +9% on the map
  and roleplay screens, +24% on the light world-selection screen). At most 16 ms more script time; heap 0.1–0.3 MB
  larger.
- **CPU slowed down four times:** the world selection paints about 200 ms later (712 → 916 ms). On the heavy screens
  the loads vary by 1–2 s from run to run in both copies, and the medians (−5% to +17%) do not separate them.
- **Over HTTP** (the export and the reference served from this machine, 5 loads): first paint 20–56 ms later, and 56–57
  requests instead of 25–26, all to the local server. Over a real network the extra requests cost more
  (assumption, not measured).
- **Cause:** 31 more classic scripts to read and compile before the first render. After load the same logic runs.
- **Not measured:** real phones, Lighthouse, frame rate during animation, memory over a long session.

## 12. Documentation

All in `design/mockups/concept-a-book-dragon-opus/docs/`:

| File | For |
|---|---|
| `START_HERE.md` | Everyone: what it is, how to open it, a tour, which guide to read |
| `ONBOARDING.md` | New developers: Windows and macOS set-up, two-developer workflow, first day |
| `ARCHITECTURE.md` | How it fits together; a section for Angular developers |
| `CODEBASE_MAP.md` | Every file: size, exports, users |
| `EDITING_GUIDE.md` | Step-by-step recipes for common changes |
| `GAME_ENGINE.md` | Map, progress rules, living world, Podi, movement, the cinematic |
| `ROLEPLAY_ENGINE.md` | Conversations: lifecycle, scenario format, director, adding one |
| `AUDIO_ENGINE.md` | Sound: lifecycle, adding a sound, diagnostics |
| `BACKEND_INTEGRATION.md` | Stored data, privacy rules, mapping to production, open decisions |
| `TESTING.md` | Every test layer and how to run it |
| `PERFORMANCE.md` | Load measurements and how to repeat them |
| `PHASE7_AUDIT.md`, `REFACTOR_CHECKLIST.md`, this report | Phase 7 itself |

`AGENTS.md` (new section "Design Lab prototype: Opus variant") and `CLAUDE.md` point to these guides.
`DECISIONS.md` has D-034 (Proposed), and `PROGRESS.md` has the Phase 7 entry.

## 13. Backend boundaries

The prototype has no backend and needs none. It makes no network request, has no sign-in and collects no personal
data. It stores five settings in the browser (`config/storage.js`, typed in `contracts/storage.d.ts`), and every key
and format is unchanged. `docs/BACKEND_INTEGRATION.md` maps each piece of prototype data to the production
`ProgressStore` (schema version 3) and lists six open decisions. No fake authentication, API placeholder or
tracking was added.

The shared weather code contains a prepared Open-Meteo provider. It is built with network access off and rejects
before any request: with the live-weather switch turned on, the page falls back to simulated weather and says that
live data is not available. In the evidence runs (section 10) every page, including that one, requested files only
from its own origin: 57–58 local requests for the export and 26–27 for the reference, none to another host.

## 14. Launch, export and review

Commands are for PowerShell on Windows; on macOS use the same commands with `/` paths.

### Open the validated export (no repository needed)

The export made for this review is `D:\Development\POD-backups\20261212-phase7-standalone-export\`: 128 runtime files
(2,572 KB) from commit `9a370f0`, with a SHA-256 for every file in `EXPORT-MANIFEST.json`.

- **Double-click its `index.html`.** It forwards to the prototype, which runs from `file://`.
- **Or serve it over HTTP** (Node.js needed):

  ```powershell
  node D:\Development\POD-phase7-refactor\design\mockups\concept-a-book-dragon-opus\tools\serve.mjs --root D:\Development\POD-backups\20261212-phase7-standalone-export
  ```

  Then open <http://127.0.0.1:8080/>, which forwards to the prototype. The server listens on this computer only,
  serves the folder read-only and stops with Ctrl+C.
- **To compare side by side**, open the pre-Phase 7 reference the same way:
  `D:\Development\POD-backups\20261211-171418-pre-phase7-modular\reference-app\index.html`, or serve that folder with
  `--port 8081`. It is the immutable baseline of the equivalence check: do not change it.

Quick checks: append `?world=ro0&done=6` (map after six lessons), `?world=ro0&done=9&time=night&wx=snow` (all lessons,
snowy night), `?world=ro0&rp=mama-manu` (the conversation) or `?world=ro0&lang=ro` (Romanian) to the prototype's
address. The bridge cinematic replays from the Design Lab panel. `docs/START_HERE.md` has a five-minute tour.

### Open the branch itself

Double-click `D:\Development\POD-phase7-refactor\design\mockups\concept-a-book-dragon-opus\index.html`, or:

```powershell
cd D:\Development\POD-phase7-refactor
node design\mockups\concept-a-book-dragon-opus\tools\serve.mjs
```

and open <http://127.0.0.1:8080/mockups/concept-a-book-dragon-opus/index.html>.

### Make a new export

Commit first: the manifest records the commit and how many files under `design/` were uncommitted.

```powershell
cd D:\Development\POD-phase7-refactor
node design\mockups\concept-a-book-dragon-opus\tools\export-standalone.mjs --out D:\Development\POD-backups\<new folder>
```

The folder must be outside the repository and must not exist yet (`--force` replaces only an earlier export;
`--dry-run` validates without writing). The tool copies only the runtime files listed in `tools/export-allowlist.mjs`,
byte for byte, and refuses the export if a listed file is missing, a link in `index.html` or a stylesheet points
outside the export, or a runtime file contains an email address, a credential-like assignment, a Windows drive path or
a `/reference/` path. Two exports of the same commit are identical: a second export of `9a370f0` gave the same 128
SHA-256 hashes. To check an export over HTTP with the full suite, follow `docs/TESTING.md` ("Testing a standalone
export over HTTP").

### Review the work

```powershell
cd D:\Development\POD-phase7-refactor
git log --oneline main..refactor/phase-7-modular-architecture             # the baseline snapshot and every Phase 7 commit
git diff --stat phase-7-baseline refactor/phase-7-modular-architecture    # everything Phase 7 changed
git show --stat <commit>                                                  # one batch
```

Suggested reading order: this report, `docs/START_HERE.md`, `docs/ARCHITECTURE.md`, then D-034 in `DECISIONS.md`. To
repeat the checks against the reference (Playwright comes from the original checkout's `node_modules`, read-only):

```powershell
cd D:\Development\POD-phase7-refactor\design\mockups\concept-a-book-dragon-opus
$env:POD_NODE_MODULES = 'D:\Development\POD\node_modules'
$env:POD_REF_APP = 'file:///D:/Development/POD-backups/20261211-171418-pre-phase7-modular/reference-app/mockups/concept-a-book-dragon-opus/index.html'
node tests/run-all.mjs --out "$env:TEMP\pod-phase7-check"    # about 16 minutes; --only unit takes seconds
```

### Before a merge (owner decision; nothing was merged)

- The branch adds 217 files to `main`: the Opus prototype (130 files, with its docs, tests and tools),
  `design/mockups/shared/` (81 files, 69 of them plush images) and two brand files, and it changes the four root
  documents. `design/` is not tracked on `main` today, and `AGENTS.md` keeps private design files out of Git by
  default. Which of these files belong in the main history is for the owner to decide.
- The original checkout `D:\Development\POD` has uncommitted edits to `DECISIONS.md` and `PROGRESS.md` and an
  untracked `design/` folder. The branch holds copies of them (snapshotted in `f4a0ddb`) plus the Phase 7 additions.
  Commit, move or back up that local work before merging there, or the merge will collide with it.

## 15. Rollback

Nothing outside the branch changed, so rolling back is a choice of how much to keep:

- **Keep nothing:** do not merge the branch. `main` (`29169bd`) and the working files of `D:\Development\POD` are as
  they were (section 9).
- **Undo one batch:** each batch is its own commit. `git revert <commit>` on the branch undoes it; revert later
  batches that build on it first, newest first. After a merge, `git revert -m 1 <merge commit>` on `main` undoes the
  whole merge.
- **Archive the branch, then remove it**, once a decision is made:

  ```powershell
  cd D:\Development\POD
  git bundle create D:\Development\POD-backups\phase7-branch.bundle refactor/phase-7-modular-architecture phase-7-baseline
  git bundle verify D:\Development\POD-backups\phase7-branch.bundle
  git worktree remove D:\Development\POD-phase7-refactor    # refuses if the worktree has uncommitted changes
  git branch -D refactor/phase-7-modular-architecture
  git tag -d phase-7-baseline
  ```

  The bundle keeps the work recoverable:
  `git clone -b refactor/phase-7-modular-architecture D:\Development\POD-backups\phase7-branch.bundle <folder>`.
- **Remove the folders outside the repository** when they are no longer needed: the export
  (`D:\Development\POD-backups\20261212-phase7-standalone-export\`) and the evidence
  (`D:\Development\POD-backups\20261212-phase7-evidence\`). Keep `D:\Development\POD-backups\20261211-171418-pre-phase7-modular\`
  (the backup and the reference copy) until the decision is final.
- **Restore the pre-Phase 7 state anywhere:** `RESTORE.md` in that backup folder (copy back, Git bundle, hashes).

## 16. Next steps (proposed)

1. **Owner review** of D-034 and this branch: try the prototype (section 14), read `START_HERE.md`, then decide
   whether to merge.
2. **Repository hygiene:** add `.gitattributes` (`* text=auto eol=lf`) in a separate, approved change.
3. **Before more Opus changes:** make a new reference copy from the accepted commit, so later refactors are compared
   against it.
4. **Optional, each needing approval:** a seeded roleplay clock (exact scene comparison); a shared world-state object
   to break the `book.js` cycle; splitting `audio.js`.
5. **Real devices:** run the suites and a manual check on a mid-range Android phone and an older iPhone, and a
   Lighthouse run on a hosted export.
6. **Production:** rebuild approved parts as typed React components, using `contracts/` and
   `docs/BACKEND_INTEGRATION.md` to settle the open data decisions.

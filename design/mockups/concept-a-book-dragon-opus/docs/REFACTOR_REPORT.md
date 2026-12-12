# Phase 7 report: modular architecture of the Opus prototype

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
- The original checkout `D:\Development\POD` was not modified. Its own uncommitted work is unchanged (see section 9,
  integrity).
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
| PENDING | Batch G: performance guide, this report |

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

Limits of the verification:

- **Roleplay scenes** are compared after removing per-frame transforms, because their clock runs on
  `requestAnimationFrame`. A seeded, frozen clock would allow exact comparison. Adding one would change the engine.
- **Pixel noise:** a few scenarios sometimes differ by a few anti-aliased pixels on a first capture. The comparison
  captures again only when markup and geometry already match, and every recovered attempt is logged (section 9).
- **The nameplate solver** places one plaque differently after a window resize in some runs, in the reference too.
  This was not fixed, because fixing it would change behaviour.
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
copy (49 scenarios), and the four browser suites. **All checks passed in every committed batch.** The full logs are
in `D:\Development\POD-backups\20261212-phase7-evidence\logs\`.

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
| Final, on the export over HTTP | PENDING | PENDING | PENDING | PENDING | PENDING | PENDING |

No run had a page error. The Next.js baseline (lint, type check, Vitest 84/84) was recorded before Phase 7. Phase 7
changed no file it checks.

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

Integrity checks at the end: PENDING.

## 10. Visual evidence

The equivalence check compares 49 scenarios pixel by pixel (viewport screenshots, animations frozen). It saves
images only when something differs, and in the committed batches nothing did. Side-by-side screenshots of the key
screens, reference and refactored: PENDING.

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

## 14. Launch

PENDING (export location and the HTTP check).

## 15. Rollback

Nothing outside the branch changed, so rolling back is a choice of how much to keep:

- **Keep nothing:** do not merge the branch. `main` and `D:\Development\POD` are as they were.
- **Undo one step:** each batch is its own commit. `git revert <commit>` on the branch undoes it (later batches that
  build on it must be reverted first, newest first).
- **Restore the pre-Phase 7 state anywhere:** `RESTORE.md` in the backup folder (copy back, Git bundle, hashes).
- **Remove the worktree** once a decision is made: `git worktree remove D:\Development\POD-phase7-refactor` from the
  original checkout. Git refuses if the worktree has uncommitted changes. The branch stays until it is deleted.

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

# Phase 7 refactoring checklist (resume here)

> **Historical record of Phase 7, no longer updated.** Phase 7 is finished; the current checklist is
> `docs/CONSOLIDATION_CHECKLIST.md`. Moved here from the prototype's `docs/` folder in Phase 7.1 and otherwise
> unchanged. Paths in it are those of the Design Lab layout at the time: the prototype was
> `design/mockups/concept-a-book-dragon-opus/` (now `prototype/`), with its engines and stylesheets at its top level
> (now `prototype/engines/` and `prototype/styles/`), its font in `fonts/` (now `prototype/assets/fonts/`) and its
> `docs/`, `tests/` and `tools/` inside it (now `docs/prototype/`, `tests/prototype/`, `tools/prototype/`); the shared
> runtime was `design/mockups/shared/` (now `prototype/shared/`) and the brand files `design/assets/brand/` (now
> `prototype/assets/brand/`). The Phase 7 scripts in `tools/phase7/` are kept in Git history (`d4efbc8`) and in the
> project archive. The full old → new path map is in `docs/PROJECT_CONSOLIDATION_REPORT.md`.

This file is the persistent record of the Phase 7 refactoring. Update it at the end of every batch. A new session
should read it first and continue from **Next safe operation**.

## Where everything is

| What | Location |
|---|---|
| Refactoring worktree | `D:\Development\POD-phase7-refactor` (branch `refactor/phase-7-modular-architecture`) |
| Original checkout (untouched) | `D:\Development\POD` (`main`, with its own uncommitted work) |
| Backup | `D:\Development\POD-backups\20261211-171418-pre-phase7-modular\` (see its `RESTORE.md`) |
| Read-only reference app | `D:\Development\POD-backups\20261211-171418-pre-phase7-modular\reference-app\` |
| Baseline tag | `phase-7-baseline` → `f4a0ddb` |
| Audit | `docs/PHASE7_AUDIT.md` |
| Final report | `docs/REFACTOR_REPORT.md` |
| Validated standalone export (of `9a370f0`) | `D:\Development\POD-backups\20261212-phase7-standalone-export\` |
| Test evidence: logs, screenshots, measurements, check scripts | `D:\Development\POD-backups\20261212-phase7-evidence\` |

## How to verify a batch (Windows PowerShell)

The worktree has no `node_modules`. The suites borrow Playwright from the main checkout through `POD_NODE_MODULES`.

```powershell
$env:POD_NODE_MODULES = 'D:\Development\POD\node_modules'
$env:POD_REF_APP = 'file:///D:/Development/POD-backups/20261211-171418-pre-phase7-modular/reference-app/mockups/concept-a-book-dragon-opus/index.html'
$env:POD_APP = 'file:///D:/Development/POD-phase7-refactor/design/mockups/concept-a-book-dragon-opus/index.html'
Set-Location D:\Development\POD-phase7-refactor\design\mockups\concept-a-book-dragon-opus

# everything (about 16 minutes): unit, A/B equivalence, map-flow, motion, roleplay, roleplay-audio; summary table at the end
node tests/run-all.mjs --out tests/output/verify
# one check at a time
node --test "tests/unit/*.unit.mjs"                                  # unit tests (pure Node, no browser)
node tests/equivalence/compare.cjs --only map-done3-day-390,map-done3-ro-390   # chosen A/B scenarios
node tests/run-all.mjs --only map-flow                               # one regression suite
# standalone export validates (dry run)
node tools/export-standalone.mjs --out D:\Development\POD-backups\scratch-export --dry-run
```

A batch passes only when the equivalence run reports every scenario SAME and every suite has zero failures and zero
page errors. The WebKit run of `motion.plan.cjs` is reported as SKIPPED when the local WebKit build does not launch
(most runs before Batch D step 2). A skipped run is not counted as a pass.

## Batches

### Batch A: safety, reference, baseline (Phase 7.0): DONE

- Backup with SHA-256 manifest, Git bundle of all refs, binary patch of tracked changes, recovered regression
  scripts, `RESTORE.md`.
- Worktree and branch. Baseline commit `f4a0ddb` (Opus folder, `design/mockups/shared/`, `design/assets/brand/`, and
  the working copies of `DECISIONS.md` and `PROGRESS.md`). Tag `phase-7-baseline`.
- Read-only reference app exported with `tools/export-standalone.mjs` (allowlist `tools/export-allowlist.mjs`,
  manifest with hashes). Byte-identical to the backup.
- Test harness and suites: `tests/harness/*`, `tests/regression/*` (recovered and made path-independent),
  `tests/equivalence/*` (new).
- Baseline results: roleplay 32/32, roleplay-audio 54/54, map-flow 51/51, motion 23/23 (Chromium; WebKit SKIPPED),
  equivalence self-check all SAME. Next.js: lint pass, typecheck pass, Vitest 84/84.
- Commits: `f4a0ddb`, `9be11cb`.

### Batch A.1: architecture audit (Phase 7.1): DONE

- `docs/PHASE7_AUDIT.md`: load order, sizes, concerns in `book.js`, state ownership, DOM lifecycle, loops/timers,
  contracts, framework-independent logic, overlap with Next.js, risks, extraction decisions.
- `tools/audit-inventory.mjs`: repeatable inventory (run before and after each batch).

### Batch B: config, tokens, localization (Phase 7.2): DONE

- [x] `app/namespace.js`: `PODBOOK.define/require/list` (fails loudly on the wrong load order)
- [x] `i18n/strings.js`: the `book.js` HU/RO copy, moved verbatim (391 keys per language)
- [x] `config/world-map.js`: worlds, map size, checkpoints, route, regions, planks, landmarks, fields, lamps
- [x] `config/treasures.js`: discoverable treasures (coordinates, kinds, rewards, content)
- [x] `config/evolution.js`: growth thresholds (`DSTAGE_AT`, `FIRST_AT`) and marker poses (`MOVE`)
- [x] `config/storage.js`: every storage key with its value format. A unit test guards the keys that `audio.js` and
      `rp-engine.js` keep as their own constants.
- [x] `config/art-palette.js`: picture-book palette `K` and region palettes `RP`
- [x] unit tests `tests/unit/namespace.unit.mjs`, `tests/unit/config.unit.mjs` (26 tests), runner `tests/run-all.mjs`
- [x] `index.html` and `tools/export-allowlist.mjs` updated together; export dry run validates (104 files)
- [x] verification. Equivalence: 49 of 49 scenarios identical after one test fix (below). map-flow 51/51, motion
      23/23 (WebKit SKIPPED), roleplay 32/32, roleplay-audio 54/54, unit 26/26.
- `book.js`: 3,236 → 2,921 lines (328.5 → 293.5 KB). JS total 850.7 → 859.7 KB. The extra size is file headers and
  documentation, so it is a wash rather than a saving.

Test-side fix found during verification: `map-done9-night-1440` showed 18–37 differing pixels (max delta 14). The
reference compared with itself showed the same flip, so this was not a regression. The cause was the infinite
water-dash and pennant animations of the finished bridge card, which rasterize in one of two ways under the
screenshot freeze. The scenario now switches those two animations off before loading (`still`), and is identical in
10 of 10 runs with retries disabled. `compare.cjs` also re-captures a pixel-only difference up to twice and reports
any recovered attempt (`PIXEL_RETRIES`; `POD_EQ_PIXEL_RETRIES=0` measures raw noise).

Asset registry: no code registry was added. The runtime asset list is `tools/export-allowlist.mjs` (validated against
`index.html` and CSS on every export). Paths and licences are documented in `docs/CODEBASE_MAP.md` (Batch G).

### Batch C: reusable UI and treasure feature (Phase 7.3): DONE

Feature modules export `create({ core, … })`: book.js passes `core: () => P` (the shared core handle exists only from
the first render) and whatever book.js state the feature reads. Pure art and rules sit at module level so unit tests
can call them without a browser.

- [x] `art/draw-kit.js`: `rd`, `gStops`, `STAR_D` (shared drawing helpers)
- [x] `features/treasure.js`: chest art, the discovery rule (`visibleSpots`), map buttons, surprises card and sheet.
      `regionAt` moved to `config/world-map.js`. Commit `928b25d`.
- [x] `features/checkpoints.js`: the cozy platform checkpoints and the level-test cairn. Commit `012dbb0`.
- [x] verification after these two steps: equivalence 49 of 49 identical, map-flow 51/51, motion 23/23 (WebKit
      SKIPPED), roleplay 32/32, roleplay-audio 54/54, unit 40/40, no page errors. One scenario
      (`map-done3-day-1366`) matched only on the second pixel capture (10 px, max delta 6; markup and geometry
      identical). Noise measurement: see the note below.

Noise note (`map-done3-day-1366`), measured with `POD_EQ_PIXEL_RETRIES=0`: the reference compared with itself was
identical 5 of 5 times; the candidate against the reference differed in 4 of 10 captures, always the same 10 pixels:
one edge row of the crane-hook plank in the unfinished bridge card (`.w-hook`, an infinite ±5° swing) and the left
edge of the rail cards. Markup and geometry were identical every time. With the bridge card's two infinite animations
switched off before load (`still: ['.w-bridgecard .w-water', '.w-bridgecard .w-hook']`), the candidate was identical
8 of 8 times and the reference 3 of 3. Conclusion: the same rasterization noise as `map-done9-night-1440`, made more
likely by the candidate's slightly different load timing (more script files); not a rendering change.
- [x] `features/nameplates.js`: plaques, number badges, the placement solver and its re-solve listeners (`start()`).
      `GATE`, `NEST`, `HAY`, `POPLARS` moved to `config/world-map.js`. Commit `4da4a61`.
- [x] `ui/hud.js`: resource meters, HU/RO knob, jump arrow, dock and side-rail icons. Commit `cfe16a8`.
- [x] `ui/progress-cards.js`: bridge card, region medals, journey card. Commit `40a5cec`.
- [x] full verification after all five steps: unit 63/63, map-flow 51/51, motion 23/23 (WebKit SKIPPED), roleplay
      32/32, roleplay-audio 54/54, no page errors; export dry run validates 110 runtime files. Equivalence 48 of 49:
      `rp-retry-390` caught Podi mid-blink (see the blink note). After the test fix (commit `8b23ccf`) the six
      roleplay scenarios were identical in two A/B runs.
- [x] `book.js` 3236 lines before Phase 7 → 2354 lines after Batch C.

Blink note (`rp-retry-390`): every roleplay rig closes its eyes for 120 ms at random moments
(`roleplay/rp-engine.js`, `blinkAt`). The roleplay folder is byte-identical to the reference. A probe in the
reference build recorded blinks 54 to 158 ms after this scenario's capture moment, at different times on each load.
The comparison does not strip `data-eyes` (that would hide a real eye-state difference). When the only markup
difference is a rig whose eyes are `closed` on one side, it captures both sides again (`BLINK_RETRIES`, 3;
`POD_EQ_BLINK_RETRIES=0` turns it off), the same rule as the pixel retries. The rule was checked offline against 7
cases; no live run has needed a retry yet.

Resize note (existing behaviour, not a regression): after a width change (390 → 412 px, RO, 6 done) the nameplate
solver re-measures labels while the map is still animating, so the level-test plaque lands at 36 px or 18 px. The
reference compared with itself shows the same split (2 of 4 runs differ). Recorded with commit `4da4a61`; not fixed,
because fixing it would change behaviour.

Left in `book.js` on purpose (Batch D/E, they read companion, weather and life state): `helloCard`, `weatherPill`,
`worldBar`, and the Design Lab panel (`labCard`, `lifePanel`, `weatherControls`, `seg`).

### Batch D: map lifecycle, rendering, environment, interaction: DONE

Scope decision (from the dependency scan): the map art system has two-way dependencies inside `book.js` (the tree
art reads the living-world data, `LIFE` uses `label`, the weather effects read the scene state). Moving those parts
would mean rewriting them, not moving them. Batch D therefore moves only the parts with one-way dependencies. Every
move is made by a script in `tools/phase7/` that stops on any undeclared dependency.

- [x] step 1: `ui/icons.js` (outline icons, POD library map, `icon()`, time and weather icon keys),
      `art/scene-kit.js` (snow and ground helpers, generic buildings, villagers, animals), `art/landmarks.js` (named
      landmarks and the top-down bridge). Commit `10a1c60`. Verified: unit 75/75, equivalence 49/49 identical (no
      retries), map-flow 51/51, motion 23/23 (WebKit SKIPPED), roleplay 32/32, roleplay-audio 54/54, no page errors.
- [x] step 2: `art/inhabitants.js` (the villagers' daily schedule, positions, held items, poses), `art/atmosphere.js`
      (fireflies, butterflies, snowfall, rain, roof drips and the other animated layers), `ui/world-select.js` (world
      selection screen), `features/avatar-studio.js` (avatar studio overlay). `ui/icons.js` now loads right after the
      config modules (it has no dependencies). Commit `688fc21`, which also adds `tools/phase7/` (every extraction
      script, the shared checks, the analysis tools). Verified: unit 92/92, equivalence 49/49 identical (no retries),
      map-flow 51/51, motion 33/33 (WebKit launched and passed), roleplay 32/32, roleplay-audio 54/54, no page
      errors, export dry run 117 runtime files, no name lost against the reference `book.js`.
- [x] `book.js` 2354 → 1797 lines.

Recorded as debt (Batch G report): trees, the living world's reactions (`REACT`, `reactAt`, `simulate`), the winter
and weather scene (`mapArt`, about 500 lines that depend on 79 names), the camera, `render`, `actions`, and the cards
that read Podi's growth (`helloCard`, `weatherPill`, `worldBar`, `labCard`) stay in `book.js`. They form one cycle of
mutual dependencies; splitting it needs a shared world-state object, which is a rewrite, not a move.

### Batch E: companion, animation, movement, roleplay boundaries: DONE

- [x] step 1 (`tools/phase7/extract-batch-e1.mjs`): Podi's growth and travel → `features/companion-growth.js`
      (`stageOf`, `nextIn`, the evolution moment, the Design Lab rows, flying); the bridge cinematic →
      `features/bridge-cinematic.js`. `book.js` 1797 → 1553 lines.
- [x] step 2 (`tools/phase7/extract-batch-e2.mjs`, after step 1): the learner's marker, Podi's cue and the walk →
      `features/marker.js`. `book.js` → 1513 lines.
- [x] unit tests for the three modules: growth 14, cinematic 11, marker 6.
- [x] verification and commit (steps 1 and 2 together, the commit that adds `features/marker.js`). Verified: unit
      123/123, equivalence 49/49 identical (no retries), map-flow 51/51, motion 33/33 (WebKit launched and passed),
      roleplay 32/32, roleplay-audio 54/54, no page errors, export dry run 120 runtime files, no name lost against the
      reference `book.js`.
- [x] step 3 (`tools/phase7/extract-batch-e3.mjs`): `roleplay/rp-engine.js` (1056 lines) split into its layers,
      verbatim, each registered with `PODBOOK`: `rp-kernel.js` 92 (clock, tweens, matrices), `rp-rig.js` 180 (rig and
      props), `rp-scene.js` 72, `rp-director.js` 191, `rp-store.js` 35, `rp-ui-text.js` 49, `rp-ui.js` 336.
      `rp-engine.js` (289 lines) keeps the audio links, the registry, the controller and the host integration. The
      scenario contract and the storage key do not change. `window.PODRP` is still published only by `rp-engine.js`
      (`ui/hud.js` uses it to tell whether the roleplay is loaded).
      Key-order fix found before the commit: a comparison of the public `window.PODRP` shape with the reference showed
      `store` published before `director`. The `RP.store = …` line now stays in `rp-engine.js`, right after
      `RP.director`, so names, member order, function arity and nested objects are identical to the reference
      (`rp-store.unit.mjs` checks the order). Unit tests: kernel 8, rig 6, store 8, director 6, scenario contract 7.
      Docs: `docs/ROLEPLAY_ENGINE.md`.
- [x] verification and commit. Verified: unit 158/158, equivalence 49/49 identical, map-flow 51/51, motion 33/33
      (WebKit launched and passed), roleplay 32/32, roleplay-audio 54/54, no page errors; export dry run 127 runtime
      files; no name lost against the reference `rp-engine.js` (58 top-level names, now 35 there and the rest in the
      layers). One pixel retry: `worlds-390` differed by 19 px (max delta 8) on its first capture and was identical
      on the second; markup and geometry were identical. Re-measured with `POD_EQ_PIXEL_RETRIES=0`: the candidate was
      identical 8 of 8 times, the reference against itself 4 of 4, so it was transient rendering noise under load.

### Batch F: audio lifecycle, persistence, backend contracts: DONE

- [x] step 1 (`tools/phase7/extract-batch-f1.mjs`): the soundscape switch, the settings gear and sheet, the animation
      setting and the interaction sounds → `features/audio-settings.js` (155 lines), loaded right after
      `features/marker.js`. `book.js` 1513 → 1408 lines. `AUD`, `sfx` and `PODRP.connect` stay in `book.js`.
      Both files were byte-identical to the dry run. Unit tests: `tests/unit/audio-settings.unit.mjs` (16) and
      `tests/unit/audio-engine.unit.mjs` (10: the parts of `audio.js` that run without Web Audio).
- [x] `audio.js` stays one file: its engine is one closure (about 520 lines); splitting it would be a rewrite (debt,
      `docs/AUDIO_ENGINE.md`).
- [x] persistence boundary: the five browser keys are registered in `config/storage.js`; keys, formats, read rules and
      the mapping to the production `ProgressStore` are in `docs/BACKEND_INTEGRATION.md`. No key or format changed.
- [x] backend contracts: `contracts/*.d.ts` (types only, never loaded or exported), committed on their own before
      step 1 (`fbd78fc`) with `tests/unit/contracts.unit.mjs` (6 tests) and the tsc check (`docs/TESTING.md`). No
      authentication placeholder, no personal data, no network calls.
- [x] verification and commit. Verified: unit 190/190, equivalence 49/49 identical (no retries), map-flow 51/51, motion
      33/33 (WebKit launched and passed), roleplay 32/32, roleplay-audio 54/54, no page errors; export dry run 128
      runtime files; no name lost against the reference `book.js` (347 top-level names there, 263 now). Committed with
      `docs/BACKEND_INTEGRATION.md` and `docs/AUDIO_ENGINE.md`.

### Batch G: documentation, final regression, standalone export, handover: DONE

- [x] test evidence preserved outside the repository: `D:\Development\POD-backups\20261212-phase7-evidence\logs\` (the full
      verification log of every batch; the local user-profile path redacted).
- [x] contract tests made independent of line endings (`c538ec9`): 190/190 with LF and with CRLF files.
- [x] load measurement (`tools/measure-load.mjs`, new): 7 runs per screen and copy against the reference, full CPU
      speed and 4× slowdown; raw samples in the evidence folder (`performance\`). Written up in `docs/PERFORMANCE.md`.
- [x] developer guides committed (`f394aef`): `START_HERE`, `ARCHITECTURE`, `CODEBASE_MAP`, `EDITING_GUIDE`,
      `GAME_ENGINE`, `ONBOARDING`, `TESTING`; `AGENTS.md`, `CLAUDE.md`, `DECISIONS.md` (D-034), `PROGRESS.md`. Every
      file path the docs mention was checked to exist; every line count in `CODEBASE_MAP` matches its file.
- [x] `PERFORMANCE` (full-speed and 4× slowdown tables) and the `REFACTOR_REPORT` draft committed (`9a370f0`).
- [x] standalone export of `9a370f0`: `D:\Development\POD-backups\20261212-phase7-standalone-export\` (128 runtime
      files, 2,572 KB). A second export gave the same 128 SHA-256 hashes. Served over HTTP: the root redirects to the
      prototype; docs, tools, tests, contracts, `.git` and traversal paths answer 404.
- [x] full verification of the export over HTTP: unit 190/190, map-flow 51/51, motion 33/33 (WebKit ran), roleplay
      32/32, roleplay-audio 54/54, no page errors; equivalence 48/49. The difference (`map-done3-day-1366`, lesson 6's
      plaque left or right) is the nameplate solver's load-to-load variation over HTTP, shown by the reference
      compared with itself over HTTP (3 of 5 runs differ) and by 8 probe loads per copy. The export folder compared
      over `file://`: 49/49 identical, no second captures. Logs in the evidence folder (`logs\batch-g-*`).
- [x] evidence screenshots: nine key screens, reference and export, over `file://` and over HTTP: 8 of 9 pairs
      pixel-identical in both (the roleplay scene animates on its own clock). No request left the page's origin, also
      with the live-weather switch on; no page errors. A load measurement over HTTP (request counts) is in
      `performance\`.
- [x] integrity checks (`scripts\integrity.mjs` in the evidence folder): all passed. Final report written; Batch G
      committed.

## Blockers and open items

- WebKit did not launch in the early runs (exit 0xC0E90002); it launched in every run from Batch D step 2 on,
  including the final run over HTTP. When it does not launch, iPhone-class coverage is reported as SKIPPED, not
  passed. A reinstall needs the owner's approval.
- Roleplay snapshots are compared after removing per-frame transforms, and re-captured when a capture caught a blink.
  A frozen, seeded clock would let them be compared exactly (not in Phase 7 scope: it would change the engine).
- The nameplate re-solve after a resize is not deterministic in the reference either (see the resize note, Batch C).
  Over HTTP the solver also varies from load to load (`map-done3-day-1366`, lesson 6 left or right; the reference
  compared with itself over HTTP differed in 3 of 5 runs). Over `file://` both copies are stable. Not fixed: it would
  change behaviour.

## Next safe operation

Phase 7 is complete: Batches A–G are committed on the local branch, nothing was merged, pushed or deployed. No
extraction script is left to run: do not rerun any script in `tools/phase7/` (each one stops with "anchor … found
0 times" if it was already applied).

The next step is the owner's: review the branch and decide on D-034 (`docs/REFACTOR_REPORT.md`, sections 14–16,
has the launch, review, merge and rollback instructions). Until that decision, do not change the branch. After an
accepted merge, make a new reference copy from the merged commit before the next refactor (`docs/TESTING.md`).

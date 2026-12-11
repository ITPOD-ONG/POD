# Phase 7 refactoring checklist (resume here)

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
page errors. The WebKit run of `motion.plan.cjs` is reported as SKIPPED on this machine (the local WebKit build does
not launch). It is not counted as a pass.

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

### Batch C: reusable UI and treasure feature (Phase 7.3): IN PROGRESS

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
- [ ] `features/nameplates.js`: plaques, number badges, the placement solver and its re-solve listeners (`start()`).
      `GATE`, `NEST`, `HAY`, `POPLARS` move to `config/world-map.js`.
- [ ] `ui/hud.js`: resource meters, HU/RO knob, jump arrow, dock and side-rail icons
- [ ] `ui/progress-cards.js`: bridge card, region medals, journey card
- [ ] full verification, then this checklist

Left in `book.js` on purpose (Batch D/E, they read companion, weather and life state): `helloCard`, `weatherPill`,
`worldBar`, and the Design Lab panel (`labCard`, `lifePanel`, `weatherControls`, `seg`).
### Batch D: map lifecycle, rendering, environment, interaction: NOT STARTED
### Batch E: companion, animation, movement, roleplay boundaries: NOT STARTED
### Batch F: audio lifecycle, persistence, backend contracts: NOT STARTED
### Batch G: documentation, final regression, standalone export, handover: NOT STARTED

## Blockers and open items

- WebKit cannot launch on this machine (exit 0xC0E90002). Fixing it needs a browser reinstall, which needs the
  owner's approval. Until then, iPhone-class coverage is SKIPPED, not passed.
- Roleplay snapshots are compared after removing per-frame transforms. A frozen, seeded clock (Batch E) would let them
  be compared exactly.

## Next safe operation

Batch C, nameplates step: move the nameplate section of `book.js` (from "lesson nameplates" to the font re-measure
listener) into `features/nameplates.js`, keep `PL` and `badgeD` exported for the region medals, wire `index.html`,
`tools/export-allowlist.mjs` and `tests/unit/load.mjs`, add `tests/unit/nameplates.unit.mjs`, then run the map
scenarios of the equivalence suite and a resize check before committing.

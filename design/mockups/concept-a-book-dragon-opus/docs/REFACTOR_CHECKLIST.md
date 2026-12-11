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
$ref = 'file:///D:/Development/POD-backups/20261211-171418-pre-phase7-modular/reference-app/mockups/concept-a-book-dragon-opus/index.html'
$cand = 'file:///D:/Development/POD-phase7-refactor/design/mockups/concept-a-book-dragon-opus/index.html'
$t = 'D:\Development\POD-phase7-refactor\design\mockups\concept-a-book-dragon-opus\tests'

# 1. unit tests (pure Node, no browser)
node --test "$t\unit"
# 2. A/B equivalence: candidate against the reference (markup, geometry, pixels)
$env:POD_REF_APP = $ref; $env:POD_APP = $cand; node "$t\equivalence\compare.cjs" --out "$t\output\eq"
# 3. functional regression suites against the candidate
foreach ($p in 'map-flow','motion','roleplay','roleplay-audio') { node "$t\harness\drive.cjs" "$t\regression\$p.plan.cjs" "$t\output\$p" }
# 4. standalone export validates (dry run)
node D:\Development\POD-phase7-refactor\design\mockups\concept-a-book-dragon-opus\tools\export-standalone.mjs --out D:\Development\POD-backups\scratch-export --dry-run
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

### Batch B: config, tokens, localization, asset registry (Phase 7.2): IN PROGRESS

Planned, in order (each step is verified on its own):

- [ ] `app/namespace.js`: `PODBOOK.define/require` (fails loudly on the wrong load order)
- [ ] `i18n/strings.js`: the `book.js` HU/RO copy, moved verbatim
- [ ] `config/world-map.js`: worlds, map size, nodes, route, regions, planks, landmarks, fields, lamps
- [ ] `config/treasures.js`: discoverable spots (coordinates, kinds, rewards, content)
- [ ] `config/evolution.js`: growth thresholds (`DSTAGE_AT`, `FIRST_AT`) and movement names
- [ ] `config/storage.js`: registry of every storage key with its schema; unit test guards the keys owned by
      `audio.js` and `rp-engine.js`
- [ ] `config/art-palette.js`: picture-book palette `K` and region palettes
- [ ] unit tests in `tests/unit/*.unit.mjs` (`node --test`)
- [ ] `index.html` and `tools/export-allowlist.mjs` updated together
- [ ] full verification (equivalence SAME, all suites green), inventory re-run, checkpoint commit

### Batch C: reusable UI and treasure feature (Phase 7.3): NOT STARTED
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

Batch B, first step: add `app/namespace.js` and `i18n/strings.js`, wire them into `index.html` and the export
allowlist, then run the verification block above.

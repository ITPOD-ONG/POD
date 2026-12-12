# Phase 7.1 checklist: project consolidation

The persistent state of Phase 7.1. Another session resumes from here: read this file, check the Git state, then
continue with the first open item. Do not repeat a finished step, and never rerun a batch script on a tree that
already has its result.

## Fixed facts

| Item | Value |
|---|---|
| Clean candidate (this worktree) | `D:\Development\POD-clean`, branch `refactor/phase-7.1-project-consolidation`, based on `d4efbc8` (end of Phase 7) |
| Original checkout (never changed) | `D:\Development\POD`, `main` at `29169bd`; status ` M DECISIONS.md`, ` M PROGRESS.md`, `?? PHASE_5_ROLEPLAY_MASTER_PROMPT.md`, `?? design/` |
| Phase 7 worktree (never changed) | `D:\Development\POD-phase7-refactor`, `refactor/phase-7-modular-architecture` at `d4efbc8`, clean |
| Recovery backup (verified, restore tested) | `D:\Development\POD-backups\20261212-152446-pre-phase7.1-consolidation\` (`RESTORE.md`) |
| Baseline application (read-only reference) | `…\20261212-152446-pre-phase7.1-consolidation\baseline-app\mockups\concept-a-book-dragon-opus\index.html` |
| Archive (copies, verified) | `D:\Development\POD-archive\` (`README.md`) |
| Evidence (logs, screenshots, scripts) | `D:\Development\POD-backups\20261212-phase7.1-evidence\` |
| Dependencies | `node_modules` restored from the unchanged lockfile with `pnpm install --frozen-lockfile --offline --ignore-scripts` (433 packages, 0 downloaded) |

Rules for every step: no merge, push or deploy; nothing deleted outside this worktree; the original checkout and
the Phase 7 worktree are only read; every runtime change is compared with the baseline before its commit.

## Batch A: safety (done)

- [x] Verified paths, branches, tags, worktrees and both statuses. No file in either tree is newer than `d4efbc8`
      (13:10:46); the original matches the pre-Phase 7 manifest (550 of 550 files).
- [x] The branch already contains the original checkout's uncommitted `DECISIONS.md` and `PROGRESS.md` edits
      (identical apart from line endings), so there is no conflict between the two trees.
- [x] Backup: Git bundle of every ref (verified), file copies of both trees and of `.git`, the baseline export,
      SHA-256 manifests, manifests of every POD folder outside the repository. Each copy re-verified against the live
      source. Restore tested in an isolated folder (exact restore and bundle restore).
- [x] Dependency inventory: lockfile and `package.json` hashes, the top-level `node_modules` list and generated-folder
      sizes (backup `inventory\`). The prototype's runtime has no package dependency; the browser suites use
      `@playwright/test` from the lockfile. Summarized in the consolidation report (Batch E).
- [x] Candidate worktree created with `core.autocrlf=false`: its 128 runtime files are byte-identical to the baseline.
- [x] Baseline checks on the unchanged candidate: Next.js lint, typecheck, Vitest (84/84) and build pass. Prototype
      suite against the baseline copy: unit 190/190, equivalence 49 of 49 the same, map-flow 51, motion 33 (WebKit
      ran), roleplay 32, roleplay-audio 54, 0 page errors (`logs\batch-a-prototype-baseline.txt` in the evidence folder).
- [x] Archive copies made and cross-checked against the backup (design lab, reviews, reference, prompt, scripts, export).

## Batch B: runtime relocation (done)

- [x] `design/mockups/concept-a-book-dragon-opus/` → `prototype/`, `design/mockups/shared/` → `prototype/shared/`,
      brand files → `prototype/assets/brand/`, the six engine scripts → `prototype/engines/`
      (script `p71-batch-b.mjs` in the evidence folder; 59 edits in 14 files; the empty `design/` folders removed).
      `index.html` gains `<html data-brand="assets/brand/">`, the shared core's own setting for the logo folder.
- [x] Verify: unit 190/190; equivalence 49 of 49 the same against the baseline (the logo folder mapped on all 49, every
      logo loaded); map-flow 51, motion 33 (WebKit ran), roleplay 32, roleplay-audio 54, 0 page errors; export
      validation 128 files; Next.js lint and typecheck pass (logs `batch-b-*` in the evidence folder).
- [x] Commit.

## Batch C: assets and styles

- [ ] The five world stylesheets → `prototype/styles/`, the typeface → `prototype/assets/fonts/` (one `url()` follows it).
- [ ] Verify every asset reference (export validation, no failed request over HTTP) and the full suite. Commit.

## Batch D: developer organization

- [ ] Docs → `docs/prototype/` (Phase 7 records → `docs/prototype/history/`), tests → `tests/prototype/`, tools →
      `tools/prototype/`; the Phase 7 extraction scripts leave the tree (archived, and kept in Git history).
- [ ] Root `README.md`, `package.json` scripts (`dev:prototype`, `test:prototype`, `export:prototype`), `AGENTS.md`,
      `CLAUDE.md`, `DECISIONS.md` (D-035), `PROGRESS.md`.
- [ ] Classification of every file (archive `CLASSIFICATION.csv`).
- [ ] Verify: Next.js lint, typecheck, Vitest, build; prototype suite; every path named in the docs exists. Commit.

## Batch E: final verification

- [ ] Full prototype suite over `file://` and over the new HTTP development server.
- [ ] Before/after screenshots (HU and RO, phone and desktop), saved data, motion and audio checks.
- [ ] New standalone export outside the repository, verified over HTTP.
- [ ] Integrity: original checkout and Phase 7 worktree unchanged, external folders unchanged.
- [ ] `docs/PROJECT_CONSOLIDATION_REPORT.md` with the promotion plan. Commit. Stop for the owner's approval.

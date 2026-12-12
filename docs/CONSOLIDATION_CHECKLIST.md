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

## Batch C: assets and styles (done)

- [x] The five world stylesheets → `prototype/styles/`, the typeface and its licence → `prototype/assets/fonts/`
      (script `p71-batch-c.mjs`; 14 edits in 3 files: the five `<link>` tags, the font's one `url()` and its comment,
      and the export allowlist). The same five sheets load in the same order, so the cascade is unchanged.
- [x] Verify: unit 190/190; every local reference in `index.html` and the stylesheets resolves (56 of 56); export
      validation 128 files; over HTTP (`serve.mjs`, 9 pages, HU and RO, 390 to 1440 px) no failed or foreign request,
      every logo and the Baloo 2 font loaded, and paths outside the prototype folder are refused; equivalence 49 of 49
      the same (no capture retry), map-flow 51, roleplay 32, roleplay-audio 54, 0 page errors. Motion: 23 on Chromium
      in the full run (WebKit did not launch there), then 33 with WebKit in a separate motion run (logs `batch-c-*`).
- [x] Commit.

## Batch D: developer organization (done)

- [x] Guides → `docs/prototype/` (Phase 7 records → `docs/prototype/history/`, the art bible →
      `docs/prototype/ART_BIBLE.md`), suites → `tests/prototype/`, tools → `tools/prototype/` (script `p71-batch-d.mjs`;
      36 edits in 21 files). The 18 Phase 7 extraction scripts left the tree after the script proved each one
      byte-identical in the archive; they stay in Git history (`d4efbc8`). Commit `b44e6cc`.
- [x] Documentation (`patches\batch-d-docs.patch`, rehearsed first): root `README.md` start section, the prototype
      guides, `prototype/README.md`, `AGENTS.md`, `CLAUDE.md`, `DECISIONS.md` (D-035 Proposed), `PROGRESS.md`,
      `DESIGN_SYSTEM.md`, `MASTER_PLAN.md`, `docs/DEMO_SCOPE.md`; `package.json` commands `dev:prototype`,
      `test:prototype`, `test:prototype:unit` and `export:prototype`.
- [x] Classification of every file: `D:\Development\POD-archive\CLASSIFICATION.csv` and `.md` (877 files and 10
      folders; script `p71-classify.mjs`). Regenerate it with `--force` at the end of Batch E for the final commit.
- [x] Verify: unit 190/190 (from the root, from another drive and through pnpm); export validation 128 files (direct
      and through pnpm); inventory 54 rows; Next.js lint, typecheck, Vitest 84/84 and build (`next-env.d.ts` restored
      afterwards); contracts typecheck; the dev server listens on 127.0.0.1 only and refuses paths outside
      `prototype/`; every path in the current guides exists apart from the report (Batch E) and explained placeholders
      (`logs\batch-d-doc-paths.txt`). Full suite through `pnpm.cmd run test:prototype`: equivalence 49 of 49 the same
      (two recovered captures: `chest-collected-390` 7 px of anti-aliasing noise, `rp-retry-390` a blink), map-flow
      51, motion 33 (WebKit ran), roleplay 32, roleplay-audio 54, 0 page errors (logs `batch-d-*`).
- [x] Commit.

## Batch E: final verification

- [x] Full prototype suite. Over `file://` the Batch D run stands, because Batch E changes no runtime file, test or
      tool, only documentation. Over the HTTP development server (candidate on 127.0.0.1:8080, the baseline served on
      8081): unit 190/190, equivalence 49 of 49 the same, map-flow 51, motion 33 (WebKit ran), roleplay 32,
      roleplay-audio 54, 0 page errors. Two captures were recovered: `map-done3-day-storm-390` (2 px of anti-aliasing
      noise) and `rp-awaiting-390` (a blink). The nameplate did not move (`logs\batch-e-http-suite.txt`).
- [x] Before/after capture (`capture-p71.cjs`, `runs\batch-e-capture\`): 38 pairs in HU and RO, 390 to 1440 px.
      35 are pixel-identical. The other three also vary between two loads of the unchanged baseline, so none is a
      change (logs `batch-e-capture-*`):
      - the egg outline, 50 px;
      - the bridge post, 23 px;
      - the running-animation count while the jump button slides in.

      Motion settings (5 combinations) and saved data (5 keys) are identical. Audio is covered by roleplay-audio.
- [x] New standalone export `D:\Development\POD-backups\20261212-phase7.1-standalone-export\` (read-only, from
      `88b6897`; logs `batch-e-export-*`):
      - 128 runtime files: 126 byte-identical to the Phase 7 export, 2 different only in their paths.
      - A second export of the same commit gives the same manifest.
      - Nothing else is in it: no guide, test, tool, contract, Git metadata or private file.
      - Over HTTP: 9 pages with no failed or foreign request; paths outside the export are refused. Unit 190, map-flow
        51, motion 33, roleplay 32, roleplay-audio 54, 0 page errors.
      - Equivalence over HTTP: 48 of 49 the same. `settings-desktop-1366` showed the known nameplate variation: the
        plaque's side depends on when the font arrives, and the baseline showed the same variant in a repeat.
      - Over `file://`: 49 of 49 the same.
- [x] Integrity (`p71-integrity.mjs`, `logs\batch-e-integrity.txt`): the original checkout (556 files), the Phase 7
      worktree (321), the demo and backup folders next to the repository and the baseline export are unchanged.
      `POD-backups` only gained files. In `.git`, apart from the new commits, branch and worktree registration, only
      Git's own commit-graph index changed: Git merged its layers after the Batch E commit. The earlier layer files
      are in the backup, and `git fsck` passes (`logs\batch-e-integrity-final.txt`). All earlier refs are unchanged,
      there is no remote, and both statuses are as before. Next.js lint, typecheck, Vitest 84/84 and build pass
      (`logs\batch-e-nextjs.txt`; `next-env.d.ts` restored).
- [x] `docs/PROJECT_CONSOLIDATION_REPORT.md` with the promotion plan, which is not executed. Commit
      `docs(prototype): add the Phase 7.1 consolidation report`. After it, regenerate the classification with `--force`.
- [x] **The owner approved the promotion** (2026-12-12). `main` was fast-forwarded to the candidate following the
      report's section 18; evidence in `D:\Development\POD-backups\20261212-phase7.2-promotion\`. Deploying still
      needs its own approval.

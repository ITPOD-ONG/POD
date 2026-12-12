# Phase 7.1 project consolidation report

**Status: approved and promoted on 2026-12-12.** The owner approved the plan in section 18, and it was carried out
that day: `main` in `D:\Development\POD` now points at the approved candidate commit `3bd1d47` (a fast-forward; no
history was rewritten), and that folder is the active project. The original folder's untracked leftovers were moved
to the archive, not deleted. Sections 1 to 17 and 19 describe the candidate as it was before the promotion.

## 1. In short

- **The playable game has one obvious home: `prototype/`.** Open `prototype/index.html`, or run
  `pnpm.cmd run dev:prototype` and open `http://127.0.0.1:8080/`.
- **It is the same game.** Of its 128 runtime files, 126 are byte-identical to the Phase 7 baseline. The other two
  (`index.html` and `styles/game-ui.css`) changed only in file paths (section 8). The 49 equivalence scenarios match
  the baseline in markup, geometry and pixels, over `file://` and over the new development server. Every behaviour
  suite passes with the Phase 7 counts (section 10). Of 38 before/after screenshots in Hungarian and Romanian, 35 are
  pixel-identical; the other three vary as much between two loads of the baseline itself (section 11).
- **The new standalone export** (`D:\Development\POD-backups\20261212-phase7.1-standalone-export\`) passes every
  behaviour suite over HTTP and matches the baseline in all 49 scenarios over `file://`. Over HTTP, one scenario
  differed in the side of lesson 6's nameplate, a variation that the baseline shows too (sections 11 and 12).
- **Its guides, tests and tools have their own folders:** `docs/prototype/`, `tests/prototype/` and `tools/prototype/`.
  The root `README.md` is the single starting point. It leads to `docs/prototype/START_HERE.md` for the game, and to
  the existing documents for the Next.js foundation.
- **Earlier work is archived, not deleted.** The earlier Design Lab variants, the review screenshots, the private
  reference files, the Phase 5 prompt and the one-off Phase 7 scripts are in a verified archive outside the project
  (section 6). Every one of the 877 files of the two old trees has a recorded category and location.
- **The Next.js foundation is unchanged.** Lint, typecheck, Vitest (84 of 84) and the production build pass.

## 2. Locations

| What | Where |
|---|---|
| **Clean candidate** | `D:\Development\POD-clean`, a Git worktree of the existing repository, branch `refactor/phase-7.1-project-consolidation` |
| Original project folder (only read) | `D:\Development\POD`: `main` at `29169bd`, with the uncommitted ` M DECISIONS.md`, ` M PROGRESS.md`, `?? PHASE_5_ROLEPLAY_MASTER_PROMPT.md` and `?? design/` it had before |
| Phase 7 worktree (only read) | `D:\Development\POD-phase7-refactor`: `refactor/phase-7-modular-architecture` at `d4efbc8`, clean |
| Recovery backup (restore tested) | `D:\Development\POD-backups\20261212-152446-pre-phase7.1-consolidation\` (instructions in its `RESTORE.md`) |
| Archive of earlier work | `D:\Development\POD-archive\` (`README.md`, `CLASSIFICATION.md`, `CLASSIFICATION.csv`) |
| Evidence (logs, screenshots, scripts) | `D:\Development\POD-backups\20261212-phase7.1-evidence\` |
| New standalone export | `D:\Development\POD-backups\20261212-phase7.1-standalone-export\` (files marked read-only) |
| Comparison baseline | `…\20261212-152446-pre-phase7.1-consolidation\baseline-app\`: the Phase 7 standalone export; its 128 runtime files are byte-identical to the end of Phase 7 (`d4efbc8`) |
| Resume checklist | `docs/CONSOLIDATION_CHECKLIST.md` in the candidate |

## 3. Git

The candidate is a worktree of the existing repository, so the full history is kept: every Phase 7.1 commit sits on
top of the last Phase 7 commit, `d4efbc8`, which sits on top of `main` (`29169bd`). The repository has no remote, so
nothing could be pushed. `main` and the Phase 7 branch were not moved.

| Commit | Batch | Change |
|---|---|---|
| `edd3cca` | A, safety | The resume checklist. Backups, archive copies, the dependency inventory and the baseline checks were made outside the repository. |
| `3138b20` | B, runtime | `design/mockups/concept-a-book-dragon-opus/` becomes `prototype/`, with the shared core (`prototype/shared/`), the logo files (`prototype/assets/brand/`) and the six engine scripts (`prototype/engines/`). |
| `8076d60` | C, assets and styles | The five stylesheets go to `prototype/styles/`, the font and its licence to `prototype/assets/fonts/`. |
| `b44e6cc` | D, part 1 | The guides go to `docs/prototype/`, the suites to `tests/prototype/`, the tools to `tools/prototype/`; the Phase 7 extraction scripts leave the tree. |
| `88b6897` | D, part 2 | The documentation, `README.md`, `AGENTS.md`, `CLAUDE.md`, `DECISIONS.md` (D-035), `PROGRESS.md` and the four `package.json` commands. |
| `5d37d16` | E, verification | The commit that adds this file. It also adds the final checklist and the results in `PROGRESS.md`. It corrects one sentence, on what `prototype/` holds, in each of `README.md`, `prototype/README.md`, `AGENTS.md`, `DECISIONS.md` and `PROGRESS.md`. |
| the branch tip | E, follow-up | The integrity result after that commit (section 10.6). |

Every move was made with `git mv`, and `git log --follow` shows each moved file's history across the moves. There is
one exception. Every entry of `tools/prototype/export-allowlist.mjs` changed when it moved in Batch B, so its earlier
history is under its old path: `git log -- design/mockups/concept-a-book-dragon-opus/tools/export-allowlist.mjs`.

## 4. Directory trees

### Before

Two folders held the work. The original folder's `design/` was never committed on `main`; the Phase 7 branch
committed only the Opus variant, the shared core and the logo files from it.

```text
D:\Development\POD   (main at 29169bd)
├─ src/  public/  content/  tests/e2e/      the Next.js foundation (committed)
├─ docs/  README.md  AGENTS.md  CLAUDE.md  DECISIONS.md  PROGRESS.md  DESIGN_SYSTEM.md  MASTER_PLAN.md
├─ design/                                  untracked: the Design Lab, 452 files
│  ├─ mockups/index.html  podi.html  talk.html                 the Design Lab hub and two study pages
│  ├─ mockups/concept-a/  concept-b/  concept-c/  concept-a-book/  concept-a-book-plus/
│  │  concept-a-book-dragon/  concept-a-evolution/              earlier variants (104 files)
│  ├─ mockups/concept-a-book-dragon-opus/                       the playable game before Phase 7 (20 files)
│  ├─ mockups/shared/                                           runtime shared by every variant (81 files)
│  ├─ assets/brand/                                             the logo files (2)
│  └─ reviews/opus/                                             review screenshots and notes (242 files)
├─ reference/                               ignored, private: owner-supplied source material (4 files)
├─ PHASE_5_ROLEPLAY_MASTER_PROMPT.md        untracked: the internal Phase 5 prompt
└─ node_modules/  .next/  test-results/  tsconfig.tsbuildinfo   generated

D:\Development\POD-phase7-refactor   (refactor/phase-7-modular-architecture at d4efbc8)
├─ src/  public/  content/  tests/e2e/  docs/  root documents      as above, with the Phase 7 updates
└─ design/
   ├─ mockups/concept-a-book-dragon-opus/          the playable game after Phase 7
   │  ├─ index.html  book.js  5 stylesheets  6 engine scripts  ART_BIBLE.md
   │  ├─ app/  art/  config/  features/  i18n/  roleplay/  ui/  contracts/  fonts/
   │  ├─ docs/ (14 guides and records)  tests/ (36)  tools/ (5, plus phase7/ with 18 one-off scripts)
   ├─ mockups/shared/                              (81)
   └─ assets/brand/                                (2)
```

### After

```text
D:\Development\POD-clean   (refactor/phase-7.1-project-consolidation)
├─ README.md                     the entry point: both implementations, commands, folder map
├─ prototype/                    THE PLAYABLE GAME: open index.html (what the page loads, type contracts, README)
│  ├─ index.html  book.js  README.md
│  ├─ app/  i18n/  config/  ui/  art/  features/  roleplay/       its modules, unchanged
│  ├─ engines/                   dragon, life, life-plus, audio, plus-art, game-ui (6)
│  ├─ styles/                    book, plus, dragon, opus, game-ui (5)
│  ├─ assets/brand/              the logo files (2)
│  ├─ assets/fonts/              Baloo 2 and its licence (2)
│  ├─ shared/                    the former Design Lab core, unchanged and frozen (81: the 76 files the page
│  │                             loads, its weather notes and the plush build tool)
│  └─ contracts/                 TypeScript types of the browser APIs (6; never loaded by the page)
├─ src/  public/  content/       the Next.js foundation, unchanged
├─ docs/
│  ├─ prototype/                 the game's guides (start with START_HERE.md) and ART_BIBLE.md
│  │  └─ history/                the Phase 7 audit, report and checklist
│  ├─ adr/  and the project documents
│  ├─ CONSOLIDATION_CHECKLIST.md
│  └─ PROJECT_CONSOLIDATION_REPORT.md   this report
├─ tests/
│  ├─ e2e/                       the application's Playwright test
│  └─ prototype/                 the game's unit tests, browser suites and A/B equivalence check (36)
├─ tools/prototype/              local server, standalone export and its allowlist, inventory, load measurement (5)
└─ AGENTS.md  CLAUDE.md  DECISIONS.md  PROGRESS.md  DESIGN_SYSTEM.md  MASTER_PLAN.md  package.json  pnpm-lock.yaml …
```

No file or folder path in the project contains `concept-a-book-dragon-opus`, `concept-a-book-plus`, `mockups`,
`design-lab` or `design/` (checked with `git ls-files`). The old names survive only inside files, each for a stated
reason:

- **Comments in runtime files** (for example "used only by concept-a-book-plus" in `engines/plus-art.js`): editing them
  would change files that are otherwise byte-identical to the baseline. The guides explain how to read them.
- **Three browser-storage keys** start with `pod.design-lab.` (`config/storage.js`): renaming them would lose saved
  settings, and `AGENTS.md` forbids it without a migration.
- **The plush build page** (`shared/plush/build.html`, `build.sh`, `README.md`) is a tool of the archived Design Lab
  layout. It is not loaded by the game and not exported.
- **The Design Lab panel's three style-comparison links** point at the archived variant `../concept-a-evolution/`
  (section 13).

## 5. Old path → new path

`OPUS` below stands for `design/mockups/concept-a-book-dragon-opus/`. The table covers every file of the Phase 7
branch; each folder row moves all of that folder's files. The same paths existed in the original folder's untracked
`design/`, in their pre-Phase 7 form.

| Old path (Phase 7) | New path | Files |
|---|---|--:|
| `OPUS/index.html`, `OPUS/book.js` | `prototype/index.html`, `prototype/book.js` | 2 |
| `OPUS/app/`, `art/`, `config/`, `features/`, `i18n/`, `roleplay/`, `ui/`, `contracts/` | `prototype/` + the same folder name | 41 |
| `OPUS/{dragon,life,life-plus,audio,plus-art,game-ui}.js` | `prototype/engines/` | 6 |
| `OPUS/{book,plus,dragon,opus,game-ui}.css` | `prototype/styles/` | 5 |
| `OPUS/fonts/` | `prototype/assets/fonts/` | 2 |
| `design/assets/brand/` | `prototype/assets/brand/` | 2 |
| `design/mockups/shared/` | `prototype/shared/` | 81 |
| `OPUS/docs/` (11 guides) | `docs/prototype/` | 11 |
| `OPUS/docs/{PHASE7_AUDIT,REFACTOR_REPORT,REFACTOR_CHECKLIST}.md` | `docs/prototype/history/` | 3 |
| `OPUS/ART_BIBLE.md` | `docs/prototype/ART_BIBLE.md` | 1 |
| `OPUS/tests/` (including `.gitignore`) | `tests/prototype/` | 36 |
| `OPUS/tools/{serve,export-standalone,export-allowlist,audit-inventory,measure-load}.mjs` | `tools/prototype/` | 5 |
| `OPUS/tools/phase7/` | left the tree; in Git history (`d4efbc8`) and in the archive, byte-identical | 18 |
| (new) | `prototype/README.md`, `docs/CONSOLIDATION_CHECKLIST.md`, `docs/PROJECT_CONSOLIDATION_REPORT.md` | 3 |

Everything else keeps its path: `src/`, `public/`, `content/`, `tests/e2e/`, `docs/` (apart from `docs/prototype/`)
and the root files.

- **Per file:** `CLASSIFICATION.csv` in the archive gives every old file's new path (column `candidate_path`). In Git:
  `git diff -M --name-status d4efbc8 HEAD`. That overall comparison shows 193 renames, and two moved files as a
  deletion plus an addition:
  - `export-allowlist.mjs`, whose every entry lost its `mockups/concept-a-book-dragon-opus/` prefix;
  - `docs/prototype/TESTING.md`, which was rewritten after its move.
- **Addresses:** `…/design/mockups/concept-a-book-dragon-opus/index.html?<query>` is now `…/prototype/index.html?<query>`,
  with the same query parameters. The development server used to serve `design/` (the game at
  `/mockups/concept-a-book-dragon-opus/index.html`); it now serves `prototype/` (the game at `/`).
- **Commands:** `node design/mockups/concept-a-book-dragon-opus/tools/serve.mjs` is now `pnpm.cmd run dev:prototype`;
  `node tests/run-all.mjs` (run from the variant folder) is now `pnpm.cmd run test:prototype` (from the root);
  `node …/tools/export-standalone.mjs` is now `pnpm.cmd run export:prototype`.

## 6. Archive and classification

`D:\Development\POD-archive\` holds copies, made with SHA-256 manifests and checked file by file against the backup.
The originals were not moved: they are still in `D:\Development\POD` and in the recovery backup. The archive is not a
Git repository and must never be uploaded: two folders in it are private.

| Archive folder | What it holds | Files |
|---|---|--:|
| `historical-designs\design-lab\` | The whole Design Lab as it was in `D:\Development\POD\design\` without the reviews: the hub `mockups\index.html` (runnable), every earlier variant, the pre-Phase 7 Opus game, the shared core and the logo files | 210 |
| `historical-reviews\design-reviews\` | The review screenshots, notes and validation logs from `design\reviews\` | 242 |
| `previous-prototypes\opus-phase7-export-9a370f0\` | The Opus game after Phase 7, as a standalone export | 130 |
| `reference-materials\reference\` | **Private.** The `/reference` source material | 4 |
| `development-history\` | The Phase 5 master prompt (**private**), the 18 Phase 7 extraction scripts and pointers to each phase's evidence | 19 + README |
| `old-demo-exports\` | Manifests of the demo folders next to the repository, which were left in place (section 13) | manifests |
| `manifests\` | SHA-256 manifests of every copy | |
| `CLASSIFICATION.md`, `CLASSIFICATION.csv` | One row per file of both old trees (877), plus 10 folders recorded as a whole | |

The pre-Phase 7 Opus game is also in Git: tag `phase-7-baseline` (commit `f4a0ddb`).

Classification of the 877 files (categories of the Phase 7.1 brief):

| Category | Original folder | Phase 7 worktree | Folders recorded whole |
|---|--:|--:|--:|
| A. Required current prototype runtime | 102 | 133 | |
| B. Required production engineering foundation | 74 | 75 | 1 (`.git`) |
| C. Required documentation | 19 | 33 | |
| D. Required development or regression tooling | 5 | 52 | |
| E. Historical but valuable design work | 350 | 18 | 2 (earlier backups) |
| F. Private reference material | 4 | 0 | |
| G. Generated and reproducible output | 2 | 10 | 2 (`node_modules`, `.next`) |
| H. Confirmed obsolete or duplicate material | 0 | 0 | |
| I. Uncertain dependency or ownership | 0 | 0 | 5 (the demo folders) |

Nothing was classified H. The identical engine files inside the earlier variants are not obsolete: each variant loads
its own copy, so they stay with it. No file was judged unused because of its name. The demo folders are I because
they may be the source of live public demos: they were left exactly where they are (their manifests are unchanged,
section 10.6).

## 7. Excluded files and reasons

What is not in the clean project, and where each part is kept:

| Not in the candidate | Files | Kept at | Why it is not in the project |
|---|--:|---|---|
| Earlier Design Lab variants and pages (`design/mockups/…` other than the Opus game, the shared core and the logos) | 107 | archive `historical-designs\design-lab\` (runnable), backup | Superseded design variants; the playable game is the Opus variant. |
| Design reviews (`design/reviews/`) | 242 | archive `historical-reviews\design-reviews\`, backup | Review evidence of earlier phases, not part of the game. |
| Phase 7 extraction scripts (`OPUS/tools/phase7/`) | 18 | archive `development-history\phase7-extraction-scripts\`, Git `d4efbc8`, backup | One-off scripts that already ran; they only work on the pre-Phase 7 layout. |
| `PHASE_5_ROLEPLAY_MASTER_PROMPT.md` (untracked) | 1 | archive `development-history\internal-prompts\` (private), backup | An internal prompt, not project documentation. |
| `reference/` (ignored) | 4 | archive `reference-materials\reference\` (private), backup; still in `D:\Development\POD` | Private. It stays out of Git and out of every export. |
| Phase 7 test screenshots (`OPUS/tests/output/`, ignored) | 10 | the Phase 7 worktree (unchanged), backup | Written by the suites; never committed. |
| `test-results/`, `tsconfig.tsbuildinfo`, `node_modules/`, `.next/` | generated | the original folder (unchanged); `node_modules` inventoried in the backup | Rebuilt by the tools. The candidate has its own `node_modules`, restored from the same lockfile. |
| The Phase 7 worktree's `.git` link file | 1 | the Phase 7 worktree | Each worktree has its own; the candidate has one too. |

The pre-Phase 7 versions of the files that continue in `prototype/` (for example the 336 KB `book.js` before Phase 7
split it) are kept in the archive, in the backup and in Git (`f4a0ddb`).

## 8. Preserved files and modules

- **The runtime: 128 files**, the same set the Phase 7 export contained. 126 are byte-identical to the baseline. The
  two others changed only in paths:
  - `index.html`: `<html lang="hu">` became `<html lang="hu" data-brand="assets/brand/">` (the shared core's own
    setting for the logo folder, read by `shared/core.js`), and 19 `href`/`src` paths follow the moved files
    (the favicon, the two shared stylesheets, the five world stylesheets, five shared scripts and the six engine
    scripts).
  - `styles/game-ui.css`: the font's `url('fonts/Baloo2-Variable.ttf')` became `url('../assets/fonts/Baloo2-Variable.ttf')`,
    and a comment names the new folder.
- **Load order:** the page loads the same 8 stylesheets and 46 scripts in the same order, so the CSS cascade and every
  script's dependencies are unchanged.
- **Unchanged:** every module and its `PODBOOK` name; the browser objects `POD`, `PODBOOK`, `PODI`, `AVATAR`, `DRAGON`,
  `PODLIFE`, `PODAUDIO`, `PODPLUS`, `PODGUI`, `PODWEATHER`, `PODTALK` and `PODRP`; the five storage keys and their
  value formats; dialogue, accepted answers, art, colours, animation durations and CSS values; the frozen `shared/`
  folder (all 81 files byte-identical to Phase 7, including the 69 plush sprites).
- **The Next.js foundation:** `src/`, `public/`, `content/`, `tests/e2e/`, `pnpm-lock.yaml` and the build
  configuration are unchanged. `package.json` only gains four commands. Where ESLint and TypeScript used to skip
  `design/mockups`, ESLint now skips `prototype/`, `tests/prototype/` and `tools/prototype/`, and TypeScript skips
  `prototype` (the prototype is plain browser and Node script, checked by its own suites and its contracts).

## 9. Runtime dependency changes

None. The prototype still has no package dependency, loads nothing from the network and needs no backend or
database: over HTTP every request stays on the local server (section 10). No package was added, removed or updated;
`pnpm-lock.yaml` is byte-identical (SHA-256 `4d02e269…`). The candidate's `node_modules` was restored offline from that
lockfile (`pnpm install --frozen-lockfile --offline --ignore-scripts`: 433 packages, none downloaded), so no
dependency was installed from the internet. The browser suites use `@playwright/test` from the lockfile, as before.

## 10. Test results

Every result below comes from a log in the evidence folder (`logs\`); the screenshots and diff images are in
`runs\`. "Baseline" is the read-only Phase 7 export. Each batch was compared with the baseline before its commit.

### 10.1 Prototype suites over `file://`

| Check | Phase 7 coverage | A (unchanged candidate) | B | C | D (final layout) |
|---|--:|--:|--:|--:|--:|
| Unit tests | 190 | 190 | 190 | 190 | 190 |
| Equivalence scenarios (same as baseline) | 49 | 49 | 49 | 49 | 49 |
| Map-flow checks | 51 | 51 | 51 | 51 | 51 |
| Motion checks (when WebKit runs) | 33 | 33 | 33 | 33* | 33 |
| Roleplay checks (Mama Manu) | 32 | 32 | 32 | 32 | 32 |
| Roleplay-audio checks | 54 | 54 | 54 | 54 | 54 |
| Page errors | 0 | 0 | 0 | 0 | 0 |

The Batch D run is the final `file://` result. It ran through the new `pnpm.cmd run test:prototype` command
(`logs\batch-d-prototype-suite.txt`). Batch E changed no runtime file, test or tool, only documentation (section 3).

\* In Batch C's full run the WebKit browser did not start ("Target page, context or browser has been closed"), so its
10 iPhone checks were reported as SKIPPED and 23 ran. A separate motion run straight afterwards started WebKit and
passed 33 of 33. This is the WebKit launch problem already recorded in Phase 7, not a change in the prototype.

Counts are unchanged from Phase 7 in every batch; no assertion was weakened. The only harness changes are the paths
each moved test computes from its own location.

### 10.2 Prototype over HTTP (the new development server)

The whole suite ran against the candidate served by its own development server (`tools/prototype/serve.mjs`,
`http://127.0.0.1:8080/index.html`), with the baseline served by the same server from its folder on port 8081
(`logs\batch-e-http-suite.txt`):

| Check | Result |
|---|--:|
| Unit tests | 190 of 190 |
| Equivalence scenarios | 49 of 49 the same |
| Map-flow | 51 passed |
| Motion (WebKit ran) | 33 passed |
| Roleplay | 32 passed |
| Roleplay-audio | 54 passed |
| Page errors | 0 |

The nameplate that can change sides over HTTP (section 13) did not move in this run. Two captures needed the
documented retry (section 11).

### 10.3 Asset and reference checks

- Every local `src`, `href` and `url()` in `index.html` and the stylesheets resolves (56 of 56, Batch C).
- Over HTTP, 9 pages (HU and RO, 390, 1366 and 1440 px, map in several weathers and times, the Mama Manu scene):
  no failed request, no request to another origin, every logo and the Baloo 2 font loaded; 58 distinct files were
  requested (Batch C, `logs\batch-c-http-scan.txt`).
- The development server listens on 127.0.0.1 only and serves only the `prototype/` folder: `/../package.json`
  returns 404, and encoded escapes such as `/..%2F..%2Freference%2F` return 403 (Batch D).
- Every path named in the current guides exists: 707 mentions in 15 files, checked again once this report existed
  (`logs\batch-e-doc-paths.txt`). The 18 flags are placeholders (`features/my-feature.js`), names in the `src/` column
  of a table, files in the Phase 7 evidence folder, an archived script and paths described as historical. The paths
  named in this report were checked separately. Each exists, apart from the old paths, the branch names and the
  folder the promotion plan would create.

### 10.4 Next.js foundation

| Check | A | D | E |
|---|---|---|---|
| `pnpm.cmd run lint` | pass | pass | pass |
| `pnpm.cmd run typecheck` | pass | pass | pass |
| `pnpm.cmd run test` (Vitest) | 84/84 | 84/84 (14 files) | 84/84 (14 files) |
| `pnpm.cmd run build` | pass | pass | pass |

Column E is the final state, with this batch's documentation in place (`logs\batch-e-nextjs.txt`).

The build rewrites `next-env.d.ts` (`.next/dev/types` → `.next/types`), as it did before Phase 7.1; the committed file
was restored after each build. The Playwright end-to-end test (`pnpm.cmd run test:e2e`) was not run: it was not part
of the Phase 7 baseline either, and it starts a Next.js development server.

### 10.5 The new commands

`pnpm.cmd run test:prototype:unit` (190/190), `pnpm.cmd run export:prototype --dry-run --out <folder>` (validation of
128 files; pnpm passes the arguments through without `--`) and `pnpm.cmd run dev:prototype --port 8091` (served the
page, the stylesheets, the font, the logos and the scripts; refused paths outside `prototype/`) were each run once.
The Batch D full suite ran through `pnpm.cmd run test:prototype`.

### 10.6 Integrity of everything that had to stay unchanged

This was checked with `p71-integrity.mjs` (in the evidence folder's `scripts\`) after the last browser run, and again
after the Batch E commit. The script re-hashes each folder against the SHA-256 manifests taken before Phase 7.1 began
(`logs\batch-e-integrity.txt`, `logs\batch-e-integrity-final.txt`):

| What | Result |
|---|---|
| `D:\Development\POD`: every file outside `.git`, `node_modules` and `.next` | 556 of 556 unchanged |
| `D:\Development\POD-phase7-refactor` | 321 of 321 unchanged; `git status` clean |
| The folders next to the repository: `POD-DEMO`, `POD-DEMO-OPUS`, `POD-DEMO-tools`, `POD-RICHIE-DEMO-20261209-224255` and its `.zip`, `POD-RICHIE-WEB-20261210-013615`, `POD-design-lab-backup-2026-12-07` | Every file unchanged (20, 20, 4, 102 and the zip, 99, 163) |
| The baseline export (`baseline-app` in the recovery backup) | 130 of 130 unchanged |
| `D:\Development\POD-backups` | All 2,768 earlier files present and unchanged. Added: the recovery backup, the evidence folder and the new export. |
| `D:\Development\POD\.git`, the shared repository | Added: the objects of the Phase 7.1 commits, the new branch and its reflog, and the registration of the `POD-clean` worktree (7 files). Changed: only Git's commit-graph, an index of the commits that Git derives from its objects and maintains by itself (below). Every other earlier file is present and unchanged. `git fsck` and `git commit-graph verify` pass. |
| Git status of `D:\Development\POD` | ` M DECISIONS.md`, ` M PROGRESS.md`, `?? PHASE_5_ROLEPLAY_MASTER_PROMPT.md`, `?? design/`, as before |
| References | Every reference in the pre-Phase 7.1 bundle is unchanged: `main` `29169bd`, `refactor/phase-7-modular-architecture` `d4efbc8`, the tag `phase-7-baseline`, the Phase 7 worktree's HEAD and the two Codex checkpoint references. Added: `refactor/phase-7.1-project-consolidation`. No remote, no stash. |
| The candidate's tracked files | 295 files, with this report. No private-looking path, email address, credential-like assignment or user-profile path. Ignored and untracked: only `.next/`, `node_modules/` and `tsconfig.tsbuildinfo`. |

**Git's commit-graph.** Git keeps this speed-up index in `.git\objects\info\commit-graphs\` and rewrites it by itself.

- Before Phase 7.1 it held two layer files, written at 04:18 and 14:54.
- Git added two layers during Phase 7.1, at 18:15 and 18:59.
- At 20:10, right after the Batch E commit, Git merged all four into one new file. The two earlier layer files are
  therefore gone, and the chain file that lists the layers changed.

Nothing is lost. Git rebuilds the index from the commit objects, every object is present, and the backup's
`original-git-dir` keeps the earlier files byte for byte. The follow-up commit was made with Git's automatic upkeep
switched off (`-c maintenance.auto=false`), so that it would not rewrite the index again.

The check's first run flagged the Phase 7 worktree's HEAD as missing, because `git for-each-ref` does not list a
worktree's own HEAD. The corrected check reads that HEAD directly and finds it at `d4efbc8`. Both logs are kept
(`batch-e-integrity-first-run.txt`).

## 11. Visual comparison evidence

- **49 equivalence scenarios** (`tests/prototype/equivalence/scenarios.cjs`), the same as in Phase 7: world selection;
  the map after 0, 3, 6, 7 and 9 lessons; phone (360, 390, 412 px) and desktop (1366, 1440 px) widths; night, dusk
  rain, dawn fog, snow, storm, wind and cloudy weather; the four seasons and the festive-off winter; Romanian; reduced
  motion and calm mode; the bridge stage; the checkpoint sheets (current, locked, level test); the sound and motion
  settings (phone and desktop); the avatar studio; the chest sheets (chest, cosmetic, collected); a lesson (question,
  wrong answer, done, back on the map); Podi's evolution preview and stage 5; the practice, opportunities and profile
  tabs; and the Mama Manu scene (hub, legacy talk, awaiting an answer, retry after a wrong answer, completed, and at
  360 × 640). Each compares the markup, the page classes, the geometry of the key boxes and the pixels of the
  candidate with the baseline. For the candidate, all 49 are identical in every batch over `file://`, and over HTTP
  in Batch E. The only translation applied is the logo folder
  (`assets/brand/` in the candidate is read as `../../assets/brand/` in the baseline), and the check also requires
  every logo to load.
- **Before/after screenshots: 38 pairs** (`runs\batch-e-capture\`; open its `index.html` for the side-by-side sheet,
  `RESULTS.txt` for the figures). Each pair opens the baseline and the candidate over `file://` at the same address
  and window size and repeats the same steps. Each shot is in Hungarian or Romanian, at 390 px (phone) or 1366/1440 px
  (desktop). The 38 cover:
  - world selection;
  - the map at first start and fully unlocked;
  - the village, fields, riverbank and town regions;
  - day, night, rain and snow at night;
  - the current checkpoint and its sheet;
  - the phone navigation and the desktop side rail;
  - a treasure chest on the map and its sheet;
  - the avatar studio and the progress profile;
  - Podi as an egg, as a young dragon and in the evolution preview;
  - the last frame of the bridge cinematic;
  - the Mama Manu scene (hub, restaurant, a correct answer, a wrong answer, the sauce and payment steps, completion);
  - the sound and motion settings;
  - the Design Lab panel.

  35 pairs are pixel-identical. In every pair both copies made the same number of requests, with no page error and no
  failed or outside request. The other three were investigated (`logs\batch-e-capture-*.txt`):

  | Pair | First capture | What it is | Verdict |
  |---|---|---|---|
  | `01-worlds-hu-390` | 50 of 329,160 pixels differ, by at most 13 of 255 levels | Anti-aliasing on the outline of Podi's egg in the first world card. Two loads of the baseline itself differ in exactly these 50 pixels with the same values (`runs\batch-e-capture-self-2`). Recaptures of the candidate gave 19 pixels, then 0. | Rendering variation of the baseline itself |
  | `17-hud-rail-ro-1366` | 23 of 1,229,400 pixels, at most 14 levels | The right post of the bridge drawing in the rail's bridge card, and its left edge. Two baseline loads differ in exactly these 23 pixels. Both recaptures of the candidate were identical. | Rendering variation of the baseline itself |
  | `38-design-lab-panel-ro-390` | Pixel-identical; 12 running animations before, 11 after | The extra animation is the 750 ms slide-in of the "jump to the current lesson" button, which starts when the page scrolls. The capture counts at 900 ms, sometimes before the slide-in ends. Sampled from 300 to 2000 ms, both copies show 11, 12 or 13 from run to run and settle on the same 11 continuous animations. | Timing of the count, not a difference |

  No change in the candidate explains any of the three: each also varies between loads of the unchanged baseline.
- **Motion settings** (same file): five combinations of the device's reduced-motion preference and the game's motion
  and detail settings (automatic, Rich, Calm, Lite). Each gives the same number of running animations (252, 0, 252,
  0, 100) and the same page classes in both copies.
- **Saved data** (same file): five storage keys are seeded with non-default values before the page loads. Both copies
  keep the same stored values and read back the same page classes and audio settings. The map and the roleplay hub
  render the same markup from them.
- **Sound** is covered by the roleplay-audio suite (54 checks, section 10) and by the audio settings read back above.
- **Rendering noise, kept apart from real changes.** `compare.cjs` captures a scenario again (up to twice) only when
  its markup and geometry already match, and it names every such retry. The retries in Phase 7.1:

  | Run | Scenario | First capture | Result |
  |---|---|---|---|
  | A (unchanged candidate) | none | | |
  | B | `rp-retry-390` | a character blinked (roleplay characters blink at random) | eyes matched on attempt 3 |
  | C | none | | |
  | D | `chest-collected-390` | 7 pixels differed by 1 colour level (anti-aliasing noise) | pixel-identical on attempt 2 |
  | D | `rp-retry-390` | a character blinked | eyes matched on attempt 2 |
  | E, over HTTP | `map-done3-day-storm-390` | 2 pixels differed (max 4 colour levels; anti-aliasing noise) | pixel-identical on attempt 2 |
  | E, over HTTP | `rp-awaiting-390` | a character blinked | eyes matched on attempt 2 |
  | E, the export over HTTP | none | | |

  No scenario needed more than the two retries the method allows. Apart from the case below, none differed in markup
  or geometry.
- **The one difference over HTTP: lesson 6's plaque.** In the full suite against the new export over HTTP, scenario
  `settings-desktop-1366` differed in one thing only. Lesson 6's plaque stood left of its checkpoint in the baseline,
  and right of it and 10 px lower in the export. This is the limitation Phase 7 recorded (section 13). The placement
  code (`features/nameplates.js`) is byte-identical in both copies. It measures the drawn map, then solves again when
  the Baloo 2 font finishes loading, so the result depends on when the font arrives. Over HTTP that moment varies.
  - **Font timing:** the font was delayed on purpose, and nothing else. Both copies then placed all nine plaques
    identically. Lesson 6's plaque went left when the font came at once, and right and 10 px lower when it came 50 ms
    or more late: exactly the variant the suite caught (`logs\batch-e-export-nameplate-fontdelay.txt`).
  - **Repeats:** the scenario ran 28 more times over HTTP. The compare tool always loads its reference first and its
    candidate second (logs `batch-e-export-http-recheck.txt`, `batch-e-baseline-self-http.txt` and
    `batch-e-export-order-test.txt`):
    - Baseline first, export second: 1 difference in 8 runs, with the export's plaque on the right.
    - Export first, baseline second: 1 difference in 5 runs, this time with the baseline's plaque on the right.
    - Each copy compared with itself: no difference in 15 runs.

    The right-hand placement appeared in both copies, always in the copy loaded second. Single page loads of each copy
    (62 in all, with each copy also loaded alternately) put the plaque on the left every time
    (`logs\batch-e-export-nameplate-*.txt`).
  - **Over `file://`**, where the font is read at once, the export is identical to the baseline in all 49 scenarios
    (section 12).

## 12. Export verification

The new standalone export is `D:\Development\POD-backups\20261212-phase7.1-standalone-export\`, made with
`pnpm.cmd run export:prototype --out <folder> --readonly` from commit `88b6897`. The Batch E commit changes only
documentation, so the exported runtime is the same at the branch tip. Its files are marked read-only. It was not
deployed anywhere.

| Check | Result |
|---|---|
| The export tool's own validation | 128 runtime files (2,572 KB). Every allowlisted file is present and nothing else is exported. Every `src`, `href` and `url()` resolves inside the export. No file contains an email address, a credential-like assignment, a Windows drive path or a `/reference/` path (`logs\batch-e-export.txt`). |
| Manifest | `EXPORT-MANIFEST.json` records the tool version (2), the commit, the branch, 0 uncommitted files under the source, and the size and SHA-256 of each of the 128 files. |
| Reproducible | A second export of the same commit gives the same manifest apart from the export time (`logs\batch-e-export-reproducible.txt`). |
| Same as the Phase 7 export | `p71-export-compare.mjs` first re-hashes both folders against their manifests, then compares the 128 runtime files with the baseline export. 126 are byte-identical; the other 2 differ only in the path lines listed in section 8 (`logs\batch-e-export-compare.txt`). |
| Contents | Only runtime files: `index.html`, `book.js`, the folders `app`, `art`, `assets`, `config`, `engines`, `features`, `i18n`, `roleplay`, `shared`, `styles` and `ui`, and the manifest. It has no guide, test, tool, type contract, `README.md`, Git metadata, private reference or secret (`logs\batch-e-export-contents.txt`). |
| Over HTTP | Served by `serve.mjs --root <export>` on 127.0.0.1:8080: 9 pages loaded with no failed request and no request to another origin; every logo and the Baloo 2 font loaded; 58 distinct files were requested (`logs\batch-e-export-http-scan.txt`). Paths outside the export return 404 or 403 (`logs\batch-e-export-probes.txt`). |
| Full suite over HTTP | The export was served on 8080 and the baseline on 8081 (`logs\batch-e-export-http-suite.txt`). Unit 190/190; map-flow 51; motion 33 (WebKit ran); roleplay 32; roleplay-audio 54; 0 page errors. Equivalence: 48 of 49 scenarios the same at the first capture, with no retry. The 49th, `settings-desktop-1366`, differed only in the side of lesson 6's plaque, which is the known HTTP limitation (section 11). Because of that scenario the suite's exit code is 1. |
| Over `file://` | The export folder compared with the baseline, both opened as files: 49 of 49 scenarios the same at the first capture, with no retry (`logs\batch-e-export-file-equivalence.txt`). |

## 13. Existing limitations

Three limitations come from earlier phases and are unchanged. Four follow from the move itself.

**From earlier phases:**

- **Nameplates over HTTP:** served over HTTP, lesson 6's plaque can land on either side of its checkpoint from one
  load to the next, in the baseline too (Phase 7 finding, `docs/prototype/TESTING.md`). Its side depends on when the
  font finishes loading. It showed once in the final suite against the export (section 11). The equivalence check is
  exact over `file://`.
- **Browsers:** the suites run headless Chromium and headless WebKit. Headless WebKit is not Safari, and no real
  iPhone or Android device was used in Phase 7.1. WebKit sometimes fails to start on this machine (section 10.1,
  `docs/prototype/TESTING.md`).
- **Storage key names** keep their Design Lab names (`pod.design-lab.…`) on purpose (section 4, `AGENTS.md`).

**From the move.** D-035 in `DECISIONS.md` records the first three; the guides also describe the first two.

- **The Design Lab panel's three style-comparison links** (`book.js`, `labCard`) point at `../concept-a-evolution/`,
  an earlier variant that is now archived. In the clean project they lead to a missing page, as they already did in
  every standalone export (`docs/prototype/START_HERE.md`). The variant still opens from the archive:
  `D:\Development\POD-archive\historical-designs\design-lab\mockups\concept-a-evolution\index.html`.
- **The plush build page** (`prototype/shared/plush/build.html`) only works in the archived Design Lab layout, because
  it loads `concept-a-evolution/` (`docs/prototype/CODEBASE_MAP.md`). Rebuilding the sprites means working in the
  archived copy.
- **Saved settings and the page address:** browsers keep saved data per address. Settings saved while the game was
  opened at its old `design/mockups/…` address are not visible at `prototype/…`. The keys and formats are unchanged,
  so nothing is lost; the game simply starts with defaults at the new address.
- **Demo folders next to the repository** (`POD-DEMO`, `POD-DEMO-OPUS`, `POD-DEMO-tools`, `POD-RICHIE-…`,
  `POD-design-lab-backup-2026-12-07`) were left exactly where they are. `POD-DEMO-tools\export-demo.ps1` reads
  `D:\Development\POD\design` by default and exports the Dragon variant, not the Opus game. This matters only after a
  promotion (section 18).

## 14. Launch commands

From `D:\Development\POD-clean` (after promotion: `D:\Development\POD`), in PowerShell:

```powershell
pnpm.cmd run dev:prototype                  # the game at http://127.0.0.1:8080/  (this computer only; Ctrl+C stops it)
start prototype\index.html                  # or open the file directly: no server, no build
pnpm.cmd run test:prototype:unit            # the game's unit tests (a few seconds)
pnpm.cmd run test:prototype                 # unit tests and every browser suite (about 20 minutes)
pnpm.cmd run export:prototype --out D:\Somewhere\pod-export   # a standalone copy (a new folder outside the repository)

pnpm.cmd dev                                # the Next.js application at http://localhost:3000/hu
pnpm.cmd check                              # the application: lint, typecheck, unit tests, production build
```

To compare the game with the Phase 7 baseline, set the reference before the suite (PowerShell):

```powershell
$env:POD_REF_APP = 'file:///D:/Development/POD-backups/20261212-152446-pre-phase7.1-consolidation/baseline-app/mockups/concept-a-book-dragon-opus/index.html'
pnpm.cmd run test:prototype
```

## 15. Developer workflow

1. Read `README.md`, then `docs/prototype/START_HERE.md` (game) or the project documents (application).
2. Find the module in `docs/prototype/CODEBASE_MAP.md`; follow the recipe in `docs/prototype/EDITING_GUIDE.md` (a UI
   component, an illustration, the map, treasure coordinates, Podi, a lesson, a roleplay scenario).
3. Edit under `prototype/`. Open `prototype/index.html` (or `pnpm.cmd run dev:prototype`) and check the change in HU
   and RO, at 360 and 390 px and on desktop.
4. Run `pnpm.cmd run test:prototype:unit`, then `pnpm.cmd run test:prototype` with `POD_REF_APP` set when the change
   must not alter the picture.
5. Commit explicit paths with a Conventional Commit message (`AGENTS.md`). To share the game, make an export with
   `pnpm.cmd run export:prototype --out <folder>`; deploying it is always a separate, approved step.

## 16. Rollback

- **Today nothing needs rolling back.** The original folder, the Phase 7 worktree, `main` and the Phase 7 branch are
  as they were; the candidate is a separate folder on its own branch.
- **To drop the candidate** (only with approval): remove the worktree with `git worktree remove D:\Development\POD-clean`
  (Git refuses if it holds uncommitted work) and keep or delete the branch. The archive and the backups stay.
- **To go back inside the candidate:** each batch is one or two commits (section 3). `git revert` undoes commits
  without rewriting history (newest first, because each batch builds on the one before); `git switch --detach <commit>`
  shows an earlier state.
- **Full restore:** `RESTORE.md` in the recovery backup restores the original folder, its `.git` and the Phase 7
  worktree exactly (tested), or recreates the repository from the Git bundle.
- **After a promotion:** the plan in section 18 ends with its own rollback steps.

## 17. Remaining risks

- **Promotion is the only risky step left**: it moves `main` and folders. The plan below keeps every step reversible
  and verifies each one.
- **The demo export script** (`POD-DEMO-tools\export-demo.ps1`) still reads `D:\Development\POD\design` by default.
  Once the original folder's `design\` moves to the archive, run it with `-Source` pointing at the archive copy.
- **Saved settings in browsers** stay at the old address (section 13).
- **Line endings:** this machine sets `core.autocrlf=true` for every repository, so a normal Git checkout writes
  Windows line endings. The candidate was made without that conversion, so its files match the baseline byte for
  byte. The suites pass with either line ending; byte comparisons need the same setting.
- **No real-device test** has been done for this phase (or Phase 7). Check a real iPhone and Android phone before any
  release.
- **Approvals still open** for the prototype itself (D-033, D-034 and D-035 are Proposed): Phase 7.1 changes none of
  their content.

## 18. Promotion plan (approved and carried out on 2026-12-12)

This plan made the clean project the active `D:\Development\POD`. **The owner approved it, and it was carried out on
2026-12-12** as written, with two changes the owner asked for: the stash has a fuller name (`phase-7.2 promotion
(2026-12-12): …`), and step 6 ran targeted smoke tests instead of `pnpm.cmd check` and the full `test:prototype`
(listed in `PROGRESS.md`). Logs: `D:\Development\POD-backups\20261212-phase7.2-promotion\`. The steps marked
"separate approval" still need their own.

**Approach.** The Git repository stays where it is (`D:\Development\POD\.git`). It holds the registrations of the
two other worktrees, the reflogs and the local configuration, so moving or re-creating it would break or lose them.
Instead, `main` moves forward to the approved commit inside the original folder, and the original folder's untracked
leftovers move into the archive. Every step can be undone (see "Rollback of the promotion" below).

What happens to each part of `D:\Development\POD`:

| Today | In the plan |
|---|---|
| Tracked files, `main` at `29169bd` | `main` fast-forwards to the approved Phase 7.1 commit (no merge commit: `29169bd` is its ancestor). |
| ` M DECISIONS.md`, ` M PROGRESS.md` (uncommitted) | Put in a Git stash first, so nothing is discarded. Their content is already in the branch (commit `f4a0ddb`, identical apart from line endings) and in the backup (`git\original-tracked-changes.patch`). |
| `?? design/` (452 files, untracked) | Moved, not deleted, to `D:\Development\POD-archive\retired-working-files\design\`. Verified copies are already in the archive. |
| `?? PHASE_5_ROLEPLAY_MASTER_PROMPT.md` | Moved to `D:\Development\POD-archive\retired-working-files\` (private). |
| `reference/` (ignored, private) | Stays. `AGENTS.md` expects it there, and Git ignores it. |
| `node_modules/` (ignored) | Stays: the lockfile is unchanged, so it still matches. |
| `.next/`, `test-results/`, `tsconfig.tsbuildinfo` (ignored) | Stay; the next build, test or typecheck rewrites them. |
| Worktrees `POD-clean`, `POD-phase7-refactor` | Stay registered and working. |

**Steps** (PowerShell; `$B` is the recovery backup):

```powershell
$B = 'D:\Development\POD-backups\20261212-152446-pre-phase7.1-consolidation'
$R = 'D:\Development\POD-archive\retired-working-files'

# 1. Preconditions. Close editors, terminals and servers that use the three folders. Then check that nothing has
#    changed since this report; stop if any check differs.
node "$B\scripts\p71-tree.mjs" verify D:\Development\POD "$B\manifests\original-checkout.sha256" --exclude .git,node_modules,.next
git -C D:\Development\POD status --short        # M DECISIONS.md, M PROGRESS.md, ?? PHASE_5_ROLEPLAY_MASTER_PROMPT.md, ?? design/
git -C D:\Development\POD-clean status --short  # nothing
git -C D:\Development\POD-clean log -1 --oneline   # the commit the owner approved

# 2. A fresh bundle of every ref, beside the existing backups.
git -C D:\Development\POD bundle create D:\Development\POD-backups\pre-promotion-all-refs.bundle --all

# 3. Keep the two uncommitted edits in a stash (not discarded).
git -C D:\Development\POD -c core.autocrlf=false stash push -m "pre-7.1 uncommitted DECISIONS and PROGRESS" -- DECISIONS.md PROGRESS.md

# 4. Move main forward. Git refuses if anything would be overwritten; no committed path overlaps design\ or the prompt.
#    -c core.autocrlf=false writes the files with the candidate's line endings, byte-identical to what was tested.
git -C D:\Development\POD -c core.autocrlf=false merge --ff-only refactor/phase-7.1-project-consolidation

# 5. Move the untracked leftovers into the archive (same drive: a rename) and verify them there.
New-Item -ItemType Directory $R | Out-Null
Move-Item D:\Development\POD\design $R\design
Move-Item D:\Development\POD\PHASE_5_ROLEPLAY_MASTER_PROMPT.md $R\
node "$B\scripts\p71-tree.mjs" verify "$R\design" D:\Development\POD-archive\manifests\historical-designs--design-lab.sha256 --exclude reviews
node "$B\scripts\p71-tree.mjs" verify "$R\design\reviews" D:\Development\POD-archive\manifests\historical-reviews--design-reviews.sha256

# 6. Verify the promoted folder.
cd D:\Development\POD
git status --short                       # nothing
pnpm.cmd check                           # lint, typecheck, Vitest, build
git -c core.autocrlf=false restore next-env.d.ts   # the build rewrites this file, as it always has
$env:POD_REF_APP = "file:///$($B -replace '\\','/')/baseline-app/mockups/concept-a-book-dragon-opus/index.html"
pnpm.cmd run test:prototype              # expect unit 190, equivalence 49, map-flow 51, motion 33, roleplay 32, audio 54
```

Then record the decision: mark D-035 Accepted in `DECISIONS.md` and add the promotion to `PROGRESS.md` (one commit on
`main`).

**Later, each with separate approval:**

- **Remove the candidate worktree** once the promoted folder has been used for a while (it then duplicates it):
  `git -C D:\Development\POD worktree remove D:\Development\POD-clean`. Git refuses if it holds uncommitted work; its
  `node_modules` is reproducible. The branch can stay.
- **The Phase 7 worktree**: keep it, or remove it the same way. Its committed content stays in Git (`d4efbc8`) and its
  10 ignored screenshots are in the backup.
- **The demo script**: for the next Dragon demo update, run
  `export-demo.ps1 -Source D:\Development\POD-archive\historical-designs\design-lab` (the archived Design Lab has the
  same layout), or change its default. It is outside the repository and was not touched.
- **The demo folders** (`POD-DEMO…`, `POD-RICHIE-…`): first confirm which folder each public demo was deployed from,
  then decide whether to move them under `D:\Development\POD-archive\old-demo-exports\`.

**Rollback of the promotion** (if something is wrong after steps 3 to 5):

```powershell
cd D:\Development\POD
Move-Item "$R\design" D:\Development\POD\design
Move-Item "$R\PHASE_5_ROLEPLAY_MASTER_PROMPT.md" D:\Development\POD\
git switch --detach                       # leave main; no file changes
git branch -f main 29169bd                # main back where it was (the Phase 7.1 commits stay on their branch)
git -c core.autocrlf=false switch main    # the 29169bd files come back; design\ is untracked and untouched
git -c core.autocrlf=false stash pop      # the two uncommitted edits come back
git status --short                        # M DECISIONS.md, M PROGRESS.md, ?? PHASE_5_ROLEPLAY_MASTER_PROMPT.md, ?? design/
```

For a byte-exact return (including line endings and file dates), use `RESTORE.md` in the recovery backup instead.
The backups and the archive are kept in every case.

## 19. What changed and what did not

**Changed (in the candidate only, on its own branch):**

- Where the prototype's files live (sections 4 and 5), and the paths in `index.html` and `styles/game-ui.css` that
  follow them.
- Where the prototype's tests and tools live, and the folder each computes from its own location; usage comments.
- The documentation: a new start section in `README.md`, rewritten and updated prototype guides, `prototype/README.md`,
  path updates in `AGENTS.md`, `CLAUDE.md`, `DESIGN_SYSTEM.md`, `MASTER_PLAN.md` and `docs/DEMO_SCOPE.md`, D-035
  (Proposed) in `DECISIONS.md`, a Phase 7.1 entry in `PROGRESS.md`, this report and the checklist.
- Four commands in `package.json`; two ESLint ignores and one TypeScript exclude for the moved folders.
- The export tool (version 2) now exports the `prototype/` layout: `index.html` at the export's root is the game
  itself.

**Not changed:**

- The game's appearance, animations, gameplay, sound, dialogue, accepted answers, art, colours, durations and CSS
  values; its modules, browser objects, script order, storage keys and saved-data formats.
- The Next.js application (`src/`, `public/`, `content/`), its tests and its dependencies (`pnpm-lock.yaml`).
- The original folder `D:\Development\POD`: its files, its uncommitted edits, its untracked and ignored files.
- The Phase 7 worktree `D:\Development\POD-phase7-refactor`.
- `main`, the Phase 7 branch and the tag `phase-7-baseline`.
- The demo folders next to the repository, the earlier backups and any Netlify site.
- Nothing was merged, pushed, deployed, installed from the internet or permanently deleted.

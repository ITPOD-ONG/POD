# Onboarding: set-up, team workflow and first day

For a developer joining work on the Opus prototype, on Windows or macOS. It follows the repository's `AGENTS.md`
and `docs/AI_WORKFLOW.md`. Where this file and those disagree, they win.

## What you need

| Tool | Version | Needed for |
|---|---|---|
| Git | a current release | the code |
| Node.js | 26.14.0 (`.node-version` at the repository root) | the tests, the tools and the Next.js app |
| pnpm | 12.26.0 (`packageManager` in `package.json`) | installing the test tools from the lockfile |
| A browser | current Chrome, Edge, Firefox or Safari | looking at the prototype |

To only **look** at the prototype you need nothing: open `prototype/index.html` (see `START_HERE.md`). Node.js and
pnpm are for the tests and the tools.

## Set up on Windows (PowerShell)

```powershell
git clone -c core.autocrlf=input <repository-url> POD
cd POD
node.exe --version          # v26.14.0
pnpm.cmd --version          # 12.26.0
pnpm.cmd install --frozen-lockfile
pnpm.cmd exec playwright install chromium webkit
```

- **Use the `.cmd` launchers** (`pnpm.cmd`, `npm.cmd`). PowerShell may block the `.ps1` shims. The repository README
  documents this, and no execution-policy change is needed.
- **Environment variables** for one session: `$env:POD_APP = 'file:///C:/…/index.html'`.
- **Line endings.** The repository stores text files with LF, and `.editorconfig` asks editors for LF. Git for
  Windows converts to CRLF on checkout by default (`core.autocrlf=true`), and `-c core.autocrlf=input` in the clone
  command above turns that off for this clone only. The prototype and its tests also work with CRLF files, but a
  commit should never turn a whole file into CRLF: check with `git diff --stat` before you commit.
- **WebKit** sometimes fails to launch on Windows (exit code `0xC0E90002`). The iPhone run of the `motion` suite is
  then reported as SKIPPED, never as passed. Check Safari behaviour on a Mac or a real iPhone.

## Set up on macOS (Terminal)

```sh
git clone <repository-url> POD
cd POD
node --version              # v26.14.0
pnpm --version              # 12.26.0
pnpm install --frozen-lockfile
pnpm exec playwright install chromium webkit
open prototype/index.html
```

- **Environment variables** for one command:
  `POD_REF_APP=file:///Users/…/pod-reference/index.html node tests/prototype/run-all.mjs`.
- **WebKit** runs natively, so the iPhone runs of the `motion` suite work here. Check real Safari too.
- **Letter case.** macOS and Windows ignore letter case in file names by default, but Linux web servers do not.
  Every `src`, `href` and `url()` must match the file name exactly. They all match today.

If Node.js or pnpm is missing or at another version, install the pinned versions with your usual tool. Do not
change global installations or rerun the project's bootstrap commands (README, "Application development").

## Check that everything works

From the repository root (on macOS, `pnpm` instead of `pnpm.cmd`):

```sh
pnpm.cmd run test:prototype:unit                  # about a second; every test passes
node tests/prototype/run-all.mjs --only map-flow  # a browser suite, about two minutes
pnpm.cmd run dev:prototype                        # then open http://127.0.0.1:8080/ (Ctrl+C stops it)
```

`TESTING.md` explains every suite and the equivalence check.

## Working as a team of two

This section is for two people working on the prototype at the same time: a **frontend developer** (art, motion,
interface, copy) and a **backend developer** (stored data, contracts, the move to production). The rules below
keep them from overwriting each other's work.

1. **Agree who owns which files before you start** (`docs/AI_WORKFLOW.md`, "Parallel-work protocol"). A suggested
   split, to confirm together:

   | Owner | Files |
   |---|---|
   | Frontend | `art/`, `features/`, `ui/`, the stylesheets, `roleplay/rp-art.js`, `roleplay/rp-ui*.js`, scenario choreography |
   | Backend | `contracts/`, `config/storage.js`, `roleplay/rp-store.js`, `docs/prototype/BACKEND_INTEGRATION.md`, production `src/storage/` and `src/domain/` |
   | Both, with a handoff | `book.js`, `index.html`, `tools/prototype/export-allowlist.mjs`, `tests/prototype/unit/load.mjs`, `tests/prototype/unit/namespace.unit.mjs`, `config/*.js`, `i18n/strings.js` |

   The shared files in the last row are where conflicts happen. Tell the other person before you edit one, and keep
   the edit short.
2. **One branch per task**, named after the work (`feat/…`, `fix/…`, `docs/…`). For two tasks at once, use a second
   worktree (`git worktree add ../POD-<task> -b feat/<task>`). A worktree has no `node_modules`, so point
   `POD_NODE_MODULES` at the main checkout's (`TESTING.md`, "Setup").
3. **Agree the contract first.** When a change crosses the line between you (a new stored value, a new field in
   the scenario format, a new public member), write or change the type in `contracts/*.d.ts` first and agree it.
   Then implement both sides. `tests/prototype/unit/contracts.unit.mjs` fails until code and type agree.
4. **Small commits** with Conventional Commit messages (`feat(design-lab): …`, `fix(design-lab): …`). Stage
   explicit paths, never `git add .`. Before every commit, read `git diff --cached --name-only` and run
   `git diff --cached --check`.
5. **Before you hand over**, run the unit tests and the browser suite for your area. For a refactor, also run the
   equivalence check. Hand over with the changed files, what changed for the learner, the test results and, for
   visible changes, screenshots at 360 or 390 px and on desktop, in Hungarian and Romanian.
6. **The second person reviews and integrates.** They merge, run the full suite (`pnpm.cmd run test:prototype`) on the
   combined result, and fix any documentation the two changes left out of step.

Never push, create a remote, deploy, or install new dependencies without the project owner's approval (`AGENTS.md`).

## Your first day

1. Open the prototype and take the tour in `START_HERE.md`. Try the addresses listed there.
2. Read `ARCHITECTURE.md`, then skim `CODEBASE_MAP.md`.
3. Run the unit tests and one browser suite.
4. Practise on a throwaway branch: change one string in `i18n/strings.js` in both languages, run the unit tests,
   look at the result, then delete the branch.
5. Then read the guide for your area:
   - **Frontend:** `EDITING_GUIDE.md`, `GAME_ENGINE.md`, `ROLEPLAY_ENGINE.md`, `AUDIO_ENGINE.md`, the repository's
     `DESIGN_SYSTEM.md`.
   - **Backend:** `BACKEND_INTEGRATION.md`, `contracts/*.d.ts`, the repository's `docs/ARCHITECTURE.md` and
     `src/storage/`. `ARCHITECTURE.md` here has a section for developers who know Angular.

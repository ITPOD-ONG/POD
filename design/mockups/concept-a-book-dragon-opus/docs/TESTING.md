# Testing the Opus prototype

The prototype has three test layers. Each one answers a different question:

| Layer | Question it answers | Runner | Browser |
|---|---|---|---|
| **Unit** (`tests/unit/*.unit.mjs`) | Do the data and pure modules keep their rules? (map geometry, treasure rule, growth tables, storage keys, HU/RO parity) | `node --test` | no |
| **Equivalence** (`tests/equivalence/`) | Does the app look and render **exactly** like a reference copy? (markup, element geometry, pixels) | Playwright | Chromium |
| **Regression** (`tests/regression/*.plan.cjs`) | Do the features still **work**? (lessons, XP, bridge, regions, chests, layout, language, keyboard, weather, motion settings, roleplay, audio) | Playwright via `tests/harness/drive.cjs` | Chromium (and WebKit where available) |

Use unit tests while you edit. Run equivalence before and after any refactoring: it proves that nothing visible
changed. Run regression before you commit.

## Setup (once)

1. Install Node.js. The version is in `.node-version` at the repository root (26.14.0).
2. At the repository root, run `pnpm install`. This installs `@playwright/test` (1.65.2), which the browser
   suites use. The prototype itself has no dependencies.
3. Install the Chromium build that Playwright uses: `pnpm exec playwright install chromium`.

The suites find `@playwright/test` through normal Node resolution from the repository. If they run from a folder
without `node_modules` (for example a separate Git worktree), set `POD_NODE_MODULES` to a `node_modules` folder that
contains it.

## Run everything

From `design/mockups/concept-a-book-dragon-opus/`:

```sh
node tests/run-all.mjs                          # unit + equivalence (if POD_REF_APP is set) + all browser suites
node tests/run-all.mjs --only unit              # only the unit tests (about a second)
node tests/run-all.mjs --only map-flow,motion   # selected browser suites
```

`run-all.mjs` prints a summary table and exits with a non-zero code if any check failed. A check it could not run is
listed as **SKIPPED**. A skipped check never counts as a pass.

## Run one layer

```sh
# unit tests
node --test "tests/unit/*.unit.mjs"

# one regression suite (optional: an output folder for screenshots, and a run name to run only that run)
node tests/harness/drive.cjs tests/regression/map-flow.plan.cjs tests/output/map-flow
node tests/harness/drive.cjs tests/regression/map-flow.plan.cjs tests/output/map-flow chests

# equivalence: candidate (POD_APP) against reference (POD_REF_APP)
node tests/equivalence/compare.cjs --out tests/output/eq
node tests/equivalence/compare.cjs --only worlds-390,chest-sheet-390
node tests/equivalence/compare.cjs --self        # compares the reference with itself: checks that the scenarios are deterministic
```

Environment variables (PowerShell: `$env:NAME = 'value'`; macOS/Linux: `export NAME=value`):

| Variable | Meaning | Default |
|---|---|---|
| `POD_APP` | URL of the app under test | this checkout's `index.html` as a `file://` URL |
| `POD_REF_APP` | URL of the reference copy for the equivalence check | not set: equivalence is skipped |
| `POD_NODE_MODULES` | `node_modules` folder that contains `@playwright/test` | normal Node resolution |

## Making a reference copy for the equivalence check

Export the known-good version to a folder **outside** the repository, once:

```sh
# in a checkout of the known-good commit (for Phase 7: tag phase-7-baseline)
node design/mockups/concept-a-book-dragon-opus/tools/export-standalone.mjs --out ../pod-reference --readonly
```

Then point `POD_REF_APP` at `file:///…/pod-reference/mockups/concept-a-book-dragon-opus/index.html`. Phase 7 already
made one: `D:\Development\POD-backups\20261211-171418-pre-phase7-modular\reference-app\` (read-only).

## Testing a standalone export over HTTP

The suites can test any copy by URL, so an export can be checked exactly as a reviewer will open it. Serve the
export and the reference on two ports (two terminals; each server is read-only and listens on this computer only),
then run everything from this folder in a third terminal:

```sh
node tools/serve.mjs --root <export folder> --port 8080
node tools/serve.mjs --root <reference folder> --port 8081

# PowerShell: $env:POD_APP = '…'; macOS/Linux: export POD_APP=…
POD_APP=http://127.0.0.1:8080/mockups/concept-a-book-dragon-opus/index.html
POD_REF_APP=http://127.0.0.1:8081/mockups/concept-a-book-dragon-opus/index.html
node tests/run-all.mjs --out <a scratch folder>
```

The unit tests always read this checkout's source files, not the served copy. The export tool's manifest
(`EXPORT-MANIFEST.json`, a SHA-256 for every file) shows whether an export matches the commit it was made from. Stop
each server with Ctrl+C.

**Over HTTP the equivalence check is not fully deterministic.** In `map-done3-day-1366` the plaque of lesson 6 lands
left or right of its checkpoint from one load to the next: in the Phase 7 runs the reference copy compared with
itself over HTTP differed in 3 of 5 runs, while over `file://` both copies were stable (8 of 8 loads alike). The
likely cause, from reading the code (not proven): the nameplate solver measures villagers and animals where they are
at that moment, and solves again when the bundled font has loaded, which over HTTP happens at a slightly different
moment on each load. So: use `file://` for the equivalence check. If an HTTP run reports a difference that is only a
plaque's side (`data-pl`, `--pdy`), run `compare.cjs --self` against the reference over HTTP to see the same
variation there.

## What makes the results deterministic

- Map state comes from URL parameters, not from storage: `world=ro0`, `done=0–9` (lessons completed), `stage`,
  `time` (`dawn|day|dusk|night`), `wx` (weather), `season`, `festive`, `lang`, `calm`. The regression and equivalence
  scenarios set every one they depend on.
- Pixel comparisons use `animations: 'disabled'`, so CSS animations are frozen at their end state.
- Geometry is rounded to 0.5 px before it is compared.
- Roleplay scenes run on a `requestAnimationFrame` clock, so per-frame `transform`, inline `style` and mouth-shape
  attributes are removed before roleplay markup is compared (`VOLATILE` in `tests/equivalence/compare.cjs`). Their
  pixels are not compared. A frozen, seeded scene clock would allow an exact comparison; it is proposed in
  `docs/REFACTOR_REPORT.md` (next steps) and needs approval, because it changes the engine.

## Type contracts

`contracts/*.d.ts` describe the prototype's public objects (`PODBOOK`, `PODAUDIO`, `PODRP`, the scenario format, the
stored values) for the production code and the backend. The page never loads them and the export leaves them out. Two
checks keep them honest:

- **The unit tests** (`tests/unit/contracts.unit.mjs`) compare every declared interface with the object the code
  really builds, in both directions: a member added to the code without a type, or a type for a member that no
  longer exists, fails. They run with the other unit tests.
- **The TypeScript compiler** checks that the declarations themselves are valid. No install is needed in a worktree:
  use the TypeScript of a checkout that has `node_modules` (read-only, nothing is emitted):

  ```sh
  node <checkout>/node_modules/typescript/bin/tsc -p contracts/tsconfig.json   # no output and exit code 0 = valid
  ```

  The repository's own `tsconfig.json` and ESLint setup ignore `design/mockups/`, so these files never affect the
  Next.js checks.

When you change a public member (for example a new director verb or a new field in the scenario format), change the
`.d.ts` file in the same commit.

## Known limitations

- **WebKit:** on the Phase 7 Windows machine the Playwright WebKit build sometimes fails to launch (exit
  0xC0E90002). It failed in the early runs and launched in every run from Batch D step 2 on. When it does not launch,
  the iPhone run of `motion.plan.cjs` is reported as SKIPPED. Headless WebKit is not Safari: check a Mac or a real
  iPhone before release.
- **Headless runs measure correctness, not speed.** Frame rates and device performance cannot be judged from these
  suites. `tools/measure-load.mjs` compares load timings of two copies on one machine (see `docs/PERFORMANCE.md`).
- **Pixel noise:** a few scenarios sometimes differ by a handful of anti-aliased pixels on the first capture
  (rendering noise, more likely while the machine is busy). `compare.cjs` captures again, up to twice, only when the
  markup and geometry already match, and names every recovered attempt in its output.
  `POD_EQ_PIXEL_RETRIES=0` turns the retries off to measure the raw noise.
- **Nameplates over HTTP:** the plaque of a checkpoint can land on either side from one load to the next when the
  page is served over HTTP, in the reference too (see "Testing a standalone export over HTTP"). The equivalence
  check is exact over `file://`.
- **Line endings:** the tests pass with LF and with CRLF files (a Git for Windows checkout may have either).
- **Naming:** do not name prototype test files `*.test.*` or `*.spec.*`. The Next.js Vitest and Playwright setups
  at the repository root would pick them up. Use `*.unit.mjs` and `*.plan.cjs`.

## Adding tests

- **A rule for content editors** (coordinates, treasures, thresholds, copy): add an assertion to
  `tests/unit/config.unit.mjs`, or a new `tests/unit/<area>.unit.mjs`. Load modules with `loadModules()` from
  `tests/unit/load.mjs`. Wrap VM-made arrays in `plain()` before using `deepEqual`.
- **A screen state that must not change visually:** add a scenario to `tests/equivalence/scenarios.cjs`, then run
  `compare.cjs --self` against the reference to check that it is deterministic.
- **A behaviour:** add a run to a `tests/regression/*.plan.cjs` plan. Use `h.ok(name, condition, details)` for each
  check and `h.shot(name)` for evidence screenshots.

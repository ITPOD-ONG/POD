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

## What makes the results deterministic

- Map state comes from URL parameters, not from storage: `world=ro0`, `done=0–9` (lessons completed), `stage`,
  `time` (`dawn|day|dusk|night`), `wx` (weather), `season`, `festive`, `lang`, `calm`. The regression and equivalence
  scenarios set every one they depend on.
- Pixel comparisons use `animations: 'disabled'`, so CSS animations are frozen at their end state.
- Geometry is rounded to 0.5 px before it is compared.
- Roleplay scenes run on a `requestAnimationFrame` clock, so per-frame `transform`, inline `style` and mouth-shape
  attributes are removed before roleplay markup is compared (`VOLATILE` in `tests/equivalence/compare.cjs`). Their
  pixels are not compared. A frozen, seeded scene clock is planned (see `docs/REFACTOR_CHECKLIST.md`).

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

# POD frontend (Angular)

The learner-facing application: Angular 22 with strict TypeScript, standalone components and signals, zoneless,
plain CSS with design tokens, no SSR (D-037, `docs/adr/0003-angular-express-postgresql.md`). It talks only to the API
in `../Backend` (proxied as `/api` in development).

## Run it

Node.js `26.14.0` (`../.node-version`) and npm. The API must be running for the pages that load content (see
`../Backend/README.md`).

```powershell
npm ci                                 # once, from package-lock.json
npm start                              # http://localhost:4200 (proxies /api to http://127.0.0.1:4000)
```

| Address                                                                           | What it shows                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `/`                                                                               | Opens `/worlds`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `/worlds`                                                                         | The world selection                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `/ro-zero/learn`                                                                  | The Learn tab of the Romanian world: the learning map (the Design Lab prototype, ported), with treasures, Podi's growth, the bridge cinematic, the avatar studio, sound and its settings, Talk with Podi, the roleplay. Its address parameters are the prototype's (`lang`, `time`, `wx`, `season`, `done`, `stage`, `calm`, `noscroll`, `festive`, `rp`), and `lab`, which shows the Design Lab card and the time and weather controls in a development build only (D-050: learners never see them). With the learning path (D-038, `../docs/LEARNING_PATH.md`): `steps`, `chapter=start`, and `path=classic` for the map before it. The time of day and the weather are the real ones for the device (D-044); `live=off` shows the map's estimate instead and asks the network and the device for nothing. |
| `/ro-zero/practice`, `/ro-zero/podi`, `/ro-zero/opportunities`, `/ro-zero/social` | The world's other tabs (D-059). `/ro-zero` opens Learn; `/ro-zero/profile` leads to Social (D-072). The parameters work on every tab                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `/map?…`                                                                          | The former address: leads to `/ro-zero/learn` with `world=ro0`, otherwise to `/worlds`, with the rest of the query                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| anything else                                                                     | The 404 page                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Check it

```powershell
npm run lint                           # ESLint (dependency direction features -> shared -> core is enforced)
npm run typecheck
npm run format:check                   # Prettier (npm run format writes)
npm test                               # unit tests (Vitest through the Angular builder)
npm run build                          # production build into dist/pod-frontend/browser
npm run check                          # lint, typecheck, unit tests and build
npx playwright install chromium webkit # once: the browsers the browser tests use
npx playwright test                    # browser tests, 390 px Chromium and 375 px WebKit
```

Playwright starts the API (port 4000) and `ng serve` (port 4300) itself, or reuses ones already running. The API
needs its database with the content imported. Its rate limit (300 requests in 15 minutes per client) is lower than one
full run of both engines needs: set `API_RATE_LIMIT` higher in `Backend/.env` for the run (CI does, for its throwaway
API), or run one engine at a time (`--project=mobile-chromium`, then `--project=mobile-webkit`) and rerun the
timed-out tests with `npx playwright test --last-failed`.

CI (`.github/workflows/ci.yml`, D-058) runs each engine in five parts (`--shard=1/5` to `--shard=5/5`), each in a job
with a runner, a database and an API of its own, one test at a time: two map pages at once starve each other on its
runners until actions time out. The jobs do not start
the dev server: each builds the app once (`npm run build:e2e`, the development build the dev server serves) and
serves it as files (`e2e/offline/serve-dist.mjs`); `$env:POD_E2E_BUILT = '1'` does the same locally, after that build.
A push or a pull request runs the "change" scope (`POD_E2E_SCOPE=change`): every test in Chromium, and in WebKit
every test but `e2e/localization`, which reads the page's text and not its layout. Every Monday, and on demand, CI
runs every test in both engines, as a local `npx playwright test` does. A chosen part of the tests can be run there
on demand (Actions, CI, Run workflow): the scope, a pattern for the tests' titles, how many times each runs, and how
many run at once.

The app is for signed-in learners (D-039). `e2e/auth.setup.ts` runs first and signs one synthetic learner in (it
registers `e2e-learner@pod.test` in the API's database the first time); the other tests start with its session
cookie. For them `e2e/fixtures.ts` answers the session check and the saved progress itself (the learner "has saved"
the map's former starting state, `E2E_MAP_SAVE`, which the reference snapshots were captured from), so every test
starts from the same state and a run asks the API for no more than before. The fixture also marks the device as
having greeted its learner today, so a test starts on the map and not behind Podi's greeting (D-054):
`test.use({ greeting: true })` gives the day's first entry (`e2e/map/map-greeting.spec.ts`), and a test with a clock or
a browser context of its own says so itself (`greetedOn()`, `greetedToday()`). `e2e/auth.spec.ts` uses none of that: it registers,
signs in and out, saves and reads back progress on two devices, plays with the network cut and deletes its account
against the API. It makes 18 registrations and sign-ins per run of both engines, and the API allows 20 in 15 minutes: to run it repeatedly, set
`AUTH_RATE_LIMIT` higher in `Backend/.env`.

`e2e/map/map-snapshots.spec.ts` compares the map, state by state, with reference snapshots: each scenario in
`e2e/map/scenarios.ts` has one per engine (`e2e/map/golden/` for Chromium, `golden-webkit/` for WebKit, captured on
Windows). They were captured from the prototype the map was ported from, and the port matched all of them before the
prototype was removed (D-037). Since the learning path (D-038) these classic scenarios run with `path=classic`, against
the same references. Since the map shows the real weather (D-044) every scenario runs with `live=off`, the weather
the references were captured with, and `e2e/map/map-weather.spec.ts` covers the real weather with answers of its own; the `path-*` scenarios have references captured from the Phase 8 prototype and re-recorded in both engines where the path changed since
(D-061, D-063), and
`e2e/map/map-path-flow.spec.ts` covers the path's behaviour. After an intended change, update the affected references with
`$env:UPDATE_MAP_SNAPSHOTS = '1'; npx playwright test e2e/map/map-snapshots.spec.ts -g "<scenario>"` and review their diff.
The update writes the state the page settles on: two captures alike, half a second apart.

A scenario whose reference shows a state that lasts only a moment (a toast, Podi's cheer, the camera's return, a
cinematic's shot) pauses the page's timers before the step that starts it (a `pause` step, `held()` in
`scenarios.ts`) and is captured at a fixed moment of the page's own time, so it matches however slow the machine is.
To check that no scenario depends on the machine's speed, add a delay after every step and before every snapshot;
every scenario must still pass:
`$env:MAP_SLOW_MS = '3000'; npx playwright test e2e/map/map-snapshots.spec.ts --timeout=300000`.

`e2e/practice/` covers the Practice tab's nine mini games (D-049): each game is opened, solved and left, and one
test proves that practising sends no save and changes no XP. It needs no reference snapshots. See
`../docs/PRACTICE.md`.

`e2e/course/` covers the course lessons of chapter 1, Greetings (D-061): the three lessons are played from the map to
their summary, with wrong answers and their reviews, pairs by tap and by drag, writing with the diacritic keys, the
six recordings (served, and played in Chromium), the states of sound and of the microphone (Chromium's fake device,
a refusal, none), leaving and resuming, the three interface languages, the keyboard, and the fit at 320, 360 and
390 px. `e2e/course/play.ts` has the helpers that play a lesson; `e2e/localization` uses them. See `../docs/COURSE.md`.

## Layout

```text
src/app/core/        framework-free rules and types (core/domain: lessons, the map's progress, weather, life,
                     treasures, Podi's growth, sound, Talk) and app-wide services, guards and interceptors
src/app/shared/      presentational parts shared by features
src/app/features/    lazy features: auth (signing in, registering), map, not-found
  map/art, map/scene      the map's drawings (string builders, proved equal to the prototype's)
  map/audio               the synthesised sound engine
  map/roleplay            the roleplay engine and its scenario (an imperative island, as in the prototype)
  map/talk                Talk with Podi's content
  map/practice            the nine mini games of the Practice tab (rules in core/domain/practice;
                          see ../docs/PRACTICE.md)
  map/course              the course lessons a chapter teaches: the lesson layer, one component per exercise
                          mechanism, content packs, recordings' manifest and illustrations (rules in
                          core/domain/course; see ../docs/COURSE.md)
src/assets/          the course's recordings, by chapter and lesson (P01_Saluturile/Lectia_01/01_salut.mp3)
  map/components, services, styles   the page, its presentational parts, its state and its (unchanged) stylesheets
                     (the learning path: core/domain/map/lesson-path.ts, lesson-progress.ts, world-space.ts,
                     chapter-content.ts; map/components/path-overlay; see ../docs/LEARNING_PATH.md)
e2e/                 Playwright tests and the map's snapshot scenarios
```

Comments in the map name the prototype file a part was ported from (for example `features/audio-settings.js`). The
prototype was removed in commit `627611a`; it is in git history before that commit and archived outside the repository.

### Opening with no network

The production build has a service worker (`ngsw-config.json`, D-042): after one visit online the app opens with no
network for the account that last signed in on the device, and saves what was played once the network is back. The
dev server (`npm start`) has none, so this can only be tried on a build:

```
npm run e2e:offline    # builds, serves dist/ on port 4320 (e2e/offline/serve-dist.mjs) and runs the offline test
```

The test (`e2e/offline/offline-start.pwa.ts`, both engines) registers its own synthetic account against the API on
port 4000 (set `POD_API` for another one) and deletes it. `node e2e/offline/serve-dist.mjs` alone serves the build
for a look by hand: open it once, then cut the network. A real host must serve `ngsw-worker.js`, `ngsw.json` and
`index.html` without caching, over HTTPS, and answer every page address with `index.html`.

```
npm run e2e:edge       # the same test with the edge of ../Edge serving the build (D-053); needs "npm ci" in ../Edge
```

That run (`playwright.edge.config.ts`) starts an API that answers only the edge, the edge in Cloudflare's own runtime
(`wrangler dev`), and `e2e/offline/edge-gate.mjs` in front of it, which exists only to cut the network for the test.
`playwright.live.config.ts` runs the same test in Chromium against a deployed address (`POD_LIVE_URL`, and
`POD_PREVIEW_KEY` for a private preview such as staging); it starts nothing.

Conventions: pages are containers and children are presentational; only services call the API; private signals are
exposed with `asReadonly()`; `@if` / `@for` with `track`; no `any`. Every feature has typed HU/RO text; the
sign-in pages and the map also have English, the default. Their one language is `InterfaceLocaleService` (D-043). Learning
progress and settings are saved with the account (D-039, D-040, D-041); the existing browser keys are the device's
working copy of them, and what was not sent yet waits in a pending record that is removed once the account has it.

## Production

`npm run build` writes a static site to `dist/pod-frontend/browser`. The host must:

- serve `index.html` with HTTP 200 for `/`, `/login`, `/register`, `/worlds`, `/ro-zero`, `/ro-zero/learn`,
  `/ro-zero/practice`, `/ro-zero/podi`, `/ro-zero/opportunities`, `/ro-zero/social`, `/ro-zero/profile` and `/map`
  (with any query string), and the
  built files as they are;
- serve `index.html` with HTTP **404** for every other path (the app shows its 404 page), as the former Next.js app
  answered;
- forward `/api/` to the API, or serve both from one origin.

`../Edge` (D-053, proposed) is a host built to these rules: a Cloudflare Worker that serves the build, answers
`/login` and `/register` with 200 as well, and passes `/api/` on. A new page address must be added to its `PAGES`.
`public/_headers` gives the files with a content hash in their name a year in the browser's cache; hosts that do not
read that file ignore it. A private staging preview runs on this hosting (D-053, `../Edge/README.md`); there is no
production, which needs the owner's approval and the legal review.

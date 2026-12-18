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

| Address          | What it shows                                                                                                                                                                                                                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`              | Redirects to `/hu`                                                                                                                                                                                                                                                                                               |
| `/hu`, `/ro`     | The development lesson page                                                                                                                                                                                                                                                                                      |
| `/map?world=ro0` | The learning map (the Design Lab prototype, ported): treasures, Podi's growth, the bridge cinematic, the avatar studio, sound and its settings, Talk with Podi, the roleplay. Its address parameters are the prototype's (`lang`, `time`, `wx`, `season`, `done`, `stage`, `calm`, `noscroll`, `festive`, `rp`). |
| anything else    | The 404 page                                                                                                                                                                                                                                                                                                     |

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
full run of both engines needs: run one engine at a time (`--project=mobile-chromium`, then `--project=mobile-webkit`),
as CI does, or rerun the timed-out tests with `npx playwright test --last-failed`.

`e2e/map/map-parity.spec.ts` compares the map, state by state, with the prototype it ports: each scenario in
`e2e/map/scenarios.ts` has a reference snapshot captured from the prototype in each engine (`e2e/map/golden/` for
Chromium, `golden-webkit/` for WebKit, on Windows). `tools/parity/` holds the scripts that capture and compare them;
it is removed with the prototype at the restructure's cleanup.

## Layout

```text
src/app/core/        framework-free rules and types (core/domain: lessons, the map's progress, weather, life,
                     treasures, Podi's growth, sound, Talk) and app-wide services, guards and interceptors
src/app/shared/      presentational parts shared by features
src/app/features/    lazy features: development (the lesson page), map, not-found
  map/art, map/scene      the map's drawings (string builders, proved equal to the prototype's)
  map/audio               the synthesised sound engine
  map/roleplay            the roleplay engine and its scenario (an imperative island, as in the prototype)
  map/talk                Talk with Podi's content
  map/components, services, styles   the page, its presentational parts, its state and its (unchanged) stylesheets
e2e/                 Playwright tests and the map's parity scenarios
tools/parity/        comparison scripts against the prototype (restructure only)
```

Conventions: pages are containers and children are presentational; only services call the API; private signals are
exposed with `asReadonly()`; `@if` / `@for` with `track`; no `any`. Every feature has typed HU/RO text. Learning
progress stays in the browser under the existing keys; nothing personal is stored.

## Production

`npm run build` writes a static site to `dist/pod-frontend/browser`. The host must:

- serve `index.html` with HTTP 200 for `/`, `/hu`, `/ro` and `/map` (with any query string), and the built files as
  they are;
- serve `index.html` with HTTP **404** for every other path (the app shows its 404 page), as the former Next.js app
  answered;
- forward `/api/` to the API, or serve both from one origin.

No host is chosen yet; deployment needs the owner's approval.

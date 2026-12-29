# POD API (Express and PostgreSQL)

The content API for the frontend in `../Frontend`: Express 5 on Node.js 26 (ES modules, strict TypeScript run
directly by Node), zod, `pg` with parameterized SQL and no ORM, PostgreSQL 18 (D-037,
`docs/adr/0003-angular-express-postgresql.md`). It serves versioned, synthetic content; learning progress stays in the
browser, and there is no authentication until accounts are approved.

## Run it

Node.js `26.14.0` (`../.node-version`), npm and Docker (for the local database).

```powershell
npm ci                                 # once, from package-lock.json
Copy-Item .env.example .env            # once; set POD_DB_PASSWORD and the same password in DATABASE_URL
Copy-Item .env.example .env.test       # once; NODE_ENV=test and the pod_test database in DATABASE_URL
docker compose up -d                   # the PostgreSQL container on host port 5433 (or npm run db:up, which waits)
npm run migrate                        # apply Backend/sql/*.sql (and npm run migrate:test for pod_test)
npm run content:import                 # load ../content (and npm run content:import:test for pod_test)
npm start                              # http://127.0.0.1:4000/api/v1/health, restarts on change (npm run dev too)
```

Never commit `.env` or `.env.test`. The configuration (`src/config.ts`, the only module that reads `process.env`)
fails at startup on a missing or placeholder password, a `*` CORS origin, or plain-HTTP origins in production.

## Accounts (D-039)

Every route except `GET /api/v1/health` and signing in needs a session. `POST /auth/register` and `POST /auth/login`
set the session cookie (`pod_session`: HTTP-only, `SameSite=Strict`, path `/api`, `Secure` in production);
`POST /auth/logout` ends it, `GET /auth/me` returns the account, `DELETE /auth/account` deletes it with everything it
saved. `GET` and `PUT /progress/:scope` (`map`, `lesson`, `roleplay`) read and replace the signed-in account's saved
document. Each document counts its saves: `GET` answers `{ state, revision }` (revision 0 while nothing is saved),
and `PUT { state, baseRevision }` answers `{ revision }`, or 409 when the document is no longer at `baseRevision`
because another device saved since (D-040; without `baseRevision` the document is replaced whatever it is). A registration gives a first name, a last name, an email, a password (8 characters or more, with an
uppercase letter and a special character), an optional phone number and a language (`en`, `ro` or `hu`).
Passwords are stored as salted scrypt hashes; the database holds only the SHA-256 of a session token.
`SESSION_TTL_DAYS` (30) is a session's life after its last use. `API_RATE_LIMIT` (300) is the number of requests of any
kind a client may make in 15 minutes, and `AUTH_RATE_LIMIT` (20) the number of registrations and sign-ins among
them; raise them in your own `.env` when you run the browser tests repeatedly (CI does, for its throwaway API).
The app and the API must share an origin: a request that changes something is refused when its `Origin` is neither
the request's own host nor listed in `CORS_ORIGINS`.

## As a container (D-053)

`Dockerfile` builds the API as one image: Node.js 26.14.0 on Alpine, an unprivileged user, port 8080 (a platform's
`PORT` wins), no `.env` and no secret inside. The same image applies the migrations:

```powershell
docker build -t pod-api .
docker run --rm -e DATABASE_URL=… -e CORS_ORIGINS=… pod-api node scripts/migrate.ts   # the migrations
docker run -p 8080:8080 -e DATABASE_URL=… -e CORS_ORIGINS=… pod-api                   # the server
```

The image's `NODE_ENV` is `production` (HTTPS origins, a `Secure` cookie, a long database password); pass
`-e NODE_ENV=development` to try it on this machine. Behind the edge (`../Edge`) set `ORIGIN_SECRET` to the edge's
secret: the API then refuses, with 403, every request that did not come through the edge, except
`GET /api/v1/health`, and counts the rate limit per browser address as the edge reports it (`x-client-ip`). Without
`ORIGIN_SECRET` the API answers directly, as in development. Nothing is deployed; no host is chosen (D-007).

## Check it

```powershell
npm run lint
npm run typecheck
npm run format:check                   # Prettier (npm run format writes)
npm test                               # Vitest; the integration tests use the pod_test database from .env.test
npm run build                          # compiled output in dist/ (npm run start:prod runs it)
npm run check                          # lint, typecheck, tests and build
npm run content:check                  # validate ../content without touching a database
```

## Layout

```text
src/routes/          URL → middleware → controller
src/middleware/      the edge check (D-053), rate limit (300 requests per 15 minutes per client; 20 for
                     registration and sign-in), the session check, the origin check, validation, the error handler
src/controllers/     HTTP in and out only; every response is { success, payload } or { success: false, message }
src/services/        rules, no Express
src/repositories/    SQL through pg (the only place besides src/db.ts that imports pg); WeatherRepository is the
                     only code that calls the weather source
src/validators/      zod schemas for requests and content
sql/                 numbered, forward-only migrations; an applied one that changes stops the run
scripts/             migrate.ts and import-content.ts (the import refuses to run against production)
tests/               Vitest unit and integration tests
```

Endpoints (all `GET`): `/api/v1/health`, `/api/v1/development-lesson` (the former lesson page; no page reads it
since D-056) and `/api/v1/map/lessons` (the map's lessons). Unknown paths answer 404 in the same envelope.

## Weather (D-044)

`GET /api/v1/weather?lat=&lon=` (signed in) answers the real weather at a place for the map:
`{ code, tempC, windKmh, gustKmh, sunrise, sunset, observedAt, lat, lon }`, with a WMO weather code, °C, km/h and
epoch seconds, and the rounded position it was read for. The API rounds the position to a tenth of a degree, asks the
source named by `WEATHER_API_URL` (Open-Meteo's forecast endpoint by default, no key) and keeps the reading in memory
for that position: 10 minutes, or up to an hour while the source fails. After that it answers 503 and the map shows
its estimate. Coordinates are not logged, and nothing is stored about who asked. The tests never leave the machine:
they pass their own `fetch` to `createApp`. Open-Meteo's terms (non-commercial free use, attribution) are an open
point of D-044.

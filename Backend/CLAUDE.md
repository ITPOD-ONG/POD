# Backend guide

Where things are in the API. The rules are in `../AGENTS.md`; setup, commands and the session rules are in `README.md`. Update this file only when the structure changes.

## Path of a request

`src/app.ts` wires everything: rate limit, origin check, session check, then `routes/` → `validators/` (zod) → `controllers/` → `services/` → `repositories/` (SQL). Every response is `{ success, payload }` or `{ success: false, message }` (`utils/response.ts`); errors go through `middleware/error.ts`.

| Area                                             | Start at                                                                                                                                 |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Accounts and sessions                            | `services/AuthService.ts`, `services/PasswordService.ts`, `repositories/SessionRepository.ts`, `utils/sessionCookie.ts`                  |
| Saved progress, one JSON document per area       | `services/ProgressService.ts`, `repositories/ProgressRepository.ts`                                                                      |
| The map's lessons                                | `services/MapLessonService.ts`, `repositories/MapLessonRepository.ts`                                                                    |
| The development lesson                           | `services/DevelopmentLessonService.ts`, `repositories/LessonRepository.ts`                                                               |
| The map's real weather (D-044)                   | `services/WeatherService.ts`, `repositories/WeatherRepository.ts` (the only caller of the weather source)                                |
| Content import from `../content`                 | `scripts/import-content.ts`, `services/ContentImportService.ts`, `services/contentRules.ts` (760 lines: search it, do not read it whole) |
| Configuration (the only reader of `process.env`) | `config.ts`                                                                                                                              |

A new endpoint needs a route, a validator, a controller, a service, a repository, its wiring in `app.ts`, and tests.

## Traps

- An applied migration is checksummed: never edit a file in `sql/`; add the next number.
- Integration tests need the database container and `.env.test`; after a new migration run `npm run migrate:test`.
- The rate limits (300 requests, and 20 sign-ins, per 15 minutes) also apply to browser test runs.

## Tests

One file while working: `npx vitest run tests/progress.test.ts`. Before handing over: `npm run check` and `npm run format:check`.

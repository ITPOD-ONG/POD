# Core guide

Rules and app-wide services. Core imports nothing from `features/` (ESLint enforces it), and `domain/` stays free of Angular. The full rules are in `AGENTS.md` at the repository root. Update this file only when the structure changes.

| Folder                     | Holds                                                                 |
| -------------------------- | --------------------------------------------------------------------- |
| `domain/`                  | Pure rules of lessons and their rewards, accounts and saved documents |
| `domain/map/`              | Pure rules of the learning map                                        |
| `domain/course/`           | Pure rules of the course lessons a chapter teaches (D-061)            |
| `services/`                | The API client, the session, saved progress, routing helpers          |
| `guards/`, `interceptors/` | Signed-in and visitor routes, and the 401 answer that ends a session  |

## Where to look

| Task                                                                | File                                                                                                                             |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Chapters and lessons, their order and locks                         | `domain/map/lesson-path.ts`, `domain/map/lesson-progress.ts`                                                                     |
| A course lesson: content contract, session, reviews, score, answers | `domain/course/types.ts`, `validate.ts`, `session.ts`, `answers.ts`, `plan.ts`; see `docs/COURSE.md`                             |
| Teaching content and its approval rules                             | `domain/map/chapter-content.ts`                                                                                                  |
| Playing a lesson on the map, its reward                             | `domain/map/lesson-session.ts`, `domain/map/map-progress.ts`                                                                     |
| Podi's growth, treasures                                            | `domain/map/podi-growth.ts`, `domain/map/treasures.ts`                                                                           |
| Weather, who is outdoors                                            | `domain/map/weather.ts`, `domain/map/life.ts`                                                                                    |
| Accessibility options, sound captions (D-073)                       | `domain/map/accessibility.ts`                                                                                                    |
| Positions on the map                                                | `domain/map/world-map.ts` (classic), `domain/map/world-space.ts` (learning path)                                                 |
| The lesson progress and rewards (no page now)                       | `domain/educational-progress.ts`, `domain/progression.ts`, `domain/progress-state.ts`                                            |
| Talking to the API (services only)                                  | `services/api.service.ts`                                                                                                        |
| Session, and progress saved with the account                        | `services/auth.service.ts`, `services/progress-sync.service.ts`                                                                  |
| The loading screen at the start (D-071)                             | `services/start-screen.service.ts` says how long; the screen itself is `app/start-screen/`, shown by the shell                   |
| Unsent progress, merging two devices                                | `services/pending-progress.service.ts`, `domain/roleplay-progress.ts`; the map's merge is in `features/map/services/map-save.ts` |
| Interface language (HU/RO/EN)                                       | `services/interface-locale.service.ts`                                                                                           |
| What works offline                                                  | `ngsw-config.json` in `Frontend/`, `services/auth.service.ts`                                                                    |

## Traps

- Rules must be deterministic: pass the time and randomness in.
- Never rename a storage key or change a stored format without a migration (`domain/progress-migration.ts`).
- Several map files are verbatim ports checked against golden data in `domain/map/testing/`. Never open the `*.golden.json` files (up to 430 KB).

## Tests

From `Frontend/`, one file while working: `npx ng test --watch=false --include=src/app/core/domain/map/weather.spec.ts`. Before handing over: `npm run check`.

# Learning map guide

Where things are in the map. Its rules are "The learning map" in `AGENTS.md` at the repository root; the learning path is explained in `docs/LEARNING_PATH.md`. Update this file only when the structure changes.

`map-page.component.ts` is the container: it provides the services below, one set per visit, and passes data to presentational components. Rules live in `core/domain/map/` (see `core/CLAUDE.md`), never here.

| Task                                                              | Start at                                                                                                       |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| State of a visit: progress, overlays, studio, saving              | `services/map-store.service.ts`                                                                                |
| The saved document, merging two devices                           | `services/map-save.ts`                                                                                         |
| A sheet or dialog                                                 | `components/<name>-overlay/`                                                                                   |
| Podi's greeting on the day's first entry (D-054)                  | `components/hello-overlay/`, `styles/hello.css`; `greet()` in the store                                        |
| The Learn tab: the map in its own frame, no page scroll           | `components/learn-tab/`, `styles/learn.css`; `MAP_FRAME` in `services/today-node.ts`                           |
| The header's meters: the bridge's planks, XP (D-055)              | `components/hud-meters/`                                                                                       |
| The Profile tab's character card (D-047, D-068)                   | `components/profile-tab/`; `styles/profile.css`                                                                |
| The Social tab: four sections, three previews (D-072, D-075)      | `components/social-tab/`, `styles/social.css`; Profile is its first section                                    |
| The world selection: four small cards on one screen (D-076)       | `components/worlds-screen/`, `styles/worlds.css`; names and new text in `world-names.ts`                       |
| The settings sheet: three boxes, one sound switch (D-067)         | `components/audio-overlay/`, `styles/settings.css`                                                             |
| One look: states, space and size, the bars' names (D-074)         | `styles/unify.css`; the interface sounds: `uiSound()` in `services/map-audio.service.ts`                       |
| Accessibility: text, contrast, sound, one hand (D-073)            | `styles/access.css`, `access.i18n.ts`; rules in core `accessibility.ts`                                        |
| Graphics quality, the frame meter, Low's still map (D-070)        | `services/map-frame-rate.service.ts`, `styles/quality.css`; rule in core `frame-rate.ts`                       |
| Podi's tab, the preview of Podi's story (D-065)                   | `components/podi-tab/`, `styles/story.css`                                                                     |
| The dock and the header's spacing (D-066)                         | `components/dock/`, `styles/bars.css`                                                                          |
| Profile's progress panel: daily time goal, suggestions            | `components/progress-panel/`; rules in `core/domain/map/learning-goal.ts`                                      |
| Checkpoints, stones and the marker                                | `components/map-nodes/`, `art/checkpoints.ts`, `art/marker.ts`                                                 |
| Walking, scrolling, redrawing                                     | `services/map-walk.service.ts`, `map-jump.service.ts`, `map-motion.service.ts`                                 |
| Lesson name labels                                                | `services/map-plates.service.ts`, `art/nameplates.ts`                                                          |
| The map picture                                                   | `scene/map-scene.ts`; also `landmarks.ts`, `hamlets.ts`, `atmosphere.ts`, `cinematic.ts`                       |
| Podi, avatar, icons                                               | `art/dragon.ts`, `art/avatar.ts`, `art/game-icons.ts`                                                          |
| Sound                                                             | `services/map-audio.service.ts`, `audio/audio-engine.ts`                                                       |
| The real weather and the device's clock (D-044)                   | `services/map-weather-api.service.ts`, `device-location.service.ts`; rules in core                             |
| Course lessons (D-061): the layer, exercises, content, recordings | `course/` (`course-layer/`, `exercises/`, `content/`, `art/`); `finishCourse()` in the store; `docs/COURSE.md` |
| Talk and roleplay                                                 | `services/map-talk.service.ts`, `talk/`; `services/map-roleplay.service.ts`, `roleplay/`                       |
| Text (HU/RO; English in the `*.i18n.en.ts` beside each)           | `map.i18n.ts`, `lesson-path.i18n.ts`, `roleplay/roleplay.i18n.ts`; `profile.i18n.ts`                           |
| Styles                                                            | `styles/map.css` lists the stylesheets, what each covers, and their order                                      |

## Traps

- **Search before reading.** `map-store.service.ts`, `map-scene.ts`, `audio-engine.ts`, `map.i18n.ts` and `scenario-mama-manu.ts` have 1,000 to 2,300 lines: find the method, then read that range.
- Never open `*.golden.json` or `e2e/map/golden*/`; compare them with the tests.
- Templates reproduce the prototype's markup exactly, whitespace included, and are excluded from Prettier.
- Comments such as `book.js mapArt()` name the removed prototype's files; they are in git history only.
- `art/` and `scene/` return markup strings: escape any text with `art/escape.ts`.

## Tests

From `Frontend/`:

- One file: `npx ng test --watch=false --include=src/app/features/map/services/map-store.service.spec.ts`
- The states you touched: `npx playwright test e2e/map/map-snapshots.spec.ts -g "<scenario>"` (names in `e2e/map/scenarios.ts`)
- Behaviour: `e2e/map/map-flow.spec.ts` and `map-path-flow.spec.ts`; course lessons: `e2e/course/course.spec.ts`

Any change to look or behaviour must keep both the classic and the `path-*` snapshots passing. Update a reference only for an approved change (see `Frontend/README.md`).

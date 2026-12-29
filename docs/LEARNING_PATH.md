# The learning path (chapters and lessons)

The learning map's Phase 8 feature set, ported from the Design Lab prototype (legacy project, commit `b59cf7c`) into
the Angular application. Decision record: **D-038** in `docs/decisions/D-038.md`, which says what the owner accepted and what is
still proposed. This document says where things are, how they work, how to extend them and what the backend will
need. It replaces the prototype's `docs/prototype/LESSON_PATH.md`.

## What it is

- **Eight chapters, five lessons each, except Greetings.** A chapter ("Fejezet" / "Capitol") is one of the map's
  eight lesson checkpoints (`l1` … `l8`). Its lessons ("Lecke" / "Lecție") are drawn as stones on the road after the
  chapter's checkpoint. How many it has is data (`PATH.STEPS`, read with `stepCount` and `lastStep`): chapters 2–8
  have five, and chapter 1, Greetings, has three since D-061: 38 stones with the stable ids `l1.1` … `l8.5`. The
  level test (`p1`) and the bridge stay between chapters 6 and 7 and are not part of a chapter.
- **Chapter 1 is taught for real** (D-061, `COURSE.md`): its three stones open course lessons with exercises,
  recordings and a score. The rest of this document describes the path around them, and the seven chapters that
  still wait for content.
- **One line.** Chapter 1 → its lessons → chapter 2 → … → chapter 6 → level test → chapter 7 → chapter 8.
  Nothing can be skipped.
- **A chapter starts on its teaching page.** The chapter's checkpoint is today's target when the chapter unlocks. Its
  page has two tabs, "Tananyag" / "Materia" (teaching content) and "Leckék" / "Lecții" (the chapter's lessons). The Start
  button opens lesson 1. No video has to be watched and starting awards nothing.
- **A chapter's last lesson is the chapter's own lesson**, the one the classic map had, with its reward: lesson 5 of
  chapters 2–8 (the classic map's questions), lesson 3 of Greetings (a course lesson). In chapters 2–8, lessons 1–4
  have no approved curriculum yet and are shown as "being prepared", with a prototype button that marks them done.
- **`/ro-zero/learn?path=classic`** shows the map as it was before the learning path, unchanged.

Learner-facing text never says "step": the interface numbers lessons inside their chapter ("3. lecke",
"Lecția 3"). The code keeps the prototype's word `step` for a chapter's lesson and `cat` for a chapter.

## Where things are

All paths are under `Frontend/src/app/`.

| Concern                                                                                                                 | File                                                                                                    |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Chapters, their lesson ids, walking order, which chapters have a page, each lesson's content kind, difficulty levels    | `core/domain/map/lesson-path.ts` (`ORDER`, `CATEGORIES`, `STEP_CONTENT`, `DIFFICULTY`, `CHAPTER_PAGES`) |
| The stones' one spacing along the road (D-063); a chapter's own clearance and pixel nudges                              | `core/domain/map/lesson-path.ts` (`SPACING`, `STOPS`)                                                   |
| Progress and unlock rules (pure, no rewards)                                                                            | `core/domain/map/lesson-progress.ts` (`createPathEngine`, `PATH`)                                       |
| The map's coordinate space: classic 400 × 1400, learning path 400 × 1768                                                | `core/domain/map/world-space.ts` (`CLASSIC_WORLD`, `PATH_WORLD`)                                        |
| What the map derives from the rules: the learner's stone, the marker's destination, a finished chapter, a stone's level | `core/domain/map/path-map.ts`                                                                           |
| Teaching-content schema, validation, placeholders, loading                                                              | `core/domain/map/chapter-content.ts`                                                                    |
| Hamlets (the small scenes between checkpoints) and the added animals                                                    | `core/domain/map/hamlets.ts`, `core/domain/map/life.ts`, `features/map/scene/hamlets.ts`                |
| Which world the page uses (`path` address parameter)                                                                    | `features/map/services/map-world.ts` (`MAP_WORLD`, `worldFor`)                                          |
| State and actions: gate, open/complete a lesson, the reward once, the mint wave's bookkeeping                           | `features/map/services/map-store.service.ts` (the "learning path" members)                              |
| Stones, their colours and the mint wave on the map                                                                      | `features/map/components/map-nodes/`, `features/map/art/checkpoints.ts`                                 |
| The chapter page and the lesson sheets                                                                                  | `features/map/components/path-overlay/`, `features/map/art/chapter-art.ts`                              |
| Pronunciation playback on the chapter page                                                                              | `features/map/services/map-audio.service.ts` (`chapterSay`, `stopChapterVoice`)                         |
| Hungarian and Romanian text                                                                                             | `features/map/lesson-path.i18n.ts`                                                                      |
| Styles (the prototype's, unchanged)                                                                                     | `features/map/styles/path.css`, `features/map/styles/chapter.css`                                       |

## Rules

`lesson-progress.ts` is the single authority and has no access to rewards. Its record is
`{ v: 2, done, legacy, intro }`: lessons finished, chapters that were finished before the path existed (shown complete,
no attempt invented), and chapters whose Start was pressed.

- A lesson can be completed only if it is the current one. `PATH.complete()` refuses anything else (`locked`,
  `unknown`), so a forged or re-enabled button changes nothing; the store calls the engine for every action.
- A chapter's lessons open only after its Start (`intro`). The next chapter opens only after all its lessons.
- A chapter's last lesson cannot be recorded by the path (`core`): it is finished by answering the chapter's own
  lesson, through the same completion and reward as the classic map (`completeLesson`). For Greetings that lesson is
  a course lesson: `MapStore.finishCourse` records lessons 1 and 2 on the path and finishes the chapter with lesson 3.
- A replay records nothing.

## Rewards and sequencing

- The lessons before a chapter's last award nothing (no XP, plank, growth or achievement): lessons 1–4 of chapters
  2–8, lessons 1–2 of Greetings. Whether they should is an open product question (D-038, D-061).
- Finishing the last lesson for the first time is the chapter's milestone, exactly once: +30 XP, the plank, Podi's growth
  when due, the walk to the next chapter. A replay gives +5 XP and nothing else. This is the existing lesson
  completion, untouched; Podi's growth depends on chapter milestones only.
- **Mint wave.** When a chapter is finished its stones turn mint. The first time, they turn one by one
  (from lesson 1 to the last). The store remembers the chapters finished in this visit (`#fresh`); the stones are drawn with the
  wave held while a sheet (reward, Podi's evolution, a cinematic) covers the map, and it starts 600 ms after the map
  is uncovered. It plays once: a later drawing (language, weather, resize, another tab and back, a revisit, a replay)
  shows the stones mint at once. In Calm mode and with reduced motion they are mint at once. A chapter that arrives
  finished (seeded by the address or a Design Lab preset) plays nothing.
- **Order after a milestone:** reward screen → back to the map → Podi's evolution sheet when due → the walk → the
  wave. The same sequencing as the classic map, with the wave last.

## Coordinates

`createWorldSpace()` builds a world from the classic geometry. In `PATH_WORLD` the stones are the same distance apart
in every chapter, measured along the road (`SPACING`: 50.5 map units from a checkpoint to its first stone, 27.4 from
stone to stone, 46.4 to the next checkpoint; D-063), and each chapter's road is as long as its lessons need: 206.5
units for five lessons, 151.7 for three. A road that is too short makes the world grow between its two checkpoints,
by whole units and with everything moved whole by its ground line; on a road that is too long the chapter's checkpoint
stands further along the same road (chapter 1's, by 44 units). Nothing is scaled, and no chapter has geometry of its
own: change a chapter's lesson list and its road follows. 400 × 1400 becomes 400 × 1768. One set of functions maps every classic point into the stretched world (`ws.at`, `ws.wy`, `ws.pct`,
`ws.path`, `ws.g`; the road as `ws.ROUTE` and `ws.road()`, the stones as `ws.STEPS`); the road, checkpoints, labels, buildings, residents, animals, treasures, weather props, the
marker and the scroll all take their positions from the world they are given (`MAP_WORLD`). Nothing has its own
offset. `CLASSIC_WORLD` is the identity, which is why `path=classic` is unchanged.

The prototype's unused "meadow band" mechanism (rejected by the owner on 2026-12-15) was not ported.

## Teaching content

A chapter's content is one object in the schema of `chapter-content.ts` (`v: 1`): `objectives` and a list of
`sections` of type `video`, `text`, `figure`, `vocab` or `examples`, each with a `status` (`pending`, `draft`,
`approved`), plus `source` (owner, reviewer, licence, approval date). A part is shown only when the chapter is well
formed, its `source` is complete and the part itself is `approved`; everything else is drawn as a "being prepared"
placeholder, and a chapter with any such part says that it is a preview. All eight
chapters ship as pending placeholders (`CHAPTER_CONTENT`): no curriculum, media or translation was written for them.

Media rules, enforced by validation and the page:

- Paths are local and relative (`assets/…`); remote addresses are rejected.
- Video: MP4 (H.264), optionally the same film as WebM, a poster, WebVTT captions in Hungarian and Romanian, a
  transcript in both. A native `<video controls playsinline preload="none">`: no autoplay, nothing is downloaded
  before the learner presses play. The captions of the interface language are the default track.
- Pronunciation: one recording at a time, through the map's audio engine and its voice volume and mute settings. A
  recording stops when another starts, when the video plays, when the tab changes and when the page closes. With sound
  off the page says how to turn it on and loads nothing.

### Add approved content for a chapter

1. Put the reviewed files under `Frontend/public/assets/chapters/<chapter id>/`.
2. Replace the chapter's placeholder in `CHAPTER_CONTENT` (or deliver it through the content pack, below) with the
   approved object, with every `status` and the `source` filled in truthfully.
3. `validateChapter()` must return no errors; `chapter-content.spec.ts` checks every shipped chapter.

`core/domain/map/testing/chapter-fixture.ts` is a complete example. It is test data and must never be shown to
learners.

### Content pack (proposed hand-over point)

`features/map/services/chapter-pack.ts` provides `CHAPTER_PACK`: an object `{ chapters: { <id>: ChapterContent } }`
read once from `window.POD_CONTENT_PACK` (the prototype's mechanism, kept). `resolveContent()` validates each chapter and keeps the built-in placeholder
for any that fails (the reason goes to the console). It exists so that approved content can arrive without a code
change; replacing its factory with an API call is the intended integration. It is a proposal, not an agreed contract.

### Add questions to lessons 1–4

Not built. A lesson's entry in `STEP_CONTENT` is `{ kind: 'pending' }` or `{ kind: 'lesson', lesson: <id> }`; only a
chapter's fifth lesson has a lesson today. A player for a lesson's own questions and the curriculum of the 32 pending
lessons are open product decisions (D-038).

## Address parameters (development and tests)

Besides the map's existing ones (`world`, `done`, `lang`, `time`, `wx`, `season`, `calm`, `noscroll`, …):

| Parameter       | Effect                                                          |
| --------------- | --------------------------------------------------------------- |
| `path=classic`  | The map before the learning path                                |
| `steps=N` (0–4) | The current chapter is started and its first N lessons are done |
| `chapter=start` | The current chapter is started (as after its Start button)      |

Example: `/ro-zero/learn?done=3&steps=2` is chapter 4 with lesson 3 next.

## Tests

From `Frontend/`:

```powershell
npm test                                                  # unit tests, including the ones below
npx playwright test e2e/map/map-path-flow.spec.ts         # behaviour in the browser
npx playwright test e2e/map/map-snapshots.spec.ts -g "path-"   # markup against the Phase 8 references
```

- Rules: `lesson-progress.spec.ts`, `path-map.spec.ts`, `world-space.spec.ts`, `chapter-content.spec.ts`,
  `lesson-path.i18n.spec.ts` (the text is the prototype's, word for word).
- State: `map-store.path.spec.ts` (gate, order guard with forged ids, the milestone once, the wave's rules, replay,
  the level test's place, content pack).
- Components: `map-nodes.path.spec.ts` (40 stones, colours, wave), `path-overlay.component.spec.ts`.
- Browser: `map-path-flow.spec.ts` (keyboard, no reward for starting or for lessons 1–4, the milestone once and the
  replay, mint at once in Calm mode and with reduced motion, the level test with the bridge cinematic and Podi's
  growth, the jump to today's lesson, media loading and cleanup, and the treasures, studio, roleplay and sound
  settings along the path). The pronunciation tests generate a test tone in
  memory; no audio file is stored.
- References: the 52 `path-*` scenarios in `e2e/map/scenarios.ts` have references in `e2e/map/golden/` and
  `golden-webkit/` that were captured **from the Phase 8 prototype itself**, with the same steps and snapshot
  function. The classic map's scenarios run with `path=classic` against their original references, unchanged.

The API's rate limit (300 requests in 15 minutes) is lower than a full run needs; see `Frontend/README.md`.

## For the backend (hand-over notes)

The path runs on the existing `GET /api/v1/map/lessons`. Since D-040 its record is saved with the account, as a
part of the map's saved document (`GET` and `PUT /api/v1/progress/map`); nothing else in the backend, the database
or the API is specific to it. These notes describe what a later, server-authoritative side would have to support.
They are coordination notes, not an agreed contract.

- **Entities.** World → chapters (today's map lessons `l1` … `l8`, plus the level test `p1` as its own kind) →
  the chapter's lessons (five, or three in Greetings; the count is data). A chapter has one teaching-content
  document. The last lesson of a chapter is the existing map lesson; in chapters 2–8 the lessons before it have no
  content yet. Greetings' lessons are course lessons (`COURSE.md`), shipped with the app today.
- **Stable ids.** Chapter ids are the existing lesson ids. Lesson ids are `<chapter id>.<n>` (`l4.3`). They are
  used in progress records, DOM ids (`step-l4-3`) and tests: never renumber or reuse them. The order is `ORDER` in
  `lesson-path.ts`; if the server becomes the source of chapters, it must deliver the same order and ids.
- **Teaching content.** The document shape is `ChapterContent` (`v: 1`) in `chapter-content.ts`; `validateChapter`
  is the executable definition. The frontend shows only approved parts and needs, per chapter: `status`, `source`
  (owner, reviewedBy, licence, approvedAt), `objectives`, `sections`.
- **Media metadata.** Video: `src.mp4` (required), `src.webm`, `poster`, `captions.hu`/`.ro` (WebVTT),
  `transcript.hu`/`.ro`, `duration` (seconds), `credit`. Vocabulary and example items: `ro`, `hu`, `audio`, `img`,
  `alt`, `note`. All paths must be same-origin and relative today; signed or CDN addresses would need the validation
  rule (`localPath`) changed deliberately.
- **Progress today.** The record `{ v: 2, done, legacy, intro }` is saved with the account (D-040), as the optional
  `path` part of the map's document (`services/map-save.ts`), next to the chapters' own states, the XP and the rest.
  No storage key was added (the prototype proposed `pod.design-lab.book-dragon.lesson-path.v1`; not used). After a
  reload, or on another device, the chapter under way is started and its lessons done are done. A record read back
  is made true for the chapters' states by the engine (`PATH.migrate`): out-of-order or locked lessons in it are
  dropped, and a chapter finished without its record counts as `legacy`. A document saved before D-040 has no
  `path`: its finished chapters show all their lessons done (`legacy`) and its chapter under way waits for its Start. The
  classic map (`?path=classic`) has no path and saves the record back unchanged. A path preview in the address
  (`?steps=`, `?chapter=start`) is never saved. A record made when Greetings had five placeholder lessons may hold
  `l1.4` and `l1.5`: they are not read and are left out of the next save; nothing else of the save changes (D-061).
- **Future persistence.** A server record needs, per learner and chapter: started (`intro`), which lessons are done,
  and whether the chapter was finished before lessons existed (`legacy`, so no attempts are invented in a migration).
- **Server-authoritative concerns.** The order guard, "the last lesson only through its questions", the once-only milestone
  (XP, plank, growth) and the replay reward are enforced in the browser only. With accounts they must be enforced by
  the server and be idempotent (a repeated or concurrent completion must not award twice). The mint wave is
  presentation: the client needs to know only that a chapter was finished in this session.

## Known limits and open questions

- The port keeps one quirk of the prototype's drawing: a chapter whose lessons are under way keeps the _current_
  checkpoint plaque, except chapters 1 and 7, which get the _open_ plaque (`map-nodes.component.ts` explains it). The
  jump button and focus go to the current stone in every chapter (`today-node.ts`); the first scroll and the arrival
  pop still follow the plaque, as in the prototype. Giving every started chapter the open plaque is a one-line change
  that needs the owner's decision and new references.
- After a chapter's last lesson is finished from its stone, the stone is no longer a button and focus is not moved to
  the next chapter (as in the prototype).
- The Romanian tab label is the prototype's "Materia".
- Known limits recorded with the prototype still apply: at 320 px the hives' tap area reaches into the current stone's
  square near chapter 4 (the stone takes the tap); Podi or the learner may stand over the next stone.
- Open product decisions are listed in D-038.

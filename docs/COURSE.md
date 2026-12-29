# The course: real lessons on the Learn tab (Phase 10, D-061; redesigned in Phase 10.1, D-062 and D-064)

A chapter of the learning path can now teach real content. The first is **P01 · Saluturile (Greetings)**: three
lessons of two terms each, with human recordings. The lessons are data; one engine and one set of exercise components
play them, and will play Numbers, Family, Colours, Objects and Food when their content is approved.

This document is for whoever maintains the course or adds a chapter: what is generic and what is Greetings, the
content contract, where recordings and pictures live, how a lesson is scored and rewarded, what the sources asked for
and where each request is built, and what is still a draft.

The path around the lessons (chapters, stones, the chapter page) is explained in `LEARNING_PATH.md`. Practice (the
mini games, no XP) is separate: `PRACTICE.md`.

## What the learner gets

- On the map, chapter 1 has three stones. A stone, or the chapter page's "Lessons" tab, opens the lesson's sheet (its
  two words, about four minutes, and on lesson 3 the reward); "Start" opens the lesson full-screen over the map.
- **All three lessons have the redesigned plan** (D-062 for lesson 1, D-064 for lessons 2 and 3): see "The lesson
  plan" below. A card for each of the two words, then twenty assessed answers from ten kinds of exercise, with saying
  each word as a step between them.
- **Lessons 2 and 3 begin with what was learnt before** (D-064): each earlier word is asked once, under the label
  "Do you remember?", before the first card. These answers are practice and never count. Earlier words also stand
  among the options of the lesson's own questions.

- After a wrong answer the lesson says so kindly and shows the solution with a listen button. Since D-062 nothing is
  played after an answer, in any lesson: a recording plays by itself once, on a word's card and in a listening
  exercise, and every other time the learner presses the button. The term comes back after two other questions and
  again after four more, in another form. After three misses in a row on one term its card is shown again.
- Saying the word is a step every learner meets (D-062): with a microphone, listen, record, listen back, record
  again; without one (refused, missing, unsupported or not wanted), say it aloud and confirm. Nothing is scored,
  stored or uploaded.
- The counter shows the answers given out of twenty and never changes its total.
- The summary shows the score (answers right at the first attempt, of twenty), and what was earned.
- Leaving a lesson keeps it for the visit: opening it again goes on where it stopped; "Start over" is offered.

## The lesson plan

Lesson 1 (Salut, Pa) was redesigned first (D-062); lessons 2 and 3 follow it since D-064. The decision records have
the reasons; this is what a maintainer needs.

- **The plan** (`variedTwoTermPlan` in `core/domain/course/plan.ts`; a lesson opts in with `varied: true`): a card
  for each word, then twenty assessed answers, two from each of ten kinds of exercise, in an order drawn for the
  visit: hear → picture, read → picture, picture → word, matching (two pairs), "is this the right thing to say
  here?" (`fits`), missing letter, building the word from letter tiles (`build-word`), writing the word, a
  dialogue's speech bubble (`dialogue`), and a story of both words in two pictures (`story`), which is always last.
  Saying each word is a step between them and is not scored. No kind comes three times in a row.
- **Practice after a mistake** comes back in another kind of exercise (`VARIED_FORMS`, `SITUATION_FORMS`) and,
  where the word has pictures enough, in a situation that neither the missed exercise nor the same question has
  shown (`nextScene` in `session.ts`). A word that is built again keeps the lesson's own tiles.
- **The pictures:** thirty situations of one village, five for each expression, drawn in code. The people, houses,
  plants and light are in `features/map/course/art/village-kit.ts`; the places that several situations share (the
  street, the bakery, the gateway, the hill path, the market, the bedroom) in `village-places.ts`; the situations in
  `village-scenes.ts` (lesson 1), `village-scenes-l2.ts` and `village-scenes-l3.ts`. A term lists its situations
  in `scenes`; the session takes the next one that the neighbouring steps have not shown.
- **What tells a meeting from a parting** (the rule every new situation must keep; it is written at the top of
  `village-scenes.ts`). No place, sky or colour belongs to one kind: the house, Podi's meadow and the park are each
  drawn twice. A raised hand decides nothing either, because people wave when they come and when they go.
  - A meeting: the two are in the foreground, an arm's length apart, turned to each other, and their hands meet (a
    clap, a handshake, flowers held out, open arms). The dust of their steps lies behind each of them.
  - A parting: one stays where they belong (a door, a gateway, the nest); the other is at the far side of the picture,
    walks out of it and looks back. The dust lies between them, and a gate or a path shows where the way leads.
- **Lesson 2** (Bună, La revedere) keeps that rule with other people and places: a child meets a child or a grown-up
  who holds something out (`hi.*`); a child leaves a grown-up who stays in a doorway, at a stall or in the gateway
  (`goodbye.*`). Grown-ups stand only in doorways and behind a counter.
- **Lesson 3** (Bună dimineața, Noapte bună) is told by the hour of the day, in the same places: the sun rising
  behind the hills, a rooster, pyjamas (`morning.*`); the moon, stars, lit windows, a lantern (`night.*`). A night
  picture is the place in night colours under a veil, with what shines and the people drawn over it.
- **What comes back** (D-064, `recall` on a lesson, `recall` and `offers` in `variedTwoTermPlan`):
  - Stage 1 of lessons 2 and 3 asks each earlier word once, before the cards. The steps are not baseline: they move
    neither the counter nor the score. A miss is practised again like any other.
  - An earlier word may be offered as a wrong option of the lesson's own questions. Questions with pictures keep two
    pictures; questions with words may have three.
  - **An option must be wrong beyond doubt.** Every term says in which situation it is said (`said`: a meeting or
    a parting). The validator refuses an option that is said in the answer's situation, and a "does it fit?" whose
    wrong pairing would fit. So Bună is never offered beside Salut or Bună dimineața, nor Pa beside La revedere or
    Noapte bună.
- **An expression is built from its words** (`isPhrase`, `tilesOf` in `answers.ts`): "La revedere" has two
  tiles, with words of the chapter left over. A single word is still built from its letters. In the missing-letter
  exercise an expression lies word by word, in narrower tiles when a word is long.
- **The word's card** shows one situation large and two further ones side by side under the word, as wide as the
  page allows (into its margins).
- **One layout at every size** (D-060): the lesson is the phone's screen; a wider window shows it in the 480 px
  column in the middle, like the map under it. Only a low screen (700 px or less) is arranged more tightly.
- **A speech bubble** is drawn at the point a situation names (`says`), over its speaker; a picture that names none
  gets the bubble at a default place, and saying the word asks for a bubble only where there is a speaker.

## Generic and Greetings

| Generic: used by every chapter                                           | Where                                                  |
| ------------------------------------------------------------------------ | ------------------------------------------------------ |
| The content contract (pack, term, lesson, exercise) and its validator    | `core/domain/course/types.ts`, `validate.ts`           |
| The session: order, feedback, reviews, guided cards, first-attempt score | `core/domain/course/session.ts`                        |
| Answer rules for typed and chosen answers                                | `core/domain/course/answers.ts`                        |
| The two-term lesson plan (`variedTwoTermPlan`; `twoTermPlan` for tests)  | `core/domain/course/plan.ts`                           |
| Chapter length as data, order, unlocking, what a lesson is worth         | `core/domain/map/lesson-path.ts`, `lesson-progress.ts` |
| The lesson layer, its session service, voice and recorder seams          | `features/map/course/course-layer/`, `course-*.ts`     |
| One component per mechanism                                              | `features/map/course/exercises/`                       |
| Interface text in English, Hungarian and Romanian                        | `features/map/course/course.i18n.ts`                   |

| Greetings only                                               | Where                                                                                  |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| The pack: six terms, three lessons, the letters left out     | `features/map/course/content/p01-saluturile.ts`                                        |
| Its six recordings                                           | `features/map/course/content/audio-manifest.ts`, `Frontend/src/assets/P01_Saluturile/` |
| Its thirty village situations, looked up by id               | `features/map/course/art/course-art.ts`, `village-scenes*.ts`                          |
| The village they are drawn from                              | `features/map/course/art/village-kit.ts`, `village-places.ts`                          |
| Its place on the path: `l1.1` → `P01L01` … `l1.3` → `P01L03` | `COURSE_STEPS` in `core/domain/map/lesson-path.ts`                                     |

(All paths above are under `Frontend/src/app/`.)

Nothing in the generic column names a greeting. The unit tests of the engine and of the layer run on a test pack about
a house and a school (`core/domain/course/testing/fixtures.ts`) to keep it so.

## The content contract

```ts
pack     { v: 1, id: 'P01', langs: { target: 'ro', familiar: 'hu' }, terms, lessons }
term     { id: 'P01L01T01', text: { ro: 'Salut', hu: 'Szia' }, audio: { ro: 'P01L01T01.ro' },
           art: 'hello.street', scenes?: [art id, …], said?: 'meeting' }
lesson   { id: 'P01L02', terms: [term id, …], recall?: [earlier term id, …], sentences?, baseline: 20,
           varied?: true, steps: [exercise, …] }
exercise { kind, stage, baseline?: true, … }
```

| `kind`           | Mechanism (specification)           | The learner                                                  | Assessed            |
| ---------------- | ----------------------------------- | ------------------------------------------------------------ | ------------------- |
| `intro`          | 1 Presentation, flashcard           | hears the word, sees it, its picture and its meaning         | no                  |
| `listen-image`   | 2 Sound → picture                   | hears the word and chooses the picture; no text before       | one answer          |
| `read-image`     | 3 Text → picture                    | reads the word and chooses the picture; no sound before      | one answer          |
| `match`          | 4 Match the pairs                   | pairs words and pictures by tapping two cards or dragging    | one answer per pair |
| `image-word`     | 5 Picture → word                    | sees the picture and chooses the word                        | one answer          |
| `missing-letter` | 6 Missing letter                    | chooses the letter left out, may change it, then checks      | one answer          |
| `write-word`     | Writing (one per term and language) | types the whole word; keys for ă â î ș ț                     | one answer          |
| `missing-word`   | Missing word (prototype)            | completes a sentence from words offered                      | one answer          |
| `substitute`     | Replace the word (prototype)        | replaces a sentence's word by the one the picture shows      | one answer          |
| `pronounce`      | Pronunciation (prototype)           | listens, records themselves, listens back; nothing is judged | no                  |

Rules the validator enforces (`validateCourse`; a pack with a note is not played, and the lesson says it cannot open):

- ids are unique and well formed; every exercise names terms of its own lesson or terms it brings back (`recall`:
  terms of an earlier lesson only), and asks about a term of its own only after its card; every recording id exists
  in the audio manifest, and a listening exercise has a recording to listen to;
- a term that is brought back is never a baseline answer; an option is a term the lesson teaches or brings back, and
  is never said in the situation the answer is said in (`said`);
- two options of one exercise never have the same meaning (Salut and Bună are both "Szia": they are never offered
  together), the same written form or the same illustration;
- a missing letter is a letter of the word and is offered once among at least two different keys;
- a sentence has a place for its word, and a word to be replaced has another known word to replace it;
- the assessed answers add up to the lesson's `baseline`.

The chapter's content test adds what only content can promise: every illustration id is drawn, every term names its
committed recording by the file's exact name, and the plan is the specification's. The browser tests check that each
file is served and plays.

Ids are stable: recordings, pictures and results refer to them. A pack never holds interface text.

### Learning language and interface language

- **Interface** (instructions, buttons, feedback, announcements): English, Hungarian or Romanian, from
  `InterfaceLocaleService` (D-052). `e2e/localization` plays a lesson in all three.
- **Learning material:** `pack.langs.target` is what is taught and `familiar` what the learner already knows. Both
  come from the pack and never from the interface: a learner with an English interface still learns "Salut — Szia".
  Every piece of learning text carries its own `lang` attribute, so screen readers pronounce it rightly.
- The specification's reverse course (Romanian speakers learning Hungarian: Sz_a → i, P_ → á, Szi_ → a) would be a
  second pack with `target: 'hu'` and Hungarian recordings. It is not built: there are no such recordings.

## Recordings

- The files are used where they were committed, with their exact names:

  ```
  Frontend/src/assets/P01_Saluturile/Lectia_01/01_salut.mp3              P01L01T01.ro
  Frontend/src/assets/P01_Saluturile/Lectia_01/02_pa.mp3                 P01L01T02.ro
  Frontend/src/assets/P01_Saluturile/Lectia_02/01_buna.mp3               P01L02T01.ro
  Frontend/src/assets/P01_Saluturile/Lectia_02/02_la_revedere.mp3        P01L02T02.ro
  Frontend/src/assets/P01_Saluturile/Lectia_03/01_buna_dimineata.mp3     P01L03T01.ro
  Frontend/src/assets/P01_Saluturile/Lectia_03/02_noapte_buna.mp3        P01L03T02.ro
  ```

- `Frontend/angular.json` copies `src/assets` to `/assets` (this entry was missing: the folder was not served). The
  address at run time is `assets/P01_Saluturile/Lectia_01/01_salut.mp3`, resolved against the page's base address, so
  it works under any deployment path. The service worker's asset group already keeps `/assets/**`.
- **Convention for later chapters:** `src/assets/<Pnn_Chapter>/Lectia_<nn>/<nn>_<term>.mp3`, listed in
  `audio-manifest.ts` as `<term id>.<language>`. Content names the id; only the manifest knows the file.
- `manifest.json` (the content source) names other files (`01_szia.mp3`, `hu-HU`, durations). Those are Hungarian
  recordings that are not in the repository. Its file names and durations are not used.
- Each recording has a `review` state. All six are `unreviewed`: they are Romanian by their names, they load and play
  in all three lessons (checked in the browser tests), but no person has confirmed by listening what each says.
- Playing: the map's sound engine, voice channel (`MapAudioService.lessonSay`), through the `COURSE_PLAYER` seam. One
  recording at a time; it stops when the exercise changes, the lesson closes, the page is left or another button is
  pressed. There is no synthetic voice and no fallback sound.
- Honest states on every listen button: playing; sound off (with "Turn the sound on", once per place where a step
  begins with its recording); failed (the browser waits for a tap or the file did not load: a tap tries again);
  missing (no recording for this word). A listening exercise whose recording cannot be heard offers "Show the word
  instead", so it never blocks (D-012).

## Speaking

`pronounce` uses the `COURSE_RECORDER` seam (`course-recorder.ts`): the microphone is asked for only when the learner
presses "Record"; a take lasts at most eight seconds (`TAKE_SECONDS`), is held in the page's memory, can be played back, replaced or
skipped, and is dropped when the step, the lesson or the page is left; the microphone is released when a take ends.
Nothing is uploaded, stored or scored. A refused, missing or unsupported microphone shows what happened, a way to try
again where that can help, and "Continue".

## Answers, reviews and score

- **Typed answers** (`answers.ts`, the specification and D-028): spaces at the ends and capitals do not matter;
  diacritics do ("buna" is not "bună"); ş ţ are read as ș ț. After two misses on a written word the answer is shown.
  A miss that differs only by diacritics says so and names the keys.
- **Chosen answers** are checked by term id, never by position; options are shuffled each time (`COURSE_RANDOM`).
- **Reviews** (`session.ts`): a missed term returns after two other questions and after four more (`REVIEW_GAPS`). A
  choice question returns in another form each time (`REVIEW_FORMS`: heard → picture to word, then word to picture),
  and never by ear for a term without a recording; a spelling or sentence question returns as it was; after three misses in a row its card is shown first (`GUIDED_AFTER`); at most six
  reviews per term (`REVIEW_CAP`). A review offers what the missed question offered (the lesson's terms and, in
  lessons 2 and 3, the earlier ones it named), two options when it shows pictures, and is never assessed.
- **Score** = 100 × assessed answers right at the first attempt ÷ the lesson's `baseline` (20). Cards, reviews,
  writing and speaking are outside it. The lesson ends when every step, reviews included, is done.

## Progress and rewards

The course has no reward engine of its own. `CourseLayerComponent` reports a finished lesson; `MapStore.finishCourse`
applies the path's existing rules:

| Lesson                               | Recorded as           | Gives                                                                                                          |
| ------------------------------------ | --------------------- | -------------------------------------------------------------------------------------------------------------- |
| 1 and 2 (`l1.1`, `l1.2`)             | a path step done      | the stone, the next lesson, learning time. No XP, as for every chapter's lessons before its last.              |
| 3 (`l1.3`), the chapter's own lesson | the map's lesson `l1` | what it always gave: +30 XP once, +5 on a replay, a plank once a day, Podi's growth, the mint wave, chapter 2. |

- A lesson finished again is a replay: nothing is given twice (tested in `map-store.course.spec.ts`).
- Practice still gives nothing.
- **Saved data:** the map document's `path` part keeps its shape and version; the API stores it as before. Old marks
  for `l1.4` and `l1.5` are ignored on reading and absent from the next save; nothing else of a save changes.

## Adding a lesson or a chapter

1. Get the content approved: terms with ids and meanings, the lesson plan, the letters for the gaps, sentences if any.
2. Recordings: put the files under `Frontend/src/assets/<Pnn_Chapter>/Lectia_<nn>/` and list them in
   `content/audio-manifest.ts`.
3. Illustrations: the situations of each term in `art/` (semantic ids such as `hello.street`; original vector art,
   D-008), listed in the scene table that `art/course-art.ts` reads, and described in three languages in
   `course.i18n.ts` without naming the word.
4. The pack: a file in `content/` like `p01-saluturile.ts`; list it in `COURSE_PACKS` (`course-content.ts`). A lesson of
   two terms uses `variedTwoTermPlan`; any other shape lists its own `steps`. Give each term its `said` when earlier
   terms are to come back as options.
5. The path: set the chapter's lessons in `PATH.STEPS` and map each to its course lesson in `COURSE_STEPS`
   (`core/domain/map/lesson-path.ts`). A chapter may have any number of lessons from one up; its stones are placed by
   `STOPS`.
6. Copy the content test (`content/p01-saluturile.spec.ts`) for the new pack, and run the map's reference snapshots:
   a chapter that changes its number of stones changes the road, and its references need a reviewed update.

No component, service or rule changes for a chapter that uses the existing mechanisms.

## What the sources asked for, and where it is

**The teaching specification** ("POD 02 · Exerciții și mecanică", PDF):

| Asked                                                                                                                                                 | Built                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Screen 1: sound button, the word plays by itself, a tap repeats it; word; one picture                                                                 | `intro` card. Plays by itself when the learner has sound on.                                           |
| Screen 2: the written word disappears; two unlabelled pictures; on a miss the right picture, the word and the sound                                   | `listen-image`; the names appear only after the answer.                                                |
| 1 Presentation: no points                                                                                                                             | `intro` is never assessed.                                                                             |
| 2 Sound → picture: replay at any time; names only after the answer                                                                                    | Yes.                                                                                                   |
| 3 Text → picture: no sound before the answer; then the word plays                                                                                     | Yes.                                                                                                   |
| Two languages: instructions in the learner's language, sound and answers in the other                                                                 | Instructions follow the interface language (D-052), which also offers English. See "Reconciled" below. |
| 4 Match: drag or tap two cards; a right pair stays; a miss undoes only itself                                                                         | `match`; also by keyboard.                                                                             |
| 5 Picture → word: the order changes next time                                                                                                         | `image-word`; options are shuffled each time.                                                          |
| 6 Missing letter: picture stays; a new tap replaces the letter before checking; a wrong letter is removed, the rest stays; the word appears and plays | `missing-letter`.                                                                                      |
| One model: a stable code, a symbol, two texts, two sounds, writing per language                                                                       | `Term`; `write-word` works for either language.                                                        |
| Two cards for two terms, three when three distinct options exist                                                                                      | Two pictures; three words in lessons 2 and 3, where an earlier word is wrong beyond doubt (D-064).     |
| Check the chosen code, not its place; no identical translations, no two plausible answers                                                             | Checked by id; the validator refuses such options.                                                     |
| Writing: capitals accepted, diacritics kept                                                                                                           | `answers.ts`.                                                                                          |
| Greetings: "Szia" is both Salut and Bună; "Pá" is the familiar leave-taking                                                                           | Content as given; the two are never options of one exercise.                                           |
| 7 Repetition: solution, sound, back after two questions, then four more; another form; only this lesson                                               | `session.ts`.                                                                                          |
| Three misses in a row: back to the card                                                                                                               | Yes.                                                                                                   |
| "Save the progress and allow a pause"                                                                                                                 | Kept for the visit only. See "Limits".                                                                 |
| Lesson 1's plan, 3 min 30 s; time is guidance                                                                                                         | Replaced by `variedTwoTermPlan` (D-062, D-064); "about 4 minutes"; no timer.                           |
| 20 answers with both pairs; score = 100 × first-attempt ÷ 20; cards and reviews outside                                                               | Yes.                                                                                                   |
| Adaptations for numbers, colours, family, objects, food                                                                                               | Not built: future chapters.                                                                            |

**The prototype** (`POD-Exercitii.html`; its mechanisms were rebuilt as Angular components, none of its code or
vocabulary is used):

| Prototype activity               | Built as                       | Difference                                                                                   |
| -------------------------------- | ------------------------------ | -------------------------------------------------------------------------------------------- |
| Ascultare, Cartonașe             | `intro`                        | One card with both. Human recordings; the prototype used browser speech.                     |
| Perechi                          | `match`                        | Two pairs (the specification's lesson), tap or drag, keyboard.                               |
| Alegere multiplă                 | `read-image`, `image-word`     | An answer is given by one tap; no retry-until-right.                                         |
| După auz                         | `listen-image`                 | The specification's hear → picture; "show the word" only when the recording cannot be heard. |
| Scriere                          | `missing-letter`, `write-word` | Diacritic keys, Enter checks once.                                                           |
| Cuvântul lipsă, Înlocuire        | `missing-word`, `substitute`   | Built and tested with fixtures; no Greetings sentences exist.                                |
| Pronunție                        | `pronounce`                    | Local take, never scored; refusal and no-microphone states.                                  |
| Recapitulare                     | reviews inside the lesson      | The specification's spacing instead of a closing list.                                       |
| Rezultat (n of 10 activities)    | the summary                    | The specification's score of twenty.                                                         |
| Free menu, back, language switch | not built                      | The plan is ordered; the language taught follows the pack.                                   |

**Reconciled** (where sources or decisions pulled apart):

- _Recordings._ `manifest.json` describes Hungarian recordings; the committed files are Romanian. The committed files
  and their names are used; the manifest's audio fields are ignored.
- _Speech._ The prototype speaks with the browser's voice. D-012 and the Phase 10 instruction forbid it: a word
  without a recording stays silent and says so.
- _Microphone._ D-012 excluded microphone capture; the Phase 10 instruction asks for a learner-started, local-only
  take. D-061 records the exception; nothing is recognised or scored.
- _Instructions._ The specification gives instructions in the learner's own language; the app has an interface
  language of the learner's choice (D-043, D-052), which is used.
- _Diacritics._ The specification and D-028 agree; there was nothing to change.
- _Rewards._ The specification gives a score and no XP. The existing path rewards a chapter's last lesson only, and
  that contract is kept.
- _Extra stage._ Writing and speaking are asked for by the instruction but are not in the specification's lesson; they
  follow the twenty answers and are outside the score.

## Limits and what is still a draft

- A lesson under way is not saved: a reload starts it again (the specification asks to save and allow a pause; the
  map saves only finished lessons, and saving a session would be a new stored format).
- Lessons 1 and 2 give no XP (the owner's question in D-061).
- Choices made here, not sourced, and waiting for an educational review: the letters left out and every wrong
  letter offered; the tiles left over when a word is built; which earlier words come back and where they are
  offered; which expression is asked as the wrong one in "does it fit?"; the stories.
- The six recordings are unreviewed; the thirty situations and all interface wording are drafts. The situations are
  original vector art drawn in code, consistent but not hand-illustrated.
- Tiles are placed by tap or keyboard; dragging a tile is not built.
- A missing-letter question returns with the same gap; the specification's other gap on repetition (mă_ after m_r)
  needs authored letters.
- A sentence inserts a term as written; forms such as "un măr" or "almát" need a field the contract does not have.
- No Hungarian-target course.
- The WebKit references of the learning path are not updated (34 files; see D-061 and D-063).

## Tests

```bash
# from Frontend/
npx ng test --watch=false --include="src/app/core/domain/course/**/*.spec.ts"      # engine rules
npx ng test --watch=false --include="src/app/features/map/course/**/*.spec.ts"     # content, session, voice, layer
npx ng test --watch=false --include="src/app/features/map/services/map-store.course.spec.ts"   # progress and rewards
npx playwright test e2e/course                                                      # the three lessons in a browser
```

`e2e/course/play.ts` holds the helpers that play a lesson (`openLesson`, `answer`, `playThrough`); the localization
suite uses them too. The browser tests give Chromium a fake microphone and check that all six recordings are served
and play.

# Practice: the mini games (Phase 9, D-049 and D-051)

The map's second tab, Practice (Gyakorlás / Exersare), is a hub of nine mini games. Each can be played at once, as
often as the learner likes. Practice gives no XP and changes nothing on the map.

This document is for whoever maintains or extends Practice: where the code is, what the content looks like, how a
round is added, how the level moves, what the backend will take over, and what is still a draft.

D-051 redrew the hub, the game layer and the nine games as picture-book scenes with Podi in each, and added English
as a third interface language. It changed no rule and no content: see "The look" and "Languages" below.

## The nine games

| Id       | Name (RO / HU)                        | What the learner does                                                           |
| -------- | ------------------------------------- | ------------------------------------------------------------------------------- |
| `pisica` | Unde e pisica? / Hol a macska?        | Reads where the cat is and picks that picture, once per place of the round.     |
| `fire`   | Fire bilingve / Kétnyelvű szálak      | Matches words in two columns, one per language.                                 |
| `traseu` | Pe urmele lui Podi / Podi nyomában    | Follows dictated steps on a 4 × 4 map with the arrow buttons.                   |
| `piata`  | Piața de sâmbătă / Szombati piac      | Fills a basket from a shopping list and has it checked.                         |
| `silabe` | Trenul silabelor / Szótagvonat        | Builds the pictured word from syllable tiles.                                   |
| `culori` | Atelierul de culori / Színműhely      | Mixes two paints, then completes a sentence with the colour in its right form.  |
| `radio`  | Radio Podi / Podi rádió               | Presses pictures in the order of a word list.                                   |
| `mesaj`  | Mesager în familie / Családi üzenetek | Reads two messages (the second corrects the first) and chooses what to pass on. |
| `scris`  | Codul secret / Titkos kód             | Writes a word in the language being learnt.                                     |

The games were supplied by the team as a standalone prototype and a Studio project. They were rebuilt as Angular
components on typed data. Nothing of the prototype's engine, markup or editor is in the application.

## Where the code is

```text
Frontend/src/app/core/domain/practice/      the rules: plain TypeScript, no Angular, no browser
  types.ts            ids, levels, the nine round types, the word tables (lexicon), the pack
  games/<id>.ts       one file per game: start<Game>(round, context) and act<Game>(round, state, action)
  run.ts              a round in play (game + round + state); the one place that tells the nine games apart
  difficulty.ts       the automatic level
  generators.ts       further rounds recombined from the word tables
  session.ts          a session: sets of ten rounds, reviews, the summary
  validate.ts         checks a pack that comes from outside and reports what it finds
Frontend/src/app/features/map/practice/     the interface
  content/            the team's draft pack as data (loaded on demand)
  practice-content.ts the content source, the random source and the voice port (injection tokens)
  practice-session.service.ts   one session in memory, as signals
  practice-route.service.ts     which game is open, kept in the address (?practice=<id>)
  practice-layer/     the full-screen frame of a game: progress stones, Podi's bubble, feedback, next, summary
                      (four stylesheets in a fixed order, each within the build's 4 kB guideline per stylesheet)
  games/<id>-game.component.ts  one presentational component per game (its scene and its own styles)
  podi/practice-podi.component.ts   Podi in a game: one component, five moods
  art/practice-art.component.ts     the small drawings (products, pictured words, tree, flag)
  art/practice-scene.component.ts   the nine scenes of the hub cards and the summary
  practice.i18n.ts    every text, in Hungarian, Romanian and English
Frontend/src/app/features/map/components/practice-tab/   the hub (nine cards); the talk card shows only in the internal view (?lab)
Frontend/e2e/practice/                      browser tests
```

`MapPageComponent` provides `PracticeRouteService`, draws `<pod-practice-layer>` beside the map's overlays when a game
is open (in a `@defer` block, so the games are loaded only when one is opened) and marks the map `inert` meanwhile.

### How a round is played

1. A card on the hub calls `PracticeRouteService.open(id)`. The address gets `practice=<id>`; the layer appears.
2. The layer creates a `PracticeSessionService` (its own provider), which loads the content through
   `PRACTICE_CONTENT` and starts a session with `startSession()`.
3. The game component draws `run.round` and `run.state` and emits an action (for example
   `{ type: 'pick', place: 'under' }`). The service passes it to `actSession()`, which returns the new state and what
   happened: `none`, `progress`, `mistake` or `solved`, with a reason code.
4. The layer turns the event and reason into a feedback sentence (`practice.i18n.ts`, key `game.event.reason`),
   announces it (`role="status"`) and asks the page for the answer sound.
5. After `solved` the learner presses Next (`nextRound()`); after the tenth round the summary is shown.

Game components hold no rules. A component cannot decide that an answer is right: it only shows state and reports
what was pressed. Correctness is always an id compared in the rules, never a position on the screen.

### Adding a tenth game

1. Add its id to `PRACTICE_GAME_IDS` and its round type to `types.ts`.
2. Write `games/<id>.ts` (start and act) and add it to the unions and the two `switch` statements in `run.ts`.
3. Add its schema and checks to `validate.ts`, a generator to `generators.ts`, a fixture and rule tests.
4. Write `<id>-game.component.ts` and add a `@case` to `practice-layer.component.html`.
5. Add its texts to the three languages in `practice.i18n.ts`, its scene to `practice-scene.component.ts` and its
   accent colours to `.pg-layer[data-practice-open='<id>']` in `practice-layer.component.css`.

TypeScript reports every place that is missing: the unions and records are exhaustive.

## Content

### The pack

A `PracticePack` has an id, a title, a version, a status (`draft` or `approved`), its origin, the word tables
(`lexicon`) and the rounds. Every round has:

| Field    | Meaning                                                                               |
| -------- | ------------------------------------------------------------------------------------- |
| `id`     | Stable, lowercase, unique in the pack. Never derived from a position on the screen.   |
| `game`   | One of the nine ids.                                                                  |
| `level`  | 1 to 5: Practice's own scale, unrelated to lesson difficulty.                         |
| `status` | `draft` or `approved`.                                                                |
| `source` | Where it comes from: a position and line range in the Studio project, or `generated`. |

The rest depends on the game (see `types.ts`): places for `pisica`, word pairs for `fire` and `scris`, a start, steps
and trees for `traseu`, product ids for `piata` and `radio`, a picture and syllables per language for `silabe`, a
goal colour, the object to paint (`thing`), a sentence with `___` and choices for `culori`, two messages and choices
for `mesaj`. In `culori` the picture is the object the sentence names: the validator rejects a round whose sentence does
not start with that object's noun, and `games/culori-things.ts` holds one drawing per object.

Rounds refer to pictures, products, colours and directions by name (`apple`, `under`, `green`), never by index.

### Validation

`validatePack(input, lexicon)` treats the pack as untrusted. A round that cannot be played (a route that walks into a
tree, an answer that is not among the choices, a repeated id) is left out and reported as an error. A round that can
be played but looks wrong to a teacher is kept and reported as a warning. Nothing is repaired silently.

`content/draft-pack.spec.ts` pins the result for the supplied pack: 80 rounds, all playable, and this list of
warnings. A change in the content or in the checks has to change that list on purpose.

### Adding or changing a round

- **From a new Studio export:** `content/draft-rounds.ts` and `draft-themes.ts` are generated by
  `build-practice-pack.mjs` from the rounds extracted from the team's Studio file. The converter and its input are
  kept with the Phase 9 review material, outside the repository, because the Studio file itself must not be in the
  application. Run it, format the two files with Prettier, and update the pinned counts and issue list.
- **By hand:** write the round as a typed object in a new file in `content/`, add it to `DRAFT_PACK.rounds`, give it a
  new id and a `source` that says where it comes from, and run the content spec. Do not edit the generated files.
- Mark a round `approved` only when the teaching team has reviewed it (CNT-002).

### Generated rounds

The supplied pack has one or two rounds per game and level, far fewer than free practice needs. When the authored
rounds of a level are used up, `generateRound()` recombines a new one from the team's own word tables (the same nine
themes of twelve word pairs, products, places, colours, message patterns). It invents no word and no sentence
pattern. Generation is bounded (a route is tried at most 40 times, then a fixed route is used) and takes its
randomness from an injected source, so tests are repeatable. Generated rounds are drafts like the rest.

## Sessions

- A session belongs to one game and lives in memory only. Closing the game forgets it; nothing is stored in the
  browser or sent to the API. Opening the game again starts at round one, level one.
- Rounds come in sets of ten (`ROUNDS_PER_SET`). After a set the summary shows the rounds solved, how many at the
  first try, and the level. The learner continues with ten more (the level carries on) or goes back to the hub. A
  game can be left at any time.
- The next round is, in this order: a review that is due, an authored round of the level not yet played, a generated
  round. The same exercise is never served twice in a row.
- A round solved with a mistake comes back once, after at least two other rounds (`REVIEW_GAP`), marked as a
  repetition. At most ten reviews wait at a time; a review is not reviewed again.

## Difficulty

The level starts at 1 and moves by itself (`difficulty.ts`):

- It looks at the last five finished rounds since the level last changed, and needs at least four of them.
- Four or more solved without a mistake: one level up. One or none: one level down. Otherwise it stays.
- After a change the window starts empty, so the level moves by one step at most every four rounds.

The prototype raised the level with the number of rounds played, so a learner who kept failing still reached the
top. Here only results move it. The thresholds are the prototype's.

## Languages

- **What is practised** comes from the world, not from the interface: "Română de la 0" teaches Romanian to Hungarian
  speakers (`practiceLangs()` in `practice-content.ts`). Switching the interface to Romanian or English changes
  the instructions and feedback, never the exercise.
- **English is an interface language only (D-051).** There is no English round, word or answer. Under an English
  interface the target stays Romanian and the familiar language Hungarian; a text that exists only in the content
  (a mixed colour's name, for instance) is shown in the language being learnt.
- **Pictures** are named for a screen reader in the language the learner already knows (Hungarian in this world).
  Naming them in Romanian would give the answer away.
- **Text** carries its language (`lang` attributes), so a screen reader pronounces Romanian as Romanian.
- All interface text is in `practice.i18n.ts`, typed, with a test that the three languages have the same keys and
  placeholders and that the English is not a copy of another language. `map.i18n.ts` holds the prototype's text and was not touched.

## Typed answers (Codul secret)

Answers are judged by POD's own rule, `evaluateText()` (D-028): case, surrounding spaces and a closing full stop or
exclamation mark are ignored; **diacritics count**. An answer that is right except for its diacritics is not
accepted; the learner gets the hint to check them. After a wrong try the written form can be shown; it still has to
be typed.

Two other rules exist and differ. Nothing was changed in either:

| Where                         | Missing diacritics | Punctuation ignored           |
| ----------------------------- | ------------------ | ----------------------------- |
| Practice (D-028)              | Not accepted, hint | A closing `.` or `!`          |
| The team's prototype          | Accepted           | `. ! ? , ; :` and quotes      |
| The map's lessons (prototype) | Accepted           | As ported from the Design Lab |

Effect on the supplied content: 32 of the 58 authored answers contain diacritics and are rejected when typed without
them, and 2 end in a question mark that must be typed. Whether the map's lessons should follow D-028 too is an open
question for the owner.

## Sound and voice

- Answer sounds are the lessons' own (`sfx.answer.correct`, `sfx.answer.retry`), played by the page through
  `MapAudioService`, so they follow the learner's sound settings. Practice never plays the sounds of XP or of an
  achievement.
- POD does not synthesise speech (D-012). `PRACTICE_VOICE` is the port for approved human recordings: `has(text)`,
  `play(texts)`, `stop()`. Today it has no recordings.
- **Radio Podi is a listening exercise without recordings.** It says so on the screen and offers the word list as
  text, which makes it a reading-and-memory exercise for now. When `PRACTICE_VOICE` has a recording of every word of
  a round, the same round offers a Listen button instead of the notice. No game code changes.

## No XP, no progress

Practice awards nothing, by decision D-049. This is enforced in three ways:

1. **No path:** the practice code has no access to the map's state. An ESLint rule (`eslint.config.mjs`) forbids
   the practice folders to import `MapStore`, the progress and save services, the lesson session, `MapAudioService`,
   the API service or `HttpClient`. The page passes in the language and Podi's form, and plays the sounds.
2. **No data:** no type in `core/domain/practice` has a field for XP, a streak, a reward or map progress.
3. **Proof:** `practice-isolation.spec.ts` plays ten rounds on the real page and checks that progress, the XP meter,
   the bridge's planks, Podi's form, the treasures and the saved document are unchanged and that no save was sent, then shows that the
   same harness does see a save when the map itself changes. `e2e/practice/practice.spec.ts` does the same in
   Chromium and WebKit by counting the save requests.

## Backend hand-over

Nothing in the backend changed. Three seams are ready:

| Token              | Today                               | Later                                                                         |
| ------------------ | ----------------------------------- | ----------------------------------------------------------------------------- |
| `PRACTICE_CONTENT` | The draft pack bundled with the app | A service that loads packs from the API and returns `validatePack()`'s result |
| `PRACTICE_VOICE`   | No recordings                       | An adapter over approved recordings                                           |
| `PRACTICE_RANDOM`  | `Math.random`                       | Unchanged; tests provide a seeded source                                      |

For the API: serve a pack in the shape of `PracticePack` (JSON), versioned, with each round's `status`. The app
validates whatever it receives and plays only what passes. Server-side storage of practice results is not designed
and not needed by anything built here; if it is wanted later, `PracticeSessionService` is the one place that sees
every action and result.

## The look (D-051)

- **One system, nine places.** The layer sets three tokens per game (`--pg-a`, `--pg-a-deep`, `--pg-wash`) and
  shares the parts every game uses: the progress stones (`.pg-steps`, still a `progressbar`), Podi's instruction
  bubble, the scene board (`.pg-board`), chips and choices, the feedback line with its icon, the summary. A game
  component adds only its own scene.
- **Podi** is `<pod-practice-podi>`: the map's dragon (`art/dragon.ts`) with a mood (`idle`, `think`, `cheer`,
  `oops`, `party`) the layer derives from what just happened. Podi stands beside the instruction, walks the map in
  Follow Podi and hosts Radio Podi. Podi reacts only after an answer and never looks at or points to the right one.
- **Motion** is short and tied to an action (a wagon couples, a thread is drawn, a product lands in the basket).
  Calm mode and the device's reduced-motion request switch all of it off in one rule at the end of the layer's CSS.
- **Small screens:** the layer scrolls; on a short, narrow window Follow Podi shrinks its map and puts the four
  arrows in one row, and Radio Podi shrinks its studio, so the controls stay in sight at 320 px.
- **Hooks for tests** (`data-practice-*`, `data-action`, the class names the browser tests use) are unchanged.

## Artwork

`PracticeArtComponent` holds the small drawings of Practice (products, pictured words, the tree and flag) and
`PracticeSceneComponent` the nine scenes of the hub and the summary; the rooms, loom, market, train, studio, chat
and notebook are drawn in their game components. All are original flat
vector drawings made for this feature in the POD palette, written as Angular templates. No emoji, no image files, no
third-party artwork, nothing copied from the prototype. Podi on the route map is the map's own dragon
(`features/map/art/dragon.ts`). They are placeholders in the approved Living Picture-Book direction and await the
same art review as the rest of the map (`DESIGN_SYSTEM.md`).

The paint colours keep the team's simplified model (yellow + blue = green, yellow + red = orange, blue + red =
purple). Every colour is named in text beside its swatch.

## What is still a draft

- **All 80 rounds and the word tables** are the team's drafts (`approved: false` in the Studio project). They are
  shown with a notice on the hub. None has been reviewed by the teaching team.
- **Content issues found by the validator** (for the teaching team; the rounds are playable):
  - `pisica_08`: the same place twice in a row.
  - `traseu_05`, `traseu_08`: the goal is next to the start, so the dictated route is a detour.
  - `silabe_02`, `silabe_03`: the same exercise as another round.
  - `culori_05`: the same exercise as another round.
- **Market:** two of the eight products (`pâine`, `lapte`) have no plural in the supplied data, so they are not sold
  at the market; they appear in Radio Podi.
- **Syllables:** five of the prototype's sixteen words are one syllable in Hungarian and are left out of the
  syllable game in both languages (eleven words remain).
- **Interface text** in the three languages was written for this feature and has not been reviewed by native
  speakers or an editor.
- **Recordings:** none (see Radio Podi above).
- **Artwork:** placeholders, not approved.

## Tests

```powershell
# from Frontend/
npx ng test --watch=false --include "src/app/core/domain/practice/**/*.spec.ts"      # rules, difficulty, sessions, validation
npx ng test --watch=false --include "src/app/features/map/practice/**/*.spec.ts"     # content, wording, layer, address, isolation
npx ng test --watch=false --include "src/app/features/map/components/practice-tab/*.spec.ts"
npx playwright test e2e/practice                                                    # both engines; needs the API, as the map does
```

`e2e/practice/play.ts` plays the games as a learner does, from what the page shows; the browser tests cover the hub,
one solved round and the return to the hub for each game, wrong answers, Back and Escape, the keyboard, the three
interface languages and that the choice is kept, the automatic level and reviews, the summary, the widths 320 to 1366 px, and the no-XP proof.

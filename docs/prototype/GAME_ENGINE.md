# Game engine: the world map, progress, Podi and the cinematic

For developers who work on the map, the learner's journey, Podi or the bridge cinematic. It explains the rules and
where each one lives. `ARCHITECTURE.md` explains the module pattern, and `EDITING_GUIDE.md` has step-by-step recipes.

## One render, step by step

Every state change ends in a full re-render of the map (`ARCHITECTURE.md`, "From click to screen"). For the map,
`book.js` does this:

1. **Snapshot** (`snapshot()`): read the weather, work out each region's state and the bridge, run the living-world
   simulation, sync Podi's stage, and compare with the previous snapshot. The differences are the **fresh** events of
   this render (new planks, newly opened regions, grown regions, the checkpoint just finished) and the
   **announcements** (a region opened, the bridge completed).
2. **Draw** the map as one SVG and HTML string: the illustration and weather scene (`mapArt`), the animated layers
   (`art/atmosphere.js`), checkpoints (`features/checkpoints.js`), chests (`features/treasure.js`), extras such as
   the tappable reactions (`mapExtras`), and the learner's marker (`features/marker.js`).
3. **After the render** (`afterRender`): place the marker, solve the nameplates (`features/nameplates.js`), start
   the interface motion, show toasts for minor milestones, play the fresh sounds (planks, region unlock), start the
   bridge cinematic or Podi's growth moment when one is due, switch the soundscape, and pause the map's animations
   while it is scrolled out of view.

Fresh events are not animated with reduced motion. The new state is simply shown.

## The map

`config/world-map.js` holds the geometry in map units (400 × 1400, y grows downwards, so the journey climbs from the
village at the bottom to the camp at the top).

| Thing | Data | Rule |
|---|---|---|
| Checkpoints | `N` (9 points, lesson order `l1`–`l6`, the level test `p1`, `l7`, `l8`) | one per shared lesson, on the road |
| Road | `ROUTE`, `RIDX` | `ROUTE[RIDX[i]]` is checkpoint `i`; two extra points cross the river |
| Regions | `REGIONS` (horizontal bands) | village 0–2, fields 3–5, river 6, town 7–8, camp (future, no lessons) |
| Bridge | `PLANKS` = 12 | see below |
| Landmarks | `WELL`, `BAKERY`, `MILL` … | art, chest anchors and nameplate obstacles |

The lessons themselves (titles, words, statuses) belong to the shared core (`shared/core.js`). The prototype only
reads `P.S.status[lessonId]`: `done`, `current` or `locked`.

## Progress rules

| Rule | Where | What it does |
|---|---|---|
| Region state | `regionInfo()` in `book.js` | `future` (the camp), `done` (every lesson done), `now` (at least one lesson not locked), otherwise `locked`. The stage 0–3 drives how built-up the region looks. |
| Bridge | `bridgeCount()` in `book.js` | One plank per streak day and per finished lesson, at most 11. The level test lays the 12th, the keystone. |
| Chests | `visibleSpots()` in `features/treasure.js` | Only open regions show chests, and only the first unfound chest of each region. Found chests stay as keepsakes. Pure and unit-tested. |
| Podi's growth | `stageOf()` and `nextIn()` in `features/companion-growth.js` | Lessons done → stage, from `config/evolution.js`. Decorative only: it never grants or reads XP, rewards or unlocks. |
| Milestones | `afterRender()` in `book.js` | The render in which the bridge reaches 12 planks plays the cinematic (the 12th needs the level test). A region opening only shows a toast and plays a sound. |

XP, the streak and the daily goal come from the shared core. Nothing here is stored: a reload starts again from the
URL (`?done=`, `?stage=`; see `EDITING_GUIDE.md`). The story-moment presets (`applyStage`: `start`, `today`,
`bridge`, `town`, `end`) set the lesson statuses, streak, XP and medal tier together.

Production will grant all of this through idempotent domain commands (`src/domain/`). The prototype only shows it.

## The living world

- **Time of day:** `auto` follows the simulated sunrise and sunset of the chosen city; the Design Lab panel or
  `?time=` fixes it. The four phases map to the production lighting palettes (`sunrise`, `daylight`, `sunset`,
  `moonlight`).
- **Weather and season:** `shared/weather.js` (`PODWEATHER`), a simulated provider behind a replaceable service.
  Its live provider is switched off. Seven conditions, four seasons. Characters dress for it (`gearCond()`: winter
  cold counts as snow gear).
- **Villagers:** `engines/life.js` and `engines/life-plus.js` (`PODLIFE`) decide what each inhabitant does from time, season,
  weather and region stage. They are pure and deterministic: no DOM, timers or randomness. `art/inhabitants.js`
  holds the schedule and poses, and `simulate()` in `book.js` runs once per render.
- **Reactions:** small tappable delights (the mill, the bell, the stork, ducks, children) in `REACT` in `book.js`.
  Each appears once its region has reached a given stage (the stork and the ducks only when the simulation has them
  there), and none of them blocks learning.
- **Detail:** Rich (default) or Lite, for weaker devices (fewer decorative extras and loops). Saved in the browser.

## Podi and the learner's marker

The marker is the learner's avatar (`shared/avatar.js`) with Podi in its current form (`engines/dragon.js`, `DRAGON`).

| Stage | Lessons done | Form | Marker pose (`MOVE`) |
|---|---|---|---|
| 0 | 0 | egg | `hands` |
| 1 | 1 | cracked egg, head out | `arms` |
| 2 | 2 | legs out | `carry` |
| 3 | 3–4 | hatchling | `hop` |
| 4 | 5–6 | young dragon | `stride` |
| 5 | 7–9 | winged dragon | `ride` |

- **The growth moment.** The form the learner sees lags behind the lesson count until its growth moment has played:
  a short, skippable sheet (anticipation, one soft bloom, the new form). After the bridge, the wings unfold once its
  cinematic has finished.
- **Travel.** After a lesson the marker walks along the road to the next checkpoint (`walk` in
  `features/marker.js`), across the bridge planks with wooden footsteps. The winged form flies with the learner on
  its back (`walkD` in `features/companion-growth.js`), with a victory lap over the town once every lesson is done.
  With reduced motion the marker jumps to its place.
- **Companion cues.** Podi shows small contextual signs (yawning at night, playing in the snow, a leaf in autumn)
  from `PODLIFE.podi()`, and dresses for the weather (umbrella, beanie, scarf).

## The bridge cinematic

`features/bridge-cinematic.js`. When the bridge is complete (all 12 planks; the level test lays the last one), the
map zooms onto the avatar and a layered scene plays: the keystone plank, the crossing, the town revealed, the celebration. It can be skipped at any
moment, and with reduced motion it shows only the final frame. All its sound runs in one group of the audio engine,
which ends with the production outcome `finished`, `skipped` or `failed`. The Design Lab panel replays it.

## Changing behaviour safely

- **Rules that are pure** (`visibleSpots`, `stageOf`, `nextIn`, the config tables) have unit tests. Change the
  test first if the rule is meant to change.
- **Visible behaviour** is covered by the browser suites: `map-flow` (lessons, XP, bridge, regions, chests, layout,
  language, keyboard, weather) and `motion` (Automatic, Rich and Calm, reduced motion, WebKit when it launches).
- **Timing:** walks and flights carry a token (`W.walkTok`), and so does the cinematic (`W.cineTok`). A newer
  run, or ending the cinematic, changes the token. Every pending frame or step checks it and stops. Keep that pattern when you add a timeline, and give
  it an instant path for reduced motion.

# Roleplay engine ("Beszélgetés Podival" / "Conversații cu Podi")

The roleplay engine plays short animated conversations in Romanian: the learner picks what to say, Podi reacts, and
the scene moves on. It runs inside the Opus prototype as plain browser scripts (no framework, no build step, works
from `file://`). The first and reference conversation is **Mama Manu** (`roleplay/scenario-mama-manu.js`): ordering
food at a fast-food counter, six steps, three answers each.

This guide is for developers who change the engine or add a conversation. For the whole prototype, start with
`START_HERE.md`. Runtime paths are relative to `prototype/`.

## Files and layers

All files are in `roleplay/`. `index.html` loads them in this order, after the shared runtime and before `book.js`.
Each layer only uses the layers above it.

| File | Registered as | What it does |
|---|---|---|
| `rp-kernel.js` | `roleplay/kernel` | The shared `RP` object, helpers (`esc`, `clamp`, `rd`, `CANCEL`), 2D matrices (`M`), easing (`EASE`) and the scene clock: one `requestAnimationFrame` loop drives every tween (`tw`), wait (`sleep`) and per-frame ticker. |
| `rp-rig.js` | `roleplay/rig` | `Rig`: a layered SVG character (bones, forward kinematics, two-bone IK for the arms, breathing, blinking, tail, wings, walk cycle, talking mouth). `Prop`: a movable object whose parent is the world or a hand. |
| `rp-scene.js` | `roleplay/scene` | `SC`, the scene on screen (SVG, rigs, props, anchors, layers, camera, animated values), `mountScene`, the camera (`applyCam`, `measureView`) and `anchor()`. |
| `rp-director.js` | `roleplay/director` | The director `D`: the action vocabulary that choreography is written in (`D.say`, `D.walk`, `D.reach`, …). Every action belongs to one run and can be cancelled. |
| `rp-store.js` | `roleplay/store` | Roleplay progress in `localStorage` (see Persistence). |
| `rp-ui-text.js` | `roleplay/ui-text` | Interface text in Hungarian and Romanian (`TXT`) and the interface icons (`IC`). |
| `rp-ui.js` | `roleplay/ui` | The interface: hub (scenario cards), scene chrome, speech bubbles, answers, tips and hints, progress, completion card, exit question. |
| `rp-engine.js` | publishes `window.PODRP` | Scene sound links, the scenario registry, the controller (state machine) and the integration with `book.js`. |
| `rp-art.js` | adds `PODRP.art` | Placeholder art drawn in code: the restaurant interior, Podi's and the learner's rigs, the props, the scenario card and step icons. |
| `scenario-mama-manu.js` | `PODRP.define(…)` | The Mama Manu conversation: all of its text, choreography and sound cues. |

Modules register with `PODBOOK.define(name, value)` and read each other with `PODBOOK.require(name)`, which fails
loudly when the load order is wrong (`app/namespace.js`). The layers share one `RP` object. `rp-engine.js` publishes
it as `window.PODRP` once the whole engine has loaded; `book.js` and the dock treat a missing `PODRP` as "no
roleplay". Scenario and art files use `window.PODRP` only.

Phase 7 split the original single file into these layers without changing any behaviour: each layer's code was
moved verbatim by the Phase 7 extraction script `extract-batch-e3.mjs` (kept in Git history and in the project
archive).

## How a conversation runs

The controller in `rp-engine.js` is an explicit state machine. `PODRP.debug.state().log` shows the states visited.

```
select → loading → intro → podiSpeaking → awaiting → learnerSpeaking → evaluating → reacting
       → feedback → retry → (learnerSpeaking …)              wrong answer: explain, then let the learner try again
       → advancing → podiSpeaking …                            right answer: next step
       → completing → completed                                after the last step
exiting                                                        leaving the scene (to the hub or the map)
```

1. **Start** (`startScenario`): a fresh order state (`def.order()`), the scene is mounted (`def.env()`), placed at
   its intro frame (`def.sync(…, 'intro')`), the clock starts and `def.intro(D)` plays. The intro can be skipped.
2. **Ask** (`askStep`): `step.ask(D, order)` plays Podi's question, then the answers appear.
3. **Answer** (`choose`): the learner's line plays (`def.learnerSays`), then the answer is **evaluated before any
   reaction animation**: `PODRP.evaluate(step, optionId)` only compares stable option ids with `step.accept`.
   Displayed text is never evaluated.
4. **Right answer**: `step.commit(order, optionId)` updates the order state (the only place it changes), the
   reaction plays (`option.react(D, order)`), the scene is re-synced and the next step is asked.
5. **Wrong answer**: the reaction plays; it may return an `undo` function that puts its temporary props away. The tip
   explains why (`option.explain`); from the second wrong answer the key phrase is shown, from the third the right
   answer glows. After a reading pause the scene tidies itself (`undo`, then `sync`).
6. **Completion**: `def.finale(D)` plays, one completion is recorded per run, the completion card opens.

Safety rules the controller enforces:

- **Nothing can block the learner.** Every choreography runs under `guard()`: an exception or a stuck promise ends
  that animation (time-out 15–20 s), and the scene is rebuilt from the order state with `def.sync()`.
- **Cancellation.** Each run has a token (`RUN.tok`). Starting a new run (an answer, the exit, the skip) makes every
  action of the old director throw `CANCEL` at its next step, so old choreography stops instead of fighting the new.
- **Calm mode** (reduced motion, or the prototype's Calm setting): the clock runs instantly, so every tween and wait
  lands at once and the scene shows still frames. Animation sound cues stay silent; answer feedback still sounds.

## The scenario contract

A scenario is one object passed to `PODRP.define(def)`. The unit test `tests/prototype/unit/rp-scenario.unit.mjs`
checks every registered scenario against this contract. `contracts/roleplay.d.ts` has the same contract as TypeScript
types (`ScenarioDefinition`, `ScenarioStep`, `ScenarioOption`, `Director`, `PodRoleplay`);
`tests/prototype/unit/contracts.unit.mjs` fails when the types and the code disagree.

| Field | Type | Notes |
|---|---|---|
| `id` | string | Lowercase letters, digits and `-`, at most 40 characters (the progress store drops other ids). Never change it once released: it is the saved-progress key. |
| `version`, `minutes` | numbers | Content version; the length shown on the card. |
| `kicker`, `title` | `{ hu, ro }` | Card and scene title. |
| `desc(branding)` | → `{ hu, ro }` | Card description for the current branding. |
| `branding` | `{ concept, neutral }` | Location naming. `neutral` is the fallback. A concept name is **not approved** until `DECISIONS.md` records it. |
| `cardArt(brandKey)`, `stepIcon(icon)` | → SVG markup | Card illustration and the step stones in the scene header. |
| `env({ brand, avatar, lite })` | → `{ svg, rigs, props, anchors, cams }` | The scene: SVG markup with `data-layer`, `data-rig`, `data-prop`, `data-cam` hooks, rig definitions with start positions, prop home spots, named anchor points and camera shots. See `RP.art.restaurant()`. |
| `order()` | → object | A fresh order state for one run. |
| `sync(D, order, stepIndex, phase)` | function | Rebuilds the canonical scene at once for a phase: `'intro'`, `'ask'`, `'done'`, `'final'`. Must not animate. |
| `intro(D, { replay, lang })`, `finale(D, order)` | async | Opening and closing choreography. |
| `learnerSays(D, step, option, order)` | async | Plays the learner's chosen line. |
| `ambient(t, dt, { calm, lite })` | function, optional | Per-frame decoration (steam, a swinging sign). Must be cheap and must not throw. |
| `steps` | array | See below. |
| `completion` | `{ title: { hu, ro }, phrases: [{ ro, hu }] }` | The completion card and its useful phrases. |
| `ambience` | string | Interior soundscape id in `engines/audio.js` (for example `'restaurant'`). |
| `audio` | `{ cue: 'sfx.…' }` | Scene cue → sound id in `engines/audio.js`. `'cue@rig'` is a per-character variant. Must map the feedback cues `correct`, `gentle` and `complete`. |
| `voiceFiles` | `{ voiceId: path }` | Human recordings only, same-origin paths. Empty today: the scene runs text-only. |
| `recordings()` | → `[{ id, speaker, ro }]` | The recording manifest: every Romanian line with a stable id. |
| `lines` | `{ key: { ro, hu, voice } }`, optional | The scenario's spoken-line table (Mama Manu builds its manifest from it). |
| `worldLink` | `{ buildingType, openWith, scenarioId, placed }`, optional | Contract only: a future map building could open the scene. Nothing reads it; nothing is placed on the map. |

Each step:

| Field | Notes |
|---|---|
| `id`, `icon`, `label: { hu, ro }` | Stable step id, its step-stone icon and its name. |
| `ask(D, order)` | Podi asks the question. |
| `options: [{ id, ro, hu, voice, gesture, explain, react }]` | The answers. `ro` is what the learner says (the conversation is always Romanian), `hu` the optional translation, `voice` the recording id, `explain: { hu, ro }` the tip for a wrong answer, `react(D, order, { fast, calm })` the reaction (a wrong answer may return an `undo` function). |
| `accept: [optionId, …]` | The accepted answers (stable ids). |
| `commit(order, optionId)` | Applies an accepted answer to the order state. |
| `key: { ro, hu }`, `hint: { hu, ro }`, `words: [[ro, hu], …]` | The key phrase (shown after two wrong answers), the help card and its word list. |

Text rules (checked by the unit tests): Romanian uses **ș ț** with a comma below (never ş ţ with a cedilla),
Hungarian uses **ő ű** (never õ û). Every text has both languages.

## The director vocabulary

Choreography is an `async` function that receives a director `D`. Every action checks first that its run is still
current. Durations are in milliseconds of scene time (faster when the learner taps to hurry, instant in calm mode).

| Action | What it does |
|---|---|
| `D.say(who, { ro, hu, voice }, { beat })` | Shows the speech bubble at once, moves the mouth, plays the recording if one exists. |
| `D.hush(who)` | Stops the talking mouth. |
| `D.face(who, name)`, `D.look(who, target)`, `D.hand(who, hand, shape)` | Expression from the rig's `faces`; gaze toward a rig, anchor, prop or point; hand shape. |
| `D.pose(who, { root, bones }, d, ease)`, `D.rest(who, d)` | Key a pose; return the bones to rest. |
| `D.turn(who, face)`, `D.walk(who, x, { y, s, d, face })` | Turn around; walk (footstep cues follow the walk cycle). |
| `D.reach(who, hand, target, d, { level, wrist, pose, bend })`, `D.relax(who, hand)` | Two-bone IK reach; arm back to rest. `level` keeps a held tray level. |
| `D.grab(who, hand, propId)`, `D.place(who, hand, target, d, { snap })`, `D.putBack(who, hand, propId)` | Pick a prop up (no jump), put it down, return it home. |
| `D.spawn(propId, at)`, `D.hide(propId)`, `D.part(propId, part, on)`, `D.move(propId, to)`, `D.inHand(propId, to)` | Show, hide, toggle a named part, slide a free prop, adjust a held prop. |
| `D.cam(shotOrPoint, d)` | Camera move to a named shot from `env().cams`. |
| `D.val(name, to, d)`, `D.setv(name, v)` | Animate a scene value that `ambient()` reads (a door hinge, a sauce stream). |
| `D.nod`, `D.shake`, `D.tilt`, `D.hop`, `D.jolt`, `D.flutter`, `D.gesture(who, name)` | Shared gestures; a rig definition may add its own (`gestures`), played with `D.gesture`. |
| `D.wait(ms)`, `D.all(...promises)` | Wait in scene time; run actions together. |
| `D.sfx(cue, opts)` | A scene sound cue (silent for a superseded run, and in calm mode unless it is answer feedback). |
| `D.fast(on)`, `D.isFast()`, `D.instant()` | Quicker timings for the rest of the run; whether the clock is instant. |
| `D.rig(who)`, `D.prop(id)`, `D.anchor(a)` | Direct access when a helper needs it. |

A fire-and-forget action (not awaited) must swallow cancellation, as the reference scenario's `bg()` helper does:
`const bg = p => { if (p && typeof p.catch === 'function') p.catch(() => {}); return p; };`.

## Adding a conversation

1. Copy `roleplay/scenario-mama-manu.js` to `roleplay/scenario-<id>.js`. It is the reference implementation: keep
   its structure (data first, then helpers, `sync`, `intro`, `finale`, the steps, the definition) and replace the
   content.
2. Write the text first: the six (or more) steps, the accepted answers, an explanation for every wrong answer, the
   hints and word lists, the completion phrases, in both languages. Educational content needs the owner's review.
3. Reuse the restaurant art (`RP.art.restaurant`) or add an environment to `rp-art.js` with the same
   `{ svg, rigs, props, anchors, cams }` shape. Characters reach about 59 (Podi) and 49 (the learner) world units
   from the shoulder: place props within reach.
4. Write `sync()` before the choreography: it is what makes every animation safe to interrupt.
5. Load the file in `index.html` after `scenario-mama-manu.js` and add it to `tools/prototype/export-allowlist.mjs`.
6. Run `pnpm.cmd run test:prototype:unit`: `rp-scenario.unit.mjs` loads every roleplay script listed in
   `index.html`, so it checks the new scenario automatically.
7. Open `index.html?rp=<id>` to start it directly (`&rpquick` shortens the intro; `&rpbrand=neutral` shows the
   neutral branding). Then run the browser suites (`TESTING.md`).

## Sound and voice

The engine never plays sound itself. `book.js` connects it to the prototype's audio engine (`engines/audio.js`) through
`PODRP.connect({ sfx, audio, avatar, name, detail })`. A scene cue is looked up in the scenario's `audio` map and
played through `sfx` with `{ scene: true }`. Entering a scene calls `audio.enterScene('rp:<id>', ambience)`: the
map's music, ambience and sounds stop and the interior soundscape fades in; leaving calls `exitScene` and restores
the map. Voice lines play only from human recordings listed in `voiceFiles`; there is no speech synthesis.

## Persistence

`rp-store.js` keeps roleplay progress under its own key, `pod.design-lab.book-dragon.roleplay.v1` (also listed in
`config/storage.js`); `rp-engine.js` publishes it as `PODRP.store = { key, load, save, reset }`:

```json
{ "v": 1, "done": { "mama-manu": { "n": 2, "at": "2026-12-12" } }, "brand": null, "tr": false }
```

`done` counts completions per scenario (`at` is the UTC date of the last one), `brand` is the Design Lab branding choice
(`null` means concept; `?rpbrand=` in the URL overrides it), `tr` whether the Hungarian translation is shown. Anything foreign is dropped on load; a broken or missing value gives the defaults; private
mode is ignored. The roleplay never reads or writes map progress, XP, rewards or the bridge. A mid-scene reload
returns to the map: conversations are not resumed.

## Integration with book.js

| Call | When |
|---|---|
| `PODRP.connect(links)` | Once, at start: sound effects, the audio engine, the avatar, the learner's name, the detail level. |
| `PODRP.open(core)` | The Podi tab in the dock: opens the hub as the core overlay `rp`. |
| `PODRP.overlay(core, o)` | The core's overlay renderer: re-inserts the persistent root, so a re-render (language switch) never restarts the scene. |
| `PODRP.hostClosed()` | After any overlay closes: if it was the roleplay, stops its clock, timers, tickers and sounds. |
| `PODRP.txl(lang, key)` | The dock's label before the hub has opened. |

## Testing and debugging

- Unit tests (no browser): `rp-kernel`, `rp-rig`, `rp-store`, `rp-director` and `rp-scenario` in
  `tests/prototype/unit/`.
- Browser suites: `tests/prototype/regression/roleplay.plan.cjs` (32 checks: flow, keyboard, calm, persistence, exit,
  reload) and `roleplay-audio.plan.cjs` (54 checks: cues, ambience, isolation from the map's sound).
- In the browser console, `PODRP.debug` reads the state (`state()`), answers by id (`choose('b')`), starts, skips,
  exits, jumps to a step (`jump(3)`) and slows or speeds the clock for review (`speed(0.25)`).

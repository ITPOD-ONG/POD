# Audio engine (Opus prototype)

For developers who change a sound, the soundscape or the sound settings. Every sound in the prototype is made in the
browser with the Web Audio API from oscillators and generated noise: there are no audio files, downloads or network
requests, no third-party material and no speech synthesis.

## Files

| File | What it does |
|---|---|
| `engines/audio.js` | The engine, published as `window.PODAUDIO`: settings, the ambience beds, sparse events, music, the 43 one-shot sounds, interior scenes, the cinematic group, voice playback and diagnostics. `contracts/audio.d.ts` types its API. |
| `features/audio-settings.js` | The prototype's glue: which soundscape the map asks for, the settings gear and its sheet (sound on or off, mute, four volumes, the animation setting), and the answer, lesson and button sounds. |
| `book.js` | The adapter `AUD` (`window.PODAUDIO` or `null`) and `sfx(id, options)`, which plays an effect only when sound is on. Many features play through `sfx`. `book.js` also hands both to the roleplay (`PODRP.connect`). |
| `roleplay/rp-engine.js` | Scene cues and the interior soundscape of a conversation (see `ROLEPLAY_ENGINE.md`). |

The engine mirrors the production engine (`src/media/audio-engine.ts`): the same four channels (music, ambience,
effects, voice), the same settings key and schema (`pod.audio-settings.v1`), ducking (other channels × 0.25 while a
voice line plays), gain ramps (0.08 s) and activation rule. The soundscape reports the production ambient profile ids
(`day_<season>`, `night`, `rain`, `snow`, `shelter`).

## Lifecycle

1. **Page load.** The engine reads the saved settings and listens for the page being hidden or shown. It creates no
   audio context yet: browsers allow sound only after a gesture.
2. **Sound on.** The learner turns sound on in the settings sheet. `activate()` runs synchronously inside that click:
   it creates the audio context, the compressor, the channel buses and the environment faders, resumes the context and
   remembers the opt-in (`pod.design-lab.audio-optin.v1`). A learner who had sound on before gets it back on their
   first click or tap (`observe()` in `features/audio-settings.js`).
3. **The map's soundscape.** `updateScape()` asks `PODAUDIO.soundscape({ phase, season, condition, region })` for the
   current situation and passes the result to `setScape()`. The region is the current lesson's region, `camp` on the
   Opportunities tab, the cinematic's region during the bridge cinematic, and the village before the map exists.
   Ambience beds cross-fade over a few seconds; a scheduler (every 0.25 s) fires the sparse events (birds, bells, owl,
   thunder, …) and the music's next chord (day or night mood).
4. **Interior scenes** (the roleplay restaurant). `enterScene(id, interior)` fades the map's ambience, music and
   one-shots to silence in 0.45 s and stops them, and only then fades the interior in (0.6 s). Nothing new starts
   while a switch is fading. Inside, map sounds are blocked and a map change is only remembered; outside, scene cues
   are blocked. `exitScene(id)` cancels the scene's pending sounds and restores the latest outdoor soundscape and the
   music. Mute and volumes are never changed by a switch.
5. **Cinematics.** `cineStart()` opens a sound group for the bridge cinematic; `cineStop(outcome)` cuts everything in
   it at once (`finished`, `skipped` or `failed`, the production values).
6. **Voice.** `playVoice(src)` plays a human recording from the same origin and ducks the other channels. None exist
   yet: every conversation runs text-only. `voiceTest()` plays a non-speech placeholder tone that shows the ducking.
7. **Hidden page.** Hiding the tab (or leaving the page) silences everything and suspends the context; showing it
   again resumes.
8. **Sound off.** `deactivate()` silences the engine, keeps the volumes and forgets the opt-in.

## Lesson and button sounds

The shared core has no answer hooks and is never changed, so `features/audio-settings.js` reads the lesson state just
before a click (capture phase) and again right after the core has handled it:

| What changed | Sound |
|---|---|
| The lesson was just finished | `sfx.xp`, plus `sfx.achievement` when it earned a medal |
| New feedback on an answer | `sfx.answer.correct`, `sfx.answer.retry` or `sfx.answer.reveal` |
| Nothing in the lesson, a button was clicked | `sfx.ui.tap` (not for the sound buttons, `spot`, `react` or `cineplay`, and never for a disabled button) |

Enter in the typed answer (`#type-in`) counts like a click, but never taps.

## Adding or changing a sound

1. Add or change the generator in the `SFX` table in `engines/audio.js`. Ids follow the production shape:
   `sfx.<area>.<name>` (for example `sfx.answer.correct`). Keep it short and quiet; a repeat guard (`GAP`) stops
   machine-gun repeats of steps and taps.
2. Play it with `sfx('sfx.…', options)` from `book.js` or a feature, or map a roleplay cue to it in the scenario's
   `audio` table. A cue that belongs to an animation stays silent in calm mode; answer feedback always sounds.
3. A new ambience bed or event: add it to `soundscape()` and give it a Hungarian and a Romanian label (`snd_<name>` in
   `i18n/strings.js`): the settings sheet names what is playing. `tests/prototype/unit/audio-engine.unit.mjs` checks the labels.
4. Run the unit tests and the browser suite `roleplay-audio` (54 checks: cues, ambience, isolation of the restaurant
   from the map's sound, levels before and after every switch). Listen with headphones before you commit.

## Diagnostics

In the browser console: `PODAUDIO.stats()` shows the graph state (context, channel gains, beds, environment, live
sources), `PODAUDIO.levels()` the short-term level of each path in dBFS (-120 is silence), `PODAUDIO.scape` the
outdoor soundscape. The automated checks use the same calls; no audio is recorded or sent anywhere.

## Tests

- `tests/prototype/unit/audio-engine.unit.mjs`: the soundscape resolver for every situation, the saved settings (key, format,
  validation), subscribers, the opt-in, the hidden page and the interior isolation state. No Web Audio needed.
- `tests/prototype/unit/audio-settings.unit.mjs`: the gear, the settings sheet, the animation setting, the soundscape the map
  asks for, and the lesson and button sounds.
- `tests/prototype/regression/roleplay-audio.plan.cjs`: the real engine in a browser.

## Known debt

`engines/audio.js` (626 lines) is one closure: the low-level helpers, the beds, the music, the `SFX` table and the public API
share its state. Splitting it would mean rewriting it, so Phase 7 left it whole. A later split could start with the
`SFX` table (pure data plus generators) and the soundscape resolver, which are already independent.

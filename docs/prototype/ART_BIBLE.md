# Living Picture-Book: art bible (Design Lab proposal)

> **Moved in Phase 7.1** from `design/mockups/concept-a-book-dragon-opus/ART_BIBLE.md` and otherwise unchanged. File
> and folder names below are as they were when each section was written: the prototype's own files are now in
> `prototype/` (engines in `prototype/engines/`, stylesheets in `prototype/styles/`, the font in
> `prototype/assets/fonts/`). The other Design Lab variants, the Design Lab hub (`design/mockups/index.html`) and the
> review evidence in `design/reviews/` are archived outside the project, and the backups named below are untouched.
> `docs/PROJECT_CONSOLIDATION_REPORT.md` has the path map and the archive locations.

> **Opus variant:** this copy lives in `concept-a-book-dragon-opus/`. It is an isolated art-direction study built on the pre-Phase 4.2 Dragon baseline. Sections 1–14 are inherited from the Dragon variant unchanged. The Opus direction, its behaviour differences and its evidence are in section 15.
>
> **Dragon variant:** the Dragon copy lives in `concept-a-book-dragon/` and is based on Living Picture-Book Plus. Sections 1–11 are inherited; the dragon growth arc is in section 12.

**Status: proposal, not approved.** Final art, typography, character identity, asset licensing and the cultural motifs below all need stakeholder approval recorded in `DECISIONS.md`. `PROGRESS.md` and `DECISIONS.md` were not changed in this pass, because the work was limited to `design/mockups/`.

All art here is drawn in code (inline SVG and CSS). It uses no third-party assets and copies no external scene compositions.

**Where it lives:**

- `concept-a-book/` is a fork of `concept-a-evolution/`.
- Concept A and the Evolution variants (Flat, Clay and Plush) are unchanged.
- The shared rigs gained only opt-in options: `PODI.render({ variant: 'book', view: 'back' })` and `AVATAR.render(cfg, { style: 'book' })`. Every existing output stays byte-identical.

## 1. Principle

The goal is more personality and warmth, not more graphical complexity. The environment carries the story, so the interface stays simple: the same cards, controls and lesson flow as Concept A.

## 2. Two-tone illustration system

- Every volume has two flat tones:
  - a **lit tone**
  - a **shade tone** on the side away from a single light source at the **top left**
- No outlines, gradients or filters, and no texture.
- **How a shape is built:** draw the shape in its shade tone, then draw a lit copy shifted toward the light and clipped to the silhouette. This is how Podi and the avatar head and torso are drawn.
- **Buildings** use a 3/4 picture-book view:
  - lit: the front wall and the front roof plane
  - shade: the side wall and the gable
  - a short cast shadow falls to the bottom right
- **Trees:** a shade canopy with a smaller lit canopy toward the light.
- **Poplars:** a lit and a shade half.
- **Depth:** everything that stands up is sorted by its ground line, so near objects overlap far ones.
- **Shadows:** ink `#1E2A3B` at 10–16 % opacity. These are the only translucent shapes.

## 3. Palette

The official colours are used only through roles:

| Role | Colour |
|---|---|
| Brand / progress | teal `#127370`, shade `#0D5A57` |
| Celebration / keystone | yellow `#FFC83D`, shade `#E2A72A` |
| Ink | navy `#1E2A3B` |
| Paper | cream `#FBF8F3` |

Supporting world tones, as lit / shade pairs:

- walls `#F8F0E0` / `#E2D2B4`
- terracotta `#DE7B5F` / `#BC5F46`
- ochre `#EBC46C` / `#CDA24C`
- wood `#BE9058` / `#8E6634`
- stone `#DCD4C2` / `#BDB39E`
- water `#8CC4C2` / `#72ACAD`

**Region palettes.** Each region has its own ground colour and roof set, so the learner can feel where they are:

| Region | Ground | Character |
|---|---|---|
| Village | warm meadow `#EFE6C8` | terracotta and ochre roofs, flower boxes |
| Fields | fresh green `#E8EBC3` | wheat and green striped fields, haystacks |
| River | cool green `#DCEACD` | teal water, poplars along the banks |
| Town | sunny stone `#F1E9D3` | teal, yellow and coral roofs; a market square |
| Camp (future) | dusk `#E6E1D3` | yellow tents |

**Seasons and weather** swap these tones (tree tones, ground, sky) through CSS variables, plus a light multiply tint. Nothing is re-rendered.

## 4. Character proportions

| Character | Proportions |
|---|---|
| Townsfolk | about 3 heads tall, oval head, two-tone body, one gesturing arm; children 0.78× |
| Learner avatar (shared rig) | about 2.7 heads; the main character; two-tone in `style: 'book'` |
| Podi (shared rig) | chunky toddler build, large head; companion; two-tone front view and a proper **back view** (spine plates, tail toward the viewer, snout peeking right) |

Faces are minimal: two bead eyes, a small mouth and soft blush. Clothing is everyday and mixed. It avoids costume stereotypes: people are shown working, not dressed as national symbols.

## 5. Environmental storytelling

**Buildings show their purpose:**

- bakery: pretzel sign, oven chimney with smoke, bread on the counter
- windmill: turning sails
- apiary: painted hives with bees
- market: striped stalls with vegetables and flowers
- fisher's boat: rod and ripples
- builders' signpost: next to stacked planks
- clock tower: clock face, flag and tiled spire

**The world fills up with progress.** Each vignette has a region stage at which it appears: 1 = region open, 2 = growing, 3 = complete. New arrivals walk or fade in once.

| Region | Stage 1 | Stage 2 | Stage 3 |
|---|---|---|---|
| Village | baker with a tray; stork on its nest | children playing ball; hens | neighbour on a bench, waving |
| Fields | beekeeper | grazing sheep | farmer raking by the haystacks; fruit on the orchard trees |
| River | fisher; ducks; builders carrying a plank (until the bridge is finished) | wading stork | — |
| Town | market seller and customer | neighbours chatting by the fountain | child playing |

**Sky:** a small flock and a gliding stork, in daytime only.

**Tappable reactions** are optional, never block learning, and have 44 px targets:

- windmill: the sails spin up
- clock tower: the bell swings
- stork: it clatters its beak
- ducks: they flap
- children: they jump

Each reaction shows a small vector emote. Discovery spots also make their building squash and bounce.

## 6. Cultural details (proposals for stakeholder review)

These are chosen because they are **shared** by Romanian and Hungarian rural heritage. Each is shown as part of everyday life, not as a symbol or costume. Please confirm, replace or remove each one.

1. **Sweep well** (RO *cumpănă*, HU *gémeskút*): at the village well, the pole slowly rocks.
2. **Storks nesting on a pole:** a familiar spring sign in both countries. Hidden in winter.
3. **Carved wooden gate** at the start of the road, inspired by the gate traditions of both cultures. It is deliberately generic: no specific regional carving pattern is copied.
4. **Haystacks** (RO *căpiță*, HU *boglya*) in the fields.
5. **Clock tower with a glazed-tile pattern on the spire:** a nod to Transylvanian town roofs. It is shown without religious symbols.
6. **Market square** with produce and flowers, linked to the existing *mărțișor* culture card.

To avoid stereotypes:

- no folk costumes on characters
- no flags or national emblems
- no caricatured professions or ethnic markers
- skin tones and clothing are varied and modern

## 7. Motion

- **Loops** are calm: 1–7 s, small amplitudes, transform or opacity only.
- **Pausing:**
  - the whole map pauses when it is off-screen
  - each vignette pauses when its part of the tall map is off-screen
- **Calm mode and `prefers-reduced-motion`** remove the sky life and stop the map loops, leaving the still illustration.

## 8. Cinematic: "The bridge"

The cinematic keeps Richie's camera idea: the map camera finds the learner's own avatar, then the scene becomes an illustrated perspective. It is layered 2D and does not pretend to be 3D.

**Lead-in:** the map zooms onto the avatar, then an iris opens into the scene.

**Beats:**

| Time | What happens |
|---|---|
| 0–2.2 s | At the bridgehead, close and high. The golden keystone plank drops in with a squash, the planks ripple, dust puffs and Podi hops. |
| 2.2–5.4 s | The crossing. The avatar and Podi, seen from behind, walk onto the bridge. The camera dollies with them: each plane scales about the horizon by its depth, so the near bank passes below and the town grows. |
| 5.4–8.6 s | The over-the-shoulder reveal. The fog flats slide apart, windows and lamps light one by one, the bunting unfurls, the flag waves, townsfolk come out and wave, storks and birds lift off, and Podi turns to the learner. |
| 8.6 s → | Front-on celebration: confetti, the chapter and achievement title, and *Continue*. |

**Portrait phones** get a closer framing: the story stays in the central safe area, and the side scenery is decorative.

**Controls and accessibility:**

- *Skip* is available throughout.
- Reduced motion shows the final frame as a still poster.
- Time of day, season and weather apply, including the characters' weather gear.

## 9. Living world: environmental simulation (Design Lab proposal)

**Status: proposal, not approved.** This section was added with the context-aware living world. All of it is disposable Design Lab evidence; a production version would be rebuilt as typed domain code.

The inhabitants now behave according to the time of day, the season and the weather, instead of only being recoloured. The design priority is believable behaviour, not more decoration.

**Where it lives:**

- `life.js` (new, isolated): a pure, deterministic resolver. It has no DOM access, timers, randomness, pathfinding or network.
- `book.js`: inhabitant slots, poses, props and transitions.
- `book.css`: the "living world" section at the end.
- Concept A, Flat, Clay, Plush, the shared rigs and the Next.js app are unchanged.

### Resolver

Inputs: region, region progression stage, local time (dawn, day, dusk or night), season, weather (condition, temperature, wind) and NPC role.

Priority, highest first:

1. **Stage gate:** someone appears only from their region stage.
2. **Night:** everyone is indoors.
3. **Severe weather:** storm, or a gale of 50 km/h or more.
4. **Rain, fog and snow.**
5. **The role's daily schedule.**
6. **The season's activity** while outside.

The same inputs always give the same result. If a Design Lab override sets the season, the temperature is clamped to a range that fits that season. Without this, you would get "summer at −2 °C".

| Role | Dawn | Day | Evening (dusk) | Night |
|---|---|---|---|---|
| Baker | opens, carries fresh bread; oven smoke | sells (under the awning in rain) | shop closes, goes in | indoors |
| Market seller | sets out goods | sells; summer adds an outdoor-market crate | packs up; goods covered | indoors |
| Villagers (customer, neighbours) | at home | errands, chatting | walk home with a lantern | indoors |
| Householder | stretches at the door | spring planting, summer watering, autumn sweeping leaves, winter firewood | goes in | indoors |
| Children | asleep | play by season (below) | go home | indoors |
| Farmers | feed the animals | sow, turn hay, harvest by season; fields rest in winter | walk home | indoors |
| Beekeeper | — | inspects hives (autumn: honey); hives stay shut in bad weather and in winter | — | indoors |
| Fisher | fishes (not in winter) | fishes | summer evenings only | indoors |
| Builders | carry planks | carry and hammer; gone once the bridge is finished | go home | indoors |

### Seasons

- **Spring:** planting flowers, seedlings, sowing. Storks are back on the nest, and a V of migrants returns.
- **Summer:** ball games, splashing at the fountain, a picnic in the fields, fishing, a busier market, fireflies at night.
- **Autumn:** harvest baskets, sweeping leaf piles, children jumping in leaves, scarves. A long V of birds leaves southwards, and the storks are already gone. The market sells pumpkins.
- **Winter:** no football, picnics or fishing, and more time indoors, with warm clothes and firewood. The market sells apples, and the bees stay in the hive.
  - **Snow is a weather condition, not a season.** A snowman, snowballs and shovelling appear only when snow is present.

### Weather overrides the schedule

| Weather | Effect |
|---|---|
| Rain | Workers wear raincoats; people out walking carry umbrellas. The baker and the seller shelter under their awnings, and one child jumps in puddles. Everyone else goes in, and their windows light up. |
| Storm | All outdoor activity stops. |
| Snow | Winter clothes and snow activities. Hens, sheep and outdoor leisure go in. |
| Wind | Movement increases: trees, sails, chimney smoke blown sideways. Children fly kites. A gale stops leisure. |
| Fog | Quieter streets (leisure and fishing stop), and the lamps are on. |

### Movement

- When the context changes between renders, the people affected walk in a straight line to their door, or a few steps away, and fade out. Leaving a building plays the same in reverse, and people heading home shift to the midpoint of their route.
- Nothing runs on a timer: the time-of-day controls, the weather service and auto mode trigger re-renders.
- Calm mode and `prefers-reduced-motion` skip the transitions and show the resolved state as a still.
- Off-screen regions pause, as before.

### Podi

Podi has small cosmetic behaviours tied to the context:

- stretching at dawn
- swaying happily in the sun
- side-stepping puddles in rain (with an umbrella)
- bouncing in the snow
- leaning into the wind
- yawning at night, with a "zz" cue

A line in the hello card always says that Podi is ready to teach. Podi's lesson appearance is unchanged.

### Design Lab readout

"A világ élete / Viața lumii" shows:

- how many inhabitants are outside, sheltering or indoors
- why (schedule, night, or which weather override)
- what each one is doing

Use it to review whether the behaviour is believable.

### Safety contract

The simulation never reads or writes lessons, XP, rewards, streaks or progression. Every lesson stays available at every hour and in every kind of weather. Night, storm and snow were tested: all checkpoints stay enabled.

### Open questions for stakeholders

- Are the picnic, the market-goods rotation and the lantern walk home believable for the target regions?
- Should the owl, bats and hedgehog stay?
- Does night need more life, for example a late baker's light?

## 10. Atmospheric lighting and immersive audio (Design Lab proposal)

**Status: proposal, not approved.** This section was added in Phase 4. Every sound in this prototype is an original procedural placeholder. No lighting, music or sound decision here is final. The production build must be rebuilt as typed React and domain code on top of Codex's engine; do not copy this prototype into it.

**Where it lives:**

- `audio.js` (new, isolated): the Web Audio engine and a pure `soundscape()` function. No dependencies, files or network.
- `book.js`:
  - the lighting block in `mapLayers()`
  - the audio adapter, interaction observer, cinematic cues and settings sheet, all before `POD.register`
- `book.css`: the two "Phase 4" sections at the end.
- `index.html`: loads `audio.js` after `life.js`.
- The shared core, the other variants, Codex's `src/` files and the Next.js app are unchanged.

### 10.1 Lighting

Every light is a flat SVG radial gradient in `.w-lights`, which sits above the night tint:

- There are no CSS filters, blur, bloom or backdrop filters on the map.
- Animation uses only `transform` and `opacity`.
- Lights appear only in regions the learner has opened. The camp is always shown, as a far-off promise.

| Light | Behaviour |
|---|---|
| Windows | Each has its own warmth (`--b`). At dawn and dusk, about a third stay dark ("late" homes). A quarter flicker very slowly. On a change to dusk or night they come on one by one, staggered 0.24 s apart. Winter makes them brighter (warm interiors), even at dusk. |
| Street lanterns | A soft halo, 1.6× wider in fog. On wet ground after dark they cast a rippling warm reflection. |
| Carried lanterns | Villagers walking home at dusk carry a lantern. Its glow uses the same movement vector as the walker, so the two stay together. |
| Moonlight | Clear, windy or partly cloudy nights: a soft moon pool on the river with shimmering strokes, plus a glint on the fountain. Cloudy nights dim it. |
| Stars | 14 twinkling stars over the far (camp) edge of the map; 5 when cloudy. A shooting star crosses about every 24 s, on clear nights only. |
| Campfire | Stone ring and logs; four flame tongues; embers; rising sparks; a warm breathing pool of light after dark. |
| Fireflies | Summer nights only, never in wet, windy or foggy weather (from `life.js`). Each one wanders on its own path and pulses on its own rhythm. 9–16 in total, depending on the opened regions. |
| Discoveries | A soft light pool behind undiscovered surprises, larger at night. The button's target size is unchanged. |
| Next lesson | A gentle breathing glow under the current checkpoint, warmer after dark. |
| Bridge progress | Each newly laid plank gets a golden bloom in its own layer (`.l-fx`), so it also shows in daylight. The keystone gets a larger, longer bloom. |

**Contextual wash** (`.l-wash`) by time and weather:

- dawn: warm from the east
- dusk: golden from the west
- night: cool moonlight (screen blend) against the warm lamps
- winter day: cool daylight
- stormy day: slightly darker

**When lights are on:**

- dawn: dim
- dusk: mostly on
- night: on
- stormy or snowy day: faint, for dark-day interiors
- rain, fog or snow at night: fully on

The map card carries the production palette name in `data-palette`: sunrise, daylight, sunset or moonlight.

### 10.2 Audio architecture

There are four independent channels, matching production: **music, ambience, effects, voice**. Each one is a gain bus, and the buses feed master → gentle compressor (limiter) → output.

**Activation and settings:**

- **Activation:** nothing is created until the learner presses "Hang bekapcsolása / Pornește sunetul". `activate()` runs synchronously inside that click.
- **Returning learners:** the opt-in is remembered. Their first click or tap anywhere resumes sound; sound never starts on page load.
- **Settings:** master mute, plus a 0–100 % volume per channel. They are saved in `localStorage` under `pod.audio-settings.v1` as `{version:1, muted, volumes}`, the same key and shape as production.
- **Mute or hidden page:** gains ramp to 0, the event scheduler stops, and the AudioContext is suspended after 250 ms. Showing the page again resumes it.
- **Ducking:** while voice plays, the other channels drop to 0.25×, with a 0.08 s ramp (the production constants).

**Ambience profiles** come from `soundscape({phase, season, condition, region})`, a pure function:

- The profile id follows production `ambientProfile`: `shelter` (storm), `rain`, `snow`, `night`, or `day_<season>`.
- Looping beds cross-fade over about 1–1.6 s: wind, cold wind, rain, river, distant village and fire.
- Sparse events are randomised, every 250 ms at most.

| Context | Sound |
|---|---|
| Dawn | birds, a soft distant rooster |
| Day | birds, river, distant village, rare bell |
| Evening | crickets, light wind, occasional bell |
| Night | owl, quiet wind; seasonal insects (summer crickets; none in winter or snow) |
| Rain | rain bed and droplets |
| Storm | rain, wind and rare, low, distant thunder. No birds and no fire. |
| Winter | quieter: cold wind, fewer birds |
| Autumn | rustling leaves |
| Camp (Opportunities tab) | fire crackle |
| Fog and snow | muffled (1.5 kHz low-pass) |

Region weighting:

- river: more water
- fields: more birds
- town: more bells
- a faint fire at dusk and night near the town (the camp above it)

**Music:** a sparse generative pad of soft chords (every 8 s by day, every 12 s at night) with rare pentatonic plucks.

**Interaction sounds** (asset ids follow production `play(channel, assetId)`):

| Asset id | Trigger |
|---|---|
| `sfx.ui.tap` | buttons |
| `sfx.step` (`wood` on the bridge) | footsteps while walking |
| `sfx.discovery` | a new surprise |
| `sfx.answer.correct` | correct answer |
| `sfx.answer.retry` | first mistake: a soft rising pair, never a buzzer |
| `sfx.answer.reveal` | answer shown |
| `sfx.xp` | lesson complete |
| `sfx.achievement` | level-test tier |
| `sfx.plank` | each new plank, staggered 0.14 s |
| `sfx.region.unlock` | region unlocked |
| `sfx.bridge.complete` | bridge complete (no cinematic) |
| `sfx.react` | tappable scenery |

The shared core has no lesson hooks. A capture-phase observer reads `POD.state` before and after each click or Enter and plays the cue for whatever changed. It is read-only.

**Cinematic:**

| Time | Sound |
|---|---|
| start | musical swell |
| 0.35 s, 0.62 s | keystone and plank thuds |
| 2.3–5.1 s | wooden footsteps |
| 5.0 s | air as the fog parts |
| 5.4 s | ambience crosses into the town |
| 5.6 s | reveal chord |
| 8.7 s | celebration |

Light motes drift over the scene.

- Every cue is in one cinematic group. Skip or Escape ramps it to 0 in 30 ms and stops all of its sources, and the outcome is recorded as `skipped`.
- Reduced motion: only the reveal chord plays, and the outcome is `finished`.
- Muted: nothing plays.

**Voice:**

- `playVoice(src)` accepts only same-origin recorded files and ducks the other channels.
- No speech is synthesised.
- Romanian pronunciation will come only from human speakers.
- The "ducking test" button plays a non-speech tone.

### 10.3 Asset provenance register

| Asset | Origin | Status |
|---|---|---|
| All lights, glows, stars, fireflies, campfire, motes | Original SVG/CSS written for this prototype | Placeholder art direction |
| Ambience beds (wind, cold wind, rain, river, village murmur, fire) | Procedural: filtered white/brown noise generated in the browser at runtime | Placeholder |
| Birds, crickets, owl, bells, leaves, drips, village taps, crackle, thunder | Procedural oscillators and noise at runtime | Placeholder |
| Rooster | Procedural stylised call | **Weak placeholder:** replace with a licensed or commissioned recording |
| Owl, village murmur, thunder | Procedural | **Weak placeholders:** recordings advised |
| Music pad and plucks | Procedural chords at runtime | Placeholder (needs a composer brief) |
| UI, footstep, answer, XP, achievement, plank, unlock and cinematic cues | Procedural tones and noise at runtime | Placeholder |
| Restaurant ambience and `sfx.rp.*` roleplay cues (§16) | Procedural tones and noise at runtime (the grill uses a generated sparse-impulse buffer) | Placeholder |
| Educational voice | None included | Human recordings to be supplied |

No audio files were downloaded, sampled or bundled, and no third-party code or libraries are used. Final assets need a licence record before production.

### 10.4 Performance

- **Lights:** about 26 windows, 9 lamps, ≤16 fireflies and 14 stars, all static SVG. Only cheap transform/opacity loops run.
- **Off-screen:** everything pauses with the map card when it is off-screen; pseudo-element glows are included.
- **Calm and reduced motion:** loops stop (glows stay), and sparks, shooting stars and plank blooms are hidden.
- **Audio:**
  - at most 6 looping beds
  - sparse events that release their nodes when they end (the live-source counter returns to baseline)
  - a 250 ms scheduler that stops when muted or hidden
  - a context that is suspended when silent
  - the cinematic group is disconnected after a stop
- **Not yet measured:** real-device frame rate and CPU on low-end Android.

### 10.5 Codex integration mapping

These files were reviewed read-only and not modified:

- `src/media/audio-engine.ts`
- `src/media/browser-audio.ts`
- `src/world/environment.ts`
- `src/world/cinematic.ts`
- `src/features/world/contracts.ts`

| Prototype | Production |
|---|---|
| `CHANNELS` music/ambience/effects/voice | the same channel names |
| `pod.audio-settings.v1`, `{version:1, muted, volumes}`, defaults .45/.55/.65/1 | the same key, shape and defaults (`loadSettings` mirrors it) |
| `activate()` in a gesture; `setVisible(!document.hidden)` | the same lifecycle |
| duck 0.25 and ramp 0.08 while voice plays | the same constants |
| `soundscape().profile` | `ambientProfile` (`shelter`/`rain`/`snow`/`night`/`day_<season>`) |
| `data-palette` sunrise/daylight/sunset/moonlight | the lighting palette names in `environment.ts` |
| `lastCine` finished/skipped/failed | cinematic outcome values |
| `play(channel, assetId)` with the ids above | `engine.play(channel, assetId)`; production resolves ids to same-origin media files |

**Integration path:**

- Keep Codex's engine.
- Treat the procedural graph here as a reference for mix levels and cue timing only.
- Deliver recorded or commissioned files under the same asset ids.
- Port `soundscape()`'s rules into the typed environment layer if they are approved.
- Prototype-only extras that production does not need: the procedural synthesis itself, `voiceTest()`, the `stats()` diagnostics and the remembered opt-in key `pod.design-lab.audio-optin.v1`.

### 10.6 Fixes in this phase

- **Baker:** the bakery discovery button moved to (352, 1230), so it no longer covers the baker.
- **Fisher:** the boat button moved to (348, 556), and a mooring post with a rope was added.
- **Elder:** moved to a bench near their home (374, 1370), clear of buttons.
- **Trees:** they now grow from their previous stage on arrival, instead of jumping.
- **Weather pill:** in simulated or manual mode it shows the season-clamped temperature the living world uses, so it no longer reads −2° in "summer".

### 10.7 Open questions

- Is the music wanted at all during lessons, or only on the map?
- Should the ambience follow the learner's current region, or the region in view while scrolling?
- Who will record the voice, which speakers, and in which dialect?
- Should we commission sound design or license a library?

---

## 11. Plus variant: living world expansion and visual polish (Phase 4.1, Design Lab proposal)

**Status: experimental proposal, not approved.** It has not been visually approved and has not been tested on real devices. No listening test was done.

It lives in `concept-a-book-plus/`. The original `concept-a-book/` is preserved byte-for-byte for side-by-side comparison. Open it from the Design Lab with `?c=lp` or key **8**.

Everything here is decoration only. The variant does not read or write lessons, XP, rewards, streaks or unlock rules. A full nine-lesson run gives identical XP, tiers and unlock order in both variants (see 11.11).

### 11.1 Files

| File | Role |
|---|---|
| `life.js`, `audio.js`, `book.css` | Byte-identical copies of the original. |
| `life-plus.js` (new) | Wraps the Phase 3 resolver. Adds 14 role rules and extra ambient flags. Pure and deterministic: no DOM, timers or randomness. |
| `plus-art.js` (new) | `window.PODPLUS`: 66 small two-tone SVG art functions for buildings, props, animals and vegetation, drawn in code. |
| `plus.css` (new) | Loaded after `book.css`. Contains all new motion, the checkpoint signature, the personality cues, the Lite and calm rules, and reduced-motion support. |
| `book.js` | Copy of the original with marked Plus splices: new residents, scenes, reactions, checkpoint signature, camera, quality setting and HU/RO strings. |
| `index.html` | Copy that also loads the three new files, and a new title. |

### 11.2 Inhabitants (31 resident slots; 17 inherited and 14 new)

Each resident has a home door, a working spot and a context rule. The priority order is the same as in Phase 3:

> stage → night → storm or gale → rain, fog or snow → daily schedule → season.

Nobody is outside at night. The meadow child and the sledder share a spot and are never shown together.

| New resident | Region | When outside | Seasonal activity |
|---|---|---|---|
| Gardener | Village gardens | Dawn (summer) and day; never at dusk, at night or in rain | Plants in spring, waters or weeds in summer, lifts vegetables in autumn, shovels snow |
| Dog walker (dog on a lead) | Village lane | Dawn and day in rain (umbrella) or snow; homeward at dusk | Strolls to and fro |
| Milk delivery (hand cart) | Village | Dawn only, except in storms | — |
| Meadow child | Village meadow | Day only | Chases butterflies (sunny spring or summer), plays (cloudy), jumps in leaves (autumn) |
| Sledder | Village slope | Day, **only with real snow** | — |
| Shepherd (crook, flock) | Fields | Dawn and day; brings the flock home at dusk; sheep stay in the fold in winter | — |
| Farmhand carrier | Farm track | Day, dry | Carries seedlings in spring, a vegetable crate in summer, pumpkins in autumn |
| Rower (boat on the river) | River | Calm, dry, clear days outside winter | — |
| Cyclist | Town road | Calm, dry, clear days outside winter | — |
| Lamplighter | Town lamps | Dusk only, except in storms | — |
| Café guests (table under an awning) | Town square | Fair days; spring and summer evenings | — |
| Town caretaker | Town hall | Sweeps at dawn | Plants or waters the beds by season; shovels snow |
| Second shopper | Town shops | Same rule as the original customer | — |
| Second bench sitter | Town square | Same rule as the village elder | — |

The baker's dawn round now carries a bread basket.

### 11.3 Animals by habitat (in addition to the inherited hens, sheep, storks, ducks, birds and fireflies)

**Village**

- **Cat:**
  - suns itself on sunny days
  - sits on the porch when it's cloudy
  - watches from a window in rain, snow, cold, gale or storm
  - prowls on dry, warm nights
- **Kennel dog:** dozes by the kennel when it isn't out walking.
- **Chicks:** with the hens in spring.
- **Sparrows:** on the roof, or at the bird feeder in winter and snow.
- **Rooster:** crows at dawn (silent motion, no sound added).

**Fields**

- **Cows:** dry days outside winter. They breathe and swish their tails.
- **Lambs:** in spring.
- **Rabbits:** at dawn and dusk, and on spring days.
- **Squirrel:** autumn days.
- **Swallows:** circle on spring and summer days, and roost at dusk.

**River**

- **Ducklings:** follow the ducks in warm, dry weather.
- **Jumping fish:** synchronised with the angler's 9 s rod twitch.
- **Dragonflies:** summer days.
- **Rings on the water:** in rain.

**Town**

- **Pigeons:** dry days without snow.
- **Moths:** circle the lamps on dry, summer nights.

**Dusk:** a stork returns to its nest.

### 11.4 Vegetation and season identity

| Season | What makes it distinct |
|---|---|
| **Spring** | Blossom on orchard trees, tulip bed, seedlings in the vegetable rows, lambs and chicks, dew at dawn |
| **Summer** | Sunflowers by the barn, lilies on the river, full vegetable rows, dragonflies, café open in the evening |
| **Autumn** | Pumpkins and apples, harvest rows, sheaves and sacks, falling leaves, squirrel, leaf-pile jumping, Podi's leaf cue |
| **Winter without snow** | Bare deciduous trees with green conifers kept for contrast. Shutters closed outside the day. Sparrows at the feeder. No café, cows, cyclist or rower. Smoke and lit windows carry the warmth. No grass tint change is needed. |
| **Winter with snow** | All of the above, plus footprint trails, the sledder, snow shovelling and snow caps on the new props |

### 11.5 Contextual event matrix (micro-events)

| Event | Trigger |
|---|---|
| Dew sparkle | Spring or summer dawn, dry, no snow |
| Laundry line | Light, dry, no snow, fog or gale. In winter only when sunny. Flaps faster in wind. |
| Shutters | Open by day. Closed at dusk, at night and in storms. They swing open once when the day starts. |
| Footprints | Snow on the ground |
| Rain rings on the river, gutter drips | Rain or storm |
| Grass and reed sway | Faster in wind. In storms it gets stronger but there is **no flashing**; the Phase 4 storm light stays flash-free. |
| Café opens | Follows the bakery's opening hours |
| Falling leaves | Autumn, or windy outside winter. None in storms. |
| Rooster | Dawn, no storm |
| Stork returns to nest | Dry dusk outside winter, no fog |
| Moths at the lamps | Dry, calm summer nights |

Verification: the resolver test covers 112 contexts × 4 stage sets in 17,474 checks with 0 failures. It checks night, storm, snow and winter rules, and the HU/RO strings for every new act and role.

### 11.6 Buildings and props (region identity)

**Village**

- Farmstead with a porch and shutters
- Shutters on houses 0, 2 and 4; porches on houses 1 and 3
- Laundry line, kennel and woodpile
- Fenced vegetable garden and tulip/flower bed
- Bird feeder, stone wall and bread basket

**Fields**

- Barn, bales, sacks, sunflowers and sheaves
- Pasture rails
- Conifers mixed among the trees (every fourth tree)

**River**

- Pier with a net frame, cattails and stepping stones

**Town**

- Town hall with a **neutral yellow pennant**. No national flag is used, so the bilingual HU/RO product stays neutral.
- Notice board and hanging shop signs (vector glyphs, no text)
- Planters, a second bench and a café

The farmstead and town-hall windows join the Phase 4 dusk and night window glow.

### 11.7 Signature active checkpoint

Only the current lesson gets the signature effect:

- a soft gold pulse under the plinth
- a slowly rotating dashed orbit ring
- three small sparkles
- a gold rim on the label
- a **"play" triangle** on the state badge

The learner marker gains a "you are here" ring, with a short burst when it arrives. When the signature is calm or the user prefers reduced motion, it becomes a static ring and badge.

States can be told apart **without relying on colour**:

| State | Shape cue |
|---|---|
| Current | Play triangle, orbit ring and plinth |
| Done | Existing check glyph |
| Locked | Existing lock glyph and dimmed plinth |
| Special discovery | Existing star/discovery glyph |

`aria-current="step"` is still on exactly one checkpoint. Tap targets are unchanged.

### 11.8 Podi, the avatar and character animation

- **Podi:**
  - looks toward a tapped reaction or discovery (`podiNotice`)
  - plays with his arms when idle
  - shows a small hop of encouragement
  - shows a season cue: a leaf in autumn, a flower in spring
- **First wrong answer:** a small "Podi" bubble with a mini Podi adds a kind line under the existing retry feedback, for example "Podi: Semmi baj, próbáld újra – menni fog!" / "Podi: Nu-i nimic, mai încearcă – o să reușești!". It appears only on the first mistake and never on the reveal. Feedback and scoring are unchanged.
- **Avatar:** crouches to set off before a walk, waves on arrival and looks around when idle.
- **Residents who stroll:** walk to and fro, turning around at each end.
- **Wheels and oars:** turn and stroke.

### 11.9 Camera

- **Discoveries:** opening one zooms the map gently (1.12×) toward it. On close, the map eases back.
- **After the bridge cinematic:** the map now settles back over 1.3 s instead of snapping.
- **Region unlocks shown only as a toast:** a short settle movement.
- The cinematic, its skip button and its reduced-motion frame are unchanged.
- **Follow-up fix:** closing a discovery re-renders the map, which used to replace the zoomed element so the camera snapped back. `afterClose` now records the camera pose before the re-render, puts the new map element at that pose, and eases back from there. The cinematic return is protected the same way. Frame samples show 1.12× → 1× over about 1.3 s after a discovery, and 2.8× → 1× after both Skip and Continue. In calm mode there is no zoom and no movement.

### 11.10 Optional interactions

There are nine new tap reactions: dog, cat, birds, cow, rabbit, fish, flowers, lamp and gardener's wave. Each is offered **only while its subject is present**. Each is a short emote or animation with Podi noticing. None gives XP, achievements, rewards or progression; this is verified in 11.11.

### 11.11 Regression results (headless Chrome, this machine)

| Check | Result |
|---|---|
| Smoke matrix | 128 scenes (112 environment combinations at stage `end` plus samples at other stages): 0 JS errors |
| Original resolver tests | 0 failures on both copies of `life.js` |
| Plus resolver tests | 17,474 checks, 0 failures |
| Audio | `audio.js` is identical. Soundscape test: 560 combinations, 1,960 checks, 0 failures. Lesson, XP, cinematic-skip and persistence sound diagnostics: all OK. |
| Cinematic | Full run completes. Calm mode shows the static final frame. |
| Nine-lesson run | XP 30 → 290, gold tier on the special lesson, the same unlock sequence and the same bridge count as the original |
| Discoveries | 8 out of 8 found, XP unchanged |
| Reactions | 12 tapped, no overlay opened, no XP |
| Calm mode | 0 running map animations |
| Romanian | No raw keys, no `undefined`, no cedilla characters (ş/ţ); comma-below letters are used |
| Quality setting | Persists in `localStorage` (`pod.design-lab.book-plus.detail`) |
| Design Lab | All 8 entries load. The default is still Concept A. |
| Avatar customisation | Changes in the look, clothes and extras tabs update the studio preview and the map marker in both variants. An earlier "unchanged" reading was a test-selector error. Neither variant keeps the avatar after a reload (existing Design Lab behaviour). |
| Camera returns (after the fix) | Discovery and cinematic returns ease out. Calm mode is static. The nine-lesson run and the 128-scene smoke matrix (0 errors) were re-run after the fix. |
| Screenshots | Before and after at 360, 390, 768 and 1280 px, plus 12 map scenes |

### 11.12 Performance (headless Chrome, 390 × 844, 2× DPR, median of 3, 4 s sample)

| Scene | Variant | fps | Worst frame | Map nodes | Running animations | Style (ms) | Layout (ms) | Re-render (ms) |
|---|---|---|---|---|---|---|---|---|
| Day, summer, sunny | Original | 60.2 | 16.8 | 2,557 | 204 | 400 | 98 | 39.5 |
| | Plus Rich | 60.2 | 16.8 | 4,176 | 331 | 562 | 143 | 53.4 |
| | Plus Lite | 60.2 | 16.8 | 3,791 | 173 | 372 | 98 | 45.6 |
| Night, summer, sunny | Original | 60.2 | 16.8 | 2,214 | 209 | 395 | 74 | 39.1 |
| | Plus Rich | 59.2 | 33.4 | 3,391 | 264 | 421 | 93 | 52.7 |
| | Plus Lite | 60.2 | 16.8 | 3,042 | 136 | 345 | 63 | 46.3 |
| Day, winter, snow | Original | 58.5 | 33.4 | 2,310 | 176 | 313 | 72 | 38.1 |
| | Plus Rich | 59.0 | 33.4 | 3,439 | 165 | 304 | 79 | 46.5 |
| | Plus Lite | 57.2 | 33.4 | 3,374 | 118 | 252 | 65 | 47.8 |

**Reading the figures:**

- **Comparison basis.** The original was re-measured in the same session for a fair comparison. The pre-change baseline in the backup was taken while the machine was busy and is noisier.
- **Cost of Rich.** It has roughly 50–65% more map nodes and up to 62% more running animations. Style recalculation rises by up to about 40%, and a re-render takes about 14 ms more.
- **Lite.** It turns off the decorative ambient loops, which brings style time below the original's.
- **Existing safeguards.** Off-screen pausing (the whole map, plus each region) and calm and reduced-motion support all still apply.
- **Not measured:** low-end Android, iOS Safari, battery and thermal behaviour.

### 11.13 Provenance

- All art is original, drawn procedurally in code (inline SVG and CSS).
- No third-party images, fonts, sounds, libraries or compositions were used.
- No new audio was added; all Phase 4 placeholder procedural audio is unchanged.
- No downloads, speech, external APIs or network requests.
- Google Santa Tracker was used only as a reference for the general "lively world" feel. Nothing from it was copied.

### 11.14 Limitations and open questions

- **Not validated:** final art, character identity, cultural motifs (farmstead, town hall, pennant), typography and the encouragement wording all need stakeholder approval in `DECISIONS.md`.
- **Real devices:** untested. Rich mode may need to default to Lite on low-end devices, to be decided after device testing.
- **Characters:** residents reuse the shared folk rig, so the variety comes from clothing, props and poses, not new body types.
- **Movement:** residents stroll back and forth between fixed points; there is no pathfinding.
- **Encouragement bubble:** it is injected into the existing lesson feedback through a DOM hook. A production build would make it a typed feedback slot.
- **Code ownership:** the Design Lab HTML, CSS and JS are disposable evidence. Production must rebuild this as typed React components and domain contracts.

### 11.15 Rollback

1. Delete the `design/mockups/concept-a-book-plus/` folder.
2. In `design/mockups/index.html`, remove the `lp` entry from `CONCEPTS` and `8: "lp"` from the keyboard map.

Or restore `design/` from the pre-change backup at `D:\Development\POD-backups\20261207-155254-pre-phase4.1\`; `MANIFEST.sha256` lists every file. The original `concept-a-book/` needs no rollback because it was never modified.

---

## 12. Dragon variant: Podi's growth arc (Design Lab proposal)

**Status: experimental, not approved.** Podi as a dragon differs from the confirmed dinosaur direction (D-018) and needs an owner decision. The dragon art is a code-drawn placeholder, not final character identity. Nothing has been validated on real devices.

The map, route, camera, checkpoints, regions and world are unchanged from Plus. The variant changes only Podi, the marker composition, the travel animation and one hello-card line. It adds an evolution sheet and Design Lab previews.

Growth follows the number of cleared checkpoints, including the level test. It is decorative only: XP, rewards and unlocks are identical to Plus.

| Checkpoints cleared | Stage | Travel to the next lesson | Evolution moment on arrival at this stage |
|---|---|---|---|
| 0 | Egg | The learner carries the egg in both hands | — |
| 1 | Cracked egg, head out (wears the shell top as a cap) | Cradled in the learner's arms; Podi looks around | Crack line draws, the cap pops, the head rises |
| 2 | Egg with legs | Carried; the little legs kick | Legs pop out, the egg stands up |
| 3–4 | Hatchling | Hops beside the learner | The shell splits and falls away, the cap lands back |
| 5–6 | Young dragon | Strides confidently beside the learner, head high | Grows in three pulses |
| 7–9 | Winged dragon | The learner rides; lift-off, flight, landing. A victory lap over the town after the last lesson. | Wings unfold from the shoulders, then flap |

**Sequencing**

- After a lesson, the evolution moment plays first, then the move happens in the new form.
- At the level test, the young dragon walks across the finished bridge and the bridge cinematic plays. The wings unfold after that.

**The evolution moment**

- A sheet of about 2.3 s: the old form shakes, one soft glow bloom (no flashing), sparkles, then the new form.
- The sheet also shows the stage name, a growth track (future stages as silhouettes) and "next growth in N lessons".
- It can be skipped at any time.

**Calm mode and reduced motion:** the sheet shows the new form as a still, travel is instant, and all loops stop.

**Design Lab controls**

- Jump to any stage.
- Preview any evolution.
- Replay the last move.
- `?done=0–9` deep link.

**Open items**

- Owner decision on dinosaur vs dragon.
- Final art, including riding art: the shared avatar rig has no holding or seated pose, so the egg is laid over the hands and the rider is cropped by the body layer.
- Outfit and weather layers for the dragon. The studio's accessory rules currently render the same dragon.
- Sounds: placeholders reuse the existing discovery and achievement effects.

**Rollback:** delete `concept-a-book-dragon/` and remove the `ld` entry and key 9 from `design/mockups/index.html`, or restore from `D:\Development\POD-backups\20261207-205957-pre-dragon\`.

## 13. Phase 4.2 — premium living-world polish (2026-12-08, experimental, pending visual approval)

Variant-local; the approved composition, route, checkpoints, regions, progression and evolution are unchanged.

- **Seamless locked-region veil** (`book.js` `fog`): one continuous cloud layer whose density (future .62 / locked .8) is blended through a single gradient mask, replacing stacked per-region rectangles (the source of the horizontal seams). Drifting clouds are soft radial puffs kept inside their box (no clipped edges).
- **Lesson labels** (`polish.css`): frosted storybook glass — mint (done), navy with gold edge light (current), muted (locked); upper-edge highlight and a rare staggered sheen; opaque fallback without `backdrop-filter` and in Lite mode.
- **Characters**: golden platform ring removed; soft radial contact shadow only.
- **Active checkpoint**: warm radial light pool (breathing), gold rim with a slow travelling glint, three rare sparkles, plinth breathing 1.00–1.025. Completed plinths get a rare unsynchronised gleam; locked plinths nudge when tapped.
- **Discoveries**: two-tone treasure chests (closed while undiscovered; open with the kind's emblem and a teal check once found; one-shot opening animation). Same buttons, ids, labels and 44 px targets.
- **Rain**: cool mist + 38 (storm 58) short, thin, individually timed drops and a few closer drops; puddle highlights, varied ripples, river droplets; softened storm glow, no flashes.
- **Layer order** inside the map: plinths 2 · characters 3 · rain drops 4 · chests 5 · labels 6 · map controls 7 (`.cp` positioned with left/top instead of a transform so labels can rise above characters).
- Calm mode and reduced motion: every new animation has a static version (static drops, still rim light).
- Rollback: `D:\Development\POD-backups\20261208-014948-pre-phase4.2\`.

## 14. Phase 4.2 corrections + UI polish + Phase 4.3 Living Seasons (experimental, pending visual approval)

- **Tonal palette** (`polish.css`, `.w-world` custom properties): teal 50–900, gold 50–800, navy 300–900, cream 50–300, gold/mint glows, ink shade. Brand hexes unchanged.
- **Nameplates**: enchanted map plaques with a round number medallion, storybook serif title (system stack: Iowan Old Style → Palatino Linotype → Book Antiqua → Georgia → Noto Serif; no web fonts; typography still unapproved), small-caps state. Done = mint + teal medallion; current = teal-ink glass, gold rim and medallion, slow breathing edge; locked = quiet parchment. Podium plaques stack the medallion above the title so they never run off narrow screens.
- **Characters** stand on the checkpoint face: `--lift` per node (disc 5 px, podium 14 px, 0 while travelling).
- **Discoveries**: one undiscovered chest per open region (the next one), placed beside landmarks; found ones become quiet emblem tokens. The river chest sits half-sunk in the shallows (tinted waterline, ripples, glints, bubbles when opened).
- **Header/dock**: liquid-glass bar and dock, sliding blob and HU/RO knob, Podi tab shows the current dragon stage, XP/bridge count-up on real gains only.
- **Seasons**: ground, field, water and road palettes per season (`SEASON_G`, `mapArt`). A cold winter keeps snow on the ground (`life.js` snowCover, `snowy()`), which drives snowy terrain with lavender drifts, snow-capped roofs with icicles and wall drifts, shelf ice, snowbanks and footprints along the road, twice as many evergreens, and the existing snowman, sledding and shovelling activities. Winter wildlife: two hares, a fox, robins at the feeder. Spring: young green fields, plough rows, blossom; autumn: harvest-gold fields and copper canopies.
- **Festive winter** (Lab → "Festive decorations", `?festive=on|off`, auto = 1 Dec – 6 Jan): decorated trees in the village and town (town only once unlocked), fairy lights on three houses and the market, two door wreaths, presents, Santa hats on one hare and one robin; bulbs glow above the night tint.
- **Snowfall**: 34 far + 9 near seeded flakes with short drifting arcs, replacing the tiled pattern.
- Calm mode and reduced motion: every new animation has a static state. Lite mode stops the decorative loops.
- Rollback: `D:\Development\POD-backups\20261208-025340-pre-ui-polish-seasons\` (checkpoint after UI polish: `...\20261208-025742-checkpoint-after-ui-polish\`).

## 15. Opus art direction (2026-12-08, isolated study, unapproved)

This is a storybook-fantasy, premium and cozy reconstruction of the Dragon map. It lives in its own folder and appears as its own Design Lab option (`?c=ldo`, key 0). Every earlier variant, the shared files, `D:\Development\POD-DEMO` and all backups are untouched.

The baseline is the pre-Phase 4.2 Dragon backup (`D:\Development\POD-backups\20261208-014948-pre-phase4.2\`). These proven fixes were ported from it:
- the rain renderer
- character anchoring
- the layer order
- the reduced-motion override (`:root:not(.pod-motion)`)
- one-chest-per-region discovery density
- the Phase 4.3 seasons
- festive mode

**Status:** proposal (D-031, Proposed). One exception: on 2026-12-08 the project owner visually approved the cozy redesign of the lesson plaques, the checkpoint stepping stones and the primary CTA (see "Cozy UI correction" below); it is the artistic reference for the rest of the interface. Typography, all other art, the Phase 4.4 interface and every behaviour difference listed below still need a recorded decision.

### Visual system

- **Palette:** the official four colours stay the roles. They are extended with emerald, teal, mint, gold and honey tones and a lilac frost for locked states (`opus.css` tokens). There are no global grey overlays.
- **Typography:** two system stacks. No font files are downloaded, and typography is still unapproved.
  - `--font-cozy` (checkpoints, nameplates, the jump button and, since Phase 4.4, the HUD, dock, HU/RO switch and map control pills): ui-rounded / SF Pro Rounded on Apple, Candara on Windows, then Segoe UI Variable Display, Segoe UI and the system sans.
    - RO/HU glyphs (ă â î ș ț, ő ű) were verified for Candara, Calibri, Corbel, Segoe UI Variable and Segoe UI.
    - SF Pro Rounded was not verified on a device.
  - `--font-story` (system serif: Iowan Old Style, Palatino Linotype, Palatino, Book Antiqua, Constantia, Georgia, Noto Serif) stays on region ribbons, cards and the lesson-done and evolution titles.
- **Lesson nameplates:** soft cloud-glass plates (see "Cozy UI correction" below). They replace the earlier enchanted-glass plaques with gold number badges and filigree.
- **Checkpoints:** soft stepping-stone pebbles. Done is a polished teal pebble with a cream check, current a warm golden stone with the lesson number, locked a quiet sage stone with a soft padlock. The level test is a cairn of three pebbles.
- **Characters:** the learner and Podi stand on the plinth with only a contact shadow.
- **HUD and dock:** light cream–mint glass with the POD picture-book icon family and a yellow slime selection (Phase 4.4, below). This replaces the earlier deep-teal glass header and dock with gem chips, a goo-filter indicator and a gold underline.
- **Chests:** illustrated chests, never on trees or houses.
  - The bakery chest button moved to the bakery's field edge at (374, 1300), and the hives chest button to (72, 936).
  - The river chest is genuinely submerged: a soft water oval, a waterline, a body that fades with depth below it, and ripples.

### Cozy UI correction (2026-12-08, replaces the metal/medieval UI; unapproved)

The steampunk and medieval treatment of checkpoints, nameplates and the jump button was rejected. These elements were rebuilt to sit in the map's soft countryside style. It is a new construction, not a recolour.
- **Removed:** metallic gold frames, brass materials, engraved borders, pointed tag shapes, sun-rim number medallions, clasps and gems, running rim lights, banded "metal" plinth sides and inlay rings, and the serif on these elements.
- **Nameplates** (`plateSVG()` / `cloudShapes()` in `book.js`):
  - Shape and material: a rounded capsule with two gentle cloud puffs along the top, drawn as one translucent union over a 4 px frosted backdrop, so the landscape stays visible.
  - Edge and depth: a soft glow outside the edge, a soft rim light inside it, a natural diffuse shadow and a light sheen across the top. There are no strokes or frames.
  - The number sits in a soft jelly dot at the end nearest the checkpoint, shown as "1" rather than "01". The level test shows a soft star.
  - Type: rounded humanist sans in sentence case, with a light halo behind the ink.
  - **Done:** mint and warm cream, deep-teal ink, a gentle teal check.
  - **Current:** honey glass with a warm halo and the state in a small teal pill. The play mark stays, so the state is shown by shape, not colour alone.
  - **Locked:** quiet translucent sage, green-slate ink, a soft lock.
  - Dusk and night give the glass more body, so the plates read as softly lit lanterns. Lite drops the blur and adds body.
- **Checkpoints** (`pebble()`): same footprint and top face, so the learner and Podi stand exactly where they did.
  - Form: a low cushioned body, a rounded shoulder, light bouncing inside the lower edge (jelly), a domed face with a diffuse highlight, and a soft contact shadow.
  - Done and locked stones get a slight hand-placed tilt; the current stone sits level. There is no ring under the characters.
- **Jump button:** a floating teal-mint jelly-glass capsule with rounded type and a simple arrow in a cream bubble. The gold outline and serif are gone.
- **Motion** (decorative layers only, so label boxes and text never move):
  - **Current stone:** breathes 1.00–1.04 over 4 s, with a pool of honey light and a face glow on the same beat. Four motes drift up and fade.
  - **Done stones:** a soft reflection crosses the enamel about every 10 s, unsynchronised between stones.
  - **Nameplates:** a highlight drifts across each plate on its own masked layer (8 s; 5.6 s on the current plate).
  - **Jump button:** the surface breathes 1.00–1.03 over 4.2 s with a mint halo. The arrow bobs. A press squashes it to 0.96, then it springs back elastically.
  - **Checkpoint press:** squash to 0.96 × 0.92, then an elastic release. Hover lifts by 3 px, or 1 px on locked stones. Locked stones answer a press with a smaller "not yet" wobble.
  - Hover no longer overrides the press on mouse devices (`:hover:not(:active)`).
  - Calm mode and reduced motion are fully static. Lite keeps only the breathing and the arrow.
- **Measurement:** the whole cloud silhouette is drawn inside the label box, so the placement solver now measures exactly what is drawn. The raised-crest allowance for the current plaque went from 8 px to 0, and the solver logic is unchanged. Plates are about 2 px taller than before and the current one no taller.
- **Verification** (headless Chromium):
  - **Coverage:** 360/390 px in HU and RO, at 0/3/5/6/9 completed lessons. Conditions were day, dusk rain and night, plus 1366 px desktop and Calm mode.
  - **Collisions:** no must-avoid contact, no plaque overlap, no clipping, no sideways overflow and no JavaScript errors. The remaining villager cover is the same as or less than the previous export in the same states.
  - **Motion:** in Rich mode all nine animation groups run and the labels stay still. Calm and reduced motion run none. Lite runs only the breathing and the arrow.
  - **Interaction:** the jump button scrolls today's lesson into view, and current, done and locked checkpoints all open their sheets.
  - **Evidence:** before/after sheets are in `design/reviews/opus/cozy-ui/`.
- **Approval:** on 2026-12-08 the project owner visually approved this redesign of the lesson plaques, checkpoint stepping stones and primary CTA. It is unchanged by Phase 4.4.

### Phase 4.4: cozy interface, custom iconography and organic motion (2026-12-08, unapproved)

The HUD, dock, icons and persistent controls were rebuilt in the language of the approved plaques. Role colours: yellow marks the active selection and rewards, teal marks navigation, outlines and interactive identity, mint and cream are the translucent surfaces, and navy is the text. Everything lives in `book.js` (nav section) and `opus.css`; the shared nav, chip, language and jump markup is only wrapped, so ids, actions, labels and destinations are unchanged.
- **Icon family** (`UIC` in `book.js`): original picture-book stickers on a 32 grid. Each has flat lit and shade fills, one top-left light, small colour accents and a soft contour in the object's own deep tone (teal for paper and routes, bark for wood, honey-brown for gold). They are inline and id-free, with no new asset files.
  - **Learning:** a folded adventure map with a hill and a pond, a dashed teal route and three golden checkpoints.
  - **Practice:** an open notebook with lines on the left page, a looping practice path closed by a sparkle on the right (no refresh arrow), and a peach ribbon.
  - **Podi:** the learner's own dragon at its current stage (existing `DRAGON.render`). A press gets a reaction: the egg stages wiggle, the dragon stages tilt their head and blink, and the winged stage also flaps.
  - **Opportunities:** a wooden signpost on a grassy tuft, with a honey board and a mint board pointing different ways. It was chosen over a compass, which needs a metal casing, and a backpack, which is unreadable at 30 px.
  - **Profile:** the learner's own customised avatar (`AVATAR.render` bust) in a round portrait with the family's teal contour.
  - **Bridge counter:** a little arched plank bridge on soft teal posts over a ripple. **XP:** a soft, rounded honey star. **Direction:** a chubby two-tone arrow, flipped vertically for "up" so its light stays top-left.
- **HUD:** a floating cream-to-mint glass bar (blur 14 px, a soft radial reflection, a gentle contact shadow, no metal).
  - The official logo is shown unaltered on its own tile.
  - The bridge sits in a mint counter pocket and XP in a honey pocket, with navy cozy numbers.
  - HU/RO is a translucent pocket with a honey jelly knob. Its buttons are 44 × 36 px, with an invisible extension to a 44 px hit height.
- **Dock:** the same glass, 66 px tall, five destinations, the illustrated icons, cozy labels (11.5 px, or 11 px below 370 px, so "Lehetőségek" and "Oportunități" fit without ellipsis at 360 px). The gold underline and the goo filter are gone.
- **Yellow slime selection** (`slime()`): the selected tab sits on a honey-yellow (#FFC83D) jelly with a soft highlight and depth; its label turns navy.
  - Travel: the two edges ride separate springs. The leading edge leaves first and the trailing edge follows 70 ms later, so the body stretches and thins (volume kept). On arrival it compresses slightly (about 10 %) and settles. Measured: an adjacent move takes about 250 ms of travel within a 520 ms total; a three-slot move arrives at about 330 ms and settles by about 630 ms.
  - Implementation: transform-only WAAPI keyframes sampled from the springs; no SVG filters.
  - Robustness: the blob's on-screen extent is captured just before each render, so rapid taps continue from wherever the slime is. Its resting position is plain CSS, so it cannot stick or misplace.
  - The same slime drives the HU/RO knob and, vertically, the desktop rail.
- **Gains:** only on a genuine increase. The XP number counts up, the star swings elastically, three small sparkles fly out and a honey "+XP" tag floats up. The bridge counter answers its own gain with an elastic squash.
- **Contextual CTA** (`ctaCheck()`): the approved capsule, a touch more compact (48 px), now floats above the dock only when it is useful.
  - Visibility is based on position, never scroll direction. The current lesson (pebble plus plaque) is measured against the usable band between the HUD and the dock, safe areas included.
  - It appears below 45 % visible and hides only past 90 % (hysteresis). Checks run at most once per frame on scroll and resize.
  - The arrow points up or down towards the lesson.
  - It is hidden during any overlay (lesson, dialogue, sheet, evolution, cinematic, via `html.pod-locked`), during character travel (marker `is-walking` / `is-moving` / `is-flying`), on other tabs and the worlds screen, and when no lesson is left.
  - Hidden means `visibility: hidden`, so it takes no taps and no keyboard focus. Entrance: fade, rise and jelly expansion. Exit: fade and a small contraction.
- **Map controls:** the time, weather and sound controls take the same light glass, with honey (moon-blue at night) time icons. Only materials changed: their boxes are placement obstacles (`PL_UI`). The time button gets an invisible extension to a 44 px hit height.
- **Desktop rail:** the same information architecture on light glass, with the icons, a vertical slime, light chips and the honey language knob.
- **Environment:** restrained adaptive tints only. Warmer glass at dusk, a cool moonlit glass with a slightly stronger rim at night. Weather never covers the controls.
- **Motion modes:** the resting dock is calm (nothing loops). Calm mode and reduced motion skip the slime, the reactions and the CTA transitions; selection and CTA visibility still work, statically. Lite drops the glass blur and uses a near-opaque glass.
- **Verification** (headless Chromium):
  - plaque and pebble geometry, placement sides and artwork identical to the previous export in 7 states (360/390/1366 px, HU and RO, 0–9 lessons, day and night)
  - all five destinations; adjacent and three-slot slime moves; four rapid taps ending on the right slot with no animation left running
  - HU/RO switching; one genuine lesson completion (XP 340 → 370 counted up, +30, sparkles; bridge 4 → 5)
  - CTA hidden with the lesson in view, "down" from the map top, "up" from the page end, hidden and unfocusable under a sheet, during the lesson and during the walk, back after closing
  - Calm mode and reduced motion: no slime animation, CTA toggles with 0 s transitions
  - day, dusk rain, dawn fog, snow, night and Lite; desktop 1366 px; no sideways overflow and no JavaScript errors
- **Evidence:** `design/reviews/opus/phase-4.4/`. **Backup:** `D:\Development\POD-backups\20261208-231643-opus-pre-phase4.4\`.

### One seamless landscape

The ground is one continuous vertical gradient (`#w-ground`) across all regions, with mottled radial patches and seasonal hills that fade out. The locked-region mist is one veil. Its long, smooth mask fades over about 150 map units and ends in irregular soft billows. Drifting puffs inside give it depth.

These causes of seams and rectangles were removed:
- per-region bands
- a stepped veil mask and a scalloped circle bank
- rectangular fog and lighting patches
- horizontal shade pools
- a straight hill base
- a rectangular pasture patch
- a grey rain tint
- full-width fog bands and wind lines

Locked regions stay visible under a lilac or white mist with a lock pill. The Fields pill was lifted to y 966 so it clears the Village ribbon.

### Weather (motion uses transform and opacity, in `contain: strict` layers)

- **Rain:** three depth layers of streaks (far, mid, near: 100/56/14). Each streak has a cool dark edge so it reads on light ground.
  - Thirty-two splash rings.
  - Two drips per lit eave, each with a landing ring.
  - Puddles with double ripples, 16 rain rings on the river, and a faster current.
  - A cool tint with an overcast wash by day.
- **Storm:** denser and more slanted (140/88/26 streaks, 48 splashes), plus a storm glow.
- **Snow:** three layers of flakes (100/64/16) with cool undersides so they read on white, plus 10 six-armed crystals that turn slowly. The day atmosphere is cool.
- **Wind:** six curling storybook gusts.
- **Fog:** six soft drifting banks and ground wisps, never a full-width band.
- **Weather never covers the UI:** rain sits below the chests, plaques and controls, and snow sits under all UI.

### Winter and night

- **Winter:** snow-laden eaves with a lavender underside and icicles, chimney caps, and snow on the well, hives, scarecrow, signs, stalls, lamps, fountain and nest.
  - Furrowed, fenced snowfields with stubble.
  - Pine forest edges with front rows.
  - Sun crests, edge shade pools and 30 four-point glints.
  - A story snowman and warm windows all day.
- **Night:** a moonlit indigo tint. From dusk to dawn, warm lamplight pools spread on the ground in front of lit homes and lanterns. Festive bulbs glow, and clear nights show a moon path on the river.

### Calm, reduced motion and Lite

Every new effect has a static state:
- Calm mode and reduced motion stop all map animation and hide splashes and drips.
- Lite hides the near and crystal snow, half the mid snow, near rain, the splashes and half the far rain, and freezes the decorative loops.

### Behaviour differences, documented separately (proposals)

None of these touches lesson content, XP, completion, unlock order, dragon milestones or evolution logic, bridge progression, avatar customisation, audio, route geometry, checkpoint coordinates or navigation destinations.

1. **Snow cover follows the configured conditions:** snow lies on the ground only in winter at 4 °C or below and without rain (the ported Phase 4.3 `snowy()` rule). Active snowfall always shows snow. A mild winter stays green.
2. **Discovery density:** one undiscovered chest per open region (ported). The discovery set and its contents are unchanged.
3. **Chest button positions:** the bakery and hives chests moved, as listed above. Their regions and contents are unchanged.
4. **Plaque layout:** only labels move. Plinths, routes and checkpoint coordinates are unchanged.
   - Each plaque is placed at runtime (`placePlates()` in `book.js`) instead of from a fixed table.
   - Candidate anchors:
     - beside the plinth on either side, slid up to 40 px up or down, so right, upper-right, lower-right and their left mirrors are all reachable;
     - optionally 7 px further out;
     - stacked above or below, as a costly fallback for the wide podium or a boxed-in plinth.
   - Each candidate is scored as preference plus everything it would hide, weighted by tier:
     - **Must avoid** (fixed penalty on any touch): other plinths, the learner and Podi (scored at the current plinth, even mid-walk), chests, region ribbons, lock tags, map controls, other plaques, the map edge.
     - **High:** houses, bakery, well, mill, hives, bell tower, fountain, market, bridge, barn, kennel, notice board, gate, nest, festive tree, snowman, and the centre of landmark tap targets.
     - **Villagers:** slightly below landmarks, because they wander.
     - **Medium:** trees, poplars, haystacks, lamps, animals, small props, and the route itself (sampled every 7 map units).
   - Composition rules:
     - plaques keep graded clear space between each other (22 px sideways, 30 px vertically), so they never read as a stacked list;
     - the authored side is a mild tie-breaker;
     - the current plaque is solved first, then four joint passes settle the neighbours;
     - the solve re-runs when the map width changes.
   - It only reads rects and writes `data-pl` and `--pdx`/`--pdy`; offsets now use `translate`.
   - At 370 px and below, plaques are slightly tighter: the end away from the checkpoint has 3 px less padding (4 px on the current plaque). This is the same on every side, so a plaque keeps its width wherever it lands.
5. **Weather presentation:** the weather tint, atmosphere, particle counts and night lamp pools changed. These are presentation only.

### Verification (headless Chromium, 360/390/1366 px)

- **Collision probe:** checked plaques against discs, chests, characters and ribbons in HU and RO, at 360 and 390 px, for 0, 3, 6 and 9 completed lessons, by day and on a winter night. No overlaps.
- **Placement probe (smart plaques):** checked against all of the above plus map controls, other plaques, the map edge, landmarks and villagers:
  - widths: 360/390 px in HU and RO at 0/3/6/9 completed lessons, and 1024/1366 px;
  - conditions: autumn rain, dusk storm, spring fog at dawn, a winter night, and a 360 px RO winter scene;
  - a real lesson completion, after the evolution and walk.

  Results: no must-avoid contact, no plaque overlap, no clipping, no sideways overflow, no JavaScript errors. What remains is partial cover of single villagers, small props and the route. Before/after sheets are in `design/reviews/opus/plaque-placement/`.
- **Seamless landscape:** full-map renders across 12 season, time and weather combinations, plus 2× slices.
- **Motion probe:** every effect group animates. In Calm mode and reduced motion, 0 of the sampled elements move (rain, splashes, gusts, drips, flakes, crystals, glints, mist, current checkpoint).
- **Real lesson through the UI at done=2:** 3/3 answers, XP went from 340 to 370 and l4 became current. The evolution (Totyogó tojás → Sárkányfióka) played first, as D-030 requires. The walk from l3 to l4 was then traced over about 1.8 s.
- **Chest discovery:** the sheet opened and the counter showed 1/8.
- **Language switch:** HU→RO updated the plaques, ribbons, dock and `<html lang>` with full diacritics.
- **JavaScript errors:** none in any run.

Evidence is in `design/reviews/opus/`:
- 01–07: 390 px seasons, weather and night
- 08–09: desktop
- 10–13: close-ups
- 14: the full-map seamless sheet
- 15–20: the lesson, evolution, walk, chest and RO flows

### Limitations and rollback

- **Not tested:** real devices, WebKit/iOS, low-end performance and listening.
- **Art:** all art is code-drawn placeholder.
- **Lab URLs:** `wx` must be a valid condition. An invalid value falls back to today's simulated weather; this is shared simulator behaviour and is unchanged.
- **Rollback:** delete `concept-a-book-dragon-opus/` and the `ldo` entry in `design/mockups/index.html`.
- **Local export:** an unpublished local export is in `D:\Development\POD-DEMO-OPUS\`.

## 16. Phase 5 roleplay audio: the restaurant soundscape (2026-12-09, Design Lab, unapproved)

Inside the Mama Manu roleplay, the restaurant replaces the map's sound instead of layering on top of it. This extends §10.2. Code: `audio.js` (environments, interior beds and events, `sfx.rp.*` cues), `roleplay/rp-engine.js` (enter/exit, cue plumbing, footfalls) and `roleplay/scenario-mama-manu.js` (`ambience: 'restaurant'`, cue map, cue placement).

### Environment rule

- The engine is in either the outdoor world or one interior scene, never both. `enterScene(id, interior)` fades the outdoor ambience (beds and events already scheduled), the music and any map one-shots still ringing to silence within 0.45 s, then stops them. Only then does the interior ambience fade in, over 0.6 s. `exitScene(id)` does the reverse and brings the music back with one fresh chord, so no loop is duplicated.
- Inside a scene, map one-shots are refused. Outside it, scene cues (`{ scene: true }`) are refused, so a late cue from a finished run can't leak onto the map. `sfx.ui.tap` plays in both.
- Map updates while inside (`setScape`: weather, season, time of day) are only remembered. Exit restores the latest outdoor scape.
- Mute and channel volumes are never touched: only internal environment faders move. Voice still ducks the other channels to 0.25×, the restaurant included.

| Moment | Audio |
|---|---|
| Scene starts (Start, deep link) | map out, restaurant in |
| Replay (Again) | restaurant keeps playing, no re-fade; the previous run's pending cues are cancelled |
| Completion card | restaurant keeps playing under the card |
| Exit mid-conversation, to the hub, to the map, overlay closed by the host | restaurant cues and recorded lines cancelled, restaurant out, map in |
| Hidden tab, mute | as before: context suspended; it resumes inside the scene |

### Restaurant ambience

The dining room is to the left of the counter (plates, cutlery); the kitchen and grill are to the right (pan, chopping, grill pops).

| Element | Kind | Rate |
|---|---|---|
| extractor hood | bed: soft airy whoosh | continuous |
| grill | bed: dense fine crackle with a little frying hiss, slowly breathing | continuous |
| room tone | bed: warm, barely there | continuous |
| plate or glass set down | event | about every 20 s |
| cutlery | event | about every 33 s |
| back kitchen (pan on the hob, lid, drawer) | event | about every 29 s |
| distant chopping, out of sight | event | about every 60 s |
| fat droplet pops on the grill | event | about every 3.5 s |

Measured A-weighted level before channel volume, headless Chromium: the restaurant is −52.0 dBA. Outdoor references: summer day −49.3, winter day −47.0, summer night −52.2, rain −32.4. The beds are balanced within 3 dB, and the events sit near bed level or below. Source: `calibration-log.txt` in the evidence folder (see Verification).

### Cues tied to animations

| Cue → asset | On-screen moment |
|---|---|
| `door` → `sfx.rp.door.open` | latch, short hinge, shop bell, as the door starts to open |
| `doorClose` → `sfx.rp.door.close` | when the closing tween ends (follows replay speed) |
| `step` → `sfx.rp.step`, `step@podi` → `sfx.rp.pad` | from the rig's own walk phase, in the frame that draws each foot plant (shoes on tile; Podi's softer padded feet); at least 100 ms apart |
| `pick` / `place` → `sfx.rp.pick` / `sfx.rp.place` | grab and release in the director (`grab`/`place`/`putBack` accept a contextual `cue`) |
| `veg` → `sfx.rp.veg` | a pinch of vegetables lands on the wrap |
| `pour` / `pourEnd` → `sfx.rp.squeeze` / `sfx.rp.pfft` | the sauce stream starts / stops |
| `wrap` → `sfx.rp.wrap` | the paper rolls around the wrap |
| `plate`, `bag`, `cutlery` | grabbing and putting back those props |
| `tray` / `slide` → `sfx.rp.tray` / `sfx.rp.slide` | tray set down / slid over the counter |
| `beep` → `sfx.rp.key` | register key; the price appears |
| `terminal` → `sfx.rp.terminal` | the amount appears on the card terminal |
| `card` → `sfx.rp.card` | the card appears in the learner's hand |
| `pay` → `sfx.rp.paid` | contactless approved; the terminal shows OK |
| `dock` → `sfx.rp.dock` | the terminal clicks back into its cradle |
| `handover` / `cheer` → `sfx.rp.handover` / `sfx.rp.cheer` | the learner lifts the tray / celebration sparkle |
| `correct` → `sfx.rp.correct` | evaluation: the app's own correct pair plus a faint counter-bell |
| `gentle` → `sfx.answer.retry`, `complete` → `sfx.achievement` | the app's own signals, unchanged |
| `droop`, `boing`, `hmm`, `whoa`, `sizzle` | humorous wrong-answer beats: the drooping flatbread (slide whistle down), Podi's amused jolt, a puzzled tilt, the learner leaving without paying (slide whistle up), pointing at the grill |

Levels are A-weighted peaks relative to `sfx.answer.correct`, from the final calibration log:

- answer feedback: 0 dB
- door opening, payment, handover and humorous beats: about −8 to −5 dB
- props, door closing and terminal sounds: about −14 to −7 dB
- footsteps: about −22 to −17 dB; the filter is randomised per step, so single measurements vary by several dB

Calm (reduced motion) shows still frames, so only answer feedback sounds there: no burst of animation cues.

### Verification (headless Chromium, real Web Audio graph, 2026-12-09)

Evidence: `design/reviews/opus/roleplay-mama-manu/audio-2026-12-09/` (`validation-log.txt`, `calibration-log.txt`).

- **Record:** 54 audio checks pass (flow 42, edge 10, calm 2), along with the outdoor-audio regression run and the earlier 36 roleplay checks.
- **Two checks corrected:** the first final run failed two flow checks. Both turned out to measure headless timing rather than the audio; the diagnosis is in the log.
  - Music read silent at the pre-entry baseline. Audio output had started late in that one session, and three clean repeats did not reproduce it. The baseline now waits for the outdoor audio to settle, and a new check confirms the map was audible when the scene started.
  - "Footsteps at |sin phase| > .9" measured the headless frame rate (about 30 fps with 50–64 ms hitches). The check now requires each step to fire in the frame that draws the foot plant, once per plant.
- **Entry:** map ambience silent at 330 ms and music at 502 ms; the restaurant is audible from 561 ms. There was no 20 ms sample in which both environments played.
- **Exit:** restaurant silent at 270 ms; outdoors back at 481 ms and music at 774 ms; the latest outdoor scape is restored.
- **Cues:** all 28 cue types fired in a full run with wrong answers, each matching the animation state at that instant (door closed, stream stopped, price/OK shown, card or tray in hand).
- **Footsteps:** all 36 fired in the frame that draws the foot plant, one per plant: a median 18 ms and at most one frame after the plant at the headless frame rate. During the 3.2× restore after a wrong answer, plants come about 93 ms apart and the 100 ms spacing thinned 2 steps.
- **Repeated entry and exit:** three UI round trips plus ten rapid engine toggles inside the fade window left the same three beds with an unchanged level (median −41.3 → −41.1 dBFS) and the outdoor level unchanged.
- **Settings:** mute and volumes were respected and never changed by a switch, in memory and in `localStorage`.
- **Outdoor audio** unchanged: map one-shots, cinematic group and cut, and ducking.

### Limitations

- **Not done:** listening tests and real-device checks. Every sound is a procedural placeholder; the levels are measured, not listened to.
- **Chopping:** there is no chopping animation (the vegetables come pre-cut from salad-bar bins), so chopping exists only as distant kitchen ambience, not as a synced cue.
- **Voice:** reserved for human-recorded Romanian lines (`voiceFiles` is empty, so the scene is text-only). Lines play through `playVoice(file, { scene: true })`, duck ambience and music, and stop when the scene is left.
- **Backup:** `D:\Development\POD-backups\20261209-150909-opus-roleplay-pre-audio\`.

## 17. Phase 6: premium illustrated game UI (2026-12-09, Design Lab, unapproved)

**Status:** proposed (D-033). A reference UI kit supplied by the project owner set the *quality bar* only (tactile buttons, illustrated icons, warm panels, ribbon banners). None of its graphics were copied, traced, cropped or embedded; every asset below is original SVG drawn in code.

**Supersedes for review (not deleted):** the cloud-glass nameplates and mint/honey/sage stepping stones approved on 8 Dec 2026, and the Phase 4.4 glass HUD/dock materials. The previous version is preserved in `D:\Development\POD-backups\20261209-195312-opus-pre-phase6\`.

### Files
- `game-ui.js` (`window.PODGUI`): the illustrated icon library and shared materials (`PODGUI.icon(name, cls)`, `PODGUI.has`, `PODGUI.names`, `PODGUI.C`).
- `game-ui.css`: the style layer, loaded after `opus.css` and before `roleplay/rp.css`. It restyles existing structures only; no new layout contracts.
- `book.js`: icon routing (`GI`, `GUIC`, `CORE_GI` + `gameIcons()` swap for core markup), HUD gear, bridge chip, checkpoint materials, nameplate art, chest token and the chest anticipation beat.

### Materials and colour roles
The brand four stay primary: teal `#127370` (and the lighter teal body `#25A194`), yellow `#FFC83D`, navy `#1E2A3B`, cream `#FBF8F3`/`#FFF8EA`. Supporting roles, never meaning on their own:

| Role | Base / edge | Used for |
|---|---|---|
| Leaf | `#6FC24D` / `#357A2B` | completed, correct, "continue" after a correct answer, switches on |
| Honey | `#FFC83D` / `#C77C14` | current lesson, rewards, selection slime, slider knob |
| Stone | `#CFC9BC` / `#8C8577` | locked, disabled |
| Coral | `#F27E62` / `#A63F2D` | wrong answer, close, destructive |
| Wood + gold | `#CF8A4C` / `#4B2A11`, gold bands | chests |

Every tactile element = body + 1.5 px dark outline + a darker **lower edge** drawn with `box-shadow` (the box never changes size). Press = `translateY(3px)` onto a 1 px edge.

### Typography
- `--g-display` = `ui-rounded, 'SF Pro Rounded', 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif`. `--font-cozy` now points to it.
- Weights used: 900 for headings, banners, counters and nameplate names; 700 for buttons, labels and nav. Body text stays on the system UI face at regular weight.
- Verified with Chromium `CSS.getPlatformFontsForNode` on Windows: 900 → **Segoe UI Black**, 700 → **Segoe UI Bold**, body → Segoe UI. Each sample, including á é í ó ö ő ú ü ű ă â î ș ț and capitals, renders from one real face with no fallback and no synthetic bold.
- Outlined banner titles: `-webkit-text-stroke` + `paint-order: stroke fill` + a solid `text-shadow` drop.
- **Limitation:** no rounded display font is licensed or bundled. Apple gets SF Pro Rounded; Windows gets Segoe UI (not rounded); Android gets Roboto. A self-hosted, licensed rounded face (OFL or purchased) is an open decision. No font service is called.

### Icon library (game-ui.js)
32 × 32 viewBox, a dark outline, a lower-edge shade and a glint per icon. Names: star, check, tick, lock, lockMuted, key, medal, plank, bridge, badge, gear, sound, soundOff, music, ambience, effects, voice, map, book, signpost, profile, arrow, next, sparkle, bulb, close, play, clock, goal, trophy, chest, chestOpen, pin, words, dialog, culture, cosmetic, shirt, heart, globe, sun, moon, dawn, dusk, cloud, rain, snow, wind, fog, storm (+ aliases xp, speaker, speakerOff, note, down, x, learn, practice, opps, lesson, podium, target). Shared `core.js` icons inside the world and its overlays are swapped by markup match (`gameIcons`), so `../shared/` stays untouched; the roleplay (`kind=rp`) and the talk overlay are skipped.

### Components
- **HUD:** opaque cream bar (no backdrop blur), sunken counter pockets, bridge chip `built / PLANKS` (existing values; the earlier chip showed the streak), XP chip with the existing count-up, HU/RO sunken track with a raised honey knob (44 px wide buttons, 44 px tall hit area), settings gear (opens the existing sound settings; a badge shows sound on/off). Fits 360 px on one line.
- **Dock:** same cream material, illustrated icons, display labels, the existing yellow slime raised on an edge, Podi stage icon unchanged. Items 56 px tall.
- **CTA:** solid teal with an edge; the viewport-aware visibility logic and breathing surface are unchanged.
- **Map controls:** time and weather pills in the cream material (same boxes, so the plate placement obstacles are unchanged).
- **Checkpoints:** same footprint (face centre 36,40; rx 26; ry 18; h 9). Done = leaf with a cream check; current = honey with a cream rim and an outlined cream numeral; locked = stone with a lock. Each stone has a dark outline. Level test: brand-teal cairn with a state-coloured top stone and an outlined star.
- **Nameplates:** opaque rounded plates with an outline, lower edge, top highlight and a round state badge carrying the number (a star for the level test). Done = cream plate, leaf badge; current = honey plate, cream badge, teal state pill; locked = stone. Static: the drifting shine and the backdrop blur were removed. The solver (`placePlates`) and label boxes are unchanged.
- **Chests:** darker outline and bolder lock plate. States: closed (existing idle peek) → **anticipation** (new: ~0.26 s wobble + lid rattle; the discovery sound plays at the tap as before) → discovery sheet (same event and reward) → opening (existing lid swing, rays and sparkles) → open → **collected token** (new: gold badge with the discovery emblem and a leaf check). No new chests, rewards or positions; the river chest keeps its submerged rendering.
- **Panels:** cream sheets, teal header plaque with an outlined title, coral close disc, raised cream content pockets.
- **Settings:** illustrated channel icons, leaf-filled sliders (`--v`, updated on input) with a honey knob, leaf switch with a honey knob.
- **Lesson:** cream option cards that press; correct = leaf, wrong = coral (each also carries the core's check/cross mark); leaf progress bar; cream typing field and diacritic keys.
- **Reward screen:** honey ribbon banner with tails (one-shot pop), stat pockets with star/check/goal icons, gold continue button.

### Motion
No new perpetual animations. One loop was removed (the drifting nameplate shine), and the backdrop blur on nameplates, HUD, dock, map controls and CTA was dropped. New one-shots only: button press, banner pop, chest anticipation, gear turn on press. Calm and reduced motion: transitions off, banner static, the chest anticipation is skipped in JS (the sheet opens immediately). Lite inherits the opaque materials.

### Verification (headless Chromium, 2026-12-09)
- 360×640, 390×844, 412×915, 1366×900 and 1440×900: no horizontal overflow and no page errors. HUD and dock controls reach 44 px (gear 38–40 px visual with a 44 px hit area).
- Conditions: day/sunny, day/rain, dusk/cloudy, night/snow.
- A full lesson run: checkpoint sheet → wrong and correct states → reward → map. XP 340 → 370 and bridge 7 → 9 come from the existing rules.
- Chest: closed → anticipation → sheet → opening → open → collected. Reduced motion: sheet opens immediately, no anticipation class, no HUD/dock/plate animations running.
- Mama Manu opens and exits to the hub unchanged; the roleplay audio suites pass 54/54.
- Evidence: `design/reviews/opus/phase-6-game-ui/`.

### Limitations
- Display type is a system fallback (see Typography).
- Not tested on real devices or WebKit.
- The Podi conversation hub sheet and the restaurant scene keep their Phase 5 styling (out of scope).
- The Design Lab controls below the app keep 40 px chip buttons (pre-existing).

## 18. Phase 6.1: visual direction correction (2026-12-09, Design Lab, unapproved)

**Status:** proposed (an amendment to D-033). The project owner did not approve Phase 6 because it stayed too close to the previous UI. Phase 6.1 changes the shapes, type, materials and illustration language much more. The reference kit still sets the visual language only: nothing was copied, traced or embedded, and every graphic is original SVG drawn in code. The Phase 6 version is preserved in `D:\Development\POD-backups\20261209-230919-opus-pre-phase6.1\`. §17 still describes the structure, and this section overrides it where they differ.

### Typography: Baloo 2, bundled and licensed
- **Font:** `fonts/Baloo2-Variable.ttf` (Baloo 2 by Ek Type, variable weight 400–800), under the SIL Open Font License 1.1. The licence is in `fonts/OFL-Baloo2.txt`.
- **Source:** downloaded once from the official `google/fonts` repository (`ofl/baloo2`). It is served locally, so no font service is called at runtime.
- **Declaration:** `@font-face` family `'POD Baloo'`, with `font-display: swap` and ascent/descent overrides so the rounded caps sit centred in pills. `--g-display` and `--font-cozy` both point to it.
- **Coverage:** checked twice.
  - The font's cmap has every character in á é í ó ö ő ú ü ű, the capitals, ă â î ș ț, the capitals, the legacy cedilla ş ţ, and „ ” – — ’ … · ×.
  - Chromium `CSS.getPlatformFontsForNode` renders the whole HU/RO sample and the map nameplates from **Baloo2-ExtraBold** only, with no fallback face.
- **Rejected:** Fredoka lacks ő ű ă ș ț.
- **Weights:** 800 for titles, nameplates, counters and buttons; 700 for labels and nav; 500–600 for body text inside the game UI. Outlined counters and banner titles use `-webkit-text-stroke` with `paint-order: stroke fill`.

### Material: soft illustrated, not glossy
- **Every surface:** a flat base colour, a flat darker lower band (`inset 0 -Npx 0`), a 2 px top light line, a darker lower edge it stands on (`0 Npx 0`) and one soft drop shadow.
- **Removed:**
  - thin gold/dark outline rings, including the hairlines on the map frame, the cards and the checkpoints
  - radial gloss and highlight blobs
  - the reflection sweep on done checkpoints
- **Map frame:** a thick cream mount with a lower edge, with no gold lines.

### Components
- **Checkpoints:** illustrated, extruded platforms on the same footprint (face centre 36,40; rx 26; ry 18; h 9).
  - **Done:** a round green platform with a cream check, grass tufts and a small flower.
  - **Current:** a scalloped honey cookie platform with an engraved numeral and three static sparkles.
  - **Locked:** an irregular grey rock with a crack, pebbles and a flat lock.
  - **Level test:** three stacked platforms (rock while locked) with a star or a lock.
  - Each platform has a ground shadow and a rim light on its upper left. The glow pool and motes are kept.
- **Nameplates:** organic cream plaques whose top arches slightly and bottom sags. Each has a flat lower shade band, a warm lower edge and a contact shadow.
  - The badge carries the number: a green rosette medal when done, a large honey star for the current lesson, a stone disc when locked.
  - Names use Baloo 800 at 17.5 px (18.5 px for the current lesson). The current state sits in a teal pill.
  - The solver and label boxes are unchanged.
- **HUD:** illustrated progress meters on a cream band that fades into the map.
  - **Bridge meter:** a large bridge icon overlapping a recessed dark-teal bar with a wood-plank fill (`built / 12`).
  - **XP meter:** a large star over a honey-striped fill, showing today's goal progress. The total XP keeps the existing count-up.
  - **Language switch:** HU/RO as a dark-teal track with a honey knob.
  - **Gear:** a cream gear button with a sound badge.
  - **Fit:** compact sizes below 405 px; the HUD fits 360 px.
- **Dock:** a custom teal control panel with five recessed sockets. The existing slime is now a raised honey tile that lifts the active icon. The icons are 36 px. Labels are light on teal, and brown on the active tile.
- **Icons:** the map (an adventure map with a route and an X), the book (a storybook with a bursting star) and the signpost (pennant and boards) are redrawn larger and more colourful. The rest of the library is unchanged.
- **Chest:** redrawn completely.
  - **Closed:** a domed wooden lid with planks, gold straps, rivets and a gold shield lock with a keyhole.
  - **Open:** a dark interior and a gold rim.
  - **Collected:** a gold token with a leaf check.
  - The anchors and classes are unchanged, so the opening animation and the river chest still work.
- **Side and summary cards:**
  - **Journey:** region medals (a green rosette with ribbon tails, a honey star, a stone lock), a honey "you are here" pocket and striped stage pips.
  - **Goal ring:** a thick recessed track with a honey fill.
  - **Bridge card:** redrawn with wooden planks, recessed empty slots, teal posts with honey caps, a rope rail and water.
  - **Surprises:** pockets, white when found and recessed when not.
  - **Other cards:** honey pills; the level kicker is a notched teal ribbon and the level bar has a striped honey fill.
- **Reward screen:** the week bridge uses wooden planks on a rope rail, the stat icons are larger, and the goal ring uses honey.
- **Directional buttons:** the CTA is flat teal with a honey arrow disc.

### Motion
- No new perpetual animations.
- The only new one-shot is the active dock icon's arrival. Calm and reduced motion disable it.

### Verification (headless Chromium, 2026-12-09)
- **Sizes:** 360×640, 390×844, 412×915, 1366 and 1440 px, with no overflow and no page errors.
- **Targets:** HUD and dock controls reach 44 px. At 360 px the language buttons and gear draw at 40 px and use a 44 px hit area.
- **Conditions:** day, rain, dusk and night/snow.
- **Flows:** a full lesson run (XP 340 → 370, bridge 7 → 9 from the existing rules) and the chest flow from closed to collected.
- **Reduced motion:** the sheet opens immediately, and no HUD, dock or plate animations run.
- **Mama Manu:** opens and exits to the hub exactly as before.
- **Evidence:** `design/reviews/opus/phase-6.1-game-ui/`. The file names match `phase-6-game-ui/` for side-by-side comparison.

### Limitations
- Not tested on real devices or WebKit.
- The Podi conversation hub sheet and the restaurant scene keep their Phase 5 styling. That keeps the roleplay untouched, but the hub sheet now looks visibly older than the rest of the UI.
- The roleplay audio suites were not re-run in 6.1 because no audio code changed.

### 18.1 Chest and number-badge polish (2026-12-10, proposed)
The owner found the Phase 6.1 chests too large, too bright and too dominant. They sat on scenery and looked pasted on, so this pass makes them quiet, hidden finds.

- **Chest look:**
  - Drawn at 30 × 27.5 px (was 48 × 44); a collected token is 20 px (was 28). The button keeps its invisible 44 × 44 px hit area.
  - Muted wood (`#B98559`/`#C2905F`) and antique gold (`#D8B86E`) with a thin, soft brown line (`#7A5236`).
  - Removed: the glow aura, the second sparkle, the strap and lid highlights, and the shine on the lock plate.
  - The seam light is dimmed to 55 %. The shadow is a single soft ellipse.
  - A small tuft sits at the chest's foot: grass, ochre in autumn, snow in winter (`--ch-tuft`).
  - The opening light and rays are softer (glow at 45 %, rays at 40 %). The token uses antique gold with a teal face.
  - Chests sit above the time-of-day tint, so they are dimmed slightly at dusk (brightness 0.94) and night (0.8), and the tuft follows the night ground colour.
  - Same anchors, classes and states. The river chest is still half-sunk.
- **Placement:** every chest now sits in a quiet spot beside its landmark, as listed in the table below.
  - Each chest clears buildings, people, seasonal decor, plaques, checkpoints and the tappable map reactions (ducks, rabbit, dog, cat, birds, kids).
  - The plaque solver now treats a chest's whole 44 px button as the obstacle instead of its drawing. That is the same footprint as the old 48 px art, so plaques never sit under a chest's tap area.
  - The landmark (`at`), its region, the discovery order and the rewards are unchanged.

| Chest | Old `btn` | New `btn` | Where |
|---|---|---|---|
| bakery | 374, 1300 (on a small tree) | 362, 1226 | field corner above the bakery |
| well | 270, 1342 (on the Christmas tree) | 256, 1312 | field rows beside the well, left of the bare tree |
| hives | 72, 936 | 64, 950 | just below the hives, among the young pines |
| crow | 352, 988 (on the rabbit's tap area) | 360, 884 | in the field beside the scarecrow |
| boat | 262, 539 | 296, 546 | river shallows by the far bank, below the boat |
| sign | 96, 556 (on the ducks' tap area, under the plaque's slot) | 30, 606 | beside the signpost between the trees |
| fountain | 376, 252 (on a person) | 372, 200 | in the field behind the fountain, by the fence |
| market | 300, 250 | 316, 266 | open plaza left of the market stalls |

- **Number badges:**
  - **Problem:** left-hand plaques drew their badge 2–4 px off their number. The plates were measured before the bundled font loaded, and a left-hand badge is drawn from the plate's right edge.
  - **Fixes:**
    - Each number is now positioned from the same coordinates as its badge, 0.5 px above the badge face for optical balance.
    - Plates re-measure once the font has loaded.
    - The narrow "1" gets a 0.03 em nudge so its ink sits centred.
  - **Result:** the same logic applies to done, current and locked badges and to both plaque sides.
- **Verification (headless Chromium):**
  - 360, 390 and 1366 px: no overflow and no page errors.
  - An automated audit finds no chest overlapping a plaque, checkpoint, reaction hotspot, another chest or the marker.
  - All 8 chests discovered, with 8/8 counted. The straw hat is still awarded.
  - Reduced motion and Calm run no chest animation, and the sheet opens immediately.
- **Evidence:** `design/reviews/opus/chest-polish/`.

### 18.2 Mobile animation fix: a visible animation setting (2026-12-10, proposed)
- **Finding:** in Playwright WebKit (iPhone 13) and Chromium (Pixel 7), the map animates on mobile when the device makes no reduced-motion request: about 290 running animations, with 165–200 on-screen elements measurably moving. The map is fully still whenever the device asks for reduced motion (iOS "Reduce Motion", Android "Remove animations"). A Lite detail saved in the Design Lab also cuts on-screen movement to about a quarter. The only way back was a note card shown above the map in the reduced-motion case.
- **What was not the cause:**
  - The offscreen pause works in WebKit.
  - There is no automatic performance detection.
  - There are no mobile-only animation rules.
  - The `linear()` springs already have `cubic-bezier` fallbacks.
- **Change:** the gear sheet ("Hang és animációk") now opens with an **Animations** setting. The default stays Automatic, so the device's request is honoured until the learner chooses otherwise.

  | Option | What it does |
  |---|---|
  | Automatic | Follows the device. |
  | Rich | Animates even when the device asks for less motion, using `html.pod-motion` (the override hook in `core.js`), and switches a saved Lite detail back to Rich. |
  | Calm | Everything still. |

  - The choice is saved under `pod.book-dragon.motion` (`auto`/`on`/`calm`).
  - A live status line says whether the map is moving, and why.
  - The note above the map now also says the setting lives under the gear.
  - The Profile tab's Calm switch saves to the same value.
  - The shared core is unchanged.
- **Verified (real movement, not screenshots):**
  - **Engines:** iPhone WebKit, Pixel Chromium and desktop Chromium.
  - **Reduced-motion device:** Automatic moves 0 elements. Rich moves 152–204 and survives a reload. Calm moves 0 and survives a reload. Automatic returns to 0, and the note's button moves 154–203 again.
  - **No-preference device:** Rich restores Rich detail from a saved Lite.
  - **Layout and controls:** 44 px buttons, no overflow at 360/390 px, no page errors. The roleplay opens.
- **Evidence:** `design/reviews/opus/mobile-motion/`.

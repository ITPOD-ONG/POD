# Backend integration (Opus prototype)

For backend developers and anyone who wants to connect POD data to this prototype. In short: **the prototype has no
backend and does not need one**. It is a set of static files that runs from `file://` or any static host. It makes no
network requests, has no accounts or sign-in, and collects no personal data. A real backend connects to the production
app in `src/` through its `ProgressStore` port (see `docs/ARCHITECTURE.md` at the repository root), not to this
prototype.

This guide describes the prototype's data boundary: what it keeps in the browser, what it keeps in memory only, how
that data corresponds to the production contracts, and which decisions are still open.

## What the prototype stores in the browser

Exactly five values, all in `localStorage`. `config/storage.js` lists every key; `contracts/storage.d.ts` gives each
value's type.

| Key | Written by | Value | When reading it |
|---|---|---|---|
| `pod.design-lab.book-dragon.detail` | `book.js` (detail setting); `features/audio-settings.js` (choosing Rich animation also sets `'rich'`) | `'rich'` or `'lite'` | anything else reads as `'rich'` |
| `pod.book-dragon.motion` | `features/audio-settings.js`, `shared/core.js` | `'auto'`, `'on'` (Rich) or `'calm'` | the core reads only `'on'`; `book.js` restores `'calm'` |
| `pod.audio-settings.v1` | `engines/audio.js` | JSON `{ version: 1, muted, volumes: { music, ambience, effects, voice } }` | wrong version or broken JSON: defaults; an invalid volume: that channel's default |
| `pod.design-lab.audio-optin.v1` | `engines/audio.js` | `'1'` once the learner turned sound on | removed when sound is turned off |
| `pod.design-lab.book-dragon.roleplay.v1` | `roleplay/rp-store.js` | JSON `{ v: 1, done: { <scenario id>: { n, at } }, brand, tr }` | anything foreign is dropped; broken: defaults |

Rules that keep saved data safe:

- Every reader validates what it finds and falls back to the defaults. Private mode (no storage) is ignored silently.
- Never rename a key or change a format without a migration. A renamed key silently resets that setting for every
  learner. `tests/prototype/unit/config.unit.mjs` and `tests/prototype/unit/contracts.unit.mjs` fail if a key changes.
- The audio settings use the same key and schema as the production engine (`src/media/audio-engine.ts`).

## What is kept in memory only

Everything about learning progress: lesson status, XP, streak, the daily goal, medals, found treasures, owned items,
the bridge planks, Podi's growth stage, the learner's name, age group and avatar. Each page load starts from the same
sample state, adjusted by URL parameters (`done=0–9`, `stage=…`, `lang=ro`, `calm`, …). This is the reference
behaviour, and Phase 7 keeps it on purpose: the prototype is for reviewing the experience, not for keeping a
learner's progress. `history/PHASE7_AUDIT.md`, section 4, lists who owns each piece of state.

The sample values (a learner called Bence, 340 XP, a four-day streak) are fictional demo data.

## What the prototype never does

- **No network requests.** The prototype's own scripts contain no `fetch`, `XMLHttpRequest`, `WebSocket` or
  `sendBeacon`, and the page loads no external file (fonts, images, styles and scripts are local). The live-weather
  switch (action `wxlive`) is a disabled placeholder: `shared/weather.js` builds its Open-Meteo provider with
  `allowNetwork = false`, so it rejects before any request is made. Turning it on would be a product, network and
  privacy decision.
- **No accounts, sign-in or session.** There is no login form, token or placeholder authentication API, and none
  should be added: a fake sign-in would suggest a security the prototype does not have.
- **No personal data.** The name field accepts up to 16 characters, stays in memory and is never stored or sent. There
  is no microphone, recording or speech recognition; voice lines play only from human recordings on the same origin
  (none exist yet).
- **No analytics or tracking.** The roleplay's sponsor fields are configuration only and inactive: nothing is
  tracked or collected, and the learning content never depends on them.

POD is used by children and teenagers, so these rules are not optional. The production rules are in
`docs/SECURITY_PRIVACY.md` and `docs/ARCHITECTURE.md` (the demo store keeps "never secrets, email, names, audio,
analytics identifiers, or real learner data").

## Typed contracts

`contracts/` holds TypeScript declaration files that describe the prototype's browser APIs and stored data. They are
types only: no page loads them, the standalone export never copies them, and the Next.js app does not compile them (the
root `tsconfig.json` excludes `prototype/`).

| File | Describes |
|---|---|
| `contracts/storage.d.ts` | The five keys and the type of each stored value |
| `contracts/audio.d.ts` | `window.PODAUDIO`: settings, soundscape, interior scenes, sound effects, voice, diagnostics |
| `contracts/roleplay.d.ts` | `window.PODRP`: the host integration, the scenario definition, the director vocabulary, the store |
| `contracts/podbook.d.ts` | `window.PODBOOK`: the module namespace |
| `contracts/globals.d.ts` | The `window` globals above |

Two checks keep them true (see `TESTING.md`): the TypeScript compiler checks the files themselves, and
`tests/prototype/unit/contracts.unit.mjs` compares every interface's members with the objects the code really creates.

## How the prototype's data maps to production

The approved experience is to be rebuilt as typed React components on the production contracts (`CLAUDE.md`). This
table shows where each piece of prototype data would live there. **Facts** are marked as such; the rest are open
questions for the product owner, not decisions.

| Prototype data (where) | Production contract | Status |
|---|---|---|
| Audio settings (`engines/audio.js`) | `AudioSettings`, key `pod.audio-settings.v1` (`src/media/audio-engine.ts`) | Fact: same key and schema. Device-local, separate from progress. |
| Language (`POD.state.lang`) | `profile.locale` (`src/domain/model.ts`) | Fact: same values, `hu` and `ro`. |
| Lessons done, lesson status (`POD.state.status`) | `learning.completedLessonIds`, `educational.completions` (`src/storage/progress-state.ts`) | Production writes them with `completeEducationalLesson` inside `ProgressStore.update`. |
| XP (`POD.state.xp`) | `learning.xp` | A real pilot must award XP on the server. |
| Bridge planks (`W.bridge`, derived) | `learning.bridgeUnits` | Production stores the ledger, not the derived picture. |
| Regions | `learning.unlockedRegionIds` | The prototype derives them from the lesson count. |
| Found treasures (`W.found`), owned items (`W.owned`) | `learning.collectibleIds`, `learning.cosmeticIds` | Open: the item catalogues differ. |
| Medals (`POD.state.tier`) | `learning.achievementIds` | Open: medal ids are not defined in production yet. |
| Podi's growth (6 stages: egg, cracked, legs, hatchling, young, winged) | `companions.podi` (9 stages, `src/domain/companion-evolution.ts`) | Open: the stage mapping needs a design decision. |
| Evolution moments and the bridge cinematic seen | `presentation.seenCinematicIds`, companion milestones | Open: cinematic ids are not defined yet. |
| Weather (simulated) | `presentation.weatherMode: 'simulated'` | Fact: both are simulated only. |
| Avatar (`W.avatar`: skin, hair, colours, top, bottom, hat, eyes, extra) | `profile.avatar` (`AvatarConfig`: body, skinTone, hair, outfit, accessoryIds) | Open: different catalogues; a mapping must be designed. |
| Age group, job (`W.age`, `W.job`) | `profile.ageGroup` (child, teen, adult); no job field | Open. |
| Learner's name (`W.name`) | none | Open, and a privacy question: the demo store must not keep names. |
| Finished conversations (`pod.design-lab.book-dragon.roleplay.v1`) | none yet (`src/domain/conversation.ts` covers running a conversation, not a completion ledger) | Open. |
| Motion and detail settings | none yet | Open: probably device-local preferences, like the audio settings. |

## If the prototype ever has to show synced data

The recommended path is the production app, not this prototype. If a demo needs the prototype to read or save real
data anyway, these are the only places to connect, and each needs an approved decision first:

1. **Settings** (`engines/audio.js` `loadSettings` / `save`; the detail and motion keys): device preferences; keep them local.
2. **Finished conversations** (`roleplay/rp-store.js` `load` / `save`): synchronous today. A server version would need
   a local cache in front (read at start, save behind) so the scene never waits for the network.
3. **Lesson progress** lives in the shared core (`shared/core.js`), which the Opus prototype only reads. The shared
   core is frozen (the former Design Lab core; changing it needs the owner's approval), so persisting progress would
   first need a decision to change it.

Whatever is decided: no credentials, tokens or API keys in these files. They are served as static files, so anything
in them is public.

## Open decisions

None of these is decided; each needs the owner's approval and an entry in `DECISIONS.md`:

1. Whether the prototype should ever keep learning progress between visits (today: no, by design).
2. How Podi's six prototype stages map to the nine production stages.
3. How the prototype's avatar options and items map to the production catalogues.
4. Where finished conversations are recorded in production.
5. Whether and how a learner's name is handled at all.
6. Whether the motion and detail settings become production preferences.

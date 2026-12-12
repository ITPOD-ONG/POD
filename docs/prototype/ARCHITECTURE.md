# Architecture (Opus prototype)

How the prototype is put together, how a click becomes a new screen, where state lives and where the boundaries are.
This covers the prototype in `prototype/` only (paths below are relative to it). The production application is
described in the repository's `docs/ARCHITECTURE.md`. File by file, see `CODEBASE_MAP.md`.

## The layers

The page is plain HTML, CSS and classic `<script>` files. There is no bundler, no framework and no `import`, so it
runs from `file://`. `index.html` loads everything in this order, which is also the dependency order:

```text
index.html
 ├─ styles      shared/core.css, shared/talk.css → styles/book.css → styles/plus.css → styles/dragon.css
 │              → styles/opus.css → styles/game-ui.css → roleplay/rp.css   (a later file wins)
 ├─ modules     app/namespace.js (window.PODBOOK), then i18n/, config/, ui/icons, art/, features/, ui/
 │              data, art and features; they register themselves and run nothing else when loaded
 ├─ runtime     shared/podi.js (PODI) → engines/dragon.js (DRAGON) → shared/avatar.js (AVATAR)
 │              → shared/weather.js (PODWEATHER) → shared/talk.js (PODTALK) → shared/core.js (POD, the core)
 │              → engines/life.js + engines/life-plus.js (PODLIFE) → engines/audio.js (PODAUDIO)
 │              → engines/plus-art.js (PODPLUS) → engines/game-ui.js (PODGUI)
 │              the shared/ files are frozen: the former Design Lab core, moved unchanged
 ├─ roleplay    rp-kernel … rp-ui (layers) → rp-engine.js (window.PODRP) → rp-art.js → scenario files
 └─ book.js     the composition root: world state, creates the modules, connects them to the core
```

`<html data-brand="assets/brand/">` tells the shared core where the logo files are (`assets/brand/`). It is the
core's own setting; without it the core would look in `../../assets/brand/`, where the Design Lab kept them.

The modules load **before** the shared runtime and the engines. They may read `AVATAR`, `DRAGON`, `PODGUI` and
the other globals only inside functions that run later (when something is drawn), never while the file loads. The
unit tests load the modules without those globals, so a load-time use fails there.

## Two kinds of module

Every module is an IIFE that calls `PODBOOK.define(name, value)`. Another module gets it with
`PODBOOK.require(name)`, which throws if the name is unknown (a `<script>` tag is missing or in the wrong order).
`define` throws on a duplicate name, and the namespace object is frozen.

- **Pure modules** export data and functions directly: `config/world-map.js` exports `N`, `ROUTE`, `REGIONS`;
  `features/treasure.js` exports the discovery rule `visibleSpots`. They have no state and are unit-tested in Node.
- **Feature modules** export `create(deps)`. `book.js` calls it once, passing everything the feature needs: the
  world state `W`, callbacks such as `sfx` or `refocus`, and `core: () => P`, a getter for the shared core's handle.
  The handle only exists after the first render, so features call `core()` inside their functions, never in
  `create()`. `create()` returns the functions `book.js` hands to the core (`marker`, `walk`, `cineHTML` …).

Modules never require `book.js`, and features do not reach into each other: when one needs another (the flight in
`features/companion-growth.js` reuses the walk from `features/marker.js`), `book.js` passes it in.

## From click to screen

The shared core (`shared/core.js`, `window.POD`) owns the application shell: lessons, the lesson flow, the
overlay host, language, calm mode and the event listeners. A concept plugs its visuals in once with
`POD.register({ … })`. `book.js` registers the map art, checkpoints, marker, walk, overlays, actions and copy.

1. **Render.** The core sets `app.innerHTML = concept.render(P)`. Each screen is one HTML string, built by
   functions such as `checkpoint()`, `bridgeCard()` or `TREASURE.cardHTML()`. Then `afterRender(P)` runs:
   nameplate placement, camera and the animated layers.
2. **Events.** One click listener on the document finds the nearest `[data-action]` element and calls
   `actions[name](element, P)`, the core's own actions first, then the concept's. `book.js` and the feature
   modules add their handlers to the same `actions` object.
3. **Change and re-render.** A handler changes state (`P.S`, `W`) and calls `P.rerender()`, which renders the screen
   and any open overlay again. Focus is restored with `refocus(selector)`.
4. **Overlays** go into `#pod-overlay`. The core draws its own (the lesson and the checkpoint sheet). The
   concept's overlays (avatar studio, treasure sheet, bridge cinematic, sound settings, growth moment, roleplay) come
   from `concept.overlays[type](P, o)`. `afterClose` runs when one closes.

Motion runs on three clocks: CSS animations (switched off by the calm and reduced-motion classes), short JavaScript
timelines (the walk, the bridge cinematic, the growth moment) and the roleplay's own `requestAnimationFrame` clock.
With reduced motion the walk is instant, the cinematic shows its final frame and the roleplay clock runs instantly.

## Where state lives

| State | Owner | Kept after a reload? |
|---|---|---|
| Language, tab, open overlay, lesson in progress, XP, streak, lessons done | the shared core (`POD.state`, `P.S`) | no: rebuilt from the URL (`lang`, `done`, `stage`) |
| World screen, avatar, time and weather choice, Podi's stage, chests found, walk tokens, detail level | `book.js` (`W`) | only the detail level (`config/storage.js`) |
| Animation setting (Automatic, Rich, Calm) | `features/audio-settings.js` and the core | yes |
| Sound settings, sound opt-in | `engines/audio.js` | yes |
| Conversation progress (completed, branding, translations) | `roleplay/rp-store.js` | yes |

Learning progress is never stored in this prototype. The five browser keys, their formats and the rule never to
rename them are in `config/storage.js` and `BACKEND_INTEGRATION.md`.

## Boundaries

| Boundary | How it is crossed |
|---|---|
| Prototype ↔ shared core | `POD.register({ … })` once; afterwards only through the handle `P` (`P.S`, `P.t`, `P.rerender`, `P.openOverlay` …). The shared files are never edited. |
| World ↔ sound | `book.js` makes the adapter `AUD` (`window.PODAUDIO` or `null`) and `sfx(id, options)`, which plays only when sound is on. Features receive `sfx`; the sound settings receive `AUD`. |
| World ↔ conversations | `PODRP.connect({ sfx, audio, avatar, name, detail })` once; `PODRP.open(P)` from the Talk button. The roleplay draws into the core's overlay and talks back through a small host interface (`contracts/roleplay.d.ts`, `HostCore`). |
| Prototype ↔ browser storage | the keys in `config/storage.js`; the audio engine and the roleplay own theirs. |
| Prototype ↔ network | none. The weather service is simulated, and its live provider is switched off. |

The typed versions of these interfaces are in `contracts/*.d.ts`.

## If you know Angular

| Angular | In this prototype |
|---|---|
| providers and `inject()` | `PODBOOK.define(name, value)` and `PODBOOK.require(name)`; the `<script>` order is the dependency order |
| a service with constructor injection | a module's `create({ … })`, called once by `book.js` with its dependencies |
| a component template | a function that returns an HTML string |
| `(click)="save()"` | `data-action="save"` on the element and a `save(el, P)` function in `actions` |
| change detection | an explicit `P.rerender()` after a state change |
| an observable or `EventEmitter` | `PODAUDIO.subscribe(fn)`, DOM listeners that `create()` or `start()` adds |
| environment and config files | `config/*.js` |
| the i18n pipe | `P.t('key')` with the copy in `i18n/strings.js` |
| interfaces | `contracts/*.d.ts` (types only; the page never loads them) |

## Why it is built this way

- **Classic scripts, no build.** The prototype must open with a double-click and export as a static folder. It
  must also stay byte-comparable with the reference copy, so every Phase 7 move could be proven equal.
- **The shared core is frozen.** It is the former Design Lab core, which the other variants also used; changing it
  needs the owner's approval. The prototype extends it through `POD.register`, never by editing it.
- **Verbatim moves, not rewrites.** Phase 7 moved code into modules unchanged and proved each step with the
  equivalence check (markup, geometry and pixels against the reference). The scripts that made every move are
  kept in Git history and in the project archive (`history/REFACTOR_REPORT.md`). Phase 7.1 then moved whole files
  into `prototype/`, proven the same way (`docs/PROJECT_CONSOLIDATION_REPORT.md`).
- **What is still in `book.js`.** The map art and weather scene, trees, the living world's reactions, the camera,
  `render` and `actions` depend on each other in one cycle. Splitting them needs a shared world-state object,
  which is a rewrite, not a move. `history/REFACTOR_REPORT.md` records it as debt.

## Relation to production

The prototype is the approved art direction and map arrangement ("Living Picture-Book Plus"). Production rebuilds
it as typed React components on the shared world and companion contracts. It does not reuse this code. Prototype
parts that already have a production counterpart:

| Prototype | Production (`src/`) |
|---|---|
| Podi's growth (`config/evolution.js`, `features/companion-growth.js`) | `domain/companion-evolution.ts`, `world/companion-*.ts` |
| The bridge cinematic's outcome (`finished`, `skipped`, `failed`) | `world/cinematic.ts` |
| Ambient profiles and lighting palettes | `world/environment.ts` |
| The audio engine (channels, settings key and format) | `media/audio-engine.ts` |
| Conversation scenarios | `domain/conversation.ts` |
| Browser storage | `storage/` (`ProgressStore`, schema version 3); see `BACKEND_INTEGRATION.md` |

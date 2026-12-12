# Start here

`prototype/`, at the repository root, is the **Opus prototype** of Concept A, "Living Picture-Book Dragon": an
interactive prototype of POD's learning map, first built in the Design Lab. The learner's avatar travels the
"Română de la 0" world with Podi, a dragon companion that grows from an egg to a winged dragon as lessons are
finished. It covers lessons, XP, the bridge, regions, treasure chests, weather, seasons, day and night, Hungarian
and Romanian, sound, and one roleplay conversation (Mama Manu, a restaurant).

It is a **design prototype, not the product**. The product is the Next.js application at the repository root
(`src/`). The prototype uses synthetic data only and sends nothing anywhere: no server, no accounts, no analytics.

**Paths in these guides.** Runtime files are named relative to `prototype/` (`book.js`, `features/treasure.js`,
`shared/core.js`). Paths that start with `prototype/`, `docs/`, `tests/` or `tools/` are relative to the repository
root. Comments inside the runtime files still use the Design Lab paths; `CODEBASE_MAP.md` explains how to read them.

## Open it (no install)

- **Double-click `prototype/index.html`.** It runs from `file://`; there is no build step, and it needs nothing
  outside the `prototype/` folder.
- **Or serve it over HTTP** (Node.js only), from the repository root:

  ```sh
  pnpm.cmd run dev:prototype        # the same as: node tools/prototype/serve.mjs   (macOS: pnpm run dev:prototype)
  ```

  Then open <http://127.0.0.1:8080/>. The server listens on this computer only and serves only the `prototype/`
  folder. `--port 8090` picks another port.
- **A copy that works without the repository:** make a standalone export into a new folder outside the
  repository, then open the `index.html` at its top level:

  ```sh
  pnpm.cmd run export:prototype --out <a new folder outside the repository>
  ```

  With `--query "world=ro0&lang=ro"` the export also gets a `start.html` that opens the prototype that way.

Useful start addresses (append to `index.html`, or to `http://127.0.0.1:8080/`):

| Address | Opens |
|---|---|
| `?world=ro0` | the map, skipping world selection |
| `?world=ro0&done=6&time=night&wx=snow` | the map after six lessons, on a snowy night |
| `?world=ro0&rp=mama-manu` | the Mama Manu conversation |
| `?world=ro0&lang=ro&calm` | Romanian interface, calm mode |

`EDITING_GUIDE.md` lists every parameter.

## A five-minute tour

1. **World selection.** Three worlds. Only "Română de la 0" is playable; the others are marked as coming soon.
2. **The map.** Nine checkpoints in four regions (village, fields, river, town; the camp at the top is a future
   region). Each lesson has a nameplate. Chests hide bonus words, culture facts, dialogues and avatar items.
3. **A lesson.** Tap the current checkpoint, start the lesson and answer. Finishing it earns XP and a bridge
   plank, and Podi grows: the egg cracks, Podi hatches, then becomes a young dragon and finally a winged dragon.
4. **The bridge.** The level test at the river lays the last plank, the keystone. Finishing the bridge plays the
   bridge cinematic.
5. **Settings** (gear icon). Sound on or off, mute, four volumes, and animation (Automatic, Rich, Calm). Sound
   stays off until you turn it on.
6. **Talk** (the Podi button). Opens the roleplay: a six-step restaurant conversation in Romanian.
7. **The Design Lab panel** (below the map on phones, in the right column on desktop). A review tool, not part of
   the learner's experience: time of day, weather and season, the story moment, Podi's growth stage, detail level
   (Rich, Lite), the sound settings and a replay of the bridge cinematic. Its three comparison links point to the
   older Flat and Soft 3D variants (`../concept-a-evolution/`). Those variants were archived outside the project
   in Phase 7.1 (`docs/PROJECT_CONSOLIDATION_REPORT.md`), so in the project and in a standalone export the links
   lead to a missing page.

## Read next

| You want to … | Read |
|---|---|
| set up your computer and learn the team workflow | `ONBOARDING.md` |
| understand how the pieces fit together | `ARCHITECTURE.md` |
| find the file for a feature, or see who uses a module | `CODEBASE_MAP.md` |
| make a common change (text, map, treasure, colours, a module) | `EDITING_GUIDE.md` |
| work on the map, Podi, movement or the cinematic | `GAME_ENGINE.md` |
| write or change a conversation | `ROLEPLAY_ENGINE.md` |
| change sounds or the sound settings | `AUDIO_ENGINE.md` |
| know what is stored and what a backend would need | `BACKEND_INTEGRATION.md` |
| run the tests | `TESTING.md` |
| check speed and loading | `PERFORMANCE.md` |
| read the art direction notes | `ART_BIBLE.md` |
| see what the Phase 7 refactoring changed and why | `history/REFACTOR_REPORT.md`, `history/PHASE7_AUDIT.md`, `history/REFACTOR_CHECKLIST.md` |
| see how Phase 7.1 consolidated the project, with every old and new path | `docs/PROJECT_CONSOLIDATION_REPORT.md` |

## Rules that always apply

- Treat `prototype/shared/` as frozen: it is the former Design Lab core, moved unchanged in Phase 7.1, and a change
  there needs the owner's approval. Never edit `/reference` or a reference copy.
- No build step, framework, npm package, network call, tracking or analytics. The page must keep working from
  `file://`.
- Keep Hungarian and Romanian in step, with correct diacritics.
- Keep the calm and reduced-motion states working, and never carry meaning by colour alone.
- A refactor must not change what the learner sees or hears. The equivalence check (`TESTING.md`) proves it.
- Read the repository's `AGENTS.md` before you change anything. It is the shared engineering contract.

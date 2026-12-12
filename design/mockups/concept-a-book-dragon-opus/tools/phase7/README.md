# Phase 7 extraction tools (development only)

These scripts performed the Phase 7 modular refactoring of `book.js`. They are kept so every move can be audited and
repeated. They are not part of the prototype. The standalone export copies only the files listed in
`tools/export-allowlist.mjs`, so it never includes them.

## The method

Code moves between files as text. Each extraction script:

1. finds its anchors (each must occur exactly once) and checks the layout around them;
2. lists every identifier the moved code uses that `book.js` declares at its top level. Each one must be provided
   explicitly, as a module `require` or a `create({ … })` dependency, or the script stops. Every provided name must
   also be used;
3. adds only wrappers, comments and `const P = core();` lines. The shared core handle exists only from the first
   render, so each moved function reads it when it runs. A scope check proves that every use of `P` sees one of
   those lines;
4. writes nothing unless every check passes.

After a script has run, before the commit:

```powershell
node tools/phase7/lost-names-check.mjs <reference book.js> book.js   # must report: none
node --test "tests/unit/*.unit.mjs"
node tests/run-all.mjs --out tests/output/verify                   # see docs/REFACTOR_CHECKLIST.md
```

An applied script fails if run again, because its anchors are gone. That is expected.

## Scripts

| Script | Batch | What it moves (out of `book.js` unless noted) |
|---|---|---|
| `extract-strings.mjs` | B | HU/RO copy → `i18n/strings.js` |
| `extract-config.mjs` | B | world layout, treasures, palette, growth thresholds, storage keys → `config/*.js` |
| `extract-treasure.mjs` | C | drawing helpers → `art/draw-kit.js`; treasure feature → `features/treasure.js` |
| `extract-checkpoints.mjs` | C | checkpoint art → `features/checkpoints.js` |
| `extract-nameplates.mjs` | C | lesson nameplates and their solver → `features/nameplates.js` |
| `extract-hud.mjs` | C | header, dock and meters → `ui/hud.js` |
| `extract-progress-cards.mjs` | C | bridge card, region medals, journey card → `ui/progress-cards.js` |
| `extract-batch-d1.mjs` | D | icons → `ui/icons.js`; drawing kit → `art/scene-kit.js`; landmarks → `art/landmarks.js` |
| `extract-batch-d2.mjs` | D | inhabitants → `art/inhabitants.js`; animated layers → `art/atmosphere.js`; world selection → `ui/world-select.js`; avatar studio → `features/avatar-studio.js` |
| `extract-batch-e1.mjs` | E | Podi's growth and travel → `features/companion-growth.js`; bridge cinematic → `features/bridge-cinematic.js` |
| `extract-batch-e2.mjs` | E | the learner's marker (avatar + Podi), Podi's cue and the walk → `features/marker.js` (run after `extract-batch-e1.mjs`) |
| `extract-batch-e3.mjs` | E | out of `roleplay/rp-engine.js`: its layers → `roleplay/rp-kernel.js`, `rp-rig.js`, `rp-scene.js`, `rp-director.js`, `rp-store.js`, `rp-ui-text.js`, `rp-ui.js` |
| `extract-batch-f1.mjs` | F | the soundscape switch, the settings gear and sheet, the interaction sounds → `features/audio-settings.js` (run after `extract-batch-e2.mjs`) |

`extract-lib.mjs` holds the shared checks (from Batch D step 2 on). The earlier scripts carry their own copy.

## Analysis tools

| Tool | Use |
|---|---|
| `deps-of.mjs <file> <start text> <stop text>` | For a block of `book.js`: what it declares, which `book.js` names it uses (`(after)` = declared later, `(let)` = reassigned), and which of its names the rest of the file uses. Use it to plan an extraction. |
| `lost-names-check.mjs <reference> <current>` | Names the reference `book.js` declared at its top level that the current file still uses but no longer declares. Must be empty. |
| `moved-names-check.mjs <app> <module>…` | A coarser cross-check of module declarations against `book.js` (reports false positives for locals; use `lost-names-check.mjs` for the verdict). |

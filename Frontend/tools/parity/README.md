# Parity tools (restructure, D-037)

Scripts that compare the Angular map (`/map`) with the prototype it ports, during the restructure. They are not part
of the app or its test suite; the checks that guard the port are `e2e/map/map-parity.spec.ts` and the golden unit
tests. Delete this folder at the restructure's cleanup, with the prototype.

- **Reference:** the prototype's read-only export, by default `../pod-reference/index.html` next to the repository
  (override with `POD_REFERENCE`). To make one, see `docs/prototype/TESTING.md` ("Making a reference copy").
- **New app:** most scripts expect `npx ng serve --port 4301` and the API (`Backend`, `npm run dev`).
- **Output:** `out/` (git-ignored).
- **Node:** run from Git Bash with `export PATH="/c/Program Files/nodejs:$PATH"`; scripts that import the e2e
  scenarios need `node --experimental-strip-types`.

| Script                                                                                                    | What it does                                                                                                            |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `map-golden.mjs [base] [outdir] [regex] [chromium\|webkit]`                                               | Captures `e2e/map/golden*/` from the reference with the e2e snapshot function and scenarios                             |
| `cmp3.sh [regex] [chromium\|webkit]`                                                                      | Captures the reference goldens and the new app (port 4301), prints the scenarios that differ                            |
| `lesson-art-golden.mjs`                                                                                   | Captures `src/app/features/map/art/testing/lesson-art.golden.json` (checkpoints, plaques, medals, bridge)               |
| `slice4b-pixels.mjs [regex]`                                                                              | Overlay screenshots (sheets, lesson, cinematic, studio, sound settings, Talk, roleplay) in both apps, compared by pixel |
| `rp-motion.mjs [chromium\|webkit]`                                                                        | The roleplay played with motion in both apps: its states, timing, end and warnings                                      |
| `audio-graph.mjs`                                                                                         | The audio engine against the prototype's, call for call, on a fake Web Audio (no browser, no server)                    |
| `slice4-pixels.mjs`                                                                                       | Element screenshots of the slice 4a parts in both apps, compared pixel by pixel                                         |
| `card-pixels.mjs`, `el-pixels.mjs`, `card-diff.mjs`, `zoom.mjs`, `where.mjs`, `crop.mjs`, `card-rect.mjs` | Earlier slices' screenshots and their diff images                                                                       |
| `map-parity.mjs`, `scene-diff.mjs`, `cue.mjs`, `idle-check.mjs`                                           | Earlier slices' markup, scene and state probes                                                                          |
| `pixels.mjs`, `announcer.mjs`, `keyboard.mjs`, `diff.mjs`                                                 | Phase 5a: the development lesson page against the former Next.js app                                                    |

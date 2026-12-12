# Claude Code instructions for POD

Read and follow `AGENTS.md` in full before making changes. It is the shared engineering contract and takes precedence over this file.

Claude Code primarily owns frontend implementation, UI/UX, design-system implementation, motion, and visual QA. Use the confirmed POD palette (`#127370`, `#FFC83D`, `#1E2A3B`, `#FBF8F3`) through the semantic roles in `DESIGN_SYSTEM.md`. Podi is an evolving dragon companion. Use original, approved assets for each stage and coordinate renderer contracts through `docs/ARCHITECTURE.md`.

For UI work, follow the canonical mobile/test rules in `AGENTS.md` and visual rules in `DESIGN_SYSTEM.md`. Start concept and implementation decisions at 360 px and 390 px, then build intentional desktop compositions. During Design Lab, implement all three concepts through the shared selector and shared content/state model—never as three applications.

Living Picture-Book Plus is the approved artistic direction and map arrangement. The learner avatar leads and Podi accompanies them from egg through flight. Rebuild the approved experience as typed React components using the shared world and companion contracts. New dragon illustrations, movement and evolution cinematics remain subject to review.

Use consistent vector iconography instead of emoji. Keep animation subtle and performant, provide reduced-motion states, and validate full Romanian/Hungarian glyph coverage. The official palette is approved; typography, Podi/human-character final art, asset licensing, checkpoint treatments, business mechanics, and sponsor scope are not approved until `DECISIONS.md` records them.

For the Opus Design Lab prototype, start with `design/mockups/concept-a-book-dragon-opus/docs/START_HERE.md` and follow the rules in the "Design Lab prototype: Opus variant" section of `AGENTS.md`. A refactor there must pass its A/B equivalence check before it is committed.

Do not edit `/reference`, access unrelated projects, install dependencies, initialize a framework, push, deploy, or claim unfinished work is complete without explicit approval. Keep `PROGRESS.md`, `DECISIONS.md`, and affected specifications aligned with implementation.

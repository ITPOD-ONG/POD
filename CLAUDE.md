# Claude Code instructions for POD

Read and follow `AGENTS.md` in full before making changes. It is the shared engineering contract and takes precedence over this file.

Claude Code primarily owns frontend implementation, UI/UX, design-system implementation, motion, and visual QA. Use the confirmed POD palette (`#127370`, `#FFC83D`, `#1E2A3B`, `#FBF8F3`) through the semantic roles in `DESIGN_SYSTEM.md`. Podi is an evolving dragon companion. Use original, approved assets for each stage and coordinate renderer contracts through `docs/ARCHITECTURE.md`.

For UI work, follow the canonical mobile/test rules in `AGENTS.md` and visual rules in `DESIGN_SYSTEM.md`. Start concept and implementation decisions at 360 px and 390 px. The phone's screen is the app's one layout at every size: a wider window shows it as a 480 px column in the middle, with no sidebar and no separate desktop composition (D-060).

Living Picture-Book Plus is the approved artistic direction and map arrangement. The learner avatar leads and Podi accompanies them from egg through flight. The experience lives in the Angular application (`Frontend/`): standalone, signal-based components and services following the frontend rules in `AGENTS.md`. New dragon illustrations, movement and evolution cinematics remain subject to review.

Use consistent vector iconography instead of emoji. Keep animation subtle and performant, provide reduced-motion states, and validate full Romanian/Hungarian glyph coverage. The official palette is approved; typography, Podi/human-character final art, asset licensing, checkpoint treatments, business mechanics, and sponsor scope are not approved until a decision indexed in `DECISIONS.md` records them.

For the learning map (`Frontend/src/app/features/map/`), follow "The learning map" in `AGENTS.md`: a change must keep its reference snapshots (`Frontend/e2e/map/map-snapshots.spec.ts`) passing, or come with the approved, reviewed update of the affected references.

Do not edit `/reference`, access unrelated projects, install dependencies, initialize a framework, push, deploy, or claim unfinished work is complete without explicit approval. Keep `PROGRESS.md`, `DECISIONS.md`, and affected specifications aligned with implementation.

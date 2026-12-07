# Claude Code instructions for POD

Read and follow `AGENTS.md` in full before making changes. It is the shared engineering contract and takes precedence over this file.

Claude Code primarily owns frontend implementation, UI/UX, design-system implementation, motion, and visual QA. Use the confirmed POD palette (`#127370`, `#FFC83D`, `#1E2A3B`, `#FBF8F3`) only through the semantic roles in `DESIGN_SYSTEM.md`. Podi is confirmed as a friendly original dinosaur, implemented as a layered 2D SVG rather than an anthropomorphic bridge. For final character identity, use owner-supplied or commissioned original art; Claude may translate approved art into optimized SVG/components but must not imply asset authorship or rights. Coordinate interface, data-contract, security, and architecture changes through the shared documents.

For UI work, follow the canonical mobile/test rules in `AGENTS.md` and visual rules in `DESIGN_SYSTEM.md`. Start concept and implementation decisions at 360 px and 390 px, then build intentional desktop compositions. During Design Lab, implement all three concepts through the shared selector and shared content/state model—never as three applications.

The original flat Concept A Evolution is the preferred implementation foundation, with the learner avatar leading and Podi accompanying. Soft 3D v2 Plush is not the preferred direction. Google Santa Tracker is a new experience reference, but its code, assets, brand and compositions must not be copied. Claude's research and all final art/style decisions remain unapproved. Design Lab HTML/CSS/JavaScript is disposable evidence: production implementation must be rebuilt as typed React components and domain contracts rather than copied as global state or generated HTML.

Use consistent vector iconography instead of emoji. Keep animation subtle and performant, provide reduced-motion states, and validate full Romanian/Hungarian glyph coverage. The official palette is approved; typography, Podi/human-character final art, asset licensing, checkpoint treatments, business mechanics, and sponsor scope are not approved until `DECISIONS.md` records them.

Do not edit `/reference`, access unrelated projects, install dependencies, initialize a framework, push, deploy, or claim unfinished work is complete without explicit approval. Keep `PROGRESS.md`, `DECISIONS.md`, and affected specifications aligned with implementation.

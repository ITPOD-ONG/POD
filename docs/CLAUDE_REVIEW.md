# Claude Code review of the Phase 0 foundation

Reviewer: Claude Code (frontend, UI/UX, illustration and motion owner per `docs/AI_WORKFLOW.md`)
Date: 2026-12-06
Scope: every file in the repository except `/reference`, compared with (a) my earlier independent review of the reference materials and (b) the owner's preferred direction, restated below.
Status: **review only.** This file was the only one created. No other file was modified.

## 0. Owner's preferred direction (the yardstick for this review)

1. Next.js + React + TypeScript.
2. A single modular application.
3. Mobile-first, desktop responsive, PWA-ready.
4. Synthetic data for the March sponsor demo.
5. No production backend or database yet.
6. Mature, clean, rounded, yellow-green UI.
7. Illustrated top-down map.
8. Interactive podium-style lesson checkpoints.
9. Original characters and the Podi mascot.
10. Subtle animation.
11. No childish or generic AI-generated look.
12. No Duolingo imitation.

## 1. Summary

The Phase 0 package is solid on **engineering discipline**: mobile-first gates, accessibility, privacy, scope control and the warnings against reusing the prototype. It also fixes most of the structural problems in the reference guide. Its weakness is **visual and product definition**. Six of the twelve preferred-direction items (6–9, 11, 12) are either missing, recorded only as "proposals pending approval", or contradicted by draft values. In addition, two engineering documents still assume a database and a multi-package workspace, which conflicts with items 2 and 5.

The visual gaps are exactly what a Design Lab phase exists to close, and none of them need a framework, dependencies or a database. **Recommendation: proceed to the Design Lab after four small documentation fixes (section 6).** Application skeleton work (M1) should not start until the Design Lab has frozen tokens, the map model and the checkpoint model.

## 2. Status of findings from the earlier independent review

| Earlier finding | Status in Phase 0 docs | Notes |
| --- | --- | --- |
| No foundation docs on disk | **Resolved** | All documents present. Still **uncommitted** (see N-10). |
| Team-sized architecture for a solo developer | **Resolved** | NestJS, Redis, queues, Terraform, CMS and admin app all deferred (`docs/ARCHITECTURE.md`). |
| March demo undefined (demo or live launch?) | **Resolved** | `docs/DEMO_SCOPE.md`: synthetic data only, no real minors, deadline 2027-03-31. |
| Palette contradicts brief (teal vs yellow-green) | **Open, now contradicts the preferred direction** | `DESIGN_SYSTEM.md` still drafts teal `#127370` + yellow `#FFC83D`. See N-01. |
| Duolingo-like combination | **Partially resolved** | 3D buttons and flame streak are no longer specified. Nunito remains, and there is no explicit list of patterns to avoid. See N-05. |
| Web Speech API sends audio outside the EU | **Resolved** | Voice is out of demo scope; the server-side adapter with deletion is retained. |
| Google Fonts CDN (GDPR) | **Resolved** | Self-hosting required (`docs/ARCHITECTURE.md`, `DESIGN_SYSTEM.md`). |
| Map / podium checkpoints unspecified | **Still open** | "podium/pill" is mentioned five times but never defined. "Top-down" appears nowhere. See N-02, N-03. |
| Leaderboard ties under the 60 XP daily cap | **Deferred correctly** | D-011 blocks real ranking. Carry the tie analysis into D-011 (section 5.6). |
| "AI corrects" vs authored accepted answers | **Resolved** | `docs/REFERENCE_AUDIT.md` reframes AI as non-authoritative. |
| Desktop-first prototype | **Resolved** | Strong mobile-first contract (D-001). |
| Emoji used as icons | **Not addressed** | No iconography rule. See N-06. |
| Tone for adult and job-track users | **Not addressed** | See N-07. |
| Human illustrator vs AI-generated art | **Not addressed, and sharpened** | Claude is assigned "illustration" ownership. See N-04. |
| Content is the critical path | **Resolved** | One reviewed lesson; R-06 and the critical path are named in `MASTER_PLAN.md`. |
| Brief-delta / agent source of truth | **Resolved** | Precedence order in `AGENTS.md`, with `DECISIONS.md` as the log. |

## 3. Remaining contradictions

### N-01 · Palette: draft tokens contradict "yellow-green", and some fail WCAG AA

`DESIGN_SYSTEM.md` › Core tokens drafts the prototype's teal, yellow, ink and cream. The preferred direction is yellow-green. Separately, measured against white (WCAG 2.x relative luminance):

| Draft token | Contrast on `#FFFFFF` | Normal text (4.5:1) |
| --- | --- | --- |
| `color.feedback.success` `#2E9E63` | 3.39:1 | **Fails** |
| `color.feedback.error` `#E5484D` | 3.91:1 | **Fails** |
| `color.brand.reward` `#FFC83D` | 1.55:1 | Fails (fill only, never text) |
| `color.brand.primary` `#127370` | 5.66:1 | Passes |

**Fix:** replace the token table during the Design Lab (section 5.1). Until then, mark the current values as superseded so no agent builds on them.

### N-02 · Map: "top-down" is absent, and pan is both required and optional

- The preferred direction asks for an **illustrated top-down map**. No document says "top-down" or describes the map's art model.
- `AGENTS.md` (Required verification) lists "learning-map **pan**/selection" as mandatory Playwright coverage. `DESIGN_SYSTEM.md` says "zoom/pan **only when needed**". `MASTER_PLAN.md` M2 requires "portrait/landscape map use".
- Free 2D pan/zoom maps work poorly one-handed on phones and add gesture-conflict risk with page scroll (R-04, R-05).

**Fix:** decide the interaction model explicitly. Recommended model (section 5.2): an **orthographic, top-down illustrated landscape that scrolls on one axis** (vertical on mobile, wider on desktop), with no free pan or zoom in the demo. Then align `AGENTS.md` to say "map scroll/selection".

### N-03 · "Podium/pill" checkpoints are undefined, and the two words conflict

- A podium is a raised, stepped platform. A pill is a flat, rounded label. They are different visual languages.
- "Interactive" is not defined: what happens on tap, preview, unlock and completion?
- The state set (`complete`, `current`, `available`, `locked`) adds `available`, which the prototype and guide don't have. With strict sequential unlocking (guide §5.1), `available` never occurs unless replays or branching exist.
- A podium suggests ranking. Showing peer rank at checkpoints would conflict with privacy by default (`docs/SECURITY_PRIVACY.md`).

**Fix:** define the checkpoint in the Design Lab (section 5.3). Keep "pill" only for the label attached to the podium. Either define `available` as "completed and replayable", or drop it.

### N-04 · Original characters vs who draws them

- The preferred direction requires **original characters and Podi** and **no generic AI-generated appearance**. `docs/AI_WORKFLOW.md` gives Claude Code ownership of "illustrations".
- An AI agent can write clean geometric SVG for UI art (icons, checkpoints, map tiles, simple decoration). Character design (Podi's construction sheet, expressions, poses, plus a second character) is where AI output most often looks generic. There is also no documented asset-rights position for AI-assisted art.
- "Characters" (plural) appears nowhere. Only Podi is mentioned (D-008, R-07). The prototype also has the parametric learner avatar and a real presenter (Raluca) whose image rights aren't recorded.

**Fix:** add a decision (proposed **D-015 Character and illustration sourcing**):
- Character master art by a commissioned human illustrator, or by the owner.
- Claude converts it into an optimized, animatable SVG system and builds the map and UI art within that art direction.
- AI image generators are not used for shipped character art.
- Presenter image rights recorded under D-008.

### N-05 · No concrete anti-imitation guardrail

"Not derivative of another learning product" is a principle, not a test. Nunito is still the draft typeface, and nothing forbids the specific combination that reads as Duolingo. Moving to green makes this more urgent, not less. See section 5.4 for a checkable "avoid / do instead" list to add to `DESIGN_SYSTEM.md`.

### N-06 · Iconography and illustration style are undefined

There are rules for formats (SVG/AVIF/WebP) but none for style: stroke vs fill, corner treatment, grid, the light-source convention for the top-down view, how many colours illustrations may use. The prototype relies on emoji, which render differently on every platform. **Fix:** a custom icon set and an illustration style sheet are Design Lab deliverables, plus a rule: no emoji as UI icons.

### N-07 · Tone across ages is not addressed

The audience spans 11-year-old pupils to adults in police and medical training. "Warm, credible, modern" is right, but there is no rule for celebration intensity or Podi's presence by context. Without one, "mature" and "encouraging" will be resolved differently on each screen. **Fix:** define two expression levels in the motion and voice guidelines (section 5.5).

### N-08 · Database and workspace conflict with "no backend/database" and "single application"

| Document | Says | Conflict |
| --- | --- | --- |
| `AGENTS.md` › Architecture guardrails | "Use the **approved** … Next.js/React, PostgreSQL, Prisma, and a pnpm workspace" | D-002 and D-003 are only **Proposed**. "Approved" is wrong, and Postgres/Prisma contradict item 5. |
| `MASTER_PLAN.md` M1 | "pnpm workspace … token/localization packages, **database schema**" | Contradicts items 2 and 5. |
| `DECISIONS.md` D-003 | Workspace with packages for UI/tokens, domain, config, i18n, content | Contradicts "single modular application". |
| `.vscode/extensions.json` | Recommends `prisma.prisma` | Minor, premature. |
| `README.md` | Lists "PostgreSQL with Prisma" as the recommended direction | Same. |
| Repository | Empty `apps/`, `packages/`, `infra/` folders from the earlier scaffold | Suggests a workspace and infrastructure that won't exist. |

**Fix:** one Next.js app at the repository root, with internal modules (`src/domain`, `src/content`, `src/config`, `src/i18n`, `src/ui`, `src/features/*`) enforced by lint import rules rather than packages. Postgres and Prisma move to the "pilot" column of D-002.

### N-09 · Server-authoritative progress in a demo with no database

- `MASTER_PLAN.md` M2: "Keep scoring and progression server-authoritative even with seed data", and the user must "resume after refresh".
- With no database and serverless hosting, there is nowhere durable for the server to keep per-visitor state. In-memory state doesn't survive across instances or deploys.
- `docs/DEMO_SCOPE.md` already concedes "beyond what the intentionally local demo requires and documents".

**Fix:** state it plainly in a decision. **Demo progress is local (browser storage) behind a `ProgressStore` port. Evaluation and progression rules live in pure domain modules that the server will run in the pilot.** Server authority becomes a pilot requirement (SEC-001 already says "in any real multi-user environment"). This removes a hidden backend task from the critical path without weakening production security.

### N-10 · Foundation still uncommitted

`git status` shows every Phase 0 file as untracked, and the branch has no commits. One accidental `git clean` loses Phase 0 again, which is how the earlier review found nothing on disk. Because `/reference` is git-ignored, the confidential source material also has no version history; keep a private backup outside Git.

### N-11 · No Design Lab in the plan

`MASTER_PLAN.md` goes straight from M0 (documents) to M1 (skeleton). R-07 assumes "approved brand/Podi/map assets" will arrive, and D-008 needs them before M2, but **no milestone creates them**. Map geometry, the checkpoint component and tokens all have to exist before M2 builds the learning-map slice.

### N-12 · The verification matrix is too heavy for one developer if run per change

`AGENTS.md` requires, before any UI task is complete: 9 widths × portrait/landscape, WebKit + Chromium + Firefox + Edge, RO/HU, keyboard, accessibility and reduced motion. Applied to every small change, that is days of verification per week for one developer. **Fix:** tier it.
- **Per change:** mobile WebKit 375 + mobile Chromium 390, RO and HU, axe scan, no horizontal overflow.
- **Weekly or per milestone:** the full matrix plus Lighthouse.
- **M4/M5:** real devices and manual screen reader.

Quality bar unchanged; the cost moves to where it pays off.

### N-13 · Duplicated rules will drift

The mobile-first contract is restated in full in `AGENTS.md`, `CLAUDE.md`, `MASTER_PLAN.md`, `DESIGN_SYSTEM.md`, `docs/REQUIREMENTS.md` and `docs/DEMO_SCOPE.md`. Six copies will drift. **Fix:** canonical rules live in `AGENTS.md` (engineering) and `DESIGN_SYSTEM.md` (design); other files link to them. Do this before the Design Lab adds more rules.

### N-14 · Smaller items

- **Default UI language.** The audience is Hungarian speakers learning Romanian, so first-run should default to HU (or the browser language), with RO one tap away. Not stated anywhere.
- **Locale routing.** Cookie vs path is undecided. Recommend path segments (`/hu/...`, `/ro/...`) so pages can be statically rendered and shared.
- **Demo presentation device.** Sponsors will likely watch on a projector or laptop. The demo script should open on a real phone (mirrored) to prove mobile-first, then show the desktop composition. Add to the D-006 approval checklist.
- **Expectation gap.** Sponsors may already have seen the much broader prototype (artifact links in the guide). A one-lesson slice may feel like a step back unless framed as "production-quality foundation". Consider 2–3 static, clearly labelled concept screens (Podi dialog, camp) in the narrative. `docs/DEMO_SCOPE.md` already allows this.
- **Checkpoint count in the demo.** "One lesson" should still show a full map region: roughly 5–7 lesson stops plus a podium, with the first 1–2 playable. Otherwise the podium interaction can't be demonstrated.

## 4. What is strong and should not change

- Precedence order, mock-labelling rules and the "never present partial work as complete" rule in `AGENTS.md`.
- The 320 px start, `min-width` queries, safe areas, 44 px targets, the no-hover rule and the virtual-keyboard requirement.
- A synthetic-only demo with no minors' data, plus the privacy, vendor and DPIA gates before the pilot.
- Deferral of NestJS, Redis, queues, CMS, voice and offline sync.
- Explicit scope trading after 2027-02-26 and a two-week stabilization period.
- Reference material is spec only; the prototype is not ported.

## 5. Recommendations for the Design Lab

### 5.1 Yellow-green token direction (starting candidates, measured)

Roles first; final hues come out of the Design Lab studies. The ratios below are measured.

| Role | Candidate | Measured contrast | Rule |
| --- | --- | --- | --- |
| `ink` (text) | `#1E2A1F` deep green-black | 14.05:1 on `#FAF8F0` | All body text |
| `ink.muted` | `#5B6457` | 5.80:1 on `#FAF8F0`, 6.17:1 on white | Secondary text |
| `surface.page` | `#FAF8F0` warm off-white | — | Not stark white, not cream-yellow |
| `action.primary` | `#2D5A3D` deep forest green | 7.95:1 with white label | Buttons, selected states, progress |
| `accent.leaf` (the "yellow-green") | `#C3D94E` chartreuse | 9.50:1 under ink text; **1.48:1 vs surface** | Fills, highlights, map vegetation, current-checkpoint glow. **Never text on light. Never the only boundary of a control**: pair with an ink or forest outline to meet 3:1 for UI components. |
| `accent.sun` | `#F4C542` warm yellow | 9.18:1 under ink text | Rewards and podium medal. Fill only. |
| `feedback.error` | `#B3412F` brick | 5.65:1 on white | Plus icon and text |
| `feedback.success` | Same as `action.primary` | 7.95:1 | Plus check icon and text. Don't add a separate bright "success green" that competes with the brand. |

Avoid bright saturated grass greens (for example `#58CC02`, 2.09:1 on white). They fail contrast and are the most recognisable Duolingo signal. A deep-forest-plus-chartreuse pairing reads as mature, natural and regional rather than toy-like.

### 5.2 Map model: top-down, single-axis, illustrated

- **View:** orthographic top-down landscape (fields, river, roads, villages seen from above) with one consistent light direction. No isometric 3D and no perspective.
- **Geography as story:** Hungarian-side village → fields → **the river and the bridge (POD)** as the mid-level landmark → Romanian-side town → camp. Each level is a region with recognisable landmarks, so progress reads as a journey, not a strip of identical nodes.
- **Path:** follows the terrain (roads, a ford, the bridge deck), not a symmetric left-right zig-zag. Spacing varies with the landscape.
- **Mobile:** vertical scroll only, auto-scrolls to the current checkpoint, with a "jump to current" control. No pan or zoom.
- **Desktop:** a wider crop of the same art with side panels (progress and goal), as `DESIGN_SYSTEM.md` already asks.
- **Build:** art as a few lazy-loaded AVIF/WebP tiles or a lean SVG per region (≤ ~150–200 KB per region). Checkpoints are real `<button>`s positioned from a node-data file (`x`, `y`, `id`, `state`) so geometry and data stay separate (`docs/ARCHITECTURE.md` › Learning map). The same node model renders the list alternative.
- **Motion:** the learner marker travels along the path on completion (transform/`offset-path`, ≤ 600 ms). Reduced motion moves it instantly.

### 5.3 Podium checkpoint definition

- **Lesson stop:** a small stone stepping-plate with a pill label (number and short title).
- **Podium (level checkpoint):** a three-step plinth at a landmark, for the level test. The steps represent the learner's **own** result tiers (bronze, silver, gold by first-try accuracy). Never peer rank.
- **States, with shape as well as colour:**
  - locked: muted fill with a lock glyph
  - current: chartreuse halo + "Continue" pill + gentle 2 s breathing outline (off under reduced motion)
  - complete: forest fill + check
  - available, if kept: complete and replayable
- **Interaction:** tap opens a bottom sheet on mobile or a side panel on desktop, showing the title, the 3–4 target words, estimated minutes and the primary action. The tap target is at least 44 px even when the art is smaller. On podium completion, the earned tier rises onto the plinth (≤ 800 ms), Podi reacts once, and that's the end of the celebration.

### 5.4 Anti-imitation checklist (proposed addition to `DESIGN_SYSTEM.md`)

| Avoid | Do instead |
| --- | --- |
| Bright grass green + white + chunky rounded type | Deep forest + chartreuse + warm off-white; a humanist or grotesque sans |
| "3D" buttons with a hard bottom shadow and press-down | Flat tonal buttons, 1-level soft elevation, tonal pressed state |
| Symmetric zig-zag path of identical circles | Terrain-following route through a top-down landscape with landmarks |
| Flame streak icon | Bridge planks: each active day adds a plank (brand metaphor) |
| Hearts/lives, gems, chests | No lives. Rewards limited to tiers, badges and real-world opportunities. |
| Mascot that cries, guilts or nags | Podi encourages and explains; never shames for missed days |
| Confetti on every correct answer | Quiet inline confirmation; celebrate only milestones |
| Emoji as icons | A custom icon set on a 24 px grid, one stroke weight |

**Typography:** run a Design Lab comparison of 2–3 self-hostable, OFL-licensed families with verified `ă â î ș ț` and `ő ű` glyphs, measuring weight file size. Nunito stays a fallback candidate, not the default. Use a radius scale of 8/12/16/24 + pill: rounded, not bubbly.

### 5.5 Motion and tone

- **Motion tokens:** `fast` 120 ms, `base` 200 ms, `slow` 320 ms, `journey` 600 ms. One standard easing and one emphasised easing. Only `transform` and `opacity`. No spring libraries.
- **Two expression levels:**
  - Standard: map travel, podium rise, one Podi reaction.
  - Calm: the default for the job track and adult profiles. Text confirmation and a subtle colour change, Podi mostly absent from lessons.
- **Podi's voice:** short, specific and practical ("Two words left"), never baby talk, in both RO and HU.

### 5.6 Input for D-011 (no action before policy approval)

Under the reference constants (60 XP daily cap; a lesson worth 30, the test 50, the daily challenge 20), committed learners hit the cap every day. Top-100 XP therefore converges on 60 × days since the season started, and the undefined tie-breaker effectively becomes the selection rule. Raise this when D-011 is discussed.

## 6. Readiness for the Design Lab

**Verdict: ready, conditionally.** The Design Lab needs no framework, dependencies or database. It produces static studies (HTML/CSS/SVG in `design/mockups/`, optionally Figma), so it fits the no-install constraint. Start it once these four documentation actions are done (owner or Codex; I have not made them):

1. **Commit Phase 0** to `main` (N-10), with `/reference` backed up privately outside Git.
2. **Record the preferred direction as Accepted decisions** in `DECISIONS.md`:
   - single Next.js app, no workspace (supersedes D-003)
   - no database for the demo; local `ProgressStore` behind a port (N-08, N-09)
   - yellow-green direction; current teal tokens superseded (N-01)
   - top-down single-axis map (N-02)
   - podium checkpoint (N-03)
   - character sourcing (D-015, N-04)
3. **Fix the three conflicting statements:**
   - `AGENTS.md`: remove "approved … PostgreSQL, Prisma, pnpm workspace"; change "pan" to "scroll".
   - `MASTER_PLAN.md` M1: remove "database schema".
   - `README.md`: align the stack.
4. **Insert the Design Lab milestone** into `MASTER_PLAN.md`, about 2026-12-08 → 2027-01-08, in parallel with M1 setup.

**Design Lab deliverables and exit criteria (proposed):**

- 2–3 visual directions on the same three screens (home/map, lesson exercise, podium completion) at 375 px and 1440 px. The owner picks one.
- Final token set with a measured contrast table, typography choice with glyph and size check, radius/elevation/motion tokens, and an icon style sheet with the first ~20 icons.
- Map: one region (Level 1) as top-down art plus a node-data file, and a static interactive study of scroll, jump-to-current, tap → sheet and the list alternative, in RO and HU.
- Podium and lesson-stop checkpoint in all states, with reduced-motion variants.
- Podi: art brief, sourcing decision and construction sheet (from a human illustrator, or a placeholder clearly marked as such), plus 4 expressions and the two expression levels.
- An anti-imitation review: the screens checked against section 5.4 by the owner and one person who hasn't seen the project.
- **Exit:** the owner approves the direction in `DECISIONS.md`; tokens, the map node model and the checkpoint component spec are frozen before M2 begins.

**Not ready yet:** M1 implementation. Framework initialization should wait for the Design Lab exit, or at least for the decisions in item 2, so the skeleton isn't built around tokens and a workspace layout that are about to change.

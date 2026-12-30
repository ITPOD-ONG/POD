# POD decision index

One line per decision; the full record is `docs/decisions/<ID>.md`. Read this index, then open only the records your task touches.

Statuses: **Accepted**, **Proposed**, **Open**, **Superseded**. Proposed decisions guide planning but require owner approval before implementation if they materially affect scope, cost, data, or external systems. "Accepted in part" means the record says what is still open. The record, not this index, is authoritative.

To add a decision: create `docs/decisions/D-<next number>.md` (status, context, decision, limits, what stays open) and add its line here. When a decision changes an earlier one, update both records' status and their lines.

## Architecture, data and delivery

| ID | Status | Decision |
| --- | --- | --- |
| D-037 | Accepted | Angular, Express and PostgreSQL replace Next.js (also ADR-0003) |
| D-039 | Accepted | Accounts, sign-in, and progress saved per account |
| D-040 | Accepted in part | All progress follows the account, on every device |
| D-041 | Accepted in part; its offline-start limit ended with D-042 | Settings follow the account, and playing goes on with no network |
| D-042 | Accepted | The app opens with no network (service worker) |
| D-036 | Accepted | Private GitHub repository for the code |
| D-005 | Accepted, partly replaced by D-039 | Synthetic data only; versioned `ProgressStore` (also ADR-0002) |
| D-019 | Accepted | Deterministic exercise evaluation |
| D-022 | Accepted | Stable content IDs and CSV authoring exchange |
| D-027 | Implemented; content and visuals unapproved | Living world application contracts |
| D-028 | Implemented; cutoffs need pedagogical review | Adaptive learning and review evidence |
| D-021 | Accepted in part | Modular scripted conversation engine |
| D-020 | Proposed | Locale routes and first-run language |
| D-007 | Accepted in part; the vendor review with the DPO is open | Hosting and EU data region: Cloudflare, Cloud Run and Neon, both in Frankfurt |
| D-053 | Accepted in part; a private staging preview deploys itself from `main`; no production | Hosting foundation: the API as a container, one address at the edge, an API that answers only the edge |
| D-058 | Accepted; merged (pull requests #8, #9); the weekly run and WebKit's language check wait for confirmation | CI answers a push in ten parallel parts; WebKit's language check and so the full browser matrix run weekly; the deployment workflow is "CD" (`cd.yml`); the API's general rate limit is configurable |
| D-013 | Open; partly built by D-041 and D-042 | Offline demand and synchronization |
| D-014 | Open | Browser and device support floor |

## Product, content and legal

| ID | Status | Decision |
| --- | --- | --- |
| D-001 | Accepted | Mobile-first is a release gate |
| D-023 | Accepted in part; the selection shows a fourth world since D-076 | Concept A Evolution, three worlds, and character roles |
| D-024 | Accepted in part; its weather rule replaced by D-044 | World evolution, rewards, weather, and cinematics |
| D-043 | Accepted | One interface language, chosen at sign-in or in Settings |
| D-044 | Accepted; privacy and licensing reviews open | The map shows the real time and the real weather |
| D-045 | Accepted; narrowed by D-057 (the logo also leads to the selection) | The world selector is in the Profile tab only |
| D-046 | Accepted | The Opportunities tab: a winter camp in 2027, meetings coming soon, and a teaser |
| D-049 | Accepted | Practice hub with nine mini games; practice gives no XP |
| D-050 | Accepted | The map without its Design Lab controls; the bridge is the one progress panel on the Learn tab |
| D-051 | Accepted; its language part is replaced by D-043 and D-052 | Picture-book Practice games with Podi |
| D-052 | Accepted | Titles and labels follow the interface; only learning material keeps its language |
| D-012 | Accepted in part; its "no microphone capture" is replaced for one use by D-061 | Human-recorded learning audio only |
| D-006 | Open | Sponsor demo scope |
| D-008 | Open | Content and visual approval (palette confirmed) |
| D-009 | Open | Audience, account age, and guardian consent |
| D-010 | Open | XP, streak, test, and review constants |
| D-011 | Open | Camp eligibility and fairness |

## The learning map and visual direction

| ID | Status | Decision |
| --- | --- | --- |
| D-030 | Accepted in part | Living Picture-Book Plus direction and evolving Podi |
| D-038 | Proposed; chapter 1 has three lessons since D-061 | The learning path: eight chapters of five lessons, now the map's default |
| D-047 | Accepted; visual and text reviews open | A character card in the Profile tab; Podi's accessories in a sheet, the settings in Settings |
| D-048 | Accepted in part; its numbers and rules are a first version | A progress panel in the Profile tab: a daily learning-time goal and suggestions that lead to a lesson |
| D-054 | Accepted; how it was carried out waits for confirmation | Podi's greeting is a pop-up on the day's first entry, with "Start the lesson" and a close button |
| D-055 | Accepted; how it was carried out waits for confirmation | The map fills the screen and scrolls in its own frame, the page stays; the bridge is a small meter beside the XP |
| D-056 | Accepted; how it was carried out waits for confirmation | The home page is the learning map (`/` leads to `/map`, since D-059 to `/worlds`); the development lesson's page (`/hu`, `/ro`) is removed |
| D-057 | Accepted; how it was carried out waits for confirmation | The logo is a button that opens the world selection, on every tab |
| D-059 | Accepted; how it was carried out waits for confirmation | The world selection (`/worlds`) and each tab of a world (`/ro-zero/learn`, …) have their own address; `/map` leads to them |
| D-060 | Accepted; how it was carried out waits for confirmation | One layout at every size: the phone's screen, as a 480 px column in the middle of a wider window; no side bar, no tablet or desktop arrangement |
| D-061 | Accepted; how it was carried out waits for confirmation; not merged; its lesson plan is replaced by D-062 and D-064 | Greetings is the first real chapter (three lessons), taught by a reusable course engine with the committed recordings |
| D-062 | Accepted; the owner approved lesson 1 (2026-12-29); lessons 2 and 3 follow by D-064; not merged | Lesson 1 of Greetings redesigned: a recording plays by itself once, ten village situations, twenty answers from ten kinds of exercise, speaking as a step for every learner |
| D-063 | Accepted; the owner approved the look (2026-12-29); not merged | Lesson stones are the same distance apart in every chapter; the road between two checkpoints is as long as the chapter's lessons need |
| D-064 | Accepted; how it was carried out waits for confirmation; not merged | Lessons 2 and 3 of Greetings follow lesson 1's redesign and bring back earlier vocabulary: asked before the cards outside the score, and offered as options only where wrong beyond doubt |
| D-065 | Accepted; on the local branch `dev`, not merged; how it was carried out waits for confirmation | Podi has a tab of its own (`/ro-zero/podi`), a "coming soon" preview of Podi's story with two unavailable buttons; the roleplay scenes open from a card in the Practice tab |
| D-066 | Accepted; on the local branch `dev`, not merged; how it was carried out waits for confirmation | The dock is a bar from edge to edge, flush with the bottom, with icons only (since D-074: a name under each icon) and no socket around them; the header's pieces stand further apart |
| D-067 | Accepted; on the local branch `dev`, not merged; how it was carried out waits for confirmation | The settings are three boxes (the interface's language, the animations, the sounds); sound has one switch, "Sounds", with the volumes under it while it is on |
| D-068 | Accepted; on the local branch `dev`, not merged; how it was carried out waits for confirmation | "Edit Podi" and the sheet of Podi's accessories are removed from the Profile tab; the saved accessory is kept unchanged |
| D-069 | Accepted; on the local branch `dev`, not merged; how it was carried out waits for confirmation | "About me" is removed from the avatar studio: no age group, no job or goal, in the studio or on the Profile card; the saved values are kept unchanged |
| D-070 | Accepted; on the local branch `dev`, not merged; how it was carried out waits for confirmation | The map keeps 30 frames a second: a graphics quality (Automatic, High, Low) in the settings, kept on the device; Automatic measures the frames and makes the map simpler on a slow device; at Low the map's picture stands still |
| D-071 | Accepted; on the local branch `dev`, not merged; how it was carried out waits for confirmation | The application starts on a loading screen with Podi (bobbing, over three dots, "Loading…"), from its start until the first page can be seen; the skeleton is removed |
| D-072 | Accepted; on the local branch `dev`, not merged; how it was carried out waits for confirmation | The Profile tab becomes the Social tab (`/ro-zero/social`; the former address leads to it) with a bar of five sections: Profile (as it was), and "coming soon" previews of Chat with Podi, Leaderboard (example data, week and all time), Teams (five places, cups) and Classroom (a class code); the Classroom is removed by D-075 |
| D-073 | Accepted; on the local branch `dev`, not merged; how it was carried out waits for confirmation | Accessibility options in the settings, kept on the device: larger text (a fifth), high contrast, a sound-free mode that shows what would be heard as a caption, and a one-handed mode (left or right) that brings the header, the sheets' and the lesson's close buttons within reach of the thumb; a check for screen readers with axe and the accessibility tree |
| D-074 | Accepted; on the local branch `feature/ui-ux-consistency`, not merged; how it was carried out waits for confirmation | One look for every screen, taken from the map's game style: one typeface, the brand teal as the one teal, one card, one main and one secondary button, the same hover, pressed, selected, locked and focus states everywhere; a name under every icon of the dock and of the Social tab's section bar (ends the icons-only bars of D-066 and D-072); one measure for space and size; six interface sounds beside the tap; the 404 page gets the app's look and a way back |
| D-075 | Accepted; on the local branch `feature/ui-ux-consistency`, not merged | The Social tab has no Classroom section: four sections (Profile, Chat with Podi, Leaderboard, Teams); the preview, its text, styles and icon are deleted |
| D-076 | Accepted; on the local branch `feature/ui-ux-consistency`, not merged; how it was carried out waits for confirmation | A fourth world, Hungarian from zero ("coming soon", a card of the selection only), and a world selection of four small cards, two by two, that fits one screen without scrolling from 320 × 568 px up |
| D-016 | Accepted | Learning-map interaction model |
| D-015 | Accepted in part | Official palette and visual direction |
| D-026 | Accepted in part | Flat Concept A Evolution preference |
| D-018 | Accepted in part | Podi's direction, original asset sourcing, and rights |
| D-017 | Exploration, not final approval | Checkpoint exploration |
| D-004 | Accepted; its Tailwind part ended with D-037 | Styling and motion |
| D-029 | Experimental; direction later approved in D-030 | Living Picture-Book Plus variant |
| D-031 | Proposed | Opus art-direction study for the Dragon map |
| D-032 | Proposed | Roleplay scenes own their soundscape |
| D-033 | Proposed | Premium illustrated game UI for the Opus variant |

## Finished or superseded (history)

| ID | Status | Decision |
| --- | --- | --- |
| D-001A | Accepted, for Phase 0 only | Phase 0 is documentation only |
| D-002 | Superseded by D-037 | TypeScript modular monolith (Next.js; also ADR-0001) |
| D-003 | Superseded by D-002 | Workspace package layout |
| D-025 | Superseded by D-026 | Soft 3D/clay visual refinement |
| D-034 | Accepted; the prototype was removed (D-037) | Modular architecture for the Opus prototype |
| D-035 | Accepted; the prototype was removed (D-037) | One clean project, with the prototype in `prototype/` |

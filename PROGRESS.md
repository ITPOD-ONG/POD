# POD status

Last updated: 2026-12-22

What is true now, and what comes next. **Overwrite this file; do not append to it, and keep it under 60 lines.** What was changed and how it was verified belongs in the commit message or pull request; why belongs in the decision record. Earlier logs: `docs/history/` (open only when a task needs them).

## Built (on `main`)

- **Application:** Angular frontend, Express API and PostgreSQL (D-037). The former Next.js application and the prototype are removed.
- **Learning map** (`/map`): the ported Living Picture-Book map with lessons, treasures, Podi's growth, the bridge cinematic, the avatar studio, sound, Talk and one roleplay.
- **Learning path** (D-038, Proposed): eight chapters of five lessons, the map's default; `?path=classic` shows the map before it. Lessons 1–4 of each chapter and all teaching pages are labelled placeholders.
- **Accounts** (D-039): registration, sign-in and account deletion.
- **Progress and settings follow the account** (D-040, D-041) on every device: the map, the development lesson and the roleplay. What a device could not send is kept and sent later, and two devices' progress is put together.
- **Offline** (D-042): the production build opens with no network, through a service worker, for the account the device last held.
- **Interface language** (D-043): Hungarian, Romanian or English (the default), chosen at sign-in or in the map's Settings. Lesson content is Hungarian and Romanian only.
- **Real time and weather on the map** (D-044): the map follows the device's clock and shows the real weather, at the device's position when the learner lets the browser share it (rounded to about 10 km), otherwise at the chosen city. The API reads Open-Meteo (`GET /api/v1/weather`). The former simulation is the labelled estimate when the real weather cannot be read.
- **World selector** (D-045): in the Profile tab only.
- **Opportunities** (D-046): the 2027 winter camp, the POD team meetings (coming soon) and a teaser of what comes next.
- **Profile tab** (D-047, D-048): a character card with the learner's details and the buttons "Edit your character" and "Edit Podi" (Podi's accessories open in a sheet); a progress panel with XP, bridge and lessons, the day's learning time against a goal of 10 minutes, and up to two suggestions, each with a button to its lesson. The interface language is in the settings sheet the gear opens; the Profile tab has no settings.
- **Development lesson** (`/hu`, `/ro`): the synthetic greetings lesson.
- **CI:** both projects' checks and the browser tests, on pushes to `main` and on pull requests. Nothing is deployed.

## On the branch `feature/phase-9-practice-minigames` (local, not on `main`)

- **Practice** (D-049, D-051): the map's second tab holds nine mini games, open at once, with automatic difficulty and ten-round sessions. Practice gives no XP or map progress. Its 80 rounds are draft content.
- **Map clean-up** (D-050): no Design Lab controls for learners (the live weather stays on); the bridge card is the Learn tab's one progress panel.
- **Complete localization** (D-052): titles, labels, hints and notes follow the interface in English, Hungarian and Romanian; only learning material keeps its language. `e2e/localization` checks every screen in the three languages. Lesson titles come from the API in Hungarian and Romanian only; their English is a frontend table until the contract carries it.

## Known limits

- One browser test (`map-flow.spec.ts`, "lets Podi grow after a lesson…") timed out once in each of two full runs while D-044 was verified, passed when repeated, and is not explained. It is not caused by D-045: 20 repeats with the map page of main failed 4 times, at the same step. The one failure examined had stayed on the typed question, after Enter was pressed twice.
- The server stores the progress the app reports and does not re-check answers or the learning time (SEC-001): required before a real pilot.
- The first visit, signing in and registering need the network. Signing out offline loses what was not sent. The development lesson is not merged between devices.
- CI does not run the offline test (`npm run e2e:offline` in `Frontend/`), and the host's rules for the service worker are untested.
- At 320 px the dock shortens two labels, and the Learn tab (Romanian) runs past the screen. With D-047 the Profile tab fits at 320 px, and the accessory list that ran past its panel at 1,280 px is gone.
- Not built: password reset, email verification, roles. Not verified: real devices, an installed app, a screen reader, Firefox and Edge.

## Waiting for the owner

- Sponsor-demo scope and script (D-006; was needed by 2026-12-18), hosting and region (D-007).
- The details of how D-040 to D-043 were built (merge rules, what stays on a device and for how long), and the new English interface text.
- Audience, age and guardian consent with legal/DPO (D-009). Until then, only synthetic or team accounts.
- Curriculum, teaching content and named pedagogical/Hungarian reviewers; a native-speaker review of the learning path's text.
- Art, logo and character rights (D-008, D-018); human recordings and their releases (D-012).
- Visual review of the learning path (D-038), the game UI (D-033), the Opus art direction (D-031), and the roleplay's art and sound (D-032).
- Rich or Lite as the map's default detail, after real-device testing.
- For D-047: confirmation of how it was carried out (the calm switch replaced by the sheet's animation choice, the gear named "Settings"), and a native-speaker review of the new text.
- For D-048, a first version: the goal's length (10 minutes), what counts as learning time, the suggestion rules, one daily goal or two (the XP goal is still shown), and the legal/DPO view of saving a day's learning time.
- For D-044, before real learners use it: legal/DPO review of device location, Open-Meteo's licence and attribution, and a native-speaker review of the new text. On this branch learners have no time button (D-050).

## Next

1. Replace the illustrative content with reviewed curriculum, through the content validator.
2. Extend Playwright to the full viewport and browser matrix, and profile mobile performance.
3. Deployment, only after separate authorization.

## Blockers

Engineering is not blocked. Sponsor-facing content is blocked on the approvals above, and audio playback on recordings and releases.

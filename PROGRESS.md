# POD status

Last updated: 2026-12-29

What is true now, and what comes next. **Overwrite this file; do not append to it, and keep it under 60 lines.** What was changed and how it was verified belongs in the commit message or pull request; why belongs in the decision record. Earlier logs: `docs/history/` (open only when a task needs them).

## Built (on `main`)

- **Application:** Angular frontend, Express API and PostgreSQL (D-037). The former Next.js application and the prototype are removed. **Home page** (D-056; merged into `main`): `/` opens the learning map; the development lesson's page (`/hu`, `/ro`) is deleted, and those addresses show the 404 page.
- **Learning map** (`/worlds` and `/ro-zero/<tab>`; the addresses are D-059, merged into `main`): the ported Living Picture-Book map with lessons, treasures, Podi's growth, the bridge cinematic, the avatar studio, sound, Talk and one roleplay. **One layout at every size** (D-060, merged into `main`): the phone's screen, shown as a 480 px column in the middle of a wider window; no side bar, and no tablet or desktop arrangement anywhere in the app.
- **Learning path** (D-038, Proposed): eight chapters of five lessons, the map's default; `?path=classic` shows the map before it. Lessons 1–4 of each chapter and all teaching pages are labelled placeholders.
- **Accounts** (D-039): registration, sign-in and account deletion.
- **Progress and settings follow the account** (D-040, D-041) on every device: the map and the roleplay (and the document of the removed development lesson, which nothing writes any more). What a device could not send is kept and sent later, and two devices' progress is put together.
- **Offline** (D-042): the production build opens with no network, through a service worker, for the account the device last held.
- **Interface language** (D-043): Hungarian, Romanian or English (the default), chosen at sign-in or in the map's Settings. Lesson content is Hungarian and Romanian only.
- **Real time and weather on the map** (D-044): the map follows the device's clock and shows the real weather, at the device's position when the learner lets the browser share it (rounded to about 10 km), otherwise at the chosen city. The API reads Open-Meteo (`GET /api/v1/weather`). The former simulation is the labelled estimate when the real weather cannot be read.
- **World selector** (D-045): its bar is in the Profile tab only. The logo opens the world selection from every tab (D-057; merged into `main`).
- **Opportunities** (D-046): the 2027 winter camp, the POD team meetings (coming soon) and a teaser of what comes next.
- **Profile tab** (D-047, D-048): a character card with the learner's details and the buttons "Edit your character" and "Edit Podi" (Podi's accessories open in a sheet); a progress panel with XP, bridge and lessons, the day's learning time against a goal of 10 minutes, and up to two suggestions, each with a button to its lesson. The interface language is in the settings sheet the gear opens; the Profile tab has no settings.
- **Practice** (D-049, D-051; merged 2026-12-22): the map's second tab holds nine mini games, open at once, with automatic difficulty and ten-round sessions. Practice gives no XP or map progress. Its 80 rounds are draft content.
- **Map clean-up** (D-050): no Design Lab controls for learners (the live weather stays on); no progress panel around the map. **The Learn tab** (D-055) is the map alone, one screen tall: it scrolls inside its own frame and the page stays; the bridge is a small plank meter beside the XP in the header. **Podi's greeting** (D-054) is no longer a card above the map but a pop-up on the day's first entry on a device, with Podi's line, "Start the lesson" (it opens the next lesson's sheet) and a close button; a press outside it or Escape closes it too. The avatar studio opens from the Profile tab only.
- **Complete localization** (D-052): titles, labels, hints and notes follow the interface in English, Hungarian and Romanian; only learning material keeps its language. `e2e/localization` checks every screen in the three languages. Lesson titles come from the API in Hungarian and Romanian only; their English is a frontend table until the contract carries it.
- **Hosting** (D-007, D-053): the owner chose option A of `docs/proposed-arhitecture.md`. The API is one container image that also applies the migrations; `Edge/` is a Cloudflare Worker that serves the build and passes `/api` on; the API answers only the edge. A **private staging preview** runs on it (Cloudflare, Cloud Run and Neon in Frankfurt) behind a preview key, with synthetic data only; there is no production.
- **CI and CD:** the projects' checks and the browser tests on pushes to `main` and on pull requests, in ten parallel parts; WebKit's check of the languages and so the full matrix run weekly (`ci.yml`, D-058). Every push to `main` deploys staging by itself: migrations, synthetic content, API, app and edge, and a live test (CD, `.github/workflows/cd.yml`, D-053).
- **On a branch, in a pull request to `main`, not merged: course lessons** (D-061, `docs/COURSE.md`; branch `feature/phase-10-saluturi-learning-engine`, with `main` merged into it): chapter 1, Greetings, is taught for real in three lessons of two terms (Salut, Pa; Bună, La revedere; Bună dimineața, Noapte bună), with the six committed Romanian recordings. A data-driven engine and one component per mechanism play it and will play later chapters. Lesson 3 carries the chapter's existing reward; lessons 1–2 give none. No backend change; old saves keep everything. **Every lesson has the redesigned form** (D-062, D-064): a card for each word, then twenty assessed answers from ten kinds of exercise in an order drawn for the visit, the score from first attempts, missed words returning in another exercise and picture; a recording plays by itself once only; saying the word is a step for everyone; a counter out of twenty. Thirty code-drawn situations of one village, five for each expression. **Lessons 2 and 3 bring back earlier vocabulary** (D-064): each earlier word is asked once before the cards, outside the score, and is offered as an option only where it is wrong beyond doubt; an expression is built from its words. **On the map** (D-063) the stones are the same distance apart in every chapter and a chapter's road is as long as its lessons need: chapter 1's road is shorter, and the map is 400 × 1768. The learning path's WebKit references were captured on CI's Windows runner (WebKit cannot start on the development machine: Smart App Control). **It merges only with the owner's approval.**

## Known limits

- CI passes again since 2026-12-29 (D-058): `auth.spec.ts`, "keeps a chapter's lessons and the language…", needed more than its 30 s in WebKit and has three times that now; its retries had used up the test API's rate limit, which stopped the tests after it. `localization.spec.ts`, "practice: fire…" in English, timed out once in WebKit on 2026-12-22 and passed when repeated; not explained.
- The server stores the progress the app reports and does not re-check answers or the learning time (SEC-001): required before a real pilot.
- The first visit, signing in and registering need the network. Signing out offline loses what was not sent.
- CI runs none of the offline tests (`e2e:offline`, `e2e:edge`, and `playwright.live.config.ts` for a deployed address). The live staging address passed the offline test in Chromium; WebKit was not tested live.
- Hosting (D-053): the first request after idle takes about 5 s (API and database start from zero); the rate limit counts per API instance; one edge secret at a time; no Content-Security-Policy; no media storage; `main` is unprotected, so a direct push is deployed.
- At 320 px the dock shortens two labels, and the Learn tab (Romanian) runs past the screen. With D-047 the Profile tab fits at 320 px, and the accessory list that ran past its panel at 1,280 px is gone.
- Not built: password reset, email verification, roles. Not verified: real devices, an installed app, a screen reader, Firefox and Edge.

## Waiting for the owner

- Sponsor-demo scope and script (D-006; was needed by 2026-12-18).
- Hosting (D-007, D-053): the DPO's review of Cloudflare, Google and Neon before any real learner's data; the accounts and billing in the organisation's name (the Google project is on the owner's individual account); the domain; R2 enabled on the Cloudflare account for media.
- The details of how D-040 to D-043 were built (merge rules, what stays on a device and for how long), and the new English interface text.
- Audience, age and guardian consent with legal/DPO (D-009). Until then, only synthetic or team accounts.
- Curriculum, teaching content and named pedagogical/Hungarian reviewers; a native-speaker review of the learning path's text.
- Art, logo and character rights (D-008, D-018); human recordings and their releases (D-012). Visual review of the learning path (D-038), the game UI (D-033), the Opus art direction (D-031), and the roleplay's art and sound (D-032). Rich or Lite as the map's default detail, after real-device testing.
- For D-047: confirmation of how it was carried out (the calm switch replaced by the sheet's animation choice, the gear named "Settings"), and a native-speaker review of the new text. For D-054: confirmation that "Start the lesson" opens the lesson's sheet rather than its first question, and that the greeting is once a day per device, not per account. For D-055: confirmation of the plank meter's place and of the frame between the header and the dock.
- For D-057: confirmation of how the logo was made a button (same look, no sign that it can be pressed). For D-059: confirmation of how the addresses were carried out, in particular that Back leaves the tab and closes an open sheet with it. For D-060: the desk's colour beside the column, and whether a phone held sideways should show the column too. For D-056: whether to remove what the deleted page leaves unused (the API's development lesson, the account's `lesson` document and its sync, the rules only that page used); new text for the document's default title and description ("POD development foundation", seen only while the app loads).
- For D-061: XP or a plank for lessons 1–2; a person's listening review of the six recordings; sentences for the two sentence mechanisms. For D-062 and D-064: the educational review of the letters left out and offered, the tiles left over, the earlier words offered as options, the "does it fit?" pairs, the stories and the wording; a native-speaker review of the new text; whether the thirty code-drawn situations are enough or go to an illustrator. The owner approved lesson 1 and the map's stone spacing (D-063) on 2026-12-29.
- For D-048, a first version: the goal's length (10 minutes), what counts as learning time, the suggestion rules, one daily goal or two (the XP goal is still shown), and the legal/DPO view of saving a day's learning time.
- For D-044, before real learners use it: legal/DPO review of device location, Open-Meteo's licence and attribution, and a native-speaker review of the new text. Learners have no time button (D-050).

## Next

1. Replace the illustrative content with reviewed curriculum, through the content validator.
2. Extend Playwright to the full viewport and browser matrix, and profile mobile performance.
3. Hosting: protect `main`; media on R2; then a production environment with an approval gate, only after the legal review.

## Blockers

Engineering is not blocked. Sponsor-facing content is blocked on the approvals above, and audio playback on recordings and releases.

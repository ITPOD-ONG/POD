# POD status

Last updated: 2026-12-22

What is true now, and what comes next. **Overwrite this file; do not append to it, and keep it under 60 lines.** What was changed and how it was verified belongs in the commit message or pull request; why belongs in the decision record. Earlier logs: `docs/history/` (open only when a task needs them).

## Built (on `main`)

- **Application:** Angular frontend, Express API and PostgreSQL (D-037). The former Next.js application and the prototype are removed.
- **Learning map** (`/map`): the ported Living Picture-Book map with lessons, treasures, Podi's growth, the bridge cinematic, the avatar studio, sound, Talk and one roleplay.
- **Learning path** (D-038, Proposed): eight chapters of five lessons, the map's default; `?path=classic` shows the map before it. Lessons 1–4 of each chapter and all teaching pages are labelled placeholders.
- **Accounts** (D-039): registration, sign-in, account deletion, and progress saved per account for the map, the development lesson and the roleplay.
- **Development lesson** (`/hu`, `/ro`): the synthetic greetings lesson.
- **CI:** both projects' checks and the browser tests, on pushes to `main` and on pull requests. Nothing is deployed.

## In progress (not on `main`)

- Branch `auth`: progress and settings that follow the account on every device, and playing through a network outage (D-040, D-041). Their records arrive with that branch.

## Known limits

- The server stores the progress the app reports and does not re-check answers (SEC-001): required before a real pilot.
- The learning path's own record (a chapter started, its lessons 1–4 done) is lost on reload (D-038, open point 6).
- Not built: password reset, email verification, roles.
- Not verified: real devices, a screen reader, Firefox and Edge.

## Waiting for the owner

- Sponsor-demo scope and script (D-006; was needed by 2026-12-18), hosting and region (D-007).
- Audience, age and guardian consent with legal/DPO (D-009). Until then, only synthetic or team accounts.
- Curriculum, teaching content and named pedagogical/Hungarian reviewers; a native-speaker review of the learning path's text.
- Art, logo and character rights (D-008, D-018); human recordings and their releases (D-012).
- Visual review of the learning path (D-038), the game UI (D-033), the Opus art direction (D-031), and the roleplay's art and sound (D-032).
- Rich or Lite as the map's default detail, after real-device testing.

## Next

1. Review and merge the work on `auth`.
2. Replace the illustrative content with reviewed curriculum, through the content validator.
3. Extend Playwright to the full viewport and browser matrix, and profile mobile performance.
4. Deployment, only after separate authorization.

## Blockers

Engineering is not blocked. Sponsor-facing content is blocked on the approvals above, and audio playback on recordings and releases.

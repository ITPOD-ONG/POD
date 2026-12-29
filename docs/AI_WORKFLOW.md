# AI-assisted engineering workflow

## Roles

- Human product/technical owner: approves scope, product/legal decisions, external actions, deployments, and final acceptance.
- Codex: architecture, backend/domain/data, security/privacy engineering, testing strategy, technical review, and repository-wide consistency.
- Claude Code: frontend, responsive UI/UX, design-system implementation, approved-asset integration/optimization, motion, and visual QA. Final Podi/human character identity comes from owner-supplied or commissioned original art unless the owner explicitly approves another documented source.

These are coordination defaults. Both agents follow `AGENTS.md`, preserve user changes, and update shared documentation.

## Task flow

1. Read `AGENTS.md`, `PROGRESS.md` (the short status) and the guide of the folder you work in. Then open only the specification and the decision records (`DECISIONS.md` is their index) that the task touches.
2. Confirm the task is inside approved scope. State assumptions; stop for a decision only when alternatives materially change product, cost, data, or external state.
3. For UI work, follow canonical engineering gates in `AGENTS.md` and design rules in `DESIGN_SYSTEM.md`; design at 360/390 first and verify down to 320, then check the column on a wide window (D-060).
4. Work on a short isolated branch/worktree when parallel work is authorized. Do not edit the same files concurrently without an explicit handoff.
5. Implement the smallest coherent change with tests. Do not hide incomplete integrations behind success messaging.
6. Run relevant lint/type/unit/build/E2E checks. For UI, verify RO/HU, touch, keyboard, reduced motion, overflow, and affected viewport matrix.
7. Review the diff for secrets, personal data, unapproved scope, reference-file changes, and documentation drift.
8. Handoff with changed files, behavior, test evidence, mobile evidence, risks, assumptions, and exact remaining work.

## Parallel-work protocol

- Assign file/module ownership before starting.
- Use separate branches/worktrees; keep commits narrow and conventional.
- Exchange contracts (types, API schemas, state/visual requirements) before implementation.
- Rebase/merge only after checking the other agent's changes; never overwrite uncommitted work.
- The integrating agent runs the combined verification and resolves documentation inconsistencies.
- Initial branch plan after the foundation commit: protect `main`; use `design/design-lab` for the shared selector, `chore/engineering-foundation` for infrastructure/docs, and short `feat/*` branches for application slices. Add sibling worktrees only after a common commit exists, for example `git worktree add ..\POD-worktrees\design-lab design/design-lab`.
- Never stage by blanket `git add .` while another agent has uncommitted files. Stage an explicit reviewed path list and confirm `git diff --cached --name-only` before committing.

## UI handoff contract

Claude/frontend handoff includes:

- screenshots or short recordings at a representative mobile width first, then affected tablet/desktop widths;
- notes for safe areas, 44 px targets, one-handed action placement, orientation, virtual keyboard, and horizontal overflow;
- RO/HU examples, focus/keyboard behavior, accessibility semantics, and reduced-motion behavior;
- asset sources/licenses and optimized formats/sizes;
- Playwright/component tests and any measured performance/bundle impact.

## Backend/contract handoff

Codex/backend handoff includes:

- use-case/API contract with validation, authorization, idempotency, error states, and versioning;
- data/migration and rollback implications;
- explicit source of truth for business rules;
- synthetic fixtures with no personal data;
- unit/integration/security tests and observability/redaction notes.

## AI safety and quality rules

- Treat generated code, translations, educational content, legal statements, metrics, and test results as unverified until reviewed or executed.
- Never claim a test, device check, review, deployment, or approval that did not occur.
- Do not upload confidential references, secrets, or personal data to additional services.
- Do not let AI-generated learning content bypass pedagogical, native-Hungarian, and relevant specialist review.
- Do not present AI-generated character art, brand assets, translations, or design concepts as owned/approved originals. Record source, rights, and approval; placeholders remain labelled.
- Do not use AI to make opaque camp eligibility, disciplinary, child-safety, or high-impact decisions.
- Mock/stub behavior is labelled in code, UI, documentation, and sponsor narration.

## Documentation ownership

- Behavior/acceptance changes update `docs/REQUIREMENTS.md` and relevant scope/design docs.
- Architecture changes update `docs/ARCHITECTURE.md` plus a decision record in `docs/decisions/` and its line in `DECISIONS.md` (or a future ADR). A changed folder structure updates that folder's `CLAUDE.md`.
- Work that changes what is built, blocked or next updates `PROGRESS.md` by overwriting it (under 60 lines); the details and test evidence go in the commit message or pull request. Risks update `docs/RISK_REGISTER.md`.
- `AGENTS.md` is canonical for engineering/mobile/testing and `DESIGN_SYSTEM.md` for design/interaction. Other docs reference them and add only phase/scope-specific criteria.

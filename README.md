# POD

POD (Program pentru Oportunități și Dezvoltare) is a proposed bilingual Romanian–Hungarian learning platform for the Hungarian-speaking community in Romania. It combines interactive lessons, practical language tracks, progress mechanics, and real-world opportunities.

The repository is being restructured (D-037, `docs/adr/0003-angular-express-postgresql.md`): the product is rebuilt as an Angular frontend and an Express API with PostgreSQL, keeping the current behaviour, design and data. The learning map, the Design Lab prototype, is ported to Angular state by state and checked against it. Until the owner confirms parity, the former Next.js application and the prototype stay in the repository, unchanged and runnable, as the reference; the cleanup then removes them.

## Start here

| | What it is | Where | Open it |
| --- | --- | --- | --- |
| **The application** | Angular 22 frontend: the development lesson page (`/hu`, `/ro`) and the learning map (`/map`), ported from the prototype | `Frontend/` (see `Frontend/README.md`) | `npm start` in `Frontend/`, then <http://localhost:4200/map?world=ro0> |
| **The API** | Express 5 and PostgreSQL 18: versioned, synthetic content | `Backend/` (see `Backend/README.md`) | `docker compose up -d`, then `npm start` in `Backend/` |
| The former application (until the cleanup) | The Next.js foundation (React, TypeScript) | `src/`, `public/`, `tests/e2e/` | `pnpm.cmd dev`, then <http://localhost:3000/hu> |
| The prototype (until the cleanup) | The playable design prototype of the learning map, the reference the map is compared with | `prototype/` | `pnpm.cmd run dev:prototype`, then <http://127.0.0.1:8080/> |

To start on a new computer, install Git, Node.js `26.14.0` (`.node-version`) and Docker, and ask the owner for access to the private GitHub repository. Then, in PowerShell:

```powershell
git clone <repository URL> POD     # once; the URL is on the repository's GitHub page
cd POD/Backend
npm ci                              # once
Copy-Item .env.example .env         # once: set POD_DB_PASSWORD and the same password in DATABASE_URL
docker compose up -d                # the local PostgreSQL container
npm run migrate; npm run content:import
npm start                           # the API on http://127.0.0.1:4000
cd ../Frontend                      # in a second terminal
npm ci                              # once
npm start                           # http://localhost:4200
```

Each project's checks are `npm run check` (lint, typecheck, tests, build) plus `npm run format:check`; the frontend's browser tests are `npx playwright test` (see `Frontend/README.md`). CI (`.github/workflows/ci.yml`) runs all of them on every push to `main` and `restructure` and on every pull request; it deploys nothing.

Work on a short branch from an up-to-date `main`, never on `main` itself; stage explicit paths (never `git add .`), use Conventional Commits, and open a pull request into `main`. The rules behind this are in `AGENTS.md` and `docs/AI_WORKFLOW.md`.

Where things are:

```text
Frontend/            the Angular application, its browser tests and (until the cleanup) the parity tools
Backend/             the Express API, its SQL migrations, content import and tests
content/             the synthetic content the API imports (CSV templates, the world structure, the map's lessons)
docs/                project documentation; docs/adr/ holds the architecture decisions
.github/workflows/   CI
src/, public/, tests/e2e/                        the former Next.js application (until the cleanup)
prototype/, tests/prototype/, tools/prototype/   the prototype, its tests and tools (until the cleanup)
```

The older Design Lab variants, the design review screenshots and the one-off Phase 7 scripts are archived outside the repository. `docs/PROJECT_CONSOLIDATION_REPORT.md` maps every old path to its new place. The prototype's own entry point is `docs/prototype/START_HERE.md`.

## Current goal

Deliver an approved, polished sponsor demonstration by **2027-03-31**, representing roughly 15% of the envisioned product. The proposed demo scope is documented in `docs/DEMO_SCOPE.md` and requires sponsor/product approval before implementation.

Mobile is the primary product surface. Every future UI feature must pass mobile usability acceptance before its tablet and desktop variants can be accepted.

> **The former Next.js foundation.** The sections from here to "Application development" describe the Next.js plan and setup (ADR-0001, superseded by D-037). They stay while that application stays in the repository as the reference, and are rewritten at the cleanup.

## Recommended implementation direction

- One Next.js App Router application at the repository root, using React and TypeScript.
- Internal `src/` modules for domain, content, config, localization, UI, features, and storage—no monorepo/workspace packages.
- Tailwind CSS backed by centralized semantic CSS-variable design tokens.
- Synthetic demo content and progress only.
- Deterministic exercise evaluation in pure domain modules.
- Browser persistence behind a replaceable `ProgressStore` interface.
- Vitest, Testing Library, Playwright, and automated accessibility checks.
- GitHub Actions after repository/CI approval.

PostgreSQL, Prisma, real authentication, NestJS, Redis, queues, complex offline synchronization, and production infrastructure are deferred. The architecture preserves a migration path to authenticated server persistence for a real pilot.

## Planned application shape

```text
src/
  app/[locale]/        App Router routes for `hu` and `ro`
  config/              validated demo flags and centralized constants
  content/             synthetic, versioned lesson/map content
  domain/              pure deterministic evaluation and progression rules
  features/            worlds, avatar, map, lesson, conversation, rewards, progress
  i18n/                RO/HU dictionaries and locale helpers
  media/               stable asset/audio manifest contracts
  progression/         regions, XP, bridge and achievement projections
  rewards/             collectibles, cosmetics and idempotent grant catalogue
  scenarios/           versioned scripted conversation definitions and validation
  storage/             ProgressStore port and browser adapter
  ui/                  tokens, primitives, layout, icon and feedback components
public/                 approved icons, fonts and optimized assets
tests/                  Playwright E2E and fixtures
```

There will be no `apps/`, `packages/`, `infra/`, `prisma/`, or `pnpm-workspace.yaml` in the demo foundation.

## Practical implementation order

1. Pin Node/pnpm; create the single private root package; enable strict TypeScript, ESLint, Prettier, Tailwind, and semantic CSS variables.
2. Build the 360/390-first application shell, locale routes, safe-area bottom navigation, desktop sidebar composition, error/loading boundaries, and manifest metadata.
3. Add RO/HU dictionaries, locale-aware formatting, dictionary-parity tests, and versioned synthetic content schemas.
4. Implement pure normalization/evaluation and idempotent event/grant reducers, then the asynchronous `ProgressStore` port and validated/versioned browser adapter.
5. Define all three reusable worlds but ship only the approved `ro_zero` slice; implement region, XP, bridge, reward, achievement, collectible and cinematic-event projections independent of presentation.
6. Implement lesson state and the reusable deterministic conversation boundary; add the persistent learner avatar, contextual Podi outfit selector, and approved layered renderers.
7. Add simulated `WeatherProvider`, human-recorded audio resolution, and rare cinematic controllers as optional presentation adapters with failure/static fallbacks.
8. Add Vitest/Testing Library coverage, then Playwright mobile smoke projects before tablet/desktop projects; establish accessibility, overflow, keyboard, idempotency, and performance baselines.
9. Add `.github/workflows/ci.yml` only after repository approval: frozen install, lint, typecheck, unit tests, production build, and the agreed Playwright smoke tier. Keep deployment, service workers/offline mutation queues, databases, auth, analytics, and live weather out.

## Application development

The application is initialized and the lockfile is authoritative. Use Node.js `26.14.0` and pnpm `12.26.0`; do not rerun package bootstrap commands or change global installations for this project.

```powershell
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
# Open http://localhost:3000/hu or http://localhost:3000/ro
```

Run the complete local validation with `pnpm.cmd check`, followed by `pnpm.cmd test:e2e`. The longer bootstrap block below records the approved foundation shape; existing contributors install from `pnpm-lock.yaml` instead of rerunning it.

PowerShell currently blocks the installed npm/pnpm/Codex `.ps1` shims. Use the `.cmd` launchers below; no execution-policy change is required.

Because this repository already contains documentation, initialize manually at the repository root rather than running `create-next-app` over existing files:

```powershell
node.exe --version
pnpm.cmd --version
git status --short

pnpm.cmd init
pnpm.cmd add next@latest react@latest react-dom@latest
pnpm.cmd add -D typescript @types/node @types/react @types/react-dom eslint eslint-config-next prettier prettier-plugin-tailwindcss tailwindcss @tailwindcss/postcss
pnpm.cmd add -D vitest jsdom @vitejs/plugin-react @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event
pnpm.cmd add -D @playwright/test @axe-core/playwright
pnpm.cmd exec playwright install chromium firefox webkit
```

Then create, in one reviewed implementation change:

- `package.json` scripts: `dev`, `build`, `start`, `lint`, `lint:fix`, `typecheck`, `test`, `test:watch`, `test:e2e`, and `check`.
- `src/app/[locale]/layout.tsx`, `src/app/[locale]/page.tsx`, `src/app/globals.css`, and the internal modules shown above.
- `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `postcss.config.mjs`, `vitest.config.ts`, `vitest.setup.ts`, and `playwright.config.ts`.
- `public/manifest.webmanifest` plus approved standard/maskable icons; no service worker or offline mutation queue yet.
- A versioned `ProgressStore` contract, `BrowserProgressStore`, deterministic evaluation tests, RO/HU dictionary-parity test, and the per-change Playwright smoke projects from `AGENTS.md`.
- A versioned conversation scenario schema/state machine with deterministic choice/typed-answer steps; contextual Podi outfit selector tests; stable human-recorded audio manifest contracts; no external AI or speech APIs in the sponsor-demo adapter.
- `.node-version` (or the team's chosen equivalent) and the `packageManager` field pinned to the versions actually used; commit `pnpm-lock.yaml` and do not create `pnpm-workspace.yaml`.

Use these script definitions:

```json
{
  "name": "pod",
  "private": true,
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "eslint .",
    "lint:fix": "eslint . --fix",
    "typecheck": "tsc --noEmit",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:e2e": "playwright test",
    "check": "pnpm lint && pnpm typecheck && pnpm test && pnpm build"
  }
}
```

Use `src/app/[locale]` with generated parameters for `hu` and `ro`; redirect `/` through the D-020 policy. Tailwind consumes semantic variables from `src/app/globals.css` through `@import "tailwindcss"`; `postcss.config.mjs` enables `@tailwindcss/postcss`. Do not add a component kit, state library, animation library, ORM, auth SDK, service worker, analytics SDK, or deployment adapter until a concrete need is approved.

Before the first implementation commit, run:

```powershell
pnpm.cmd lint
pnpm.cmd typecheck
pnpm.cmd test
pnpm.cmd build
pnpm.cmd exec playwright test
git status --short --ignored
```

CI should use `pnpm install --frozen-lockfile`, then lint, typecheck, unit tests, build, and the agreed Playwright smoke tier. Deployment remains a separate approval.

## Audited developer environment

Snapshot updated 2026-12-07:

| Tool | Version/status | Project conclusion |
| --- | --- | --- |
| Git | 2.56.1.windows.1 | Ready; local foundation commit exists and no remote is configured |
| GitHub CLI | 2.106.1 | Authenticated; existing token scopes are broader than a minimal read-only MCP token |
| Node.js | 26.14.0 LTS | Ready and supported by the selected Next.js baseline |
| npm | 11.21.3 | Available through `npm.cmd`; pnpm remains the project package manager |
| pnpm | 12.26.0 | Ready through `pnpm.cmd`; pin on initialization |
| Docker Desktop/client/Compose | 4.100.1 / 29.9.3 / 5.7.1 | Installed; Linux daemon is stopped and is not required for the deferred demo stack |
| VS Code | 1.149.0 x64 | Ready; repository recommendations cover ESLint, Prettier, Tailwind, and Playwright |
| Codex CLI | 0.174.0 | Ready through `codex.cmd`; Playwright, Context7 and Chrome DevTools entries are enabled; Context7 OAuth completed |
| Claude Code | 2.1.334 | Ready; existing Playwright plus project-local Context7 and Chrome DevTools servers report connected |
| Chrome | 158.0.8127.108 | Meets Chrome DevTools MCP's current-stable requirement |

The root application, lockfile, Node pin and framework/test configuration now exist. No project-local MCP file, remote, deployment, database, authentication or production infrastructure has been added.

## MCP configuration and reproducibility

The requested MCP configuration was completed on 2026-12-07. Use project-local/private scope where the client supports it and prefer OAuth or environment references over stored tokens. Playwright was already configured for Claude Code as `cmd /c npx -y @playwright/mcp@latest` and was not duplicated. The commands below document the resulting setup; do not rerun an `add` command when that named entry already exists.

Claude Code configuration and verification commands:

```powershell
# Existing and healthy: inspect only; do not add again.
claude mcp get playwright

claude mcp add --scope local --transport http context7 https://mcp.context7.com/mcp/oauth
claude mcp login context7
claude mcp add --scope local chrome-devtools -- cmd.exe /d /s /c npx.cmd -y chrome-devtools-mcp@latest --isolated --no-usage-statistics

# GitHub MCP is intentionally deferred. Run only after a repository-scoped,
# read-only fine-grained token exists and separate approval is given.
# The literal ${POD_GITHUB_MCP_TOKEN} reference is stored; the secret is not.
claude mcp add-json github '{"type":"http","url":"https://api.githubcopilot.com/mcp/readonly","headers":{"Authorization":"Bearer ${POD_GITHUB_MCP_TOKEN}"}}' --scope project

claude mcp list
```

Codex CLI `mcp add` writes the user-wide `~/.codex/config.toml`, shared by Codex surfaces. The requested user-wide entries below were authorized and configured on 2026-12-07.

```powershell
codex.cmd mcp add playwright -- cmd.exe /d /s /c npx.cmd -y @playwright/mcp@latest --isolated
codex.cmd mcp add context7 --url https://mcp.context7.com/mcp/oauth
codex.cmd mcp login context7
codex.cmd mcp add chrome-devtools -- cmd.exe /d /s /c npx.cmd -y chrome-devtools-mcp@latest --isolated --no-usage-statistics

# GitHub MCP is intentionally deferred; do not run without separate approval.
codex.cmd mcp add github --url https://api.githubcopilot.com/mcp/readonly --bearer-token-env-var POD_GITHUB_MCP_TOKEN
codex.cmd mcp list --json
```

Playwright MCP is for agent-driven browser inspection and does not replace committed `@playwright/test` suites. Context7 exposes current library documentation. Chrome DevTools MCP is reserved for debugging/performance work and uses an isolated profile. GitHub MCP remains blocked until a remote repository exists and a least-privilege token can be scoped to it; do not reuse the broad GitHub CLI credential automatically.

Official setup references: [Codex MCP](https://developers.openai.com/codex/mcp), [Claude Code MCP](https://code.claude.com/docs/en/mcp), [Playwright MCP](https://playwright.dev/mcp/installation), [Context7 for Codex](https://github.com/upstash/context7/blob/master/docs/clients/codex.mdx), [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp), and [GitHub MCP for Codex](https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-codex.md).

## Initial commit and branch plan

Historical: this was the Phase 0 plan. The Design Lab work it keeps apart (`design/mockups/**`) has since been consolidated: the approved prototype is `prototype/`, and the rest is archived outside the repository (`docs/PROJECT_CONSOLIDATION_REPORT.md`). Its rule still applies: stage explicit paths, never `git add .`.

Keep these review units separate:

1. `chore: establish POD engineering foundation` — root documentation/configuration and `docs/**`; explicitly excludes `design/mockups/**`, all confidential `reference/**`, and unapproved brand binaries.
2. `assets: add approved POD brand exports` — `pod_logo.png` is the official full logo; include brand files only after ownership/license/provenance and final-use approval are recorded.
3. `design: add shared Design Lab selector` — Claude's completed, reviewed `design/mockups/**` work on `design/design-lab`.

Never use `git add .` while the Design Lab is uncommitted. The authorized foundation commit uses an explicit path list and a reviewed index:

```powershell
git add -- .editorconfig .gitignore .vscode AGENTS.md CLAUDE.md README.md DECISIONS.md DESIGN_SYSTEM.md MASTER_PLAN.md PROGRESS.md docs content/templates
git diff --cached --name-only
git diff --cached --check
git status --short
```

The expected staged list must contain no `design/mockups/`, `design/assets/brand/`, or `reference/` path. This local foundation commit is authorized; push and remote creation remain unauthorized. Once the common foundation commit exists, create short branches/worktrees as described in `docs/AI_WORKFLOW.md`.

## Documentation map

- `Frontend/README.md` and `Backend/README.md` — the application and the API: how to run, check and lay them out, and what production hosting must do.
- `.github/workflows/ci.yml` — CI for both projects (no deployment).
- `AGENTS.md` — binding engineering and mobile-first rules.
- `MASTER_PLAN.md` — milestones through the sponsor demo and beyond.
- `PROGRESS.md` — current state and next actions.
- `DECISIONS.md` — accepted and pending decisions.
- `DESIGN_SYSTEM.md` — mobile-first visual and interaction system.
- `docs/REFERENCE_AUDIT.md` — audit of the supplied prototype and technical guide.
- `docs/REQUIREMENTS.md` — consolidated requirements and traceability.
- `docs/ARCHITECTURE.md` — target architecture and module boundaries.
- `docs/DEMO_SCOPE.md` — proposed sponsor-demo scope and acceptance criteria.
- `docs/SECURITY_PRIVACY.md` — security, privacy, GDPR, and minor-safety framework.
- `docs/AI_WORKFLOW.md` — Codex/Claude collaboration model.
- `docs/RISK_REGISTER.md` — risks, mitigations, owners, and triggers.
- `docs/BRIEF_DELTA.md` — the Phase 0.1 reconciliation and review-finding traceability.
- `docs/adr/` — architecture decisions; ADR-0003 is the Angular, Express and PostgreSQL restructure.
- `prototype/README.md` and `docs/prototype/START_HERE.md` — the playable prototype: how to open, test and export it; the other guides in `docs/prototype/` cover its architecture, code map, editing recipes, engines, testing and backend boundary, and `docs/prototype/history/` keeps the Phase 7 records.
- `docs/PROJECT_CONSOLIDATION_REPORT.md` — the Phase 7.1 consolidation: old and new paths, what was archived where, the verification and the promotion plan.
- `docs/CONSOLIDATION_CHECKLIST.md` — the Phase 7.1 working checklist.

## Repository handling

The `/reference` directory contains confidential source material and is ignored by Git. Treat its files as read-only. Do not execute the HTML prototype as trusted production code and do not upload either reference file to external services.

After the pilot backend is approved, document authentication, database migration, production environments, backups, and operational procedures separately from the synthetic demo path.

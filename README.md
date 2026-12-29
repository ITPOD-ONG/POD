# POD

POD (Program pentru Oportunități și Dezvoltare) is a proposed bilingual Romanian–Hungarian learning platform for the Hungarian-speaking community in Romania. It combines interactive lessons, practical language tracks, progress mechanics, and real-world opportunities.

The product is an Angular application (`Frontend/`) and an Express API with PostgreSQL (`Backend/`), D-037 and `docs/adr/0003-angular-express-postgresql.md`. It was rebuilt from the former Next.js foundation and the Design Lab prototype of the learning map, keeping their behaviour, design and data; both were removed once the owner confirmed parity (2026-12-19) and remain in git history.

## Start here

|                     | What it is                                                                           | Where                                  | Open it                                                                |
| ------------------- | ------------------------------------------------------------------------------------ | -------------------------------------- | ---------------------------------------------------------------------- |
| **The application** | Angular 22: the learning map (`/worlds`, which `/` opens, and `/ro-zero/learn`), and the pages for signing in | `Frontend/` (see `Frontend/README.md`) | `npm start` in `Frontend/`, then <http://localhost:4200/ro-zero/learn> |
| **The API**         | Express 5 and PostgreSQL 18: versioned, synthetic content                            | `Backend/` (see `Backend/README.md`)   | `docker compose up -d`, then `npm start` in `Backend/`                 |

To start on a new computer, install Git, Node.js `26.14.0` (`.node-version`) with npm, and Docker Desktop, and ask the owner for access to the private GitHub repository. Then, in PowerShell (use `npm.cmd` and `npx.cmd` where PowerShell blocks the `npm` and `npx` scripts):

```powershell
git clone <repository URL> POD     # once; the URL is on the repository's GitHub page
cd POD/Backend
npm ci                              # once
Copy-Item .env.example .env         # once: set POD_DB_PASSWORD and the same password in DATABASE_URL
docker compose up -d                # the local PostgreSQL container (Docker Desktop must be running)
npm run migrate; npm run content:import   # once, and after a new migration or content change
npm start                           # the API on http://127.0.0.1:4000
cd ../Frontend                      # in a second terminal
npm ci                              # once
npm start                           # http://localhost:4200
```

`Edge/` (D-053, proposed) is a third, small npm project: the Cloudflare Worker that would serve the app and pass `/api` on in a hosted setup. It is not needed to develop the app (see `Edge/README.md`).

Each project's checks are `npm run check` (lint, typecheck, tests, build) and `npm run format:check`; the frontend's browser tests are `npx playwright test` (see `Frontend/README.md`). CI (`.github/workflows/ci.yml`) runs them on every push to `main` and on every pull request that changes more than documents, and every browser test in both engines once a week (D-058); it deploys nothing.

A change reaches the staging preview by itself: once its pull request is merged into `main`, CD (`.github/workflows/cd.yml`) applies the database migrations, deploys the API and publishes the app, then tests the live address (D-053, `Edge/README.md`). Nobody needs a cloud account to ship a change; a new migration, endpoint or page travels with the merge.

Work on a short branch from an up-to-date `main`, never on `main` itself; stage explicit paths (never `git add .`), use Conventional Commits, and open a pull request into `main`. The rules behind this are in `AGENTS.md` and `docs/AI_WORKFLOW.md`.

Where things are:

```text
Frontend/            the Angular application and its browser tests
Backend/             the Express API, its SQL migrations, content import and tests
content/             the synthetic content the API imports (CSV templates, the world structure, the map's lessons)
docs/                project documentation; docs/adr/ holds the architecture decisions
.github/workflows/   CI
```

## Current goal

Deliver an approved, polished sponsor demonstration by **2027-03-31**, representing roughly 15% of the envisioned product. The proposed demo scope is documented in `docs/DEMO_SCOPE.md` and requires sponsor/product approval before implementation.

Mobile is the primary product surface. It is also the only layout: a tablet or desktop window shows the phone's screen as a 480 px column in its middle (D-060).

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

## Documentation map

- `Frontend/README.md` and `Backend/README.md` — the application and the API: how to run, check and lay them out, and what production hosting must do.
- `.github/workflows/ci.yml` — CI for the three projects (no deployment); `.github/workflows/cd.yml` — CD, the deployment of staging.
- `AGENTS.md` — binding engineering and mobile-first rules.
- `MASTER_PLAN.md` — milestones through the sponsor demo and beyond.
- `PROGRESS.md` — current state and next actions, in under 60 lines; `docs/history/` holds the earlier logs.
- `DECISIONS.md` — index of accepted and pending decisions; each record is in `docs/decisions/`.
- `Backend/CLAUDE.md`, `Frontend/src/app/core/CLAUDE.md`, `Frontend/src/app/features/map/CLAUDE.md` — where things are in each folder, for AI agents and newcomers.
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

## Repository handling

The `/reference` directory contains confidential source material and is ignored by Git. Treat its files as read-only. Do not execute the HTML prototype as trusted production code and do not upload either reference file to external services.

After the pilot backend is approved, document authentication, production environments, backups, and operational procedures separately from the synthetic demo path (migrations are in `Backend/README.md`).

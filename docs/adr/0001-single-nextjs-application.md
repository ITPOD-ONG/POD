# ADR-0001: One root Next.js application

- Status: Superseded by ADR-0003 (2026-12-17)
- Date: 2026-12-06
- Deciders: project owner through Phase 0.1 direction

## Context

POD has one primary developer, a March 31, 2027 sponsor-demo deadline, and no approved production backend requirement. The earlier workspace/package proposal added structure and infrastructure before it had independent consumers.

## Decision

Build one Next.js App Router application at the repository root with React, TypeScript, Tailwind CSS, and centralized CSS-variable tokens. Organize code into internal `src/` modules for domain, content, config, localization, storage, UI, and features. Enforce dependency boundaries through TypeScript/ESLint rather than workspace packages.

Use Vitest and Playwright. Keep the PWA shell manifest/icon/standalone-ready without complex offline synchronization.

Do not create a monorepo, `pnpm-workspace.yaml`, separate API/admin application, database schema, Prisma, real authentication, NestJS, Redis, queues, Docker/Terraform, or production infrastructure for the sponsor demo.

## Consequences

- Initialization and deployment are smaller and faster for one developer.
- Domain/storage ports preserve future extraction paths without multiple packages now.
- A future pilot can add authenticated route handlers/services and database adapters through a new ADR.
- The root is already non-empty, so initialization is manual as documented in `README.md`; `create-next-app` must not overwrite foundation files.

## Revisit triggers

Independent clients, separate teams, durable background work, production authentication/data, measured scaling constraints, or a separately deployed administrative/security boundary.

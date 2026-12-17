# ADR-0003: Angular frontend, Express API and PostgreSQL

- Status: Accepted
- Date: 2026-12-17
- Deciders: project owner (restructure brief and Phase 0 answers)
- Supersedes: ADR-0001. Amends ADR-0002 (progress stays in the browser; content moves to PostgreSQL).
- Decision log: D-037

## Context

POD was one root Next.js application (ADR-0001) plus a build-free static prototype of the learning map. The owner
asked for a migration to Angular, Express and PostgreSQL that keeps the current behaviour, design and data, removes
React and Next.js, ports the prototype, and leaves the old application runnable until parity is confirmed. Full
accounts are planned but not part of this migration.

## Decision

Two independent npm projects at the repository root:

```text
Frontend/   Angular 22: standalone components, signals, RxJS for HTTP, plain CSS with design tokens, no SSR
Backend/    Express 5 on Node.js 26 LTS: ES modules, strict TypeScript, zod, pg with parameterized SQL, no ORM
            PostgreSQL 18 (Docker for local development and tests)
```

- **Frontend dependency direction:** features -> shared -> core, enforced with `eslint-plugin-boundaries`. Every
  feature is lazy loaded. Only services call the API.
- **Backend request flow:** route -> middleware (rate limit, validate) -> controller -> service -> repository ->
  PostgreSQL. ESLint import restrictions keep repositories out of routes and controllers, Express out of services,
  `pg` out of everything but `db.ts` and repositories, and `process.env` out of everything but `config.ts`.
- **Responses:** `{ success: true, payload }` or `{ success: false, message, errors? }` from every handler, the rate
  limiter, the 404 handler and the single error middleware.
- **Database:** numbered, forward-only SQL migrations in `Backend/sql/`, applied by `Backend/scripts/migrate.ts` and
  recorded with a checksum in `schema_migrations`; an applied migration that changes stops the run.
- **Persistence:** learning progress stays in browser storage behind a replaceable store with the same keys and
  formats as before. PostgreSQL holds versioned content. There is no authentication until accounts are approved.

## Consequences

- The backend and the database are new runtime pieces to run locally (`npm run db:up`, `npm run dev`).
- The prototype no longer opens from `file://`; it is served like the rest of the Angular application.
- Types that cross the API are defined on both sides; a contract test keeps them aligned.
- A future accounts phase adds JWT authentication, role guards, an auth interceptor and server-side progress behind
  the existing store interface, without rewriting the pages.

## Revisit triggers

Server rendering for public pages, real accounts or personal data (needs D-009), multi-device progress, or a separate
administrative surface.

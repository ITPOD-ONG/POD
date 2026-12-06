# ADR-0002: Browser persistence for the synthetic demo

- Status: Accepted
- Date: 2026-12-06
- Deciders: project owner through Phase 0.1 direction

## Context

The sponsor demo must resume after refresh and reset predictably, but PostgreSQL, Prisma, real authentication, and production infrastructure are explicitly deferred. In-memory server state would be unreliable across instances, while pretending browser state is production-secure would be misleading.

## Decision

Use deterministic synthetic content and persist demo progress in browser storage through an asynchronous `ProgressStore` port. The first adapter is `BrowserProgressStore`; UI/features depend only on the port.

The stored schema is namespaced and versioned, validated on read, migratable/resettable, and contains no personal data, secrets, authentication material, real analytics identifiers, or authoritative ranking/eligibility data. Storage-unavailable and corrupt/quota states have tested fallbacks and a visible reset path.

Exercise correctness and progression are pure deterministic domain functions over versioned content and explicit rules. Random presentation order may be seeded but cannot influence correctness.

## Consequences

- Refresh/resume works without a hidden backend task.
- Users can edit local state, which is acceptable only because data and outcomes are synthetic and make no production/security claim.
- Vitest covers evaluation, normalization, progression, schema validation/migration, corruption, and reset.
- A real pilot implements an authenticated server adapter and makes the server authoritative while retaining domain and UI contracts.

## Revisit triggers

Any real identity, personal/minor data, multi-device synchronization, valuable reward, camp eligibility, leaderboard, educator view, audit requirement, or production analytics.

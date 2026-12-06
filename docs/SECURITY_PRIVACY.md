# Security, privacy, and minor-safety framework

This is an engineering framework, not legal advice. POD's target audience may include minors, so legal counsel and a data protection officer must approve lawful basis, guardian consent, age handling, notices, retention, vendors, rights processes, and DPIA before real learner data is processed.

## Phase 0 and sponsor-demo boundary

The sponsor demo should use resettable synthetic data and collect no personal data. Do not create real learner, child, guardian, teacher, sponsor, audio, testimonial, or camp-participant records. Demo screenshots, logs, analytics, and exports must contain synthetic names and values.

Demo progress may use browser storage only through the versioned `ProgressStore` adapter. Treat that storage as user-editable and untrusted: validate every read, recover from corruption/quota/unavailable storage, provide reset, and store no secret, token, identity, contact detail, real answer history, or authoritative ranking/eligibility state.

## Data principles

- Purpose limitation and minimization: collect only fields needed for an approved learning purpose.
- Privacy by default: private progress, pseudonymous peer/leaderboard display, no public child profiles.
- No advertising trackers or sale/use of learner data for sponsor targeting.
- Separation: demo, staging, and production data/configuration are distinct; fixtures can never point to production identities.
- Transparency: explain data use in age-appropriate RO/HU language and provide guardian information where required.
- User rights: define verified access, correction, export, deletion/restriction, and consent withdrawal workflows before launch.

## High-risk data areas

### Minors and guardians

Do not implement an age gate or consent threshold from assumption. Confirm the applicable Romanian/EU rules and product audience. Model guardian relationships and consent evidence separately from the child profile, including version, purpose, timestamp, actor, withdrawal, and verification state. Avoid dark patterns or conditioning basic education on optional consent.

### Voice

Ask for microphone permission only in context after user action. Show unambiguous recording/stop/upload state, cap duration, provide a written/non-voice fallback, and avoid background capture. Process through an approved provider/server boundary and delete audio immediately by default. Retention for quality/model improvement requires a separate purpose, consent/legal basis, retention limit, vendor terms, and deletion path.

The current product direction is playback of original human-recorded learning audio, not learner recording. Playback assets require performer consent/release, purpose and territory/use rights, retention of source masters, and a documented withdrawal/replacement path. AI speech generation, voice cloning, speech recognition, and microphone capture are excluded unless a later decision replaces this boundary after legal/DPO/accessibility review.

### Rankings and opportunities

Use pseudonyms in peer-facing rankings. Exact eligibility, fairness, tie-breaks, anti-abuse review, appeals, and sponsor access require policy approval. Sponsors receive aggregated output only; suppress small cohorts to reduce re-identification risk.

### Analytics

Prefer first-party, pseudonymous events with a documented schema and retention. Do not include names, email, free text, raw answers, audio, tokens, or stable cross-context identifiers in event payloads. Validate whether consent is required before enabling optional analytics.

## Threat model summary

| Threat | Primary controls |
| --- | --- |
| Learner views another learner's progress | Resource-level authorization, tenant/class relationship checks, negative tests |
| Demo user edits browser progress | Acceptable for synthetic demonstration; deterministic rules, clear reset, no valuable outcome; replace with server authority before pilot |
| Pilot client mints XP/completion | Server evaluation and transactional progression; idempotency; signed/session-bound exercises |
| Account takeover/staff abuse | Secure sessions, rate limits, staff MFA, least privilege, audit logs, anomaly review |
| XSS/content injection | Structured content schemas, contextual escaping, sanitization, CSP without inline handlers |
| CSRF/session theft | Same-site secure HTTP-only cookies, CSRF defenses, TLS/HSTS, rotation/invalidation |
| Enumeration of children/classes | Opaque identifiers, authorization before existence disclosure, throttling |
| Sensitive logs/analytics | Allowlisted fields, redaction, short retention, access controls |
| Voice/vendor leakage | Approved EU processing/contract, bounded upload, deletion, no training reuse by default |
| Demo data mistaken for impact | Synthetic labels, separate environment, reviewed sponsor copy |
| Offline/shared-device exposure | Deferred sync, encrypted/platform storage evaluation, logout/cache clearing design |

## Application security baseline

- Follow OWASP ASVS Level 2 as a target for a public pilot, with documented tailoring.
- Validate all inputs and content schemas at trust boundaries; encode output contextually.
- Authorize every resource/action server-side; UI hiding is not authorization.
- Use modern passwordless/OIDC or a maintained identity provider when identity scope is approved. Require MFA for staff/admin roles.
- Use secure, HTTP-only, same-site cookies; short privileged sessions; logout/session revocation; no tokens in local storage.
- Apply CSRF protection as appropriate, rate limits per identity/IP, idempotency on learning writes, and safe file/media validation.
- Enforce CSP, HSTS, frame restrictions, MIME protections, referrer policy, and a restrictive permissions policy.
- Scan dependencies and secrets in CI; patch with an explicit cadence; generate an inventory/SBOM before public release.
- Encrypt in transit and at rest; keep secrets in managed environment configuration, never Git/client bundles.
- Log privileged changes and integrity-sensitive progression adjustments with actor, reason, target, time, and correlation ID.

## Data lifecycle questions to resolve

For each data category, document purpose, fields, source, lawful basis, visibility, processors/region, retention, deletion behavior, backup expiry, and rights handling. Categories include account/contact, guardian/consent, learning attempts/progress, class relationships, analytics, support messages, voice/transcripts, certificates, opportunity applications, and audit/security logs.

## Vendor and deployment review

Before using hosting, auth, email, analytics, speech, error monitoring, or media vendors, review data location, subprocessors, training/reuse terms, DPA/SCC needs, deletion, breach notification, access controls, and exit/export. Prefer EU processing where feasible and approved. Do not transmit reference materials to vendors as test payloads.

## Verification gates

Before sponsor demo: synthetic-data verification, secret scan, dependency scan, headers/CSP review, basic abuse/error review, and access restriction for previews.

Before pilot/public launch: completed DPIA/legal review where required, data inventory and retention schedule, vendor agreements, authorization test matrix, incident response and contact tree, backup restore test, staff access review/MFA, vulnerability assessment, and child-safety/content escalation process.

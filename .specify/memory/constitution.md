<!--
Sync Impact Report
- Version change: template -> 1.0.0 (initial ratification)
- Modified principles: Replaced template placeholders with Principles I through VII
- Added sections:
  - I. Golden Standard Stack & Type Safety
  - II. Hybrid PostgreSQL 18 Data Layer
  - III. Bi-Mode Hexagonal Architecture
  - IV. Server-Enforced Integrity & Immutability
  - V. Defense-in-Depth Security & Production Lockdowns
  - VI. Design System RAHMA, Print & Living Documentation
  - VII. Phased Rollout & 3-Tier Verification
  - Security & Compliance Standards
  - Development Workflow & Quality Gates
  - Governance
- Removed sections: None
- Follow-up TODOs: None
-->

# DERBY (PT Global Service Indonesia) Constitution

## Core Principles

### I. Golden Standard Stack & Type Safety
All DERBY application code MUST target Next.js 16 (App Router, warning-free `next start`), React 19, Strict TypeScript (`npm run typecheck`), Zod schema validation, Tailwind CSS v4, and Node.js 22 LTS+. Every external boundary—API routes, server actions, webhooks, environment variables, and adapter payloads—MUST be validated with Zod before business logic executes. Warnings during `next build` or `next start` and TypeScript `any` escape hatches MUST NOT be merged.

### II. Hybrid PostgreSQL 18 Data Layer
DERBY MUST use PostgreSQL 18 as its sole primary datastore through a strict hybrid access pattern:
- **Prisma ORM** (`prisma migrate deploy`) MUST manage schema definitions, enums, migrations, and standard typed CRUD operations.
- **`pg.Pool` parameterized SQL** (`$1`, `$2`, ...) MUST be used for native PostgreSQL Full-Text Search (`tsvector` + `GIN` indexes) and atomic `BEGIN`/`COMMIT` bulk transactions.
String-interpolated SQL is strictly prohibited; every raw query MUST use positional parameters.

### III. Bi-Mode Hexagonal Architecture
Core domain logic MUST remain isolated from external infrastructure behind explicit port interfaces and pluggable adapters under `src/adapters/`:
- `StorageAdapter`: `LocalStorageAdapter` (`/app/storage`, `10 MB` cap, MIME whitelist, `%PDF-` magic-byte check) swappable via `.env` (`STORAGE_PROVIDER`) to `SharePointStorageAdapter` (Microsoft Graph API).
- `SignatureService`: `ManualSignatureService` (wet-ink PDF upload + SHA-256 checksum) swappable to `PrivySignatureService`.
- `OutboxWorkerService`: Transactional `outbox_events` processor (`POST /api/v1/admin/outbox/process`, `deploy/outbox-cron.sh` / `.ps1`) for PRESTON and RAHMA webhooks.
- `ComplianceRouterService`: Policy and checklist routing across `GSI_REGULER`, `MBKM`, and `KEMNAKER` internship tracks.
Domain services MUST NOT import filesystem, Graph API, or third-party SDKs directly.

### IV. Server-Enforced Integrity & Immutability
Workflow state machines and auditability MUST be enforced on the server, never solely in client UI:
- `HandoverPacket` transitions (`DRAFT` -> `PENDING_MENTOR_REVIEW` -> `VERIFIED & LOCKED`) MUST be validated server-side.
- Once a record reaches `VERIFIED & LOCKED`, any destructive edit or deletion attempt MUST return `HTTP 422 Unprocessable Entity`; subsequent cohorts MUST fork a versioned successor (`v2.0`) while preserving the locked original.
- All state transitions, verifications, and rejected `422` attempts MUST append an immutable record to `audit_events`.

### V. Defense-in-Depth Security & Production Lockdowns
Security controls MUST be layered and fail-closed:
- Sessions MUST use `HMAC-SHA256` / `jose` `HttpOnly` + `SameSite=Lax` cookies (`Secure` auto-enabled in HTTPS/production) with fail-fast `SESSION_SECRET` validation (minimum 32 characters; 64 recommended).
- Revocation MUST be immediate via server-side `jti` blocklist on logout and `pwdSig` hash fingerprinting on password rotation.
- Centralized `src/lib/guard.ts` MUST enforce `isActive === true` and the 5 RBAC roles (`SUPER_ADMIN`, `HC_ADMIN`, `MENTOR`, `DIV_STAFF`, `INTERN`) with a 15-second in-memory role-sync cache.
- All endpoints MUST enforce global security headers (`poweredByHeader: false`, CSP, `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`), CSRF `Origin` vs. `Host` checks on mutations, sliding-window rate limiting (`HTTP 429` + `Retry-After`), and `crypto.timingSafeEqual` for OTP verification.
- When `NODE_ENV=production`, public signup MUST return `403`, `GET /api/auth/config` MUST hide demo quick-login panels, `prisma/seed.ts` MUST abort unless `ALLOW_DEV_SEED=true`, and user hygiene MUST be maintained via `npm run prod:harden-users`.

### VI. Design System RAHMA, Print & Living Documentation
The user interface MUST adhere to **Design System RAHMA (Revisi)** and anti-slop craft standards:
- **Brand & Palette**: Title-case **`Derby`** wordmark, Signal Amber-Gold (`#D97706`) primary accent, `Figtree` for UI/headings, `IBM Plex Mono` for technical identifiers (ADR codes, ports, versions, SHA-256 checksums), first-class Light Mode and Night-Comfort Dark Mode (no `#000000`/`#FFFFFF` extremes, zero violet/lavender), and a Draggable HEX Picker (`#RRGGBB`) with automatic WCAG AA/AAA luminance contrast ink switching.
- **Ergonomics**: `Ctrl+K` / `⌘K` Command Palette, interactive `/` public preview simulations (`Simulasi 01`–`03`), Role Context Strip, `/app?reset=1` guided tutorial, PostgreSQL-backed avatars, offline indicator, and 1-click `.JSON` workspace backup export.
- **Print & Manual Pipeline**: Dual-mode `@media print` supporting *Mode Polosan* (ink-saving checklists/receipts) and A4 Landscape (`@page { size: A4 landscape; }`, `break-before: page`, `break-inside: avoid`) for Bus-Factor reports, plus automated `docs-manual/generate-pdf.js` (`npm run docs:pdf`) generating `docs-manual/manual.html` and `docs-manual/User-Manual.pdf`.

### VII. Phased Rollout & 3-Tier Verification
Feature delivery MUST be gated by `APP_ROLLOUT_PHASE=1|2|3` feature flags so each phase can be deployed and verified independently. Before any merge or release, `npm run typecheck && npm test` MUST pass across all three Vitest tiers:
1. **Unit Tests**: State-machine lock rules, WCAG contrast math, and native `.xlsx` Dry-Run round-trip validation.
2. **PostgreSQL Integration Tests**: `403` RBAC isolation across all 5 roles, `422` immutability gates, `jti`/`pwdSig` revocation, and idempotent PRESTON webhooks.
3. **Stress Benchmark**: 10,000-query `tsvector` + `GIN` search stress benchmark.

## Security & Compliance Standards

- Compliance routing MUST support `GSI_REGULER`, `MBKM`, and `KEMNAKER` internship tracks without duplicating core handover logic.
- File uploads via `LocalStorageAdapter` MUST NOT exceed `10 MB`, MUST pass MIME whitelist validation, and MUST verify `%PDF-` magic bytes for PDF artifacts.
- Outbox webhooks to PRESTON and RAHMA MUST execute asynchronously via `outbox_events` so transient downstream outages never block local user transactions.

## Development Workflow & Quality Gates

- Every feature MUST originate from a specification (`specs/<feature>/spec.md`), implementation plan (`plan.md`), and dependency-ordered task list (`tasks.md`) aligned with this Constitution.
- Code reviews MUST verify strict TypeScript compliance, Zod boundary validation, absence of raw string-interpolated SQL, and adherence to `src/lib/guard.ts` RBAC checks.
- Documentation manuals (`npm run docs:pdf`) MUST be regenerated whenever role workflows or primary UI screens change.

## Governance

This Constitution supersedes all ad-hoc engineering practices for DERBY. Amendments require a documented rationale, semantic version bump (`MAJOR` for incompatible principle changes, `MINOR` for new principles or material expansions, `PATCH` for clarifications), and verification that `spec.md`, `plan.md`, and `tasks.md` remain aligned. All pull requests and release gates MUST verify compliance with Principles I through VII.

**Version**: 1.0.0 | **Ratified**: 2026-12-10 | **Last Amended**: 2026-12-10

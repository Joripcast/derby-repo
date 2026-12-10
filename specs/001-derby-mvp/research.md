# Phase 0 Research: DERBY MVP (`001-derby-mvp`)

**Date**: 2026-12-10  
**Feature**: [spec.md](file:///e:/Kodingan/derby-repo/specs/001-derby-mvp/spec.md)  
**Constitution**: [constitution.md](file:///e:/Kodingan/derby-repo/.specify/memory/constitution.md)

## 1. Hybrid PostgreSQL 18 Data Layer (`Prisma ORM` + `pg.Pool`)

- **Decision**: Use **Prisma ORM** (`prisma migrate deploy`) for schema management, enums, relations, and typed CRUD, paired with a singleton **`pg.Pool`** (`src/lib/pg.ts`) for parameterized SQL (`$1`, `$2`) powering `tsvector` + `GIN` Full-Text Search and atomic `BEGIN`/`COMMIT` bulk operations.
- **Rationale**: Prisma provides strong TypeScript type safety and deterministic migrations, while `pg.Pool` gives direct access to PostgreSQL 18 `ts_rank_cd`, `websearch_to_tsquery`, weighted `setweight(to_tsvector('indonesian', ...))` + `'english'` dual-stemming/simple config, and `GIN` indexes without Prisma raw-query overhead or string interpolation risks.
- **Alternatives Considered**:
  - *External search engine (Meilisearch / Elasticsearch)*: Rejected; adds operational footprint and sync lag when PostgreSQL 18 `tsvector` + `GIN` handles sub-50ms search natively.
  - *Prisma-only `contains` queries*: Rejected; sequential scans fail the 10,000-query stress benchmark and lack relevance ranking.

## 2. Bi-Mode Hexagonal Adapters (`src/adapters/`)

- **Decision**: Isolate storage, digital signatures, outbound webhook delivery, and compliance routing behind TypeScript interfaces in `src/adapters/interfaces.ts`, selected via `.env` (`STORAGE_PROVIDER`, `SIGNATURE_PROVIDER`).
- **Rationale**: Allows Phase 1–2 deployment on local `/app/storage` and wet-ink PDF uploads (`LocalStorageAdapter` + `ManualSignatureService`) with zero code changes in domain services when Phase 3 enables Microsoft Graph (`SharePointStorageAdapter`) and Privy (`PrivySignatureService`).
- **Alternatives Considered**:
  - *Direct SDK coupling in API routes*: Rejected; violates Constitution Principle III and blocks offline/sandboxed integration testing.

## 3. Session Security & Instant Revocation

- **Decision**: Issue `jose` `HMAC-SHA256` signed `HttpOnly` + `SameSite=Lax` cookies (`Secure` auto-enabled in production/HTTPS) containing `sub`, `jti`, and `pwdSig`. Validate every request through `src/lib/guard.ts` with a 15-second in-memory role/active-status cache, `RevokedToken` (`jti`) table lookup, and `pwdSig` comparison.
- **Rationale**: Combines stateless JWT verification speed with immediate server-side revocation on logout (`jti`), password rotation (`pwdSig`), and user deactivation (`isActive === false` within `<= 15s`).
- **Alternatives Considered**:
  - *Pure stateless JWT without blocklist*: Rejected; cannot revoke compromised or logged-out sessions immediately.

## 4. Design System RAHMA + `/design-taste-frontend` Ergonomics

- **Decision**: Build UI with Tailwind CSS v4 CSS-first `@theme` tokens implementing **Design System RAHMA (Revisi)** with DERBY's Signal Amber-Gold (`#D97706`) accent, `Figtree` + `IBM Plex Mono`, Light (`#F3F4F4`/`#F8FAFC`) and Night-Comfort Dark (`#0F172A`/`#1E293B`) surfaces, and zero violet/lavender.
- **Rationale**: Harmonizes DERBY visually with RAHMA (`#0084D1`) and PRESTON (`#0A7B83`), enforces WCAG AA/AAA contrast on custom HEX tags, and keeps `/` public simulations (`Simulasi 01`–`03`) fast and self-contained without leaking private data.
- **Alternatives Considered**:
  - *Generic SaaS template components*: Rejected; violates `/design-taste-frontend` house rules (one section per screen, equal `.wrap` edges, real product UI `app-frame`, quiet micro-interactions only).

## 5. Phased Rollout & 3-Tier Vitest Verification

- **Decision**: Gate modules with `APP_ROLLOUT_PHASE=1|2|3` and enforce a 3-tier Vitest suite (`unit`, `PostgreSQL integration`, `10k tsvector stress benchmark`) alongside `npm run typecheck`.
- **Rationale**: Enables incremental production rollout per phase while guaranteeing `422` immutability, `403` RBAC isolation, and search latency under load.

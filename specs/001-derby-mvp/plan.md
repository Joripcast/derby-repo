# Implementation Plan: DERBY MVP (`001-derby-mvp`)

**Branch**: `001-derby-mvp` | **Date**: 2026-12-10 | **Spec**: [spec.md](file:///e:/Kodingan/derby-repo/specs/001-derby-mvp/spec.md)  
**Input**: Feature specification from `/specs/001-derby-mvp/spec.md`

---

## Summary

**DERBY** (*Direktori E-Dokumen, Riset, Basis Pengetahuan & Yurisdiksi*) is PT Global Service Indonesia's internal knowledge repository, Day-1 onboarding playbook hub, and mandatory internship exit-handover platform. It completes the **GSI Fleet Triad** alongside **PRESTON** and **RAHMA**.

The system is architected on the **GSI Golden Standard**: Next.js 16 (App Router), React 19, Strict TypeScript, Zod, Tailwind CSS v4, and a hybrid **PostgreSQL 18** data layer (Prisma ORM for schema/CRUD + `pg.Pool` parameterized SQL for `tsvector` + `GIN` full-text search and atomic transactions), wrapped in bi-mode hexagonal adapters (`src/adapters/`), defense-in-depth session/RBAC security (`src/lib/guard.ts`), and **Design System RAHMA (Revisi)** (`#D97706` Signal Amber-Gold, `Figtree` + `IBM Plex Mono`, Light/Night-Comfort Dark Mode, *Mode Polosan* + A4 Landscape print).

---

## Technical Context

- **Language/Version**: TypeScript 5.x (Strict mode, `npm run typecheck`), Node.js 22 LTS+
- **Primary Dependencies**: Next.js 16 (App Router, `poweredByHeader: false`), React 19, Tailwind CSS v4, Zod, Prisma ORM, `pg` (`pg.Pool`), `jose`, ExcelJS / native Node `.xlsx` builder, Playwright/Puppeteer (for `docs-manual/generate-pdf.js`)
- **Storage**: PostgreSQL 18 (primary relational + `tsvector` + `GIN`), `/app/storage` (`LocalStorageAdapter`, `10 MB` cap, MIME + `%PDF-` check) / Microsoft Graph (`SharePointStorageAdapter`)
- **Testing**: 3-Tier Vitest Suite (`unit`, `PostgreSQL integration`, `10,000-query tsvector stress benchmark`) + `npm run typecheck`
- **Target Platform**: Linux / Windows Server (Docker / Node.js 22 LTS+, warning-free `next start`)
- **Project Type**: Full-stack Enterprise Web Application (`page-type="software"`, `site-kind="software"`)
- **Performance Goals**: `Ctrl+K` `tsvector` search `< 150ms` p95 across 10k-query stress benchmark; zero layout shift; responsive across `1440`, `1024`, `820`, `768`, `390`, `320`
- **Constraints**: `VERIFIED & LOCKED` immutability (`HTTP 422`), `NODE_ENV=production` lockdowns, `APP_ROLLOUT_PHASE=1|2|3` feature gating, zero violet/lavender in UI
- **Scale/Scope**: 5 GSI divisions (`OPS`, `COM`, `FIN`, `HCGA`, `ITDT`), 3 cohort tracks (`GSI_REGULER`, `MBKM`, `KEMNAKER`), 5 RBAC roles (`SUPER_ADMIN`, `HC_ADMIN`, `MENTOR`, `DIV_STAFF`, `INTERN`)

---

## Constitution Check

*GATE: Verified against [constitution.md](file:///e:/Kodingan/derby-repo/.specify/memory/constitution.md) v1.0.0.*

| Principle | Gate Requirement | Status |
|---|---|---|
| **I. Golden Standard Stack & Type Safety** | Next.js 16, React 19, Strict TS, Zod at all boundaries, Tailwind v4, Node 22 LTS+ | PASS |
| **II. Hybrid PostgreSQL 18 Data Layer** | Prisma ORM for migrations/CRUD; `pg.Pool` (`$1`, `$2`) for `tsvector` + `GIN` & `BEGIN`/`COMMIT` | PASS |
| **III. Bi-Mode Hexagonal Architecture** | `StorageAdapter`, `SignatureService`, `OutboxWorkerService`, `ComplianceRouterService` in `src/adapters/` | PASS |
| **IV. Server-Enforced Integrity** | `VERIFIED & LOCKED` -> `HTTP 422` on edit/delete, `v2.0` fork, append-only `audit_events` | PASS |
| **V. Defense-in-Depth Security** | `jose` `HttpOnly`+`SameSite=Lax`+`Secure`, `jti`+`pwdSig`, `guard.ts` (15s cache), CSRF, CSP, rate limiter, prod lockdowns | PASS |
| **VI. Design System RAHMA & Print** | `#D97706`, `Figtree`+`IBM Plex Mono`, Light/Dark, WCAG HEX picker, `Ctrl+K`, `/` simulations, Mode Polosan, A4 Landscape, `docs:pdf` | PASS |
| **VII. Phased Rollout & 3-Tier Verification** | `APP_ROLLOUT_PHASE=1|2|3` flags; 3-tier Vitest + `npm run typecheck` | PASS |

---

## Project Structure

### Documentation (this feature)

```text
specs/001-derby-mvp/
├── spec.md                     # PRD & UI/UX Design Specification
├── plan.md                     # This implementation plan
├── research.md                 # Phase 0 architectural decisions
├── data-model.md               # Entities, state machines & tsvector SQL
├── quickstart.md               # End-to-end validation guide
├── checklists/
│   └── requirements.md         # Spec quality checklist
└── contracts/
    ├── adapters.ts             # Bi-mode hexagonal adapter interfaces
    └── api-contracts.md        # HTTP + Zod endpoint contracts
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma               # PostgreSQL 18 relational schema & enums
├── seed.ts                     # Idempotent seed (RAHMA & PRESTON flagships; blocked in prod without ALLOW_DEV_SEED=true)
└── sql/
    └── 001_tsvector_fts.sql    # GIN indexes & tsvector triggers

src/
├── app/
│   ├── page.tsx                # Public interactive preview (/) with Simulasi 01-03
│   ├── layout.tsx              # Figtree + IBM Plex Mono, theme provider, Command Palette
│   ├── app/                    # Authenticated workspace (/app)
│   │   ├── page.tsx            # Role Context Strip, readiness overview, ?reset=1 tour
│   │   ├── playbooks/          # Phase 1: Day-1 Survival Playbooks + Mode Polosan
│   │   ├── vault/              # Phase 1: Corporate Asset & Template Vault (.xlsx Dry-Run)
│   │   ├── projects/           # Phase 2: Relay Baton Project Lineage Registry
│   │   ├── adrs/               # Phase 2: ADRs & Solved-Once Verified Q&A
│   │   ├── handovers/          # Phase 3: VERIFIED & LOCKED Exit-Handover Gate
│   │   └── radar/              # Phase 3: Bus-Factor Radar + A4 Landscape print
│   └── api/
│       ├── auth/               # login, logout, config, signup (prod 403)
│       └── v1/                 # search, playbooks, projects, handovers, adrs, assets, radar, webhooks, admin/outbox, workspace/export
├── adapters/
│   ├── interfaces.ts           # Hexagonal ports
│   ├── storage/                # LocalStorageAdapter, SharePointStorageAdapter
│   ├── signature/              # ManualSignatureService, PrivySignatureService
│   ├── outbox/                 # OutboxWorkerService
│   └── compliance/             # ComplianceRouterService (GSI_REGULER, MBKM, KEMNAKER)
├── lib/
│   ├── prisma.ts               # PrismaClient singleton
│   ├── pg.ts                   # pg.Pool singleton for FTS & atomic transactions
│   ├── guard.ts                # Session, jti/pwdSig, isActive, 15s RBAC cache
│   ├── security.ts             # CSRF Origin/Host, rate limiter, timingSafeEqual OTP
│   ├── feature-flags.ts        # APP_ROLLOUT_PHASE=1|2|3 gating
│   ├── wcag.ts                 # Relative luminance & AA/AAA contrast math
│   └── xlsx.ts                 # Native Node.js .xlsx generator & Dry-Run validator
├── components/
│   ├── landing/                # Simulasi 01-03, app-frame, hero data-enter
│   ├── workspace/              # CommandPalette (Ctrl+K), RoleContextStrip, QuickTour, HexPicker
│   └── print/                  # Mode Polosan & A4 Landscape wrappers
└── scripts/
    └── harden-users.ts         # npm run prod:harden-users (--deactivate / --rotate)

deploy/
├── outbox-cron.sh              # Linux cron trigger for POST /api/v1/admin/outbox/process
└── outbox-cron.ps1             # Windows Task Scheduler trigger

docs-manual/
├── generate-pdf.js             # Playwright/Puppeteer screenshot + HTML -> PDF pipeline
├── manual.html                 # Generated HTML manual
└── User-Manual.pdf             # Generated PDF manual (npm run docs:pdf)

tests/
├── unit/                       # State machine locks, WCAG math, .xlsx Dry-Run
├── integration/                # PostgreSQL RBAC 403, 422 gates, jti/pwdSig, webhooks
└── stress/                     # 10,000-query tsvector search benchmark
```

**Structure Decision**: Single Next.js 16 App Router full-stack project with clean hexagonal adapter isolation (`src/adapters/`) and dual-layer PostgreSQL access (`prisma/` + `src/lib/pg.ts`).

---

## Complexity Tracking

No Constitution violations. All architectural choices (hybrid Prisma + `pg.Pool`, hexagonal adapters, `outbox_events`) are directly mandated by Principles I–VII.

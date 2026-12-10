# Tasks: DERBY MVP (`001-derby-mvp`)

**Input**: Design documents from `/specs/001-derby-mvp/`  
**Prerequisites**: [plan.md](file:///e:/Kodingan/derby-repo/specs/001-derby-mvp/plan.md), [spec.md](file:///e:/Kodingan/derby-repo/specs/001-derby-mvp/spec.md), [research.md](file:///e:/Kodingan/derby-repo/specs/001-derby-mvp/research.md), [data-model.md](file:///e:/Kodingan/derby-repo/specs/001-derby-mvp/data-model.md), [adapters.ts](file:///e:/Kodingan/derby-repo/specs/001-derby-mvp/contracts/adapters.ts), [api-contracts.md](file:///e:/Kodingan/derby-repo/specs/001-derby-mvp/contracts/api-contracts.md)

**Rollout Alignment**: Tasks are mapped to `APP_ROLLOUT_PHASE=1|2|3` and organized by User Story for independent implementation and 3-tier Vitest verification (`unit`, `PostgreSQL integration`, `10k stress benchmark`).

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Initialize Next.js 16 + React 19 + Strict TypeScript + Tailwind CSS v4 + Design System RAHMA tokens.

- [X] T001 Initialize Next.js 16 App Router project with React 19, Strict TypeScript (`tsconfig.json`), and Node.js 22 LTS+ engine constraint in `package.json`
- [X] T002 [P] Configure security headers (`poweredByHeader: false`, CSP, `X-Frame-Options: SAMEORIGIN`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`) in `next.config.ts`
- [X] T003 [P] Configure Tailwind CSS v4 tokens for Design System RAHMA (Signal Amber-Gold `#D97706`, Light `#F3F4F4`/`#F8FAFC`, Night-Comfort Dark `#0F172A`/`#1E293B`, zero violet/lavender) in `src/app/globals.css`
- [X] T004 [P] Configure `Figtree` and `IBM Plex Mono` fonts and theme provider in `src/app/layout.tsx`
- [X] T005 [P] Implement `APP_ROLLOUT_PHASE=1|2|3` feature-flag helper and env validation (`SESSION_SECRET` >= 32 chars fail-fast) in `src/lib/feature-flags.ts`
- [X] T006 [P] Configure Vitest 3-tier test runner (`unit`, `integration`, `stress`) and `npm run typecheck` scripts in `vitest.config.ts` and `package.json`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Hybrid PostgreSQL 18 layer, defense-in-depth auth/RBAC, hexagonal adapters, and flagship seed pipeline.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [X] T007 Apply Prisma schema (`prisma/schema.prisma`) and generate initial migration in `prisma/migrations/`
- [X] T008 Apply PostgreSQL 18 `tsvector` + `GIN` indexes and triggers from `prisma/sql/001_tsvector_fts.sql`
- [X] T009 [P] Implement PrismaClient singleton in `src/lib/prisma.ts` and parameterized `pg.Pool` (`$1`, `$2`) singleton in `src/lib/pg.ts`
- [X] T010 [P] Implement CSRF `Origin` vs. `Host` guard, sliding-window rate limiter (`429` + `Retry-After`), and `crypto.timingSafeEqual` OTP helper in `src/lib/security.ts`
- [X] T011 Implement `jose` `HMAC-SHA256` session cookies (`HttpOnly`, `SameSite=Lax`, `Secure` in prod), `jti` `RevokedToken` check, `pwdSig` check, and `src/lib/guard.ts` (`isActive === true` + 15s RBAC cache)
- [X] T012 [P] Implement auth routes (`GET /api/auth/config`, `POST /api/auth/login`, `POST /api/auth/logout`, `POST /api/auth/signup` prod `403` block) in `src/app/api/auth/`
- [X] T013 [P] Implement `LocalStorageAdapter` (`/app/storage`, `10 MB` cap, MIME whitelist, `%PDF-` magic-byte check) and `SharePointStorageAdapter` stub/client in `src/adapters/storage/`
- [X] T014 [P] Implement `ManualSignatureService` (wet-ink PDF + SHA-256) and `PrivySignatureService` in `src/adapters/signature/`
- [X] T015 [P] Implement `ComplianceRouterService` (`GSI_REGULER`, `MBKM`, `KEMNAKER`) in `src/adapters/compliance/compliance-router.ts`
- [X] T016 Implement `prisma/seed.ts` with `ALLOW_DEV_SEED=true` production guard and inaugural **RAHMA** and **PRESTON** flagship `ProjectLineage`, `HandoverPacket` (`VERIFIED_LOCKED`), and `ArchitectureDecision` seeds
- [X] T017 Implement `npm run prod:harden-users` CLI (`--deactivate` / `--rotate`) in `src/scripts/harden-users.ts`
- [X] T018 [P] Write PostgreSQL integration tests for `403` RBAC isolation, `jti`/`pwdSig` revocation, and `NODE_ENV=production` lockdowns in `tests/integration/auth-rbac.test.ts`

**Checkpoint**: Foundation ready — user story implementation can now begin.

---

## Phase 3: User Story 1 - Role-Specific "Day-1 Survival Playbooks" (Priority: P1, `APP_ROLLOUT_PHASE=1`) 🎯 MVP

**Goal**: Division- and track-segmented Day-1 checklists (`STACK_PORTS`, `HCGA_WORKFLOW`, `SECURITY_ACCESS`) with real-time intern readiness progress and `Mode Polosan` printing.

**Independent Test**: Authenticate as `INTERN` (`ITDT` / `MBKM`), toggle playbook steps, verify Mentor/HC Admin readiness % updates, and print via `Mode Polosan`.

- [X] T019 [P] [US1] Write integration test for `GET /api/v1/playbooks` and `POST /api/v1/playbooks/:id/steps/:stepId/toggle` in `tests/integration/playbooks.test.ts`
- [X] T020 [US1] Implement `PlaybookService` filtering by `Division.code` and `User.cohortTrack` (`data-model.md`) with readiness % calculation in `src/services/playbook-service.ts`
- [X] T021 [US1] Implement `GET /api/v1/playbooks` and `POST /api/v1/playbooks/:id/steps/:stepId/toggle` with Zod validation in `src/app/api/v1/playbooks/`
- [X] T022 [US1] Build Day-1 Survival Playbooks UI (`/app/playbooks`) with division/track filter pills and Mentor/HC readiness progress bars in `src/app/app/playbooks/page.tsx`
- [X] T023 [US1] Implement `Mode Polosan` (`@media print` ink-saving white-paper styles) wrapper in `src/components/print/ModePolosan.tsx`

---

## Phase 4: User Story 3 - Instant Full-Text Search & Command Palette (`Ctrl+K`) (Priority: P1, `APP_ROLLOUT_PHASE=1`)

**Goal**: Sub-150ms `Ctrl+K` / `⌘K` search across playbooks, projects, ADRs, and templates powered by `pg.Pool` parameterized `tsvector` + `GIN` queries.

**Independent Test**: Press `Ctrl+K`, query `port 3456` or `RAHMA`, verify ranked results and keyboard navigation.

- [X] T024 [P] [US3] Implement `SearchService` executing parameterized `$1`/`$2` `tsvector` + `ts_rank_cd` query via `pg.Pool` in `src/services/search-service.ts`
- [X] T025 [US3] Implement `GET /api/v1/search` with Zod query validation (`1`–`120` chars) in `src/app/api/v1/search/route.ts`
- [X] T026 [US3] Build global `CommandPalette` (`Ctrl+K` / `⌘K`, route jump, theme toggle, session actions) in `src/components/workspace/CommandPalette.tsx`
- [X] T027 [US3] Write 10,000-query `tsvector` + `GIN` stress benchmark in `tests/stress/fts-benchmark.test.ts`

---

## Phase 5: User Story 6 - Corporate Asset & Template Vault + WCAG HEX Picker (Priority: P2, `APP_ROLLOUT_PHASE=1/2`)

**Goal**: Reusable slide decks, SQL snippets, native Node.js `.xlsx` templates with Dry-Run validation, Design System RAHMA primitives, and Draggable HEX Picker (`#RRGGBB`).

**Independent Test**: Run `.xlsx` Dry-Run validation, download generated `.xlsx`, and pick any `#RRGGBB` color to verify automatic WCAG AA/AAA ink switching.

- [X] T028 [P] [US6] Implement WCAG relative luminance & AA/AAA ink contrast math in `src/lib/wcag.ts` and unit tests in `tests/unit/wcag.test.ts`
- [X] T029 [P] [US6] Implement native Node.js `.xlsx` generator & Dry-Run validator in `src/lib/xlsx.ts` and round-trip unit tests in `tests/unit/xlsx.test.ts`
- [X] T030 [US6] Implement `GET /api/v1/assets` and `POST /api/v1/assets/xlsx-dry-run` in `src/app/api/v1/assets/`
- [X] T031 [US6] Build Draggable HEX Picker (`#RRGGBB`) component with live WCAG badge preview in `src/components/workspace/HexPicker.tsx`
- [X] T032 [US6] Build Corporate Asset & Template Vault UI (`/app/vault`) in `src/app/app/vault/page.tsx`

---

## Phase 6: User Story 4 - Project Lineage & "Relay Baton" Registry (Priority: P2, `APP_ROLLOUT_PHASE=2`)

**Goal**: Persistent Project Cards (`v1.0` -> `v2.0` -> `Current Maintainer`) showing status, tech stack, allocated ports, Git links, runbooks, and flagship RAHMA/PRESTON entries.

**Independent Test**: View `RAHMA` and `PRESTON` Project Cards, fork a `v2.0` successor, and verify predecessor lineage remains intact.

- [X] T033 [P] [US4] Implement `ProjectLineageService` supporting cohort version forking (`ProjectLineage.parentProjectId` per `data-model.md`) in `src/services/project-service.ts`
- [X] T034 [US4] Implement `GET /api/v1/projects` and `POST /api/v1/projects` (`MENTOR`+ write guard) in `src/app/api/v1/projects/route.ts`
- [X] T035 [US4] Build Relay Baton Registry UI (`/app/projects`) with `IBM Plex Mono` port/version badges and lineage timeline in `src/app/app/projects/page.tsx`

---

## Phase 7: User Story 5 - Architecture Decision Records (ADRs) & Verified Q&A (Priority: P2, `APP_ROLLOUT_PHASE=2`)

**Goal**: Searchable `ADR-NNN` & troubleshooting feed with `MENTOR_VERIFIED` endorsement, upvoting, and pinning.

**Independent Test**: Create an ADR, apply `MENTOR_VERIFIED` as `MENTOR`, upvote/pin, and verify `AuditEvent` logging.

- [X] T036 [P] [US5] Implement `AdrService` (`ADR-NNN` sequencing, `MENTOR_VERIFIED` lock, upvote/pin) in `src/services/adr-service.ts`
- [X] T037 [US5] Implement `GET/POST /api/v1/adrs` and `POST /api/v1/adrs/:id/verify` (`MENTOR`+ guard) in `src/app/api/v1/adrs/`
- [X] T038 [US5] Build ADRs & Verified Q&A UI (`/app/adrs`) in `src/app/app/adrs/page.tsx`

---

## Phase 8: User Story 2 - Mandatory Exit-Handover Gate (`VERIFIED & LOCKED`) (Priority: P1, `APP_ROLLOUT_PHASE=3`)

**Goal**: Enforced `DRAFT` -> `PENDING_MENTOR_REVIEW` -> `VERIFIED & LOCKED` state machine with `HTTP 422` immutability, `v2.0` fork, PRESTON 30-day webhook, and `OutboxWorkerService`.

**Independent Test**: Trigger PRESTON webhook, submit packet, verify/lock as `MENTOR`, assert `PATCH`/`DELETE` returns `422`, and fork `v2.0`.

- [X] T039 [P] [US2] Write unit tests for `HandoverPacket` state transitions & `422` lock rules in `tests/unit/handover-state.test.ts`
- [X] T040 [P] [US2] Write integration tests for `422` immutability, artifact upload (`10 MB` / `%PDF-`), and idempotent PRESTON webhook in `tests/integration/handover-gate.test.ts`
- [X] T041 [US2] Implement `HandoverService` enforcing `HandoverPacket.status` (`data-model.md`), 4 mandatory sections, `HTTP 422` guard, `AuditEvent` logging, and `v2.0` fork in `src/services/handover-service.ts`
- [X] T042 [US2] Implement `OutboxWorkerService` (`OutboxEvent` transactional dispatch to PRESTON/RAHMA) in `src/adapters/outbox/outbox-worker.ts`
- [X] T043 [US2] Implement handover API routes (`POST/PATCH/DELETE /api/v1/handovers`, `submit`, `verify`, `artifacts`) in `src/app/api/v1/handovers/`
- [X] T044 [US2] Implement `POST /api/v1/webhooks/preston/contract-warning` (HMAC-signed, idempotent via `HandoverPacket.externalContractRef`) and `POST /api/v1/admin/outbox/process`
- [X] T045 [US2] Create cron runner scripts in `deploy/outbox-cron.sh` and `deploy/outbox-cron.ps1`
- [X] T046 [US2] Build Exit-Handover Gate UI (`/app/handovers`) with 4-section completeness meter, artifact uploader, and `v2.0` fork action in `src/app/app/handovers/page.tsx`

---

## Phase 9: User Story 7 - Knowledge Health & "Bus-Factor" Governance Radar (Priority: P3, `APP_ROLLOUT_PHASE=3`)

**Goal**: Flag `ACTIVE_PRODUCTION` tools with stale docs (`> 180d`) or sole intern maintainers expiring in `<= 30d`, with A4 Landscape print export.

**Independent Test**: Seed stale (>180d) and expiring (<=30d) projects, open `/app/radar`, and verify A4 Landscape print pagination.

- [X] T047 [P] [US7] Implement `BusFactorRadarService` (`STALE_DOCS` & `BUS_FACTOR_CRITICAL` per `data-model.md`) in `src/services/radar-service.ts`
- [X] T048 [US7] Implement `GET /api/v1/radar/bus-factor` (`MENTOR`+ guard) in `src/app/api/v1/radar/bus-factor/route.ts`
- [X] T049 [US7] Build Bus-Factor Radar UI (`/app/radar`) with `@page { size: A4 landscape; }` (`break-before: page`, `break-inside: avoid`) print layout in `src/app/app/radar/page.tsx`

---

## Phase 10: User Story 8 - Interactive Public Preview (`/`) & Role-Aware Ergonomics (Priority: P3, `APP_ROLLOUT_PHASE=1–3`)

**Goal**: Public `/` page with 3 live simulations (`Simulasi 01`–`03`) following `/design-taste-frontend` house rules, plus `/app` Role Context Strip, `?reset=1` tour, avatars, offline indicator, scroll-to-top, and `.JSON` backup export.

**Independent Test**: Interact with all 3 simulations on `/` unauthenticated across `1440`/`390`/`320`; log in to `/app?reset=1` to complete tour and export `.JSON`.

- [X] T050 [P] [US8] Build `Simulasi 01` (`VERIFIED & LOCKED` vs. `422`), `Simulasi 02` (Day-1 checklist + WCAG HEX), and `Simulasi 03` (5-role RBAC matrix) in `src/components/landing/Simulations.tsx`
- [X] T051 [US8] Build public landing page (`/`) with hero `data-enter`, one section per screen, equal `.wrap` edges, and `app-frame` UI previews in `src/app/page.tsx`
- [X] T052 [P] [US8] Build `RoleContextStrip`, `QuickTour` (`/app?reset=1`), PostgreSQL avatar loader, offline indicator, and scroll-to-top in `src/components/workspace/`
- [X] T053 [US8] Implement `GET /api/v1/workspace/export` (`.JSON` backup) in `src/app/api/v1/workspace/export/route.ts`

---

## Phase 11: Polish, Verification & Automated User Manual

**Purpose**: Living documentation PDF pipeline, final typecheck, 3-tier Vitest verification, and production readiness check.

- [X] T054 Implement automated Playwright/Puppeteer manual generator (`docs-manual/generate-pdf.mjs`) producing `docs-manual/manual.html` -> `docs-manual/User-Manual.pdf` (`npm run docs:pdf`)
- [X] T055 Run `npm run typecheck` and all 3 Vitest tiers (`npm test`) and resolve any failures
- [X] T056 Run `quickstart.md` end-to-end validation across `APP_ROLLOUT_PHASE=1`, `2`, and `3`

---

## Dependencies & Execution Order

- **Phase 1 (Setup)** -> **Phase 2 (Foundational)**: Blocks all user stories.
- **Phase 3 (`US1`)** & **Phase 4 (`US3`)** & **Phase 5 (`US6`)**: Can start immediately after Phase 2 (`APP_ROLLOUT_PHASE=1` MVP).
- **Phase 6 (`US4`)** & **Phase 7 (`US5`)**: Start after Phase 2 (`APP_ROLLOUT_PHASE=2`).
- **Phase 8 (`US2`)** & **Phase 9 (`US7`)**: Start after Phase 2 & Phase 6 (`ProjectLineage` dependency) (`APP_ROLLOUT_PHASE=3`).
- **Phase 10 (`US8`)**: Runs in parallel with Phase 3–9; simulations are self-contained client components.
- **Phase 11 (Polish & `docs:pdf`)**: Runs after all target phases are complete.

### Implementation Strategy (Phased Rollout)
1. **MVP (`APP_ROLLOUT_PHASE=1`)**: Complete Phases 1–4 + `Mode Polosan` -> delivers Day-1 Playbooks, `Ctrl+K` `tsvector` Search, Asset Vault, and Light/Dark Mode.
2. **Phase 2 (`APP_ROLLOUT_PHASE=2`)**: Add Phases 5–7 -> delivers Relay Baton Project Lineage, `MENTOR_VERIFIED` ADRs, and Studio HEX Badges.
3. **Phase 3 (`APP_ROLLOUT_PHASE=3`)**: Add Phases 8–11 -> delivers `VERIFIED & LOCKED` Exit-Handover Gate, PRESTON 30-day webhook/Outbox, Bus-Factor Radar, SharePoint/Privy adapters, and `User-Manual.pdf`.

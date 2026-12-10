# Feature Specification & PRD: DERBY (Direktori E-Dokumen, Riset, Basis Pengetahuan & Yurisdiksi)

**Feature Branch**: `001-derby-mvp`  
**Created**: 2026-12-10  
**Status**: Draft  
**Organization**: PT Global Service Indonesia (GSI — Digital Solution / Human Capital)  
**Product Classification**: `software` (`page-type="software"`, `site-kind="software"`)

---

## 1. Product Vision & Ecosystem Context ("The GSI Fleet Triad")

### 1.1 Mission
**DERBY** (**Direktori E-Dokumen, Riset, Basis Pengetahuan & Yurisdiksi**) is PT Global Service Indonesia's internal enterprise knowledge repository, guided onboarding playbook hub, and mandatory internship handover platform. Its mission is to:
1. **Eliminate institutional memory loss** across recurring 3–6 month internship cohorts (`GSI_REGULER`, `MBKM`, `KEMNAKER`) by enforcing structured, immutable knowledge transfer before contract completion.
2. **Accelerate Day-1 productivity** for incoming interns and permanent staff across all five GSI divisions (`OPS`, `COM`, `FIN`, `HCGA`, `ITDT`) through role-specific operational playbooks, verified troubleshooting records, and reusable corporate templates.
3. **Provide executive visibility** into operational single-point-of-failure ("Bus-Factor") risks so critical internal tools never become unmaintained when cohorts rotate.

### 1.2 The GSI Fleet Triad
DERBY completes PT GSI's three-platform internal software suite:

| Platform | Primary Domain | Accent Identity | Integration Role with DERBY |
|---|---|---|---|
| **PRESTON** | *Pusat Rekrutmen, E-Dokumen, Kanban Tugas & Otomasi Nirkertas* — intern intake, contracts, Kanban tasks, 30-day contract Early Warnings | Petrol Teal (`#0A7B83`) | Triggers automated 30-day pre-exit webhooks to provision draft `HandoverPacket` records in DERBY; receives `VERIFIED & LOCKED` clearance signals via DERBY's `outbox_events`. |
| **RAHMA** | *Real-time Analytical Hub for Management & Accountability* — corporate KPI governance & `< 85%` PICA risk mitigation | Cerulean (`#0084D1`) | Consumes Bus-Factor & handover completion compliance metrics from DERBY's outbox to flag `< 85%` divisional readiness or overdue handover PICA items. |
| **DERBY** | *Direktori E-Dokumen, Riset, Basis Pengetahuan & Yurisdiksi* — knowledge repository, Day-1 playbooks, project lineage, ADRs, asset vault, exit-handover gate | Signal Amber-Gold (`#D97706`) | Serves as the single source of truth for technical runbooks, port allocations, ADRs, and locked handover packets across cohorts. |

### 1.3 Seed Flagship Entries
The database schema and seed pipeline MUST establish **RAHMA** and **PRESTON** as DERBY's inaugural `VERIFIED & LOCKED` handover packets and flagship `ProjectLineage` benchmarks, demonstrating multi-cohort evolution (`v1.0 Prototype` -> `v2.0 Production` -> `Current Maintainer`), port allocations, attached runbooks, and `MENTOR_VERIFIED` ADRs from Day 1.

---

## 2. User Scenarios & Testing *(mandatory)*

### User Story 1 - Role-Specific "Day-1 Survival Playbooks" (Priority: P1)

An incoming intern (or newly transferred permanent staff member) in any GSI division (`OPS`, `COM`, `FIN`, `HCGA`, `ITDT`) logs into DERBY on Day 1, selects or is auto-routed to their division and cohort track (`GSI_REGULER`, `MBKM`, `KEMNAKER`), and follows a structured, step-by-step onboarding checklist (`Digital Solution Stack & Local Ports`, `HCGA Workflows`, `Corporate Security & Access`) with real-time readiness progress tracked for their Mentor and HC Admin.

**Why this priority**: Solves the immediate Day-1 bottleneck where new interns and staff spend days asking Mentors for local port numbers, environment setup steps, VPN/security access, and division SOPs.

**Independent Test**: Can be tested independently by authenticating as an `INTERN` in `ITDT` under `MBKM`, completing playbook steps, verifying the real-time readiness percentage updates for `MENTOR` and `HC_ADMIN` views, and printing the checklist in `Mode Polosan`.

**Acceptance Scenarios**:
1. **Given** an authenticated `INTERN` assigned to `ITDT` (`MBKM` track), **When** they open the Survival Playbooks module, **Then** DERBY displays playbooks filtered to `ITDT` and `MBKM` alongside core `Corporate Security & Access` playbooks, showing `0%` initial readiness.
2. **Given** the intern checks off 3 of 6 required steps in `Digital Solution Stack & Local Ports`, **When** their `MENTOR` or `HC_ADMIN` opens the Cohort Readiness view, **Then** the intern's progress bar accurately reflects `50%` (`3/6`) with timestamped step completion.
3. **Given** any user triggers print (`Ctrl+P` / Print button) on a playbook, **When** `Mode Polosan` (`@media print`) renders, **Then** dark surfaces, navigation sidebars, and decorative chrome are stripped to produce a clean, ink-saving white-paper checklist.

---

### User Story 2 - Mandatory Exit-Handover Gate (`VERIFIED & LOCKED` State Machine) (Priority: P1)

Thirty days before an intern's contract expires, **PRESTON** dispatches an automated webhook to DERBY, provisioning a `DRAFT` `HandoverPacket` linked to the intern's active `ProjectLineage`. The intern completes the required handover package (source bundle/repo reference, deployment & `.env` setup runbook, credentials rotation checklist, architecture walkthrough notes, and wet-ink/signed PDF receipt) and submits it for `PENDING_MENTOR_REVIEW`. Once the Mentor approves, the packet transitions to `VERIFIED & LOCKED`, preventing any destructive edits or deletions (`HTTP 422`) and emitting an outbox clearance event back to PRESTON and RAHMA.

**Why this priority**: Core institutional-memory safeguard. Without an enforced exit gate, outgoing interns leave without documented `.env` setups, rotated credentials, or reproducible runbooks.

**Independent Test**: Can be tested independently by simulating a PRESTON 30-day webhook, filling out a `HandoverPacket`, submitting for review, approving as `MENTOR` to reach `VERIFIED & LOCKED`, attempting a `PATCH`/`DELETE` (asserting `HTTP 422`), and forking a `v2.0` successor packet.

**Acceptance Scenarios**:
1. **Given** PRESTON sends a signed 30-day contract-warning webhook for an active intern, **When** DERBY processes the payload, **Then** a `DRAFT` `HandoverPacket` is provisioned idempotently for the intern and their assigned `ProjectLineage`, and an `AuditEvent` is recorded.
2. **Given** an intern attempts to transition a `DRAFT` packet to `PENDING_MENTOR_REVIEW` with a missing credentials rotation checklist or `.env` runbook, **When** the API validates the transition, **Then** DERBY rejects the request with `HTTP 422 Unprocessable Entity` listing the missing required sections.
3. **Given** a `MENTOR` approves a `PENDING_MENTOR_REVIEW` packet, **When** the state transitions to `VERIFIED & LOCKED`, **Then** a SHA-256 checksum is recorded on the signed PDF artifact, an `OutboxEvent` is queued for PRESTON/RAHMA, and the packet becomes permanently immutable.
4. **Given** a `HandoverPacket` is in `VERIFIED & LOCKED` state, **When** any user (including `SUPER_ADMIN`) attempts to `PATCH`, `PUT`, or `DELETE` its contents, **Then** DERBY returns `HTTP 422 Unprocessable Entity` and directs future cohorts to fork a new versioned successor (`v2.0`).

---

### User Story 3 - Instant Full-Text Search & Global Command Palette (`Ctrl+K` / `⌘K`) (Priority: P1)

Any authenticated staff member or intern presses `Ctrl+K` (or `⌘K`) from anywhere in DERBY to search across playbooks, ADRs, project lineages, port numbers, error messages, and asset templates using PostgreSQL native `tsvector` + `GIN` full-text search, or to execute quick workspace actions (route jump, theme toggle, session actions).

**Why this priority**: Knowledge that cannot be found in under 2 seconds is ignored. Fast keyboard-first retrieval is the primary daily habit driver for permanent staff and interns.

**Independent Test**: Can be tested independently by seeding playbooks, ADRs, and projects, invoking `Ctrl+K` or `GET /api/v1/search?q=3456+postgres`, and verifying ranked results return with highlighted snippets and direct navigation.

**Acceptance Scenarios**:
1. **Given** an authenticated user presses `Ctrl+K` (or `⌘K`), **When** they type a query such as `port 3456` or `PICA`, **Then** DERBY returns ranked results grouped by entity type (`Playbook`, `ProjectLineage`, `ADR`, `AssetTemplate`) using `tsvector` + `GIN` matching.
2. **Given** a search query matches an ADR or Project Card, **When** the user selects the result via keyboard arrows and `Enter`, **Then** DERBY navigates directly to that record and highlights the matched context.

---

### User Story 4 - Project Lineage & "Relay Baton" Registry (Priority: P2)

Engineering leads, mentors, and incoming interns browse persistent **Project Cards** in the Relay Baton Registry to see the complete multi-cohort lineage of internal applications (`v1.0 Prototype — Batch 1` -> `v2.0 Production — Batch 2` -> `Current Maintainer`), operational status (`ACTIVE_PRODUCTION`, `NEEDS_MAINTAINER`, `HANDOVER_PENDING`, `ARCHIVED`), tech stack badges, allocated local/production ports (`:3000`, `:3456`), Git repository links, and attached runbooks—including **RAHMA** and **PRESTON** as flagship seed entries.

**Why this priority**: Prevents duplicate tooling, port collisions, and orphaned repositories across 3–6 month cohort handoffs.

**Independent Test**: Can be tested independently by viewing the flagship `RAHMA` and `PRESTON` Project Cards, creating a new cohort version (`v2.0`) linked to a predecessor, and verifying port uniqueness/conflict warnings.

**Acceptance Scenarios**:
1. **Given** a user opens the Project Lineage Registry, **When** the page loads, **Then** `RAHMA` and `PRESTON` appear as flagship `ACTIVE_PRODUCTION` entries with full cohort lineage chains, allocated ports, tech stack badges, and linked `VERIFIED & LOCKED` handover packets.
2. **Given** a `MENTOR` registers a new cohort iteration on an existing project, **When** they fork a successor version (`v2.0`), **Then** the previous version's snapshot remains intact in the lineage timeline and the new cohort intern is recorded as `Current Maintainer`.

---

### User Story 5 - Architecture Decision Records (ADRs) & "Solved-Once" Verified Q&A (Priority: P2)

Staff and interns document recurring technical decisions (`ADR-001`), PostgreSQL fixes, port allocation policies, and SOP clarifications in a structured Q&A/ADR feed. Mentors and Leads endorse accurate solutions with a `MENTOR_VERIFIED` badge, and team members upvote or pin high-value entries.

**Why this priority**: Eliminates repetitive Slack/WhatsApp troubleshooting by turning solved operational problems into permanent, mentor-verified institutional answers.

**Independent Test**: Can be tested independently by creating an ADR as `DIV_STAFF` or `INTERN`, having a `MENTOR` apply `MENTOR_VERIFIED`, upvoting/pinning the entry, and verifying it surfaces at the top of search results.

**Acceptance Scenarios**:
1. **Given** an `INTERN` or `DIV_STAFF` submits a new troubleshooting entry or ADR, **When** saved, **Then** it receives a sequential code (e.g., `ADR-004`), is indexed immediately into `tsvector`, and is marked unverified until reviewed.
2. **Given** a `MENTOR` or `HC_ADMIN` reviews the entry, **When** they click "Verify Solution", **Then** the `MENTOR_VERIFIED` badge is applied with verifier identity and timestamp, and `AuditEvent` logs the verification.

---

### User Story 6 - Reusable Corporate Asset & Template Vault (Priority: P2)

Division staff and interns download division-approved slide decks, SQL snippets, `.xlsx` reporting templates (generated natively in Node.js with Dry-Run schema validation), and **Design System RAHMA** UI primitives, tagged with customizable division/topic HEX badges.

**Why this priority**: Standardizes deliverables across `OPS`, `COM`, `FIN`, `HCGA`, and `ITDT` and prevents broken spreadsheet imports via Dry-Run validation.

**Independent Test**: Can be tested independently by uploading/registering an `.xlsx` template, running Dry-Run validation, downloading the generated `.xlsx`, and creating a custom HEX tag badge.

**Acceptance Scenarios**:
1. **Given** a `DIV_STAFF` or `HC_ADMIN` opens the Asset Vault, **When** they trigger an `.xlsx` template download, **Then** DERBY generates a valid `.xlsx` workbook natively in Node.js after passing Dry-Run structural validation.
2. **Given** an admin creates or edits a division/topic tag using the Draggable HEX Picker (`#RRGGBB`), **When** any color is selected, **Then** DERBY automatically computes WCAG AA/AAA luminance contrast and switches badge ink between dark slate and crisp white.

---

### User Story 7 - Knowledge Health & "Bus-Factor" Governance Radar (Priority: P3)

Division Leads, `HC_ADMIN`, and `SUPER_ADMIN` open the Bus-Factor Governance Radar to identify single-point-of-failure risks: active production systems with stale documentation (`> 180 days` since last verification) or tools maintained solely by an intern whose contract ends in `<= 30 days` without a `VERIFIED & LOCKED` handover packet. Executives can export the report in A4 Landscape print layout.

**Why this priority**: Gives management proactive visibility before knowledge walks out the door, aligning with RAHMA's `< 85%` PICA risk mitigation governance.

**Independent Test**: Can be tested independently by seeding one project with `lastVerifiedAt` > 180 days ago and one project with a sole intern maintainer expiring in 15 days, then verifying both appear as flagged risks on the Radar and print cleanly in A4 Landscape.

**Acceptance Scenarios**:
1. **Given** an `ACTIVE_PRODUCTION` project has not been verified in `> 180 days`, **When** an `HC_ADMIN` or `SUPER_ADMIN` opens the Bus-Factor Radar, **Then** the project is flagged with a `STALE_DOCS` risk indicator and days-since-verification count.
2. **Given** an `ACTIVE_PRODUCTION` tool has only 1 active maintainer who is an `INTERN` with `contractEndDate <= 30 days` and no `VERIFIED & LOCKED` handover packet, **When** the Radar evaluates risk, **Then** it flags `BUS_FACTOR_CRITICAL` and links directly to the pending `HandoverPacket`.
3. **Given** an executive prints the Governance Radar report, **When** `@media print` applies `@page { size: A4 landscape; }`, **Then** tables and risk cards respect `break-before: page` and `break-inside: avoid` without clipped rows.

---

### User Story 8 - Interactive Public Workspace Preview (`/`) & Role-Aware Ergonomics (Priority: P3)

Unauthenticated visitors or stakeholders visiting `/` see a crisp, interactive workspace preview featuring three live client-side simulations (`Simulasi 01`: Handover `VERIFIED & LOCKED` vs. `HTTP 422` block; `Simulasi 02`: Day-1 Survival Playbook checklist & WCAG HEX badge contrast; `Simulasi 03`: 5-role RBAC permission matrix). Authenticated users inside `/app` experience a Role Context Strip with 1-click shortcuts, an interactive first-time tour (`/app?reset=1`), PostgreSQL-backed avatars, an offline indicator, scroll-to-top, and 1-click `.JSON` workspace backup export.

**Why this priority**: Enables stakeholder demos, self-service onboarding into DERBY itself, and resilient offline/backup ergonomics without cluttering core workflows.

**Independent Test**: Can be tested independently by visiting `/` unauthenticated and interacting with all 3 simulations, then logging into `/app?reset=1` to complete the guided tour and export a `.JSON` backup.

**Acceptance Scenarios**:
1. **Given** an unauthenticated visitor opens `/`, **When** they interact with `Simulasi 01`, `Simulasi 02`, and `Simulasi 03`, **Then** all three simulations run live in-browser without requiring login or leaking private database records.
2. **Given** an authenticated user visits `/app?reset=1`, **When** the workspace loads, **Then** the interactive Quick Tutorial launches, and the Role Context Strip displays shortcuts tailored to their active RBAC role.

---

### Edge Cases

- **Immutability Violation (`422`)**: What happens when a `SUPER_ADMIN` or `MENTOR` attempts to edit or delete a `VERIFIED & LOCKED` `HandoverPacket` or its attached `Artifact`? The system MUST reject the mutation with `HTTP 422 Unprocessable Entity` and return an actionable message instructing them to fork a `v2.0` successor.
- **Duplicate or Out-of-Order PRESTON Webhook**: What happens when PRESTON sends the 30-day contract-expiration webhook twice for the same intern/cohort? The webhook handler MUST be idempotent (keyed by external `contractId` / `cohortId`), returning `200 OK` without creating duplicate `DRAFT` packets.
- **Malicious or Oversized File Upload**: What happens when a user uploads a `.exe` renamed to `.pdf` or a `12 MB` PDF? `LocalStorageAdapter` / `StorageAdapter` MUST reject files exceeding `10 MB` (`HTTP 413` / `422`), enforce the MIME whitelist, and verify `%PDF-` magic bytes on PDFs before writing to `/app/storage`.
- **Session Revocation Mid-Flight**: What happens when an admin deactivates a user (`isActive = false`), changes their role, or the user logs out / rotates their password? `jti` blocklist and `pwdSig` fingerprint checks invalidate the session immediately; the 15-second in-memory role-sync cache in `src/lib/guard.ts` ensures role/active-status changes propagate within `<= 15s`.
- **Production Environment Lockdowns**: What happens when `NODE_ENV=production` is active? Public signup returns `HTTP 403`, `GET /api/auth/config` hides demo quick-login panels, and `prisma/seed.ts` aborts unless `ALLOW_DEV_SEED=true` is explicitly set.
- **CSRF & Rate Limit Breaches**: What happens when a mutation request has a mismatched `Origin` vs. `Host` header or exceeds the sliding-window rate limit? The server rejects with `HTTP 403` (CSRF) or `HTTP 429` with `Retry-After` header (rate limit).
- **Empty / Malformed `.xlsx` Dry-Run**: What happens when a template upload or `.xlsx` generation fails structural validation? Dry-Run mode reports exact row/column validation errors before any file is committed or served.

---

## 3. Requirements *(mandatory)*

### 3.1 Functional Requirements

#### Onboarding & Playbooks
- **FR-001**: System MUST provide role- and division-segmented Day-1 Survival Playbooks across `OPS`, `COM`, `FIN`, `HCGA`, and `ITDT`, supporting tracks `GSI_REGULER`, `MBKM`, and `KEMNAKER`.
- **FR-002**: System MUST track step-by-step completion per user (`PlaybookProgress`) and display real-time readiness percentages to the user, their `MENTOR`, and `HC_ADMIN`.
- **FR-003**: System MUST support `Mode Polosan` (`@media print`) on playbooks and handover receipts, stripping dark backgrounds, sidebars, and decorative chrome for ink-saving printing.

#### Project Lineage & "Relay Baton" Registry
- **FR-004**: System MUST maintain persistent `ProjectLineage` records tracking multi-cohort versions (`v1.0`, `v2.0`, etc.), operational status (`ACTIVE_PRODUCTION`, `NEEDS_MAINTAINER`, `HANDOVER_PENDING`, `ARCHIVED`), tech stack tags, allocated local/production ports, Git repository URLs, and attached runbooks.
- **FR-005**: System MUST seed **RAHMA** and **PRESTON** as inaugural `ACTIVE_PRODUCTION` flagship projects with `VERIFIED & LOCKED` handover packets and verified ADRs.

#### Exit-Handover Gate (`VERIFIED & LOCKED`)
- **FR-006**: System MUST enforce the `HandoverPacket` state machine: `DRAFT` -> `PENDING_MENTOR_REVIEW` -> `VERIFIED & LOCKED`.
- **FR-007**: System MUST require four mandatory sections before allowing transition to `PENDING_MENTOR_REVIEW`: (1) source bundle/repo reference, (2) deployment & `.env` setup runbook, (3) credentials rotation checklist, and (4) architecture walkthrough notes.
- **FR-008**: System MUST reject any destructive edit or deletion on a `VERIFIED & LOCKED` `HandoverPacket` or its `Artifact` records with `HTTP 422 Unprocessable Entity`, requiring future cohorts to fork a versioned successor (`v2.0`).
- **FR-009**: System MUST record an immutable `AuditEvent` for every state transition, verification, and blocked `422` attempt.
- **FR-010**: System MUST accept authenticated 30-day contract-expiration webhooks from PRESTON to idempotently provision a `DRAFT` `HandoverPacket`, and MUST process outbound PRESTON/RAHMA notifications via a transactional `outbox_events` table (`POST /api/v1/admin/outbox/process`).

#### ADRs, Search & Asset Vault
- **FR-011**: System MUST support searchable Architecture Decision Records (`ADR-NNN`) and troubleshooting Q&A entries with `MENTOR_VERIFIED` endorsement, upvoting, and pinning.
- **FR-012**: System MUST provide native PostgreSQL Full-Text Search (`tsvector` + `GIN` index) via a global Command Palette (`Ctrl+K` / `⌘K`) across playbooks, ADRs, projects, templates, and indexed metadata.
- **FR-013**: System MUST provide a Corporate Asset & Template Vault supporting division-approved slide decks, SQL snippets, native Node.js `.xlsx` template generation with Dry-Run validation, and Design System RAHMA UI primitives.
- **FR-014**: System MUST provide a Draggable HEX Picker (`#RRGGBB`) for division/topic tags that automatically computes WCAG AA/AAA luminance contrast and sets foreground ink to dark slate or crisp white.

#### Bus-Factor Radar & Workspace Ergonomics
- **FR-015**: System MUST provide a Bus-Factor Governance Radar flagging `ACTIVE_PRODUCTION` projects with stale documentation (`> 180 days`) or sole intern maintainers whose contract ends in `<= 30 days` without a `VERIFIED & LOCKED` handover packet, with A4 Landscape print support (`@page { size: A4 landscape; }`).
- **FR-016**: System MUST provide an interactive public preview at `/` with three live client-side simulations (`Simulasi 01`–`03`), a Role Context Strip, an interactive Quick Tutorial (`/app?reset=1`), PostgreSQL-backed user avatars, offline status indicator, scroll-to-top, and 1-click `.JSON` workspace backup export.

#### Security, RBAC & Phased Rollout
- **FR-017**: System MUST enforce 5 RBAC roles (`SUPER_ADMIN`, `HC_ADMIN`, `MENTOR`, `DIV_STAFF`, `INTERN`) via centralized `src/lib/guard.ts` checking `isActive === true` with a 15-second in-memory role-sync cache.
- **FR-018**: System MUST support `APP_ROLLOUT_PHASE=1|2|3` feature flags to progressively enable Phase 1 (Playbooks, Asset Vault, `Ctrl+K` FTS, Light/Dark, *Mode Polosan*), Phase 2 (Project Lineage, ADRs/Q&A, HEX Badges), and Phase 3 (`VERIFIED & LOCKED` Gate, PRESTON webhook/outbox, Bus-Factor Radar, SharePoint/Privy adapters).

### 3.2 Key Entities & Data Model (PostgreSQL 18 + Prisma)

| Entity | Purpose | Key Attributes & Relationships |
|---|---|---|
| `User` | Authenticated staff & interns | `id`, `email`, `name`, `role` (`SUPER_ADMIN` \| `HC_ADMIN` \| `MENTOR` \| `DIV_STAFF` \| `INTERN`), `divisionId`, `cohortTrack` (`GSI_REGULER` \| `MBKM` \| `KEMNAKER` \| `null`), `contractEndDate`, `isActive`, `pwdSig`, `avatarBytes`/`avatarMime` |
| `Division` | GSI organizational units | `id`, `code` (`OPS` \| `COM` \| `FIN` \| `HCGA` \| `ITDT`), `name`, `hexColor` |
| `Playbook` | Role/division Day-1 onboarding guide | `id`, `title`, `slug`, `divisionId`, `track`, `category` (`STACK_PORTS` \| `HCGA_WORKFLOW` \| `SECURITY_ACCESS`), `searchVector` (`tsvector`) |
| `PlaybookStep` | Ordered checklist item in a playbook | `id`, `playbookId`, `orderIndex`, `title`, `instructionMd`, `isRequired` |
| `PlaybookProgress` | Per-user step completion tracking | `id`, `userId`, `stepId`, `completedAt` |
| `ProjectLineage` | Persistent Relay Baton project card | `id`, `name`, `slug`, `version` (`v1.0`, `v2.0`), `parentProjectId`, `divisionId`, `status` (`ACTIVE_PRODUCTION` \| `NEEDS_MAINTAINER` \| `HANDOVER_PENDING` \| `ARCHIVED`), `techStack[]`, `allocatedPorts[]`, `repoUrl`, `currentMaintainerId`, `lastVerifiedAt`, `searchVector` |
| `HandoverPacket` | Pre-exit handover state machine | `id`, `projectId`, `authorId`, `mentorId`, `version`, `parentPacketId`, `status` (`DRAFT` \| `PENDING_MENTOR_REVIEW` \| `VERIFIED & LOCKED`), `repoRef`, `envRunbookMd`, `credentialsChecklistJson`, `walkthroughNotesMd`, `lockedAt`, `externalContractRef` |
| `Artifact` | Uploaded PDF/bundle attached to handover | `id`, `handoverPacketId`, `fileName`, `mimeType`, `sizeBytes`, `storageKey`, `sha256Checksum`, `signatureProvider` |
| `ArchitectureDecision` | ADRs & "Solved-Once" Q&A entries | `id`, `code` (`ADR-001`), `title`, `contextMd`, `decisionMd`, `divisionId`, `authorId`, `isMentorVerified`, `verifiedById`, `upvotes`, `isPinned`, `searchVector` |
| `AssetTemplate` | Reusable templates, SQL, `.xlsx`, UI specs | `id`, `title`, `assetType` (`SLIDE` \| `SQL` \| `XLSX` \| `UI_PRIMITIVE`), `divisionId`, `hexTag`, `payloadJson`, `storageKey`, `searchVector` |
| `AuditEvent` | Immutable compliance & state-change log | `id`, `actorId`, `action`, `entityType`, `entityId`, `metadataJson`, `createdAt` |
| `OutboxEvent` | Transactional queue for PRESTON/RAHMA | `id`, `eventType`, `targetSystem` (`PRESTON` \| `RAHMA`), `payloadJson`, `status` (`PENDING` \| `DELIVERED` \| `FAILED`), `attempts`, `processedAt` |
| `RevokedToken` | Server-side `jti` session blocklist | `jti`, `userId`, `expiresAt` |

### 3.3 API Endpoint Contracts

All `/api/v1/*` endpoints validate inputs with `zod`, enforce CSRF (`Origin` vs `Host`) on mutations, and enforce RBAC via `src/lib/guard.ts`.

| Method & Route | Auth / Roles | Purpose & Key Responses |
|---|---|---|
| `GET /api/auth/config` | Public | Returns auth UI config; hides demo quick-login panels when `NODE_ENV=production`. |
| `POST /api/auth/login` | Public (Rate-limited) | Authenticates credentials / `timingSafeEqual` OTP; issues `HttpOnly`, `SameSite=Lax` signed cookie with `jti` and `pwdSig`. `429` + `Retry-After` on abuse. |
| `POST /api/auth/logout` | Authenticated | Inserts `jti` into `RevokedToken` blocklist and clears session cookie. |
| `POST /api/auth/signup` | Dev only | Blocked with `403 Forbidden` when `NODE_ENV=production`. |
| `GET /api/v1/search?q=...` | All Authenticated | Parameterized `pg.Pool` `$1` query against `tsvector` + `GIN` across Playbooks, Projects, ADRs, Assets. Returns `200` ranked results. |
| `GET /api/v1/playbooks` | All Authenticated | Lists Day-1 playbooks filtered by `division`, `track`, and user progress. |
| `POST /api/v1/playbooks/:id/steps/:stepId/toggle` | All Authenticated | Toggles step completion for current user and recalculates readiness %. |
| `GET /api/v1/projects` / `POST /api/v1/projects` | Read: All; Write: `MENTOR`+ | Lists or creates `ProjectLineage` cards; supports `?forkFrom=:id` for `v2.0` lineage. |
| `GET /api/v1/handovers` / `POST /api/v1/handovers` | Read: All; Write: `INTERN`+ | Lists or creates `DRAFT` `HandoverPacket`; supports `?forkFrom=:id` for post-lock successors. |
| `PATCH /api/v1/handovers/:id` | Author (`DRAFT`) / `MENTOR`+ | Updates packet fields. Returns **`422 Unprocessable Entity`** if `status === 'VERIFIED & LOCKED'`. |
| `DELETE /api/v1/handovers/:id` | `HC_ADMIN` / `SUPER_ADMIN` | Deletes `DRAFT` only. Returns **`422 Unprocessable Entity`** if `status === 'VERIFIED & LOCKED'`. |
| `POST /api/v1/handovers/:id/submit` | Author | Validates all 4 mandatory sections; transitions `DRAFT` -> `PENDING_MENTOR_REVIEW` or returns `422`. |
| `POST /api/v1/handovers/:id/verify` | `MENTOR`, `HC_ADMIN`, `SUPER_ADMIN` | Verifies & locks packet (`VERIFIED & LOCKED`), computes SHA-256 on signed artifact, writes `AuditEvent` + `OutboxEvent`. |
| `POST /api/v1/handovers/:id/artifacts` | Author (`DRAFT` only) | Uploads file via `StorageAdapter` (`<= 10 MB`, MIME whitelist, `%PDF-` magic bytes). Returns `422` if packet locked. |
| `GET /api/v1/adrs` / `POST /api/v1/adrs` | All Authenticated | Lists or creates `ArchitectureDecision` entries (`ADR-NNN`). |
| `POST /api/v1/adrs/:id/verify` | `MENTOR`, `HC_ADMIN`, `SUPER_ADMIN` | Applies `MENTOR_VERIFIED` badge and logs `AuditEvent`. |
| `GET /api/v1/assets` / `POST /api/v1/assets/xlsx-dry-run` | Read: All; Write: `DIV_STAFF`+ | Lists templates; validates `.xlsx` structure in Dry-Run mode or streams generated `.xlsx`. |
| `GET /api/v1/radar/bus-factor` | `MENTOR`, `HC_ADMIN`, `SUPER_ADMIN` | Returns `STALE_DOCS` (`> 180d`) and `BUS_FACTOR_CRITICAL` (`<= 30d` sole intern) metrics. |
| `POST /api/v1/webhooks/preston/contract-warning` | Signed Webhook (HMAC) | Idempotently provisions `DRAFT` `HandoverPacket` 30 days prior to intern contract expiry. |
| `POST /api/v1/admin/outbox/process` | `SUPER_ADMIN` / Cron Secret | Processes `PENDING` `OutboxEvent` records to PRESTON and RAHMA. |
| `GET /api/v1/workspace/export` | All Authenticated | Exports user/division workspace snapshot as downloadable `.JSON` backup. |

---

## 4. Technical Architecture & Security Hardening ("GSI Golden Standard")

### 4.1 Runtime & Hybrid Data Layer
- **Runtime**: Next.js 16 (App Router, warning-free `next start`), React 19, Strict TypeScript (`npm run typecheck`), `zod` schema validation, Node.js 22 LTS+.
- **Prisma ORM** (`prisma migrate deploy`): Relational schema, enums, migrations, and typed CRUD for all core entities.
- **`pg.Pool` Parameterized SQL (`$1`, `$2`)**: Used exclusively for native PostgreSQL Full-Text Search (`tsvector` + `GIN` indexes) and atomic `BEGIN`/`COMMIT` bulk operations (never string-interpolated).

### 4.2 Bi-Mode Hexagonal Adapters (`src/adapters/`)
1. **`StorageAdapter`**:
   - `LocalStorageAdapter` (`/app/storage`, `10 MB` cap, strict MIME whitelist, `%PDF-` magic-byte verification).
   - Swappable via `STORAGE_PROVIDER=sharepoint` to `SharePointStorageAdapter` (Microsoft Graph API).
2. **`SignatureService`**:
   - `ManualSignatureService` (wet-ink PDF upload + SHA-256 checksum).
   - Swappable via `.env` to `PrivySignatureService`.
3. **`OutboxWorkerService`**:
   - Transactional `outbox_events` table processed asynchronously via `POST /api/v1/admin/outbox/process` (invoked by `deploy/outbox-cron.sh` or `deploy/outbox-cron.ps1`) for PRESTON and RAHMA webhooks.
4. **`ComplianceRouterService`**:
   - Policy and checklist routing across `GSI_REGULER`, `MBKM`, and `KEMNAKER` tracks.

### 4.3 Defense-in-Depth Security Controls
- **Session & Tokens**: `HMAC-SHA256` / `jose` `HttpOnly` + `SameSite=Lax` cookies (`Secure` auto-enabled in HTTPS/production); fail-fast startup if `SESSION_SECRET` is missing or `< 32` chars (recommended 64 chars).
- **Instant Revocation**: `jti` server blocklist on logout + `pwdSig` hash fingerprint invalidating all prior sessions on password change.
- **Centralized Guard (`src/lib/guard.ts`)**: Verifies `isActive === true` and enforces 5 RBAC roles (`SUPER_ADMIN`, `HC_ADMIN`, `MENTOR`, `DIV_STAFF`, `INTERN`) with a 15-second in-memory role-sync cache.
- **HTTP Hardening**: `poweredByHeader: false`, strict CSP, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, CSRF `Origin` vs. `Host` check on all mutations, sliding-window rate limiter (`429` + `Retry-After`), and `crypto.timingSafeEqual` for OTP verification.
- **Production Lockdowns (`NODE_ENV=production`)**: Public signup returns `403`; `GET /api/auth/config` hides demo quick-login panels; `prisma/seed.ts` aborts without `ALLOW_DEV_SEED=true`; `npm run prod:harden-users` (`--deactivate` / `--rotate`) supports credential hygiene.

---

## 5. UI/UX & Visual Craft Specification (`/design-taste-frontend` + Design System RAHMA)

### 5.1 Design Identity, Palette & Typography
- **Design System RAHMA (Revisi)**:
  - **DERBY Primary Accent**: Signal Amber-Gold (`#D97706`) — harmonizing with RAHMA Cerulean (`#0084D1`) and PRESTON Petrol Teal (`#0A7B83`).
  - **Prohibited Colors**: Zero violet or lavender anywhere in DERBY's UI tokens, accents, gradients, or backgrounds.
  - **Light Mode**: Soft cool alabaster surfaces (`#F3F4F4` / `#F8FAFC`) with high-contrast slate ink (never harsh `#FFFFFF` glare).
  - **Night-Comfort Dark Mode**: Deep slate surfaces (`#0F172A` / `#1E293B`) with soft off-white ink (never `#000000` extremes).
- **Typography**:
  - Wordmark: Title-case humanist-wayfinding **`Derby`**
  - UI & Headings: **`Figtree`**
  - Technical Identifiers (ADR codes, `:3000`/`:3456` ports, `v1.0`/`v2.0` tags, SHA-256 checksums): **`IBM Plex Mono`**
- **Draggable HEX Picker (`#RRGGBB`)**: Division/topic tag studio with real-time WCAG AA/AAA relative-luminance math automatically switching tag ink between dark slate and crisp white.

### 5.2 Layout, Copy & Anti-Slop Ergonomics (`/design-taste-frontend` Standards)
- **Copy Voice**: Plain, direct, operational Indonesian/English copy in DERBY's own voice—noun-led headings, verb+object buttons (e.g., *Lock Handover Packet*, *Verify Solution*, *Run Dry-Run*), 60–80 words per screen outside UI mocks, zero AI-slop filler or generic marketing claims.
- **Public Landing Page (`/`)**:
  - One section per screen (`1440x900` hero alone on the first screen, equal left/right `.wrap` content edges, no captions under visuals/renders, clean rendering across `1440`, `1024`, `820`, `768`, `390`, and `320` viewports).
  - Features real product UI (`app-frame`) and **3 live client-side simulations**:
    1. `Simulasi 01`: Handover `VERIFIED & LOCKED` flow vs. `HTTP 422` destructive-edit block.
    2. `Simulasi 02`: Day-1 Survival Playbook checklist & live WCAG HEX badge contrast calculator.
    3. `Simulasi 03`: Interactive 5-role RBAC permission matrix (`SUPER_ADMIN` through `INTERN`).
- **Tactile Bento Architecture & Motion**:
  - Modular bento cards with crisp `14–16px` radii, generous breathing room, and disciplined grid alignment.
  - Quiet micro-interactions only: hero entrance once on load (`data-enter`), `2px` lift on linked cards, `1.02–1.03` scale on framed visuals, button step on hover + press on click, `2.5–4s` card loops where applicable, full `prefers-reduced-motion` support. Zero scroll-fade, zero parallax on text, zero tilt, zero carousels.
- **In-App Workspace Ergonomics (`/app`)**:
  - Global Command Palette (`Ctrl+K` / `⌘K`), Role Context Strip with 1-click role shortcuts, interactive Quick Tutorial (`/app?reset=1`), PostgreSQL-backed avatars, offline indicator, scroll-to-top, and 1-click `.JSON` workspace backup export.
- **Dual-Mode Print & Automated User Manual**:
  - `Mode Polosan` (`@media print`) for Day-1 checklists and handover receipts; A4 Landscape (`@page { size: A4 landscape; }`, `break-before: page`, `break-inside: avoid`) for Bus-Factor governance reports.
  - Automated manual pipeline: `docs-manual/generate-pdf.js` (Playwright/Puppeteer) capturing fresh role-based screenshots into `docs-manual/manual.html` -> `docs-manual/User-Manual.pdf` (`npm run docs:pdf`).

---

## 6. Phased Rollout & Verification Requirements

### 6.1 Feature Flags (`APP_ROLLOUT_PHASE=1|2|3`)
- **Phase 1**: Day-1 Survival Playbooks, Asset Vault (including `.xlsx` Dry-Run), `tsvector` `Ctrl+K` Search, Light/Dark Mode, *Mode Polosan*.
- **Phase 2**: Project Lineage "Relay Baton" Registry (with RAHMA & PRESTON seed entries), Verified Q&A / ADRs, Studio HEX Badges.
- **Phase 3**: `VERIFIED & LOCKED` Exit-Handover Gate, PRESTON 30-day webhook & Outbox worker, Bus-Factor Governance Radar, SharePoint & Privy adapters.

### 6.2 3-Tier Vitest Verification (`npm run typecheck && npm test`)
1. **Unit Tests**: Handover state machine lock rules, WCAG AA/AAA luminance contrast math, `.xlsx` native generation + Dry-Run round-trip validation.
2. **PostgreSQL Integration Tests**: `403` RBAC isolation across all 5 roles, `422` `VERIFIED & LOCKED` immutability gates, `jti`/`pwdSig` session revocation, PRESTON webhook idempotency.
3. **Search Stress Benchmark**: 10,000-query `tsvector` + `GIN` search stress benchmark verifying latency and stability under concurrent load.

---

## 7. Success Criteria *(mandatory)*

### Measurable Outcomes
- **SC-001**: Incoming interns complete their Day-1 `Corporate Security & Access` and `Digital Solution Stack & Local Ports` checklists within their first 4 hours, reducing Mentor repetitive setup Q&A by at least 60%.
- **SC-002**: 100% of departing interns (`GSI_REGULER`, `MBKM`, `KEMNAKER`) have an auto-provisioned `HandoverPacket` 30 days before contract end and reach `VERIFIED & LOCKED` status before offboarding clearance.
- **SC-003**: 0% unauthorized mutations or deletions succeed against `VERIFIED & LOCKED` handover packets (`100%` blocked with `422` and logged to `AuditEvent`).
- **SC-004**: 95% of global Command Palette (`Ctrl+K` / `⌘K`) queries across playbooks, ADRs, projects, and templates return relevant ranked results in under 150ms.
- **SC-005**: Bus-Factor Radar identifies 100% of `ACTIVE_PRODUCTION` tools with documentation older than 180 days or sole intern maintainers within 30 days of contract end.
- **SC-006**: All public (`/`) and workspace (`/app`) screens pass responsive layout, contrast (WCAG AA+), and accessibility checks across `1440`, `1024`, `820`, `768`, `390`, and `320` viewport widths with zero horizontal overflow.

---

## 8. Assumptions

- PT GSI deploys DERBY on internal infrastructure running Node.js 22 LTS+ and PostgreSQL 18, with `/app/storage` persistent volume mounted for `LocalStorageAdapter` during Phase 1–2 before optional SharePoint Graph API cutover in Phase 3.
- PRESTON and RAHMA are already operational or capable of sending/receiving HMAC-signed JSON webhooks over the internal network.
- All user accounts are provisioned by `HC_ADMIN` or `SUPER_ADMIN` in production (`NODE_ENV=production` disables self-signup).
- Default session idle/absolute lifetimes and rate-limit thresholds follow GSI internal security policy and are configurable via `.env`.

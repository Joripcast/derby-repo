# Data Model: DERBY MVP (`001-derby-mvp`)

**Schema Source**: [prisma/schema.prisma](file:///e:/Kodingan/derby-repo/prisma/schema.prisma)  
**FTS Setup**: [prisma/sql/001_tsvector_fts.sql](file:///e:/Kodingan/derby-repo/prisma/sql/001_tsvector_fts.sql)

## 1. Entity Relationship Overview

```text
Division (OPS, COM, FIN, HCGA, ITDT)
 ├──< User (SUPER_ADMIN, HC_ADMIN, MENTOR, DIV_STAFF, INTERN)
 │     ├──< PlaybookProgress >── PlaybookStep >── Playbook (tsvector + GIN)
 │     ├──< ProjectLineage (tsvector + GIN, self-fork v1.0 -> v2.0)
 │     ├──< HandoverPacket (DRAFT -> PENDING_MENTOR_REVIEW -> VERIFIED_LOCKED)
 │     │     └──< Artifact (<= 10 MB, %PDF- magic bytes, SHA-256)
 │     ├──< ArchitectureDecision (ADR-NNN, tsvector + GIN)
 │     ├──< AuditEvent (append-only)
 │     └──< RevokedToken (jti blocklist)
 └──< AssetTemplate (SLIDE, SQL, XLSX, UI_PRIMITIVE, tsvector + GIN)

OutboxEvent (PRESTON / RAHMA async webhook queue)
```

## 2. State Machines & Validation Rules

### 2.1 `HandoverPacket` State Machine
1. `DRAFT` -> `PENDING_MENTOR_REVIEW`
   - **Preconditions**: `repoRef` non-empty, `envRunbookMd` non-empty, `credentialsChecklistJson` has all required items checked, `walkthroughNotesMd` non-empty. Missing any field returns `HTTP 422 Unprocessable Entity`.
2. `PENDING_MENTOR_REVIEW` -> `VERIFIED_LOCKED`
   - **Preconditions**: Actor has role `MENTOR`, `HC_ADMIN`, or `SUPER_ADMIN`; at least one signed `Artifact` (or verified signature record) with SHA-256 checksum is attached.
   - **Side Effects (Atomic Transaction)**: Sets `lockedAt = now()`, writes `AuditEvent` (`HANDOVER_LOCKED`), and enqueues `OutboxEvent` for `PRESTON` (`HANDOVER_CLEARED`) and `RAHMA` (`KPI_HANDOVER_UPDATED`).
3. **Immutability Rule**: Once `status === 'VERIFIED_LOCKED'`, any `PATCH`, `PUT`, `DELETE`, or artifact upload returns `HTTP 422 Unprocessable Entity` and logs `HANDOVER_MUTATION_BLOCKED` in `AuditEvent`. Future cohorts MUST fork a successor packet (`parentPacketId = lockedPacket.id`, `version = 'v2.0'`).

### 2.2 Bus-Factor Risk Classification
- `STALE_DOCS`: `ProjectLineage.status === 'ACTIVE_PRODUCTION'` AND `lastVerifiedAt < now() - interval '180 days'`.
- `BUS_FACTOR_CRITICAL`: `ProjectLineage.status === 'ACTIVE_PRODUCTION'` AND `currentMaintainer.role === 'INTERN'` AND `currentMaintainer.contractEndDate <= now() + interval '30 days'` AND no `HandoverPacket` with `status === 'VERIFIED_LOCKED'` exists for the current version.

## 3. Seed Flagship Benchmarks (`prisma/seed.ts`)
- **Production Guard**: `prisma/seed.ts` MUST abort immediately if `process.env.NODE_ENV === 'production'` and `process.env.ALLOW_DEV_SEED !== 'true'`.
- **Inaugural Flagships**:
  - **RAHMA** (`slug: "rahma"`, `division: "ITDT"`, `status: "ACTIVE_PRODUCTION"`, `isFlagshipSeed: true`, `VERIFIED_LOCKED` handover packet + verified ADR).
  - **PRESTON** (`slug: "preston"`, `division: "HCGA"`, `status: "ACTIVE_PRODUCTION"`, `isFlagshipSeed: true`, `VERIFIED_LOCKED` handover packet + verified ADR).

# API Endpoint Contracts: DERBY MVP (`001-derby-mvp`)

All `/api/v1/*` routes:
- Validate inputs with `zod` (returning `400 Bad Request` on schema failure).
- Enforce CSRF `Origin` vs. `Host` validation on all `POST`/`PATCH`/`PUT`/`DELETE` requests (`403 Forbidden` on mismatch).
- Authenticate via `src/lib/guard.ts` (`HttpOnly` cookie, `jti` blocklist, `pwdSig` fingerprint, `isActive === true`, 15s RBAC cache).

---

## 1. Authentication & Production Config

### `GET /api/auth/config`
- **Auth**: Public
- **Response `200`**:
  ```json
  {
    "showDemoQuickLogin": false,
    "allowPublicSignup": false,
    "rolloutPhase": 3
  }
  ```
  *Note*: `showDemoQuickLogin` and `allowPublicSignup` MUST be `false` when `NODE_ENV === 'production'`.

### `POST /api/auth/login`
- **Auth**: Public (Sliding-window rate limited -> `429` + `Retry-After`)
- **Body**: `{ email: string, password?: string, otp?: string }`
- **Security**: OTP verified with `crypto.timingSafeEqual`; sets `HttpOnly`, `SameSite=Lax`, `Secure` (in HTTPS/prod) cookie.

### `POST /api/auth/logout`
- **Auth**: Authenticated
- **Behavior**: Inserts `jti` into `RevokedToken` and clears session cookie. Returns `200`.

### `POST /api/auth/signup`
- **Behavior**: Returns `403 Forbidden` unconditionally when `NODE_ENV === 'production'`.

---

## 2. Full-Text Search (`pg.Pool` + `tsvector`)

### `GET /api/v1/search?q=<query>&limit=20`
- **Auth**: All authenticated roles
- **Query Params**: `q` (1–120 chars), `limit` (default `20`, max `50`)
- **Response `200`**:
  ```json
  {
    "query": "port 3456",
    "results": [
      {
        "entityType": "PROJECT",
        "id": "clx...",
        "codeOrSlug": "rahma",
        "title": "RAHMA v2.0",
        "rank": 0.6079
      }
    ]
  }
  ```

---

## 3. Day-1 Survival Playbooks (Phase 1)

### `GET /api/v1/playbooks?division=ITDT&track=MBKM`
- **Auth**: All authenticated roles
- **Response `200`**: Playbooks with steps and caller's completion percentage (`0`–`100`).

### `POST /api/v1/playbooks/:id/steps/:stepId/toggle`
- **Auth**: All authenticated roles
- **Response `200`**: `{ stepId, completed: boolean, readinessPercent: number }`

---

## 4. Project Lineage "Relay Baton" Registry (Phase 2)

### `GET /api/v1/projects`
- **Auth**: All authenticated roles
- **Response `200`**: List of `ProjectLineage` cards including flagship `RAHMA` and `PRESTON`.

### `POST /api/v1/projects`
- **Auth**: `MENTOR`, `HC_ADMIN`, `SUPER_ADMIN` (`403` for `INTERN`, `DIV_STAFF`)
- **Body**: `{ name, slug, version, parentProjectId?, divisionId, status, techStack, allocatedPorts, repoUrl?, runbookMd? }`
- **Response `201`**: Created `ProjectLineage`.

---

## 5. Exit-Handover Gate (`VERIFIED & LOCKED`) (Phase 3)

### `POST /api/v1/handovers`
- **Auth**: `INTERN`, `DIV_STAFF`, `MENTOR`, `HC_ADMIN`, `SUPER_ADMIN`
- **Body**: `{ projectId, parentPacketId?, version? }`
- **Response `201`**: Provisioned `DRAFT` `HandoverPacket`.

### `PATCH /api/v1/handovers/:id` / `DELETE /api/v1/handovers/:id`
- **Auth**: Author (`DRAFT` only) or `MENTOR`/`HC_ADMIN`/`SUPER_ADMIN` (`DRAFT` only)
- **Gate**: If `status === 'VERIFIED_LOCKED'`, MUST return **`422 Unprocessable Entity`**:
  ```json
  {
    "error": "HANDOVER_LOCKED",
    "message": "VERIFIED & LOCKED handover packets are immutable. Fork a v2.0 successor instead."
  }
  ```

### `POST /api/v1/handovers/:id/submit`
- **Auth**: Author
- **Validation**: Requires non-empty `repoRef`, `envRunbookMd`, `credentialsChecklistJson`, `walkthroughNotesMd`. Returns `422` if incomplete; otherwise transitions to `PENDING_MENTOR_REVIEW`.

### `POST /api/v1/handovers/:id/verify`
- **Auth**: `MENTOR`, `HC_ADMIN`, `SUPER_ADMIN` (`403` for `INTERN`, `DIV_STAFF`)
- **Behavior**: Transitions `PENDING_MENTOR_REVIEW` -> `VERIFIED_LOCKED`, records `AuditEvent`, enqueues `OutboxEvent` for `PRESTON` and `RAHMA`.

### `POST /api/v1/handovers/:id/artifacts`
- **Auth**: Author (`DRAFT` only; `422` if `VERIFIED_LOCKED`)
- **Validation**: `<= 10 MB`, MIME whitelist, `%PDF-` magic-byte check via `StorageAdapter`.

---

## 6. ADRs, Asset Vault, Bus-Factor Radar & Triad Webhooks

- `GET /api/v1/adrs` & `POST /api/v1/adrs`: List/create `ArchitectureDecision` (`ADR-NNN`).
- `POST /api/v1/adrs/:id/verify`: `MENTOR`+ only -> sets `isMentorVerified = true` + `AuditEvent`.
- `GET /api/v1/assets` & `POST /api/v1/assets/xlsx-dry-run`: Lists vault assets; validates/generates native `.xlsx` templates.
- `GET /api/v1/radar/bus-factor`: `MENTOR`+ only -> returns `STALE_DOCS` (`> 180d`) and `BUS_FACTOR_CRITICAL` (`<= 30d` sole intern).
- `POST /api/v1/webhooks/preston/contract-warning`: HMAC-signed PRESTON webhook -> idempotently creates `DRAFT` `HandoverPacket` keyed by `externalContractRef`.
- `POST /api/v1/admin/outbox/process`: `SUPER_ADMIN` or cron secret -> dispatches `PENDING` `OutboxEvent` records.
- `GET /api/v1/workspace/export`: Authenticated -> streams `.JSON` workspace backup.

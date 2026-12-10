# Kontrak API & Webhook: GSI Fleet Bridge (`002-gsi-fleet-bridge`)

## 1. Header Keamanan Standar Bridge (`X-GSI-*`)
Setiap permintaan masuk maupun keluar antar layanan menyertakan:
- `X-GSI-Source`: `PRESTON` | `RAHMA` | `DERBY`
- `X-GSI-Timestamp`: Unix epoch (detik), toleransi maksimal `±300 detik`
- `X-GSI-Event-Id`: UUID unik per event (untuk deduplikasi `ProcessedBridgeEvent`)
- `X-GSI-Signature`: `HMAC-SHA256(GSI_BRIDGE_SECRET, "${timestamp}.${eventId}.${rawBody}")` (hex)

---

## 2. Endpoint Penerima di DERBY

### `POST /api/v1/bridge/handovers/provision`
- **Auth**: Verifikasi `X-GSI-*` via `verifyBridgeRequest` (`401` jika gagal / kedaluwarsa).
- **Idempotensi**: `200 OK` `{ idempotent: true, eventId }` jika `eventId` sudah tercatat.
- **Event 1 (`preston.contract.locked`)**:
  ```json
  {
    "eventType": "preston.contract.locked",
    "payload": {
      "internEmail": "bima@gsi.co.id",
      "internName": "Bima Nugroho",
      "divisionCode": "ITDT",
      "cohortTrack": "MBKM",
      "cohortBatch": "2026-Q4",
      "contractEndDate": "2027-03-10T00:00:00.000Z"
    }
  }
  ```
- **Event 2 (`preston.contract.expiring_30d`)**:
  ```json
  {
    "eventType": "preston.contract.expiring_30d",
    "payload": {
      "externalContractRef": "PRESTON-2026-001",
      "internEmail": "bima@gsi.co.id",
      "internName": "Bima Nugroho",
      "mentorEmail": "mentor.itdt@gsi.co.id",
      "mentorName": "Raka Pratama",
      "projectSlug": "rahma",
      "taskSummary": ["Migrasi dashboard PICA", "Dokumentasi port :3456"]
    }
  }
  ```

---

## 3. Event Outbox Keluar dari DERBY

### `POST ${PRESTON_BASE_URL}/api/v1/bridge/clearance` (`derby.handover.verified`)
```json
{
  "id": "outbox-id",
  "eventType": "derby.handover.verified",
  "payload": {
    "handoverPacketId": "pkt-id",
    "handoverNumber": "RAHMA-v2.0",
    "projectId": "proj-id",
    "internId": "usr-id",
    "internName": "Bima Nugroho",
    "internEmail": "bima@gsi.co.id",
    "externalContractRef": "PRESTON-2026-001",
    "verificationChecksum": "sha256-hex",
    "verifiedAt": "2026-12-10T05:30:00.000Z"
  }
}
```

### `POST ${RAHMA_BASE_URL}/api/v1/bridge/kpi-sync` (`derby.kpi.monthly_snapshot`)
- Dipicu via `POST /api/v1/bridge/kpi-snapshot` (`MENTOR`+) lalu dikirim oleh `OutboxWorkerService`:
```json
{
  "id": "outbox-id",
  "eventType": "derby.kpi.monthly_snapshot",
  "payload": {
    "generatedAt": "2026-12-10T05:30:00.000Z",
    "divisions": [
      {
        "divisionCode": "ITDT",
        "playbookCompletionRatio": 85,
        "onTimeHandoverPercent": 100,
        "busFactorHealthScore": 100
      },
      {
        "divisionCode": "HCGA",
        "playbookCompletionRatio": 90,
        "onTimeHandoverPercent": 100,
        "busFactorHealthScore": 100
      }
    ]
  }
}
```

---

## 4. Endpoint SSO Handoff

- `POST /api/auth/sso-handoff` (Auth: `requireAuth`): Body `{ target: "RAHMA" | "PRESTON" }` -> `200` `{ target, expiresInSeconds: 60, token, consumeUrl }`.
- `GET /api/auth/sso-consume?token=...` (Auth: Token HMAC 60 detik): Memvalidasi token, menerbitkan cookie sesi `guard.ts`, dan mengarahkan ke `/app` (`401` jika kedaluwarsa/tidak valid).

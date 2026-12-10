# Data Model: GSI Fleet Bridge (`002-gsi-fleet-bridge`)

**Skema Prisma**: [prisma/schema.prisma](file:///e:/Kodingan/derby-repo/prisma/schema.prisma)

## 1. Entitas Integrasi Baru & Terkait

| Entitas | Peran dalam Bridge | Atribut Kunci |
|---|---|---|
| `ProcessedBridgeEvent` | Mencegah pemrosesan ganda event webhook masuk | `eventId` (PK), `source`, `eventType`, `processedAt` |
| `OutboxEvent` | Antrean asinkron event keluar ke PRESTON & RAHMA | `id`, `eventType` (`derby.handover.verified` \| `derby.kpi.monthly_snapshot`), `targetSystem`, `payloadJson`, `status` (`PENDING` \| `DELIVERED` \| `FAILED`), `attempts` |
| `HandoverPacket` | Draf H-30 otomatis & paket terkunci `VERIFIED_LOCKED` | `externalContractRef` (unique), `status`, `walkthroughNotesMd`, `lockedAt` |
| `AuditEvent` | Jejak audit permanen seluruh event bridge | `actorId`, `action` (`BRIDGE_CONTRACT_LOCKED_ONBOARDED` \| `BRIDGE_HANDOVER_DRAFT_PROVISIONED` \| `HANDOVER_LOCKED`), `metadataJson` |

## 2. Alur Status Integrasi

1. **Onboarding (`preston.contract.locked`)**:
   - `ProcessedBridgeEvent` diperiksa -> `User` dibuat/diaktifkan (`isActive = true`) -> **Day-1 Survival Playbook** divisi & jalur ditautkan -> `AuditEvent` & `ProcessedBridgeEvent` disimpan atomik.
2. **Peringatan H-30 (`preston.contract.expiring_30d`)**:
   - `ProcessedBridgeEvent` diperiksa -> `HandoverPacket` (`DRAFT`) dibuat dengan nama pemagang, pembimbing, proyek, dan daftar tugas dari PRESTON -> `AuditEvent` & `ProcessedBridgeEvent` disimpan atomik.
3. **Kunci Serah Terima (`VERIFIED_LOCKED`)**:
   - Mentor memverifikasi paket -> `HandoverPacket.status = VERIFIED_LOCKED` -> `OutboxEvent` (`derby.handover.verified`) diantrekan untuk `PRESTON` -> `OutboxWorkerService` mengirim ke `POST ${PRESTON_BASE_URL}/api/v1/bridge/clearance`.
4. **Sinkronisasi KPI Bulanan (`derby.kpi.monthly_snapshot`)**:
   - `kpi-bridge-service.ts` menghitung rasio Playbook, persentase handover tepat waktu, dan skor Bus-Factor untuk `ITDT` & `HCGA` -> `OutboxWorkerService` mengirim ke `POST ${RAHMA_BASE_URL}/api/v1/bridge/kpi-sync`.

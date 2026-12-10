# Tasks: GSI Fleet Bridge (`002-gsi-fleet-bridge`)

**Input**: Dokumen desain dari `/specs/002-gsi-fleet-bridge/`  
**Prerequisites**: [plan.md](file:///e:/Kodingan/derby-repo/specs/002-gsi-fleet-bridge/plan.md), [spec.md](file:///e:/Kodingan/derby-repo/specs/002-gsi-fleet-bridge/spec.md), [research.md](file:///e:/Kodingan/derby-repo/specs/002-gsi-fleet-bridge/research.md), [data-model.md](file:///e:/Kodingan/derby-repo/specs/002-gsi-fleet-bridge/data-model.md), [bridge-contracts.md](file:///e:/Kodingan/derby-repo/specs/002-gsi-fleet-bridge/contracts/bridge-contracts.md)

---

## Phase 1: Setup & Skema Integrasi

**Purpose**: Konfigurasi variabel lingkungan Triad dan model deduplikasi `ProcessedBridgeEvent`.

- [X] T001 Tambahkan `GSI_BRIDGE_SECRET`, `PRESTON_BASE_URL` (`http://localhost:3000`), dan `RAHMA_BASE_URL` (`http://localhost:3456`) pada `.env` dan `.env.example`
- [X] T002 Tambahkan model `ProcessedBridgeEvent` (`ProcessedBridgeEvent.eventId` per `data-model.md`) di `prisma/schema.prisma`
- [X] T003 Sinkronkan skema `ProcessedBridgeEvent` ke PostgreSQL 18 (`prisma db push`)

---

## Phase 2: Fondasi Keamanan Bridge

**Purpose**: Utilitas penandatanganan & verifikasi `HMAC-SHA256` lintas platform dan deduplikasi event.

- [X] T004 Implementasikan `signBridgeRequest`, `verifyBridgeRequest` (`X-GSI-Source`, `X-GSI-Timestamp`, `X-GSI-Event-Id`, `X-GSI-Signature`, replay window 300s), dan `isBridgeEventProcessed` di `src/lib/bridge.ts`
- [X] T005 [P] Tulis uji unit tanda tangan `HMAC-SHA256` dan penolakan payload termodifikasi (`401`) di `tests/unit/bridge.test.ts`

---

## Phase 3: User Story 1 - Otomatisasi Onboarding & Draf Handover H-30 (Priority: P1) 🎯 MVP

**Goal**: Menerima event `preston.contract.locked` dan `preston.contract.expiring_30d` dari PRESTON secara idempoten.

**Independent Test**: Kirim event `preston.contract.expiring_30d` bertanda tangan `HMAC-SHA256`, verifikasi draf `HandoverPacket` terbentuk, dan kirim ulang `X-GSI-Event-Id` yang sama untuk memastikan respons `200 idempotent: true`.

- [X] T006 [US1] Implementasikan `POST /api/v1/bridge/handovers/provision` untuk `preston.contract.locked` (aktivasi `User` + tautan Day-1 Playbook) di `src/app/api/v1/bridge/handovers/provision/route.ts`
- [X] T007 [US1] Tambahkan handler `preston.contract.expiring_30d` (`HandoverPacket` `DRAFT` berisi nama pemagang, pembimbing, proyek, dan `taskSummary`, plus `AuditEvent`) di `src/app/api/v1/bridge/handovers/provision/route.ts`
- [X] T008 [P] [US1] Tulis uji integrasi PostgreSQL 18 untuk skenario H-30 `DRAFT` handover dan deduplikasi `ProcessedBridgeEvent` di `tests/integration/bridge-handover.test.ts`

---

## Phase 4: User Story 2 - Penerbit Event Outbox ke PRESTON & RAHMA (Priority: P1)

**Goal**: Mengirim `derby.handover.verified` ke PRESTON saat `VERIFIED_LOCKED` dan `derby.kpi.monthly_snapshot` (`ITDT` & `HCGA`) ke RAHMA.

**Independent Test**: Kunci `HandoverPacket`, periksa antrean `outbox_events` berisi `derby.handover.verified` + checksum SHA-256, dan uji kalkulasi snapshot KPI `ITDT` & `HCGA`.

- [X] T009 [US2] Perbarui `verifyAndLockHandover` untuk mengantrekan event `derby.handover.verified` (identitas pemagang, nomor paket, `verificationChecksum`) di `src/services/handover-service.ts`
- [X] T010 [P] [US2] Implementasikan kalkulator & antrean snapshot `derby.kpi.monthly_snapshot` untuk divisi `ITDT` dan `HCGA` di `src/services/kpi-bridge-service.ts`
- [X] T011 [US2] Implementasikan endpoint pemicu `POST /api/v1/bridge/kpi-snapshot` di `src/app/api/v1/bridge/kpi-snapshot/route.ts`
- [X] T012 [US2] Perbarui `PrismaOutboxWorkerService` untuk merutekan & menandatangani permintaan ke `${PRESTON_BASE_URL}/api/v1/bridge/clearance` dan `${RAHMA_BASE_URL}/api/v1/bridge/kpi-sync` di `src/adapters/outbox/outbox-worker.ts`

---

## Phase 5: User Story 3 - SSO Handoff 60 Detik & GSI Fleet App Switcher (Priority: P2)

**Goal**: Perpindahan sesi mulus antar **RAHMA** (`#0084D1`), **PRESTON** (`#0A7B83`), dan **DERBY** (`#D97706`) via token 60 detik.

**Independent Test**: Terbitkan token 60 detik di `POST /api/auth/sso-handoff`, verifikasi di `GET /api/auth/sso-consume`, dan tolak token kedaluwarsa (`401`).

- [X] T013 [P] [US3] Implementasikan `signSsoHandoffToken` & `verifySsoHandoffToken` (TTL 60 detik) di `src/lib/bridge.ts` dan uji kedaluwarsa di `tests/unit/bridge.test.ts`
- [X] T014 [US3] Implementasikan `POST /api/auth/sso-handoff` (`requireAuth`) di `src/app/api/auth/sso-handoff/route.ts`
- [X] T015 [US3] Implementasikan `GET /api/auth/sso-consume` (penerbitan cookie sesi `guard.ts`) di `src/app/api/auth/sso-consume/route.ts`
- [X] T016 [P] [US3] Bangun komponen **GSI Fleet App Switcher** (`RAHMA #0084D1`, `PRESTON #0A7B83`, `DERBY #D97706`) di `src/components/workspace/FleetAppSwitcher.tsx` dan pasang di `src/app/page.tsx` serta `src/app/app/page.tsx`

---

## Phase 6: Verifikasi Akhir & Build

**Purpose**: Memastikan tipe TypeScript, seluruh suite Vitest, dan produksi build Next.js lulus bersih.

- [X] T017 Jalankan `npm run typecheck` (`0` galat)
- [X] T018 Jalankan `npm test` (unit + integrasi PostgreSQL 18 + 10k stress benchmark)
- [X] T019 Jalankan `npm run build` (`30/30` rute terkompilasi)

---

## Dependencies & Execution Order

- **Phase 1 & Phase 2**: Prasyarat wajib sebelum seluruh endpoint & layanan bridge.
- **Phase 3 (`US1`)** & **Phase 4 (`US2`)**: Dapat dikerjakan paralel setelah Phase 2 selesai.
- **Phase 5 (`US3`)**: Bergantung pada `src/lib/bridge.ts` (Phase 2) dan `src/lib/guard.ts`.
- **Phase 6**: Dijalankan setelah seluruh fitur terpasang.

# Implementation Plan: GSI Fleet Bridge (`002-gsi-fleet-bridge`)

**Branch**: `002-gsi-fleet-bridge` | **Tanggal**: 2026-12-10 | **Spec**: [spec.md](file:///e:/Kodingan/derby-repo/specs/002-gsi-fleet-bridge/spec.md)  
**Input**: Spesifikasi integrasi dari `/specs/002-gsi-fleet-bridge/spec.md`

---

## Ringkasan

**GSI Fleet Bridge** mengintegrasikan **DERBY** (`:3001`, `#D97706`) dengan **PRESTON** (`:3000`, `#0A7B83`) dan **RAHMA** (`:3456`, `#0084D1`) melalui:
1. Utilitas penandatanganan & verifikasi `HMAC-SHA256` (`src/lib/bridge.ts`) dan model deduplikasi `ProcessedBridgeEvent`.
2. Endpoint penerima `POST /api/v1/bridge/handovers/provision` untuk event `preston.contract.locked` (aktivasi pemagang + tautan Day-1 Playbook) dan `preston.contract.expiring_30d` (pembuatan draf `HandoverPacket` H-30 + `AuditEvent`).
3. Penerbit Outbox `derby.handover.verified` (`VERIFIED_LOCKED` -> PRESTON) dan `derby.kpi.monthly_snapshot` (`ITDT` & `HCGA` -> RAHMA).
4. Alur **SSO Handoff** 60 detik (`POST /api/auth/sso-handoff` & `GET /api/auth/sso-consume`) serta komponen **GSI Fleet App Switcher** pada navigasi utama.

---

## Konteks Teknis

- **Bahasa/Runtime**: Next.js 16 (App Router, `webpack` build dengan `resolve.symlinks = false`), React 19, Strict TypeScript (`npm run typecheck`), Zod, Node.js 22 LTS+
- **Database**: PostgreSQL 18 + Prisma ORM (`ProcessedBridgeEvent`, `OutboxEvent`, `HandoverPacket`, `AuditEvent`, `User`)
- **Keamanan**: `HMAC-SHA256` (`GSI_BRIDGE_SECRET`), `crypto.timingSafeEqual`, toleransi waktu `300s`, sesi `jose` via `src/lib/guard.ts`
- **Pengujian**: Vitest (`tests/unit/bridge.test.ts`, `tests/integration/bridge-handover.test.ts`)
- **Alokasi Port Triad**:
  - **PRESTON**: `http://localhost:3000` (`PRESTON_BASE_URL`)
  - **DERBY**: `http://127.0.0.1:3001` (`DERBY_BASE_URL`)
  - **RAHMA**: `http://localhost:3456` (`RAHMA_BASE_URL`)

---

## Pemeriksaan Konstitusi (Constitution Check)

| Prinsip | Kepatuhan | Status |
|---|---|---|
| **I. Golden Standard Stack & Type Safety** | Strict TypeScript + validasi Zod pada seluruh payload bridge & SSO | LULUS |
| **II. Hybrid PostgreSQL 18 Data Layer** | Model `ProcessedBridgeEvent` & `OutboxEvent` di Prisma ORM | LULUS |
| **III. Bi-Mode Hexagonal Architecture** | Pengiriman webhook terisolasi dalam `OutboxWorkerService` | LULUS |
| **IV. Server-Enforced Integrity** | Event `derby.handover.verified` hanya dipicu setelah `VERIFIED_LOCKED` & tercatat di `AuditEvent` | LULUS |
| **V. Defense-in-Depth Security** | `HMAC-SHA256`, `timingSafeEqual`, replay window 300s, token SSO 60s via `guard.ts` | LULUS |
| **VI. Design System RAHMA** | **GSI Fleet App Switcher** memakai `#0084D1` (RAHMA), `#0A7B83` (PRESTON), `#D97706` (DERBY) | LULUS |
| **VII. Verification** | `npm run typecheck`, `npm test` (unit + PG integrasi), dan `npm run build` | LULUS |

---

## Struktur Proyek

### Dokumentasi Fitur (`002-gsi-fleet-bridge`)

```text
specs/002-gsi-fleet-bridge/
├── spec.md                         # Spesifikasi kebutuhan integrasi
├── plan.md                         # Rencana implementasi ini
├── research.md                     # Keputusan arsitektur Fase 0
├── data-model.md                   # Entitas & transisi status integrasi
├── quickstart.md                   # Panduan validasi end-to-end Triad
├── checklists/
│   └── requirements.md             # Daftar periksa kualitas spesifikasi
└── contracts/
    └── bridge-contracts.md         # Kontrak HTTP, header X-GSI-*, & skema Zod
```

### Berkas Sumber & Uji

```text
prisma/schema.prisma                                # Model ProcessedBridgeEvent
src/lib/bridge.ts                                   # HMAC-SHA256, replay guard, SSO token 60s
src/app/api/v1/bridge/handovers/provision/route.ts  # Penerima contract.locked & expiring_30d
src/app/api/v1/bridge/kpi-snapshot/route.ts         # Pemicu snapshot KPI ITDT & HCGA
src/services/kpi-bridge-service.ts                  # Kalkulator KPI RAHMA
src/services/handover-service.ts                    # Emisi derby.handover.verified saat lock
src/adapters/outbox/outbox-worker.ts                # Pengirim Outbox bertanda tangan X-GSI-*
src/app/api/auth/sso-handoff/route.ts               # Penerbit token SSO 60 detik
src/app/api/auth/sso-consume/route.ts               # Konsumsi token SSO -> cookie guard.ts
src/components/workspace/FleetAppSwitcher.tsx       # App Switcher Triad di navigasi utama
tests/unit/bridge.test.ts                           # Uji unit HMAC & SSO 60 detik
tests/integration/bridge-handover.test.ts           # Uji integrasi PG H-30 & VERIFIED_LOCKED
```

---

## Pelacakan Kompleksitas

Tidak ada pelanggaran konstitusi. Seluruh komponen menggunakan pola transaksional Outbox dan `guard.ts` yang telah ditetapkan pada `001-derby-mvp`.

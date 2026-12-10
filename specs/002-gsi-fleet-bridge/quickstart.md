# Quickstart Validasi Integrasi: GSI Fleet Bridge (`002-gsi-fleet-bridge`)

**Plan**: [plan.md](file:///e:/Kodingan/derby-repo/specs/002-gsi-fleet-bridge/plan.md)  
**Kontrak**: [bridge-contracts.md](file:///e:/Kodingan/derby-repo/specs/002-gsi-fleet-bridge/contracts/bridge-contracts.md)

## 1. Prasyarat Lingkungan (`.env`)
Pastikan `.env` pada DERBY (`:3001`), PRESTON (`:3000`), dan RAHMA (`:3456`) berbagi nilai `GSI_BRIDGE_SECRET` yang sama:
```env
PORT=3001
DERBY_BASE_URL="http://127.0.0.1:3001"
PRESTON_BASE_URL="http://localhost:3000"
RAHMA_BASE_URL="http://localhost:3456"
GSI_BRIDGE_SECRET="dev-gsi-fleet-bridge-secret-minimum-32-chars-2026"
```

## 2. Verifikasi Otomatis (Vitest & Build)
```bash
npm run typecheck
npm test
npm run build
```
Memastikan `tests/unit/bridge.test.ts` (HMAC & SSO 60 detik) dan `tests/integration/bridge-handover.test.ts` (H-30 `DRAFT` provisioning, deduplikasi, dan `VERIFIED_LOCKED` -> `derby.handover.verified`) lulus seluruhnya.

## 3. Uji Integrasi Langsung Antar Layanan
1. **Onboarding & H-30 dari PRESTON (`:3000`) -> DERBY (`:3001`)**: Kirim event `preston.contract.locked` dan `preston.contract.expiring_30d` bertanda tangan `X-GSI-Signature` ke `POST http://127.0.0.1:3001/api/v1/bridge/handovers/provision`.
2. **Kunci Serah Terima -> PRESTON (`:3000`)**: Kunci `HandoverPacket` di DERBY, lalu jalankan `POST /api/v1/admin/outbox/process` (atau `deploy/outbox-cron.ps1`) untuk mengirim `derby.handover.verified` ke `http://localhost:3000/api/v1/bridge/clearance`.
3. **Snapshot KPI -> RAHMA (`:3456`)**: Panggil `POST /api/v1/bridge/kpi-snapshot` lalu proses outbox untuk mengirim metrik `ITDT` & `HCGA` ke `http://localhost:3456/api/v1/bridge/kpi-sync`.
4. **SSO App Switcher**: Klik tombol **GSI Fleet** di navigasi DERBY untuk berpindah ke **RAHMA** (`#0084D1`) atau **PRESTON** (`#0A7B83`) dengan token SSO 60 detik.

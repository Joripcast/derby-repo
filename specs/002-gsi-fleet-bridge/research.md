# Phase 0 Research: GSI Fleet Bridge (`002-gsi-fleet-bridge`)

**Tanggal**: 2026-12-10  
**Spesifikasi**: [spec.md](file:///e:/Kodingan/derby-repo/specs/002-gsi-fleet-bridge/spec.md)  
**Konstitusi**: [constitution.md](file:///e:/Kodingan/derby-repo/.specify/memory/constitution.md)

## 1. Keamanan Webhook Lintas Platform (`HMAC-SHA256` + Replay Window)
- **Keputusan**: Gunakan kanonikalisasi `${timestamp}.${eventId}.${rawBody}` yang ditandatangani dengan `HMAC-SHA256` (`GSI_BRIDGE_SECRET`) melalui header `X-GSI-Source`, `X-GSI-Timestamp`, `X-GSI-Event-Id`, dan `X-GSI-Signature`, dengan jendela toleransi waktu `300 detik` dan perbandingan `crypto.timingSafeEqual`.
- **Alasan**: Mencegah spoofing, pemalsuan payload, dan replay attack tanpa ketergantungan pada mTLS internal yang kompleks di lingkungan pengembangan lokal (`localhost:3000`, `3001`, `3456`).
- **Alternatif yang Ditolak**: Bearer token statis tanpa timestamp (rentan terhadap replay jika header bocor).

## 2. Deduplikasi Idempoten (`ProcessedBridgeEvent`)
- **Keputusan**: Simpan setiap `X-GSI-Event-Id` pada tabel `ProcessedBridgeEvent` dalam transaksi atomik Prisma yang sama dengan pembaruan bisnis (`User`, `HandoverPacket`, `AuditEvent`).
- **Alasan**: Menjamin pemrosesan *exactly-once* secara logis; pengiriman ulang event yang sama mengembalikan `200 OK` (`idempotent: true`) tanpa duplikasi data.

## 3. Pengiriman Outbox Asinkron ke PRESTON & RAHMA
- **Keputusan**: Gunakan `OutboxWorkerService` (`src/adapters/outbox/outbox-worker.ts`) untuk mengirim `derby.handover.verified` ke `POST ${PRESTON_BASE_URL}/api/v1/bridge/clearance` dan `derby.kpi.monthly_snapshot` ke `POST ${RAHMA_BASE_URL}/api/v1/bridge/kpi-sync`.
- **Alasan**: Mengisolasi transaksi lokal DERBY (`VERIFIED_LOCKED`) agar tidak gagal saat layanan PRESTON/RAHMA sedang offline atau restart.

## 4. SSO Handoff 60 Detik & GSI Fleet App Switcher
- **Keputusan**: Gunakan token `HMAC-SHA256` berumur 60 detik (`POST /api/auth/sso-handoff` -> `GET /api/auth/sso-consume`) yang menerbitkan cookie sesi standar `guard.ts` (`jti`, `pwdSig`, `isActive`).
- **Alasan**: Menyediakan perpindahan satu klik antar **RAHMA** (`#0084D1`, `:3456`), **PRESTON** (`#0A7B83`, `:3000`), dan **DERBY** (`#D97706`, `:3001`) tanpa sesi berumur panjang di URL.

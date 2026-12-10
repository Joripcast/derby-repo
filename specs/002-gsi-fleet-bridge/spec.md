# Feature Specification: GSI Fleet Bridge (`002-gsi-fleet-bridge`)

**Feature Branch**: `002-gsi-fleet-bridge`  
**Created**: 2026-12-10  
**Status**: Draft  
**Organization**: PT Global Service Indonesia (GSI — Digital Solution / Human Capital)

---

## 1. Ringkasan Ekosistem & Tujuan

**GSI Fleet Bridge** menghubungkan **DERBY** (*Direktori E-Dokumen, Riset, Basis Pengetahuan & Yurisdiksi*, aksen `#D97706`) secara aman dan idempoten dengan **PRESTON** (`PRESTON_BASE_URL`, aksen `#0A7B83`) dan **RAHMA** (`RAHMA_BASE_URL`, aksen `#0084D1`) melalui:
1. Penandatanganan dan verifikasi webhook `HMAC-SHA256` lintas platform (`X-GSI-Source`, `X-GSI-Timestamp`, `X-GSI-Event-Id`, `X-GSI-Signature`) dengan deduplikasi `ProcessedBridgeEvent`.
2. Otomatisasi onboarding (`preston.contract.locked`) dan pembuatan draf serah terima H-30 (`preston.contract.expiring_30d`) di `POST /api/v1/bridge/handovers/provision`.
3. Pengiriman event Outbox `derby.handover.verified` ke PRESTON dan `derby.kpi.monthly_snapshot` ke RAHMA.
4. **SSO Handoff** (token 60 detik bertanda tangan `HMAC-SHA256`) dan **GSI Fleet App Switcher** pada navigasi utama DERBY.

---

## 2. User Scenarios & Testing *(mandatory)*

### User Story 1 - Otomatisasi Onboarding & Draf Handover H-30 dari PRESTON (Priority: P1)

Ketika **PRESTON** mengunci kontrak pemagang (`preston.contract.locked`) atau mendeteksi kontrak berakhir dalam 30 hari (`preston.contract.expiring_30d`), PRESTON mengirim event bertanda tangan `HMAC-SHA256` ke `POST /api/v1/bridge/handovers/provision`. DERBY memverifikasi tanda tangan dan `ProcessedBridgeEvent`, lalu mengaktifkan profil pemagang + menautkan Day-1 Survival Playbook (untuk `contract.locked`) atau membuat `HandoverPacket` berstatus `DRAFT` berisi nama pemagang, pembimbing, referensi proyek, dan ringkasan tugas (untuk `contract.expiring_30d`).

**Why this priority**: Menghilangkan entri manual antara rekrutmen/kontrak di PRESTON dan kesiapan onboarding/exit handover di DERBY.

**Independent Test**: Kirim payload `preston.contract.locked` dan `preston.contract.expiring_30d` bertanda tangan `GSI_BRIDGE_SECRET` ke endpoint provision, verifikasi entri database dan idempotensi `X-GSI-Event-Id`.

**Acceptance Scenarios**:
1. **Given** payload `preston.contract.locked` valid dengan header `X-GSI-Signature`, **When** dikirim ke `POST /api/v1/bridge/handovers/provision`, **Then** profil `User` dibuat/diaktifkan, Day-1 Playbook divisi/jalur terkait ditautkan, dan `X-GSI-Event-Id` dicatat di `ProcessedBridgeEvent`.
2. **Given** payload `preston.contract.expiring_30d` valid, **When** diproses, **Then** draf `HandoverPacket` berstatus `DRAFT` terbuat lengkap dengan nama pemagang, pembimbing, referensi proyek, dan ringkasan tugas di `walkthroughNotesMd`, serta tercatat di `AuditEvent`.
3. **Given** `X-GSI-Event-Id` yang sama dikirim ulang, **When** endpoint menerima permintaan duplikat, **Then** DERBY mengembalikan `200 OK` (`idempotent: true`) tanpa membuat duplikat data.

---

### User Story 2 - Penerbit Event Outbox ke PRESTON & RAHMA (Priority: P1)

Saat Mentor menyetujui dan mengunci paket serah terima (`VERIFIED_LOCKED`), DERBY mengantrekan event `derby.handover.verified` ke `outbox_events` untuk dikirim ke `POST ${PRESTON_BASE_URL}/api/v1/bridge/clearance`. Selain itu, DERBY menyediakan penerbit `derby.kpi.monthly_snapshot` menuju `POST ${RAHMA_BASE_URL}/api/v1/bridge/kpi-sync` berisi rasio penyelesaian Day-1 Playbook, persentase serah terima tepat waktu, dan skor kesehatan Bus-Factor untuk divisi `ITDT` dan `HCGA`.

**Why this priority**: Menutup siklus tata kelola Triad sehingga PRESTON dapat mencairkan izin selesai magang dan RAHMA memantau KPI `< 85%` PICA secara waktu nyata.

**Independent Test**: Kunci sebuah `HandoverPacket` dan periksa baris `outbox_events` berisi `derby.handover.verified`; jalankan snapshot KPI untuk memverifikasi metrik divisi `ITDT` & `HCGA`.

**Acceptance Scenarios**:
1. **Given** Mentor mengunci paket serah terima (`VERIFIED_LOCKED`), **When** transaksi selesai, **Then** event `derby.handover.verified` (identitas pemagang, ID/versi paket, checksum SHA-256) tersimpan di `outbox_events` untuk `PRESTON`.
2. **Given** `OutboxWorkerService` memproses antrean, **When** mengirim ke `${PRESTON_BASE_URL}/api/v1/bridge/clearance` atau `${RAHMA_BASE_URL}/api/v1/bridge/kpi-sync`, **Then** permintaan ditandatangani dengan header `X-GSI-Source: DERBY`, `X-GSI-Timestamp`, `X-GSI-Event-Id`, dan `X-GSI-Signature`.

---

### User Story 3 - SSO Handoff & GSI Fleet App Switcher (Priority: P2)

Pengguna terautentikasi di DERBY dapat berpindah langsung ke **RAHMA** (`#0084D1`) atau **PRESTON** (`#0A7B83`) melalui **GSI Fleet App Switcher** pada bilah navigasi utama menggunakan token handoff 60 detik bertanda tangan `HMAC-SHA256` (`POST /api/auth/sso-handoff` dan `GET /api/auth/sso-consume`) yang terhubung dengan `src/lib/guard.ts`.

**Why this priority**: Memberikan pengalaman satu armada yang mulus tanpa perlu login ulang antar aplikasi internal PT GSI.

**Independent Test**: Panggil `POST /api/auth/sso-handoff` sebagai pengguna aktif, lalu tukarkan token melalui `GET /api/auth/sso-consume` dalam 60 detik untuk memperoleh cookie sesi `guard.ts`.

**Acceptance Scenarios**:
1. **Given** pengguna terautentikasi memanggil `POST /api/auth/sso-handoff`, **When** token berumur 60 detik dikonsumsi di `GET /api/auth/sso-consume`, **Then** sesi valid diterbitkan dan pengguna diarahkan ke `/app`.
2. **Given** token SSO handoff sudah melewati 60 detik atau tanda tangannya dimodifikasi, **When** dikonsumsi, **Then** server menolak dengan `401 Unauthorized`.

---

### Edge Cases
- **Replay & Clock Skew**: Timestamp `X-GSI-Timestamp` di luar jendela 5 menit (`300s`) ditolak dengan `401 Unauthorized`.
- **Event Duplikat**: `X-GSI-Event-Id` yang sudah ada di `ProcessedBridgeEvent` tidak memicu efek samping ulang.
- **Kegagalan Tanda Tangan**: `X-GSI-Signature` yang tidak cocok (diverifikasi dengan `crypto.timingSafeEqual`) ditolak dengan `401 Unauthorized`.

---

## 3. Requirements *(mandatory)*

### Functional Requirements
- **FR-B01**: `src/lib/bridge.ts` MUST menandatangani dan memverifikasi payload dengan `HMAC-SHA256` menggunakan `GSI_BRIDGE_SECRET` serta header `X-GSI-Source`, `X-GSI-Timestamp`, `X-GSI-Event-Id`, `X-GSI-Signature`.
- **FR-B02**: Model `ProcessedBridgeEvent` MUST menyimpan `eventId` unik untuk mencegah pemrosesan ganda.
- **FR-B03**: `POST /api/v1/bridge/handovers/provision` MUST mendukung `preston.contract.locked` dan `preston.contract.expiring_30d` serta mencatat `AuditEvent`.
- **FR-B04**: `OutboxWorkerService` MUST mengirim `derby.handover.verified` ke `${PRESTON_BASE_URL}/api/v1/bridge/clearance` dan `derby.kpi.monthly_snapshot` ke `${RAHMA_BASE_URL}/api/v1/bridge/kpi-sync`.
- **FR-B05**: `POST /api/auth/sso-handoff` dan `GET /api/auth/sso-consume` MUST menggunakan token 60 detik bertanda tangan `HMAC-SHA256` yang terintegrasi dengan `src/lib/guard.ts`.
- **FR-B06**: Navigasi utama DERBY MUST menampilkan **GSI Fleet App Switcher** dengan warna **RAHMA** (`#0084D1`), **PRESTON** (`#0A7B83`), dan **DERBY** (`#D97706` — aktif).

### Key Entities
- **`ProcessedBridgeEvent`**: `eventId` (PK/unique), `source`, `eventType`, `processedAt`.

---

## 4. Success Criteria *(mandatory)*

- **SC-B01**: 100% event `preston.contract.locked` dan `preston.contract.expiring_30d` yang valid diproses idempoten dalam satu transaksi tanpa duplikasi meskipun dikirim ulang.
- **SC-B02**: 100% paket `VERIFIED_LOCKED` menghasilkan antrean event `derby.handover.verified` dan payload KPI `ITDT`/`HCGA` tersedia untuk RAHMA.
- **SC-B03**: Token SSO Handoff kedaluwarsa tepat setelah 60 detik dan seluruh pengujian Vitest lulus.

---

## 5. Assumptions
- `PRESTON_BASE_URL` dan `RAHMA_BASE_URL` dikonfigurasi melalui `.env` (`http://localhost:3000` dan `http://localhost:3456` di lingkungan lokal).
- `GSI_BRIDGE_SECRET` dibagikan secara aman di antara ketiga layanan internal PT GSI.

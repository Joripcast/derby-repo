# Product Backlog — DERBY

Dokumen ini merangkum status implementasi dan rencana pengembangan **DERBY (Direktori E-Dokumen, Riset, Basis Pengetahuan & Yurisdiksi)** untuk **PT Global Service Indonesia (GSI — Digital Solution / Human Capital)**.

---

## Ringkasan Status Fitur

| Kode / Modul | Deskripsi | Status | Referensi Spesifikasi |
|--------------|-----------|--------|------------------------|
| `001-derby-mvp` | Day-1 Survival Playbooks, Exit-Handover Gate (`VERIFIED_LOCKED` + SHA-256), Full-Text Search (`tsvector` + `GIN`), Project Lineage, ADR, Asset Vault, & Bus-Factor Radar | **Done** | [specs/001-derby-mvp/spec.md](specs/001-derby-mvp/spec.md) |
| `002-gsi-fleet-bridge` | Integrasi `HMAC-SHA256` dengan PRESTON (`preston.contract.locked`, `preston.contract.expiring_30d`, `derby.handover.verified`) & RAHMA (`derby.kpi.monthly_snapshot`), SSO Handoff & App Switcher | **Done** | [specs/002-gsi-fleet-bridge/spec.md](specs/002-gsi-fleet-bridge/spec.md) |

---

## Backlog Terjadwal (Fase Selanjutnya)

### Prioritas Tinggi (`P1`)

- [ ] **BL-D01 · Manajemen Pengguna & Divisi di UI (`SUPER_ADMIN` / `HC_ADMIN`)**
  - Tambah halaman administrasi untuk membuat akun, mengubah peran (`Role`), memindahkan divisi, serta mengaktifkan/menonaktifkan akun tanpa skrip CLI.
- [ ] **BL-D02 · Unggah & Pratinjau PDF Handover Langsung di Vault Storage**
  - Integrasikan penyimpanan file fisik PDF bertanda tangan dan verifikasi checksum SHA-256 otomatis saat transisi ke `PENDING_MENTOR_REVIEW`.

### Prioritas Menengah (`P2`)

- [ ] **BL-D03 · Notifikasi Pengingat Handover H-14 & H-7**
  - Kirim pengingat otomatis ke `INTERN` dan `MENTOR` untuk `HandoverPacket` yang masih berstatus `DRAFT` mendekati tanggal selesai kontrak.
- [ ] **BL-D04 · Ekspor Laporan Kesiapan Kohort & Bus-Factor (`.xlsx`)**
  - Tambah tombol ekspor Excel untuk matriks kesiapan Day-1 Playbook dan status kelengkapan handover per divisi.

### Prioritas Rendah (`P3`)

- [ ] **BL-D05 · Template Checklist Khusus per Jalur (`MBKM` & `KEMNAKER`)**
  - Tambah template langkah handover khusus konversi SKS (`MBKM`) dan pelaporan pemagangan (`KEMNAKER`).
- [ ] **BL-D06 · Riwayat Revisi ADR & Tautan Antar-ADR**
  - Tambah log perubahan konten ADR dan referensi silang antar keputusan arsitektur terkait.

---

## Konvensi Pembaruan Backlog

1. Setiap item baru wajib mencantumkan ID (`BL-DXX`), prioritas (`P1`/`P2`/`P3`), peran terkait, dan kriteria selesai yang terukur.
2. Saat item selesai diimplementasikan dan lolos `npm run typecheck` + `npm test`, ubah status checklist menjadi `[x]` atau pindahkan ke tabel **Ringkasan Status Fitur**.

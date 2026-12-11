# DERBY — Direktori E-Dokumen, Riset, Basis Pengetahuan & Yurisdiksi

Aplikasi web **DERBY** bagi **PT Global Service Indonesia (GSI — Digital Solution / Human Capital)** untuk menjaga memori institusional lintas kohort magang (`GSI_REGULER`, `MBKM`, `KEMNAKER`), mempercepat produktivitas hari pertama melalui *Day-1 Survival Playbooks*, serta menegakkan gerbang serah terima wajib (*Exit-Handover Gate*) sebelum masa kontrak berakhir.

---

## Fitur Utama

1. **Day-1 Survival Playbooks (`/app/playbooks`)**
   - Panduan langkah demi langkah spesifik divisi (`OPS`, `COM`, `FIN`, `HCGA`, `ITDT`) dan jalur kohort (`GSI_REGULER`, `MBKM`, `KEMNAKER`) mencakup *Digital Solution Stack & Local Ports*, *HCGA Workflows*, dan *Corporate Security & Access*.
   - Pelacakan kesiapan (*Cohort Readiness*) secara waktu nyata bagi `MENTOR` dan `HC_ADMIN`, serta dukungan cetak hemat tinta (**Mode Polosan**).
2. **Mandatory Exit-Handover Gate (`/app/handovers`)**
   - State machine ketat: `DRAFT → PENDING_MENTOR_REVIEW → VERIFIED_LOCKED`.
   - Paket berstatus `VERIFIED_LOCKED` dilengkapi checksum SHA-256 dan terkunci permanen di level API (`HTTP 422` untuk upaya ubah/hapus), serta mendukung *fork* versi penerus (`v2.0`).
3. **Pencarian Full-Text Instan & Command Palette (`Ctrl+K` / `⌘K`)**
   - Pencarian lintas Playbook, Project Lineage, ADR, dan Asset Vault menggunakan PostgreSQL `tsvector` + `GIN` index (`/api/v1/search`).
4. **Project Lineage & "Relay Baton" Registry (`/app/projects`)**
   - Mencatat silsilah aplikasi internal lintas kohort (`v1.0 Prototype` → `v2.0 Production` → `Current Maintainer`), termasuk entri unggulan **RAHMA** (`:3456`) dan **PRESTON** (`:3000`), alokasi port, dan status operasional (`ACTIVE_PRODUCTION`, `NEEDS_MAINTAINER`, `HANDOVER_PENDING`, `ARCHIVED`).
5. **Architecture Decision Records (`/app/adrs`) & Asset Vault (`/app/vault`)**
   - Basis Q&A teknis terstruktur dengan lencana `MENTOR_VERIFIED`, upvote/pinning, serta repositori template dokumen (`SLIDE`, `SQL`, `XLSX`, `UI_PRIMITIVE`).
6. **Bus-Factor Radar (`/app/radar`) & GSI Fleet Bridge**
   - Pemantauan risiko *single-point-of-failure* dan integrasi `HMAC-SHA256` dengan **PRESTON** (`preston.contract.locked`, `preston.contract.expiring_30d`, `derby.handover.verified`) serta **RAHMA** (`derby.kpi.monthly_snapshot`), dilengkapi **SSO Handoff** & **GSI Fleet App Switcher**.

---

## Peran & Hak Akses (RBAC)

| Peran (`Role`) | Wewenang Utama |
|----------------|----------------|
| `SUPER_ADMIN` | Akses penuh konfigurasi sistem, divisi, pengguna, dan audit (tetap diblokir mengedit paket `VERIFIED_LOCKED`) |
| `HC_ADMIN` | Memantau kesiapan kohort, seluruh paket handover, dan metrik kepatuhan divisi |
| `MENTOR` | Menyetujui/mengunci `HandoverPacket` (`VERIFIED_LOCKED`), verifikasi ADR (`MENTOR_VERIFIED`), dan mendaftarkan versi proyek baru |
| `DIV_STAFF` | Mengakses playbook divisi, menulis/upvote ADR, dan mengelola aset divisi |
| `INTERN` | Menjalankan checklist Day-1 Playbook, menyusun & mengajukan `HandoverPacket`, serta berkontribusi pada ADR/proyek binaan |

### Akun Seed Development (`prisma/seed.ts`)
Kata sandi bawaan seluruh akun seed development adalah **`DerbyGsi2026!`** *(wajib diganti atau dinonaktifkan via `npm run prod:harden-users` sebelum produksi)*:
- **Mentor (`ITDT`):** `mentor.itdt@gsi.co.id` — Raka Pratama (Mentor ITDT)
- **HC Admin (`HCGA`):** `hc.admin@gsi.co.id` — Sinta Dewi (HC Admin)
- **Intern (`MBKM` / `ITDT`):** `intern.mbkm@gsi.co.id` — Bima Nugroho (Intern MBKM)

### Tata Cara Login, Signup & STAFFORD SSO (Phase 4)
1. **Login via STAFFORD SSO (saat `DERBY_ROLLOUT_PHASE=4` & `STAFFORD_BASE_URL` aktif):**
   - Buka `http://localhost:3001/login` lalu klik tombol **"Masuk dengan STAFFORD (GSI Single Sign-On)"** (`#4338CA`).
   - Browser diarahkan ke `STAFFORD` (`http://localhost:3002/api/sso/authorize?client_id=DERBY&redirect_uri=...`), lalu kembali ke `/api/auth/sso-callback` dengan token sekali pakai berumur 60 detik untuk menerbitkan sesi `HttpOnly` DERBY.
2. **Login Lokal (`/login`):**
   - Masukkan email dan kata sandi; DERBY mendukung verifikasi hash ganda (`scryptSync` maupun `bcryptjs`) sehingga satu kata sandi STAFFORD/RAHMA/PRESTON dapat langsung dipakai.
3. **Signup / Pembuatan Akun Baru:**
   - Pembuatan akun karyawan/pemagang baru dikelola terpusat melalui **STAFFORD Role Directory** (`http://localhost:3002/directory`) atau otomatis disinkronkan dari **PRESTON** saat kandidat/kontrak dibuat melalui endpoint `POST /api/v1/bridge/identity-sync` (`HMAC-SHA256`).
4. **GSI Fleet App Switcher & Global Logout:**
   - Gunakan tombol **GSI Fleet App Switcher** (`Alt+Shift+G`) atau *Command Palette* (`Ctrl+K` / `⌘K`) di workspace `/app` untuk berpindah ke **RAHMA**, **PRESTON**, atau **STAFFORD** tanpa login ulang, serta pilih **Keluar Global** (`POST /api/auth/logout?global=1`) untuk mencabut sesi lintas aplikasi.

---

## Tech Stack

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4 (Aksen Signal Amber-Gold `#D97706`)
- **Database:** PostgreSQL 18 + Prisma ORM + `pg.Pool` (`tsvector` + `GIN` Full-Text Search)
- **Auth & Validation:** JWT (`jose`), `zod`, `exceljs`, Vitest

---

## Cara Menjalankan Secara Lokal

### 1. Prasyarat
- Node.js `>= 22.0.0`
- PostgreSQL 16–18

### 2. Instalasi, Migrasi & Seed
```bash
npm install
cp .env.example .env
npm run db:migrate
npm run db:seed
```

### 3. Jalankan Server (Port `3001`)
```bash
# Development
npm run dev

# Build & Jalankan Produksi
npm run build
npm run start
```
Buka `http://localhost:3001` untuk halaman utama atau `http://localhost:3001/app` untuk workspace DERBY.

---

## Pengujian & Verifikasi

```bash
npm run typecheck
npm test
npm run test:unit
npm run test:integration
npm run test:stress
```

---

## Dokumentasi Terkait

- **Backlog & Roadmap Produk:** [BACKLOG.md](BACKLOG.md)
- **Panduan Pengguna (Markdown):** [docs/USER_MANUAL.md](docs/USER_MANUAL.md)
- **Panduan Pengguna (PDF Manual):** [docs-manual/User-Manual.pdf](docs-manual/User-Manual.pdf) *(generate ulang via `npm run docs:pdf`)*
- **Spesifikasi MVP DERBY (`001`):** [specs/001-derby-mvp/spec.md](specs/001-derby-mvp/spec.md)
- **Spesifikasi GSI Fleet Bridge (`002`):** [specs/002-gsi-fleet-bridge/spec.md](specs/002-gsi-fleet-bridge/spec.md)

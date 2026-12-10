# Panduan Pengguna — DERBY

**DERBY** (*Direktori E-Dokumen, Riset, Basis Pengetahuan & Yurisdiksi*) adalah pusat pengetahuan operasional, panduan *Day-1 Onboarding*, dan gerbang serah terima wajib (*Exit-Handover Gate*) **PT Global Service Indonesia (GSI)**.

> Buku panduan versi PDF beserta tangkapan layar aplikasi tersedia di [docs-manual/User-Manual.pdf](../docs-manual/User-Manual.pdf) (dapat dibuat ulang dengan `npm run docs:pdf`).

---

## 1. Peran & Hak Akses (RBAC)

| Peran (`Role`) | Wewenang Utama |
|----------------|----------------|
| `SUPER_ADMIN` | Konfigurasi penuh sistem, divisi, pengguna, dan log audit (tetap dilarang mengubah paket `VERIFIED_LOCKED`) |
| `HC_ADMIN` | Memantau kesiapan kohort, seluruh paket handover, dan metrik kepatuhan |
| `MENTOR` | Menyetujui & mengunci paket serah terima (`VERIFIED_LOCKED`), memverifikasi ADR (`MENTOR_VERIFIED`), dan mendaftarkan versi proyek |
| `DIV_STAFF` | Mengakses playbook divisi, membuat/upvote ADR, dan mengelola Asset Vault |
| `INTERN` | Mengisi checklist Day-1 Playbook, menyusun & mengajukan `HandoverPacket`, dan berkontribusi pada ADR/proyek |

Kredensial akun seed lokal tercantum di [README.md](../README.md#akun-seed-development-prismaseedts).

---

## 2. Modul Utama DERBY

1. **Day-1 Survival Playbooks (`/app/playbooks`)**:
   - Pilih playbook sesuai divisi (`OPS`, `COM`, `FIN`, `HCGA`, `ITDT`) dan jalur (`GSI_REGULER`, `MBKM`, `KEMNAKER`).
   - Centang setiap langkah onboarding; persentase kesiapan otomatis terpantau oleh `MENTOR` dan `HC_ADMIN`. Gunakan `Ctrl+P` untuk mencetak dalam **Mode Polosan**.
2. **Exit-Handover Gate (`/app/handovers`)**:
   - Paket draf dapat dibuat manual atau otomatis melalui webhook H-30 dari **PRESTON** (`preston.contract.expiring_30d`).
   - Lengkapi seluruh bagian wajib (referensi repo, runbook `.env`, checklist rotasi kredensial, catatan arsitektur, dan PDF bertanda tangan), lalu ajukan ke `PENDING_MENTOR_REVIEW`.
   - Setelah disetujui `MENTOR` menjadi `VERIFIED_LOCKED`, paket terkunci permanen dengan checksum SHA-256 dan mengirim sinyal clearance (`derby.handover.verified`) ke **PRESTON**.
3. **Project Lineage Registry (`/app/projects`)**:
   - Telusuri riwayat proyek lintas kohort (termasuk **RAHMA** `:3456` dan **PRESTON** `:3000`) beserta stack, port, dan tautan runbook.
4. **ADR (`/app/adrs`), Asset Vault (`/app/vault`) & Bus-Factor Radar (`/app/radar`)**:
   - Dokumentasikan keputusan teknis dan solusi berulang agar diverifikasi Mentor (`MENTOR_VERIFIED`).
   - Pantau proyek berisiko *single-point-of-failure* pada Bus-Factor Radar.
5. **Pencarian Cepat (`Ctrl+K` / `⌘K`) & GSI Fleet App Switcher**:
   - Tekan `Ctrl+K` / `⌘K` di mana saja untuk mencari playbook, ADR, proyek, atau nomor port secara instan.
   - Gunakan **GSI Fleet App Switcher** untuk berpindah ke **RAHMA** atau **PRESTON** melalui SSO Handoff tanpa login ulang.

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUp, BookMarked, BookOpen, Download, Package, Sparkles, WifiOff, GitBranch, BadgeCheck, Lock, AlertTriangle } from 'lucide-react';
import { CommandPalette } from '@/components/workspace/CommandPalette';
import { UserAvatar, type DerbyUserProfile } from '@/components/workspace/UserAvatar';
import { FleetAppSwitcher } from '@/components/workspace/FleetAppSwitcher';

export default function WorkspaceHomePage() {
  const [isOffline, setIsOffline] = useState(false);
  const [showTour, setShowTour] = useState(false);
  const [userProfile, setUserProfile] = useState<DerbyUserProfile | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reset') === '1') {
      setShowTour(true);
    }
    const updateNet = () => setIsOffline(!navigator.onLine);
    updateNet();
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);
    return () => {
      window.removeEventListener('online', updateNet);
      window.removeEventListener('offline', updateNet);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header className="no-print border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="inline-flex items-center">
              <img src="/images/derby-logo.svg" alt="Derby" className="h-7 w-auto" />
            </Link>
            <span className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 text-xs text-[var(--ink-muted)]">
              FASE 1–3
            </span>
          </div>
          <div className="flex items-center gap-3">
            <CommandPalette />
            <FleetAppSwitcher />
            <a
              href="/api/v1/workspace/export"
              className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-medium hover:border-[var(--accent)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Ekspor .JSON</span>
            </a>
            <a
              href="http://localhost:3002/profile"
              target="_blank"
              rel="noopener noreferrer"
              title="Kelola Profil & Avatar di STAFFORD"
              className="inline-flex items-center rounded-full transition"
            >
              <UserAvatar name="Staf GSI" onProfileLoaded={setUserProfile} />
            </a>
          </div>
        </div>
      </header>

      <main className="wrap py-8 space-y-6">
        {isOffline && (
          <div className="flex items-center gap-2 rounded-[12px] border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm">
            <WifiOff className="h-4 w-4 text-[var(--accent)]" />
            <span>Mode luring terdeteksi. Tampilan tembolok tetap dapat dibaca; perubahan data memerlukan jaringan.</span>
          </div>
        )}

        {/* Pita Konteks Peran */}
        <section className="bento-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="font-mono-tech text-xs text-[var(--accent)]">
              PITA KONTEKS PERAN{userProfile ? ` · ${userProfile.role}${userProfile.divisionCode ? ` / ${userProfile.divisionCode}` : ''}` : ''}
            </div>
            <h1 className="text-2xl font-bold">
              {userProfile ? `Selamat Datang, ${userProfile.name}` : 'Ruang Kerja Operasional GSI'}
            </h1>
            <p className="text-sm text-[var(--ink-muted)]">
              {userProfile
                ? `${userProfile.email}${userProfile.nrp ? ` · NRP: ${userProfile.nrp}` : ''} — Pintasan cepat Panduan Hari Pertama, Brankas Aset & Knowledge Transfer.`
                : 'Pintasan cepat untuk Panduan Hari Pertama, Brankas Aset Perusahaan, dan Pencarian Ctrl+K.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/app/playbooks" className="btn-primary px-4 py-2 text-sm font-medium">
              Buka Panduan
            </Link>
            <Link
              href="/app/vault"
              className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium hover:border-[var(--accent)]"
            >
              Buka Brankas Aset
            </Link>
          </div>
        </section>

        {showTour && (
          <section className="bento-card border-[var(--accent)] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)]">
                <Sparkles className="h-4 w-4" />
                Tutorial Singkat (?reset=1)
              </span>
              <button
                type="button"
                onClick={() => setShowTour(false)}
                className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                Tutup
              </button>
            </div>
            <p className="text-sm text-[var(--ink-muted)]">
              1) Tekan <kbd className="font-mono-tech rounded bg-[var(--bg)] px-1.5 py-0.5">Ctrl+K</kbd> untuk
              mencari panduan dan port. 2) Selesaikan Panduan Hari Pertama. 3) Cetak daftar periksa
              dengan rapi menggunakan Mode Polosan.
            </p>
          </section>
        )}

        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Link href="/app/playbooks" className="bento-card bento-card-link p-6 space-y-2">
            <BookOpen className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">Panduan Hari Pertama</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Daftar periksa onboarding per divisi &amp; jalur (`GSI_REGULER`, `MBKM`, `KEMNAKER`) dengan
              pelacakan kesiapan Mentor secara waktu nyata.
            </p>
          </Link>

          <Link href="/app/vault" className="bento-card bento-card-link p-6 space-y-2">
            <Package className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">Brankas Aset &amp; Templat</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Templat `.xlsx` asli dengan validasi Dry-Run, cuplikan SQL, dan studio tag divisi
              WCAG HEX.
            </p>
          </Link>

          <Link href="/app/projects" className="bento-card bento-card-link p-6 space-y-2">
            <GitBranch className="h-5 w-5 text-[var(--rahma)]" />
            <h2 className="text-lg font-semibold">Registri Silsilah Proyek</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Kartu Proyek Estafet lintas gelombang, alokasi port, dan tolok ukur unggulan RAHMA/PRESTON.
            </p>
          </Link>

          <Link href="/app/adrs" className="bento-card bento-card-link p-6 space-y-2">
            <BadgeCheck className="h-5 w-5 text-[var(--rahma)]" />
            <h2 className="text-lg font-semibold">ADR &amp; Tanya Jawab Terverifikasi</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Catatan Keputusan Arsitektur terverifikasi Mentor dan solusi operasional sekali tuntas.
            </p>
          </Link>

          <Link href="/app/handovers" className="bento-card bento-card-link p-6 space-y-2">
            <Lock className="h-5 w-5 text-[var(--preston)]" />
            <h2 className="text-lg font-semibold">Gerbang Serah Terima Keluar</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Paket serah terima VERIFIED &amp; LOCKED dengan imutabilitas HTTP 422 dan fork gelombang v2.0.
            </p>
          </Link>

          <Link href="/app/radar" className="bento-card bento-card-link p-6 space-y-2">
            <AlertTriangle className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">Radar Bus-Factor</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Menandai dokumentasi usang (&gt;180 hari) dan pemelihara magang tunggal dengan kontrak
              &le; 30 hari dalam format cetak A4 Lanskap.
            </p>
          </Link>

          <Link href="/app/knowledge-transfer" className="bento-card bento-card-link p-6 space-y-2 md:col-span-2 lg:col-span-3">
            <BookMarked className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">Repositori Knowledge Transfer</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Kumpulan dokumen hasil penelitian, artikel teknis, laporan proyek, dan studi kasus SOP output magang PT GSI lintas divisi &amp; kohort.
            </p>
          </Link>
        </section>
      </main>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Kembali ke atas"
        className="no-print fixed right-6 bottom-6 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] p-3 shadow-md hover:border-[var(--accent)]"
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </div>
  );
}

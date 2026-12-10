'use client';

import Link from 'next/link';
import { ArrowLeft, FileSpreadsheet } from 'lucide-react';
import { HexPicker } from '@/components/workspace/HexPicker';

export default function VaultPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <main className="wrap py-8 space-y-6">
        <Link href="/app" className="inline-flex items-center gap-2 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]">
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Ruang Kerja</span>
        </Link>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold">Brankas Aset &amp; Templat Perusahaan</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Templat resmi divisi, ekspor `.xlsx` asli dengan validasi Dry-Run, dan tag divisi WCAG HEX.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="bento-card p-5 space-y-3">
            <FileSpreadsheet className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-base font-semibold">Matriks Kesiapan &amp; Serah Terima Gelombang (.xlsx)</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Divalidasi secara native di Node.js melalui verifikasi skema Dry-Run sebelum pengunduhan workbook.
            </p>
            <div className="font-mono-tech text-xs text-[var(--ink-muted)]">
              POST /api/v1/assets/xlsx-dry-run
            </div>
          </div>

          <HexPicker />
        </div>
      </main>
    </div>
  );
}

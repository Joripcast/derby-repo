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
          <span>Back to Workspace</span>
        </Link>

        <div className="space-y-1">
          <h1 className="text-2xl font-bold">Corporate Asset &amp; Template Vault</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Division-approved templates, native `.xlsx` Dry-Run exports, and WCAG HEX division tags.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="bento-card p-5 space-y-3">
            <FileSpreadsheet className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-base font-semibold">Cohort Handover &amp; Readiness Matrix (.xlsx)</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Validated natively in Node.js via Dry-Run schema verification before workbook export.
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

'use client';

import Link from 'next/link';
import { ArrowLeft, BadgeCheck, Pin, ThumbsUp } from 'lucide-react';

const SEED_ADRS = [
  {
    code: 'ADR-001',
    title: 'Lapisan Data Hibrida PostgreSQL 18 (Prisma ORM + pg.Pool tsvector)',
    decision: 'Gunakan Prisma untuk skema/CRUD dan pg.Pool berparameter ($1, $2) untuk FTS GIN tsvector.',
    verified: true,
    pinned: true,
    upvotes: 12,
  },
];

export default function AdrsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <main className="wrap py-8 space-y-6">
        <Link href="/app" className="inline-flex items-center gap-2 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]">
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Ruang Kerja</span>
        </Link>

        <div className="space-y-1">
          <span className="font-mono-tech text-xs text-[var(--accent)]">FASE 2 · TANYA JAWAB TERVERIFIKASI</span>
          <h1 className="text-2xl font-bold">Catatan Keputusan Arsitektur (ADR)</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Catatan pemecahan masalah terverifikasi Mentor, alokasi port, dan klarifikasi SOP.
          </p>
        </div>

        <div className="space-y-4">
          {SEED_ADRS.map((adr) => (
            <article key={adr.code} className="bento-card p-6 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono-tech rounded bg-[var(--bg)] px-2.5 py-1 text-xs font-semibold text-[var(--accent)]">
                    {adr.code}
                  </span>
                  <h2 className="text-lg font-semibold">{adr.title}</h2>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  {adr.pinned && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-[var(--border)] px-2.5 py-0.5">
                      <Pin className="h-3 w-3 text-[var(--accent)]" />
                      Disematkan
                    </span>
                  )}
                  {adr.verified && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-medium text-emerald-700 dark:text-emerald-300">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      MENTOR_VERIFIED
                    </span>
                  )}
                </div>
              </div>
              <p className="text-sm text-[var(--ink-muted)]">{adr.decision}</p>
              <div className="inline-flex items-center gap-1.5 font-mono-tech text-xs text-[var(--ink-muted)]">
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>{adr.upvotes} dukungan</span>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

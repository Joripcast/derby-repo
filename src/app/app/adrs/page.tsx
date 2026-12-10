'use client';

import Link from 'next/link';
import { ArrowLeft, BadgeCheck, Pin, ThumbsUp } from 'lucide-react';

const SEED_ADRS = [
  {
    code: 'ADR-001',
    title: 'Hybrid PostgreSQL 18 Data Layer (Prisma ORM + pg.Pool tsvector)',
    decision: 'Use Prisma for schema/CRUD and parameterized pg.Pool ($1, $2) for GIN tsvector FTS.',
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
          <span>Back to Workspace</span>
        </Link>

        <div className="space-y-1">
          <span className="font-mono-tech text-xs text-[var(--accent)]">PHASE 2 · SOLVED-ONCE Q&amp;A</span>
          <h1 className="text-2xl font-bold">Architecture Decision Records</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Mentor-verified troubleshooting records, port allocations, and SOP clarifications.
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
                      Pinned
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
                <span>{adr.upvotes} upvotes</span>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

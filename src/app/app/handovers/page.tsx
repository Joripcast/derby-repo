'use client';

import Link from 'next/link';
import { ArrowLeft, Lock, GitFork } from 'lucide-react';

const SEED_HANDOVERS = [
  {
    project: 'RAHMA',
    version: 'v2.0',
    status: 'VERIFIED_LOCKED',
    repoRef: 'https://git.gsi.co.id/digital-solution/rahma@v2.0',
    sectionsComplete: 4,
  },
  {
    project: 'PRESTON',
    version: 'v2.0',
    status: 'VERIFIED_LOCKED',
    repoRef: 'https://git.gsi.co.id/hcga/preston@v2.0',
    sectionsComplete: 4,
  },
];

export default function HandoversPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <main className="wrap py-8 space-y-6">
        <Link href="/app" className="inline-flex items-center gap-2 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]">
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Workspace</span>
        </Link>

        <div className="space-y-1">
          <span className="font-mono-tech text-xs text-[var(--accent)]">PHASE 3 · EXIT-HANDOVER GATE</span>
          <h1 className="text-2xl font-bold">VERIFIED &amp; LOCKED Handover Packets</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            4-section completeness gate (`repoRef`, `.env` runbook, credentials rotation, walkthrough).
            Locked packets return HTTP 422 on destructive edits; fork v2.0 for new cohorts.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {SEED_HANDOVERS.map((pkt) => (
            <article key={pkt.project} className="bento-card p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold">{pkt.project} ({pkt.version})</h2>
                  <p className="font-mono-tech text-xs text-[var(--ink-muted)]">{pkt.repoRef}</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 font-mono-tech text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  <Lock className="h-3.5 w-3.5" />
                  {pkt.status}
                </span>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs">
                <span className="font-mono-tech text-[var(--ink-muted)]">
                  Mandatory Sections: {pkt.sectionsComplete}/4
                </span>
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent)]">
                  <GitFork className="h-3.5 w-3.5" />
                  Fork v2.1 Successor
                </span>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

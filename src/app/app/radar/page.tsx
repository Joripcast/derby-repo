'use client';

import Link from 'next/link';
import { ArrowLeft, AlertTriangle, Printer } from 'lucide-react';

const SAMPLE_ALERTS = [
  {
    project: 'Legacy Invoice Sync',
    division: 'FIN',
    riskType: 'STALE_DOCS',
    detail: 'Documentation unverified for 214 days (> 180d threshold).',
  },
  {
    project: 'Intern Attendance Bot',
    division: 'HCGA',
    riskType: 'BUS_FACTOR_CRITICAL',
    detail: 'Sole intern maintainer contract ends in 24 days with no VERIFIED & LOCKED handover.',
  },
];

export default function RadarPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <main className="wrap py-8 space-y-6">
        <div className="no-print flex items-center justify-between">
          <Link href="/app" className="inline-flex items-center gap-2 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Workspace</span>
          </Link>
          <button
            type="button"
            onClick={() => window.print()}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold"
          >
            <Printer className="h-4 w-4" />
            <span>Print A4 Landscape Report</span>
          </button>
        </div>

        <div className="space-y-1">
          <span className="font-mono-tech text-xs text-[var(--accent)]">PHASE 3 · GOVERNANCE RADAR</span>
          <h1 className="text-2xl font-bold">Knowledge Health &amp; Bus-Factor Radar</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Flags active systems with stale documentation (&gt; 180 days) or sole intern maintainers
            expiring within 30 days.
          </p>
        </div>

        <div className="space-y-4">
          {SAMPLE_ALERTS.map((alert) => (
            <article key={alert.project} className="bento-card print-landscape p-5 flex items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-[var(--accent)]" />
                  <h2 className="text-base font-semibold">{alert.project}</h2>
                  <span className="font-mono-tech text-xs text-[var(--ink-muted)]">· {alert.division}</span>
                </div>
                <p className="text-sm text-[var(--ink-muted)]">{alert.detail}</p>
              </div>
              <span className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-medium">
                {alert.riskType}
              </span>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

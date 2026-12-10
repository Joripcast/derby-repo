'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { ModePolosan } from '@/components/print/ModePolosan';

const SAMPLE_STEPS = [
  { id: '1', title: 'Install Node.js 22 LTS & verify npm run typecheck', required: true },
  { id: '2', title: 'Reserve local ports (:3000 DERBY, :3001 RAHMA, :3002 PRESTON)', required: true },
  { id: '3', title: 'Apply PostgreSQL 18 schema & tsvector GIN triggers', required: true },
];

export default function PlaybooksPage() {
  const [checked, setChecked] = useState<Record<string, boolean>>({ '1': true });
  const doneCount = Object.values(checked).filter(Boolean).length;
  const pct = Math.round((doneCount / SAMPLE_STEPS.length) * 100);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <main className="wrap py-8 space-y-6">
        <div className="no-print flex items-center justify-between">
          <Link href="/app" className="inline-flex items-center gap-2 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]">
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Workspace</span>
          </Link>
          <span className="font-mono-tech text-sm font-semibold text-[var(--accent)]">
            Readiness: {pct}%
          </span>
        </div>

        <ModePolosan title="Digital Solution Stack & Local Ports (ITDT · MBKM)">
          <div className="no-print h-2 w-full overflow-hidden rounded-full bg-[var(--bg)]">
            <div className="h-full bg-[var(--accent)] transition-all" style={{ width: `${pct}%` }} />
          </div>
          <ul className="space-y-2.5">
            {SAMPLE_STEPS.map((step) => (
              <li key={step.id}>
                <label className="flex cursor-pointer items-center gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-3 text-sm">
                  <input
                    type="checkbox"
                    checked={Boolean(checked[step.id])}
                    onChange={() =>
                      setChecked((prev) => ({ ...prev, [step.id]: !prev[step.id] }))
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                  <span>{step.title}</span>
                </label>
              </li>
            ))}
          </ul>
        </ModePolosan>
      </main>
    </div>
  );
}

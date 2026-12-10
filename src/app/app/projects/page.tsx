'use client';

import Link from 'next/link';
import { ArrowLeft, GitBranch, ExternalLink } from 'lucide-react';

const FLAGSHIP_PROJECTS = [
  {
    name: 'RAHMA',
    version: 'v2.0',
    cohort: 'Produksi Gelombang 2',
    division: 'ITDT',
    status: 'ACTIVE_PRODUCTION',
    ports: [':3456', ':5432'],
    stack: ['Next.js 16', 'PostgreSQL 18', 'Prisma', 'Tailwind v4'],
    handover: 'VERIFIED_LOCKED',
  },
  {
    name: 'PRESTON',
    version: 'v2.0',
    cohort: 'Produksi Gelombang 2',
    division: 'HCGA',
    status: 'ACTIVE_PRODUCTION',
    ports: [':3000', ':5432'],
    stack: ['Next.js 16', 'PostgreSQL 18', 'pg.Pool', 'Outbox'],
    handover: 'VERIFIED_LOCKED',
  },
];

export default function ProjectsPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <main className="wrap py-8 space-y-6">
        <Link href="/app" className="inline-flex items-center gap-2 text-sm text-[var(--ink-muted)] hover:text-[var(--ink)]">
          <ArrowLeft className="h-4 w-4" />
          <span>Kembali ke Ruang Kerja</span>
        </Link>

        <div className="space-y-1">
          <span className="font-mono-tech text-xs text-[var(--accent)]">FASE 2 · TONGKAT ESTAFET</span>
          <h1 className="text-2xl font-bold">Registri Silsilah Proyek</h1>
          <p className="text-sm text-[var(--ink-muted)]">
            Kartu proyek lintas gelombang magang, alokasi port lokal/produksi, dan tolok ukur unggulan Triad.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {FLAGSHIP_PROJECTS.map((proj) => (
            <article key={proj.name} className="bento-card bento-card-link p-6 space-y-4">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-xl font-bold">{proj.name}</h2>
                    <span className="font-mono-tech rounded bg-[var(--bg)] px-2 py-0.5 text-xs">
                      {proj.version}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)]">{proj.cohort} · {proj.division}</p>
                </div>
                <span className="font-mono-tech rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                  {proj.status}
                </span>
              </div>

              <div className="flex flex-wrap gap-2">
                {proj.stack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-xs"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border)] pt-3 text-xs">
                <div className="font-mono-tech text-[var(--ink-muted)]">
                  Port: {proj.ports.join(', ')}
                </div>
                <div className="inline-flex items-center gap-1.5 font-mono-tech text-[var(--accent)]">
                  <GitBranch className="h-3.5 w-3.5" />
                  <span>{proj.handover}</span>
                  <ExternalLink className="h-3 w-3" />
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}

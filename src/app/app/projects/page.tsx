'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowLeft, GitBranch, ExternalLink, Activity } from 'lucide-react';

interface TelemetryState {
  rahma: { status: 'Operational' | 'Degraded'; latencyMs: number | null };
  preston: { status: 'Operational' | 'Degraded'; latencyMs: number | null };
}

const FLAGSHIP_PROJECTS = [
  {
    key: 'rahma' as const,
    name: 'RAHMA',
    version: 'v2.0',
    cohort: 'Produksi Gelombang 2',
    division: 'ITDT',
    status: 'ACTIVE_PRODUCTION',
    ports: [':3456', ':5432'],
    stack: ['Next.js 16', 'PostgreSQL 18', 'Prisma', 'Tailwind v4'],
    handover: 'VERIFIED_LOCKED',
    archNote: 'Hub Analitik KPI & Mitigasi Risiko PICA (< 85%).',
  },
  {
    key: 'preston' as const,
    name: 'PRESTON',
    version: 'v2.0',
    cohort: 'Produksi Gelombang 2',
    division: 'HCGA',
    status: 'ACTIVE_PRODUCTION',
    ports: [':3000', ':5432'],
    stack: ['Next.js 16', 'PostgreSQL 18', 'pg.Pool', 'Outbox'],
    handover: 'VERIFIED_LOCKED',
    archNote: 'Rekrutmen, Kontrak H-30, Kanban & Otomasi Nirkertas.',
  },
];

export default function ProjectsPage() {
  const [telemetry, setTelemetry] = useState<TelemetryState | null>(null);

  useEffect(() => {
    let active = true;
    async function poll() {
      try {
        const res = await fetch('/api/v1/projects/health', { cache: 'no-store' });
        if (res.ok && active) {
          const data = (await res.json()) as { telemetry: TelemetryState };
          setTelemetry(data.telemetry);
        }
      } catch {
        // abaikan jika jaringan belum siap
      }
    }
    void poll();
    const timer = setInterval(() => void poll(), 15_000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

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
            Kartu proyek lintas gelombang magang, alokasi port, dokumentasi arsitektur, dan telemetri
            kesehatan produksi langsung.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {FLAGSHIP_PROJECTS.map((proj) => {
            const live = telemetry?.[proj.key];
            const isOperational = live?.status === 'Operational';

            return (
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
                  <div className="flex flex-col items-end gap-1.5">
                    <span className="font-mono-tech rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      {proj.status}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono-tech text-[11px] font-medium ${
                        isOperational
                          ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          : 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                      }`}
                    >
                      <Activity className="h-3 w-3" />
                      <span>
                        {live ? `${live.status}${live.latencyMs !== null ? ` (${live.latencyMs}ms)` : ''}` : 'Memeriksa /api/health...'}
                      </span>
                    </span>
                  </div>
                </div>

                <p className="text-xs text-[var(--ink-muted)]">{proj.archNote}</p>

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
            );
          })}
        </div>
      </main>
    </div>
  );
}

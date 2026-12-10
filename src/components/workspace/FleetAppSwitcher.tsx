'use client';

import { useState } from 'react';
import { LayoutGrid, ExternalLink } from 'lucide-react';

const FLEET_APPS = [
  {
    id: 'RAHMA',
    label: 'RAHMA',
    subtitle: 'KPI & PICA Governance',
    color: '#0084D1',
    fallbackUrl: 'http://localhost:3456',
    active: false,
  },
  {
    id: 'PRESTON',
    label: 'PRESTON',
    subtitle: 'Rekrutmen & Kontrak',
    color: '#0A7B83',
    fallbackUrl: 'http://localhost:3000',
    active: false,
  },
  {
    id: 'DERBY',
    label: 'DERBY',
    subtitle: 'Basis Pengetahuan',
    color: '#D97706',
    fallbackUrl: '/app',
    active: true,
  },
] as const;

export function FleetAppSwitcher() {
  const [open, setOpen] = useState(false);
  const [loadingTarget, setLoadingTarget] = useState<string | null>(null);

  async function handleSwitch(target: 'RAHMA' | 'PRESTON', fallbackUrl: string) {
    setLoadingTarget(target);
    try {
      const res = await fetch('/api/auth/sso-handoff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target }),
      });
      if (res.ok) {
        const data = (await res.json()) as { consumeUrl: string };
        window.open(data.consumeUrl, '_blank', 'noopener,noreferrer');
        return;
      }
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    } catch {
      window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
    } finally {
      setLoadingTarget(null);
      setOpen(false);
    }
  }

  return (
    <div className="no-print relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="GSI Fleet App Switcher"
        className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)]"
      >
        <LayoutGrid className="h-3.5 w-3.5 text-[var(--accent)]" />
        <span>GSI Fleet</span>
      </button>

      {open && (
        <div className="absolute right-0 z-50 mt-2 w-72 rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)] p-2 shadow-xl">
          <div className="px-2.5 py-1.5 text-[11px] font-semibold tracking-wide text-[var(--ink-muted)]">
            TRIAD ARMADA PT GSI
          </div>
          <div className="space-y-1">
            {FLEET_APPS.map((app) =>
              app.active ? (
                <div
                  key={app.id}
                  className="flex items-center justify-between rounded-[10px] border border-amber-600/30 bg-[var(--bg)] px-3 py-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: app.color }}
                    />
                    <div>
                      <div className="text-xs font-bold text-[var(--ink)]">{app.label}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{app.subtitle}</div>
                    </div>
                  </div>
                  <span
                    className="font-mono-tech rounded-full px-2 py-0.5 text-[10px] font-semibold text-white"
                    style={{ backgroundColor: app.color }}
                  >
                    Aktif
                  </span>
                </div>
              ) : (
                <button
                  key={app.id}
                  type="button"
                  disabled={loadingTarget === app.id}
                  onClick={() => handleSwitch(app.id, app.fallbackUrl)}
                  className="flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left hover:bg-[var(--bg)]"
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: app.color }}
                    />
                    <div>
                      <div className="text-xs font-semibold text-[var(--ink)]">{app.label}</div>
                      <div className="text-[11px] text-[var(--ink-muted)]">{app.subtitle}</div>
                    </div>
                  </div>
                  <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-muted)]" />
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

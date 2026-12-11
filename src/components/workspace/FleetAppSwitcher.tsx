'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ExternalLink, Grid3x3, Loader2, LogOut } from 'lucide-react';
import type { Role } from '@prisma/client';
import {
  getFleetRolesForCanonical,
  mapDerbyRoleToCanonical,
} from '@/lib/canonical-rbac';

interface FleetUrls {
  RAHMA: string;
  PRESTON: string;
  DERBY: string;
}

const FLEET_APPS = [
  {
    id: 'RAHMA' as const,
    label: 'RAHMA',
    subtitle: 'KPI Governance & Mitigasi PICA',
    color: '#0084D1',
    active: false,
  },
  {
    id: 'PRESTON' as const,
    label: 'PRESTON',
    subtitle: 'Rekrutmen, Kontrak & Kanban',
    color: '#0A7B83',
    active: false,
  },
  {
    id: 'DERBY' as const,
    label: 'DERBY',
    subtitle: 'Knowledge & Handover Vault',
    color: '#D9810D',
    active: true,
  },
];

export async function launchDerbyFleetSso(
  target: 'RAHMA' | 'PRESTON'
): Promise<void> {
  const res = await fetch('/api/auth/sso-handoff', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ target }),
  });
  if (!res.ok) {
    throw new Error(`Gagal membuat token SSO ke ${target}`);
  }
  const data = (await res.json()) as { consumeUrl: string };
  window.location.assign(data.consumeUrl);
}

export function FleetAppSwitcher() {
  const router = useRouter();
  const [phase4Enabled, setPhase4Enabled] = useState(false);
  const [userRole, setUserRole] = useState<Role>('INTERN');
  const [fleetUrls, setFleetUrls] = useState<FleetUrls | null>(null);
  const [open, setOpen] = useState(false);
  const [loadingTarget, setLoadingTarget] = useState<string | null>(null);
  const [health, setHealth] = useState<
    Record<'RAHMA' | 'PRESTON' | 'DERBY', 'online' | 'offline' | 'checking'>
  >({
    RAHMA: 'checking',
    PRESTON: 'checking',
    DERBY: 'online',
  });
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch('/api/auth/config')
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg?.phase4Enabled) {
          setPhase4Enabled(true);
          if (cfg.currentUserRole) setUserRole(cfg.currentUserRole as Role);
          if (cfg.fleetUrls) setFleetUrls(cfg.fleetUrls as FleetUrls);
        }
      })
      .catch(() => {});
  }, []);

  const probeHealth = useCallback(async () => {
    try {
      const mRes = await fetch('/api/v1/fleet/manifest', {
        signal: AbortSignal.timeout(2200),
      });
      if (mRes.ok) {
        const mJson = (await mRes.json()) as {
          data?: {
            apps?: Array<{
              id: 'RAHMA' | 'PRESTON' | 'DERBY';
              health?: { ok?: boolean };
            }>;
          };
        };
        const apps = mJson?.data?.apps;
        if (Array.isArray(apps) && apps.length > 0) {
          const next: Record<'RAHMA' | 'PRESTON' | 'DERBY', 'online' | 'offline'> = {
            RAHMA: 'offline',
            PRESTON: 'offline',
            DERBY: 'online',
          };
          for (const a of apps) {
            if (a.id in next) {
              next[a.id] = a.health?.ok ? 'online' : 'offline';
            }
          }
          setHealth(next);
          return;
        }
      }
    } catch {
      // Fallback to direct /api/health probes
    }

    const urls: FleetUrls = fleetUrls ?? {
      RAHMA: 'http://localhost:3456',
      PRESTON: 'http://localhost:3000',
      DERBY: window.location.origin,
    };
    const next: Record<'RAHMA' | 'PRESTON' | 'DERBY', 'online' | 'offline'> = {
      RAHMA: 'offline',
      PRESTON: 'offline',
      DERBY: 'online',
    };
    await Promise.all(
      (['RAHMA', 'PRESTON', 'DERBY'] as const).map(async (appId) => {
        const base = String(urls[appId] || '').replace(/\/+$/, '');
        if (!base) return;
        try {
          const res = await fetch(`${base}/api/health`, {
            signal: AbortSignal.timeout(1800),
          });
          next[appId] = res.ok ? 'online' : 'offline';
        } catch {
          next[appId] = 'offline';
        }
      })
    );
    setHealth(next);
  }, [fleetUrls]);

  useEffect(() => {
    if (!phase4Enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.shiftKey && e.key.toLowerCase() === 'g') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [phase4Enabled]);

  useEffect(() => {
    if (open && phase4Enabled) {
      void probeHealth();
    }
  }, [open, phase4Enabled, probeHealth]);

  if (!phase4Enabled) return null;

  const roleBadges = getFleetRolesForCanonical(
    mapDerbyRoleToCanonical(userRole)
  );

  async function handleSwitch(target: 'RAHMA' | 'PRESTON') {
    setLoadingTarget(target);
    try {
      await launchDerbyFleetSso(target);
    } catch {
      setLoadingTarget(null);
      setOpen(false);
    }
  }

  async function handleGlobalLogout() {
    try {
      await fetch('/api/auth/logout?global=1', { method: 'POST' });
    } finally {
      setOpen(false);
      router.push('/');
      router.refresh();
    }
  }

  return (
    <div ref={containerRef} className="no-print relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="GSI Fleet App Switcher"
        title="GSI Fleet App Switcher (Alt+Shift+G)"
        className="inline-flex items-center gap-2 rounded-[14px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-semibold text-[var(--ink)] hover:border-[var(--accent)] cursor-pointer"
      >
        <Grid3x3 className="h-3.5 w-3.5 text-[#D9810D]" />
        <span>GSI Fleet</span>
        <kbd className="font-mono-tech text-[10px] px-1.5 py-0.5 rounded border border-[var(--border)] opacity-75">
          Alt+Shift+G
        </kbd>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="GSI Fleet Applications"
          className="absolute right-0 z-50 mt-2 w-80 rounded-[16px] border border-[var(--border)] bg-[var(--surface-elevated)] p-2.5 shadow-xl space-y-2"
        >
          <div className="flex items-center justify-between px-1.5">
            <span className="font-mono-tech text-[10.5px] font-bold tracking-wide text-[var(--ink-muted)] uppercase">
              GSI Fleet Workspace
            </span>
            <span className="font-mono-tech text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-[#D9810D]">
              SSO 60d
            </span>
          </div>

          <div className="space-y-1.5">
            {FLEET_APPS.map((app) => {
              const status = health[app.id];
              return (
                <button
                  key={app.id}
                  type="button"
                  role="menuitem"
                  disabled={Boolean(loadingTarget)}
                  onClick={() => {
                    if (app.id === 'DERBY') {
                      setOpen(false);
                      return;
                    }
                    void handleSwitch(app.id);
                  }}
                  style={{ borderLeftColor: app.color }}
                  className={`flex w-full items-center justify-between rounded-[14px] border border-l-4 px-3 py-2 text-left transition ${
                    app.active
                      ? 'bg-amber-500/10 border-amber-500/30'
                      : 'border-[var(--border)] hover:bg-[var(--bg)] cursor-pointer'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="text-xs font-bold"
                        style={{ color: app.color }}
                      >
                        {app.label}
                      </span>
                      <span
                        title={
                          status === 'online'
                            ? 'Layanan aktif'
                            : status === 'checking'
                              ? 'Memeriksa status...'
                              : 'Layanan tidak merespons'
                        }
                        className={`h-2 w-2 rounded-full ${
                          status === 'online'
                            ? 'bg-emerald-500'
                            : status === 'checking'
                              ? 'bg-slate-400'
                              : 'bg-amber-500'
                        }`}
                      />
                    </div>
                    <div className="text-[11px] text-[var(--ink-muted)] truncate">
                      {app.subtitle}
                    </div>
                    <span className="mt-1 inline-block rounded border border-[var(--border)] bg-[var(--bg)] px-1.5 py-0.5 font-mono-tech text-[10px] font-bold text-[var(--ink)]">
                      {roleBadges[app.id]}
                    </span>
                  </div>
                  {app.active ? (
                    <span className="shrink-0 rounded-full bg-[#D9810D] px-2 py-0.5 font-mono-tech text-[10px] font-bold text-white">
                      Aktif
                    </span>
                  ) : loadingTarget === app.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D9810D] shrink-0" />
                  ) : (
                    <ExternalLink className="h-3.5 w-3.5 text-[var(--ink-muted)] shrink-0" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="border-t border-[var(--border)] pt-1.5">
            <button
              type="button"
              onClick={() => void handleGlobalLogout()}
              className="flex w-full items-center justify-center gap-1.5 rounded-[10px] border border-red-500/30 bg-red-500/10 px-2.5 py-1.5 text-[11px] font-bold text-red-600 hover:bg-red-500/20 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar Serentak (Global Logout)</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

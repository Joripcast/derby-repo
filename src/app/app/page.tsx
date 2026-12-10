'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowUp, BookOpen, Download, Package, Sparkles, WifiOff, GitBranch, BadgeCheck, Lock, AlertTriangle } from 'lucide-react';
import { CommandPalette } from '@/components/workspace/CommandPalette';
import { UserAvatar } from '@/components/workspace/UserAvatar';

export default function WorkspaceHomePage() {
  const [isOffline, setIsOffline] = useState(false);
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reset') === '1') {
      setShowTour(true);
    }
    const updateNet = () => setIsOffline(!navigator.onLine);
    updateNet();
    window.addEventListener('online', updateNet);
    window.addEventListener('offline', updateNet);
    return () => {
      window.removeEventListener('online', updateNet);
      window.removeEventListener('offline', updateNet);
    };
  }, []);

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header className="no-print border-b border-[var(--border)] bg-[var(--surface)]">
        <div className="wrap flex h-16 items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link href="/" className="text-xl font-bold tracking-tight">
              Derby
            </Link>
            <span className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-0.5 text-xs text-[var(--ink-muted)]">
              PHASE 1
            </span>
          </div>
          <div className="flex items-center gap-3">
            <CommandPalette />
            <a
              href="/api/v1/workspace/export"
              className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-medium hover:border-[var(--accent)]"
            >
              <Download className="h-3.5 w-3.5 text-[var(--accent)]" />
              <span>Export .JSON</span>
            </a>
            <UserAvatar />
          </div>
        </div>
      </header>

      <main className="wrap py-8 space-y-6">
        {isOffline && (
          <div className="flex items-center gap-2 rounded-[12px] border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm">
            <WifiOff className="h-4 w-4 text-[var(--accent)]" />
            <span>Offline mode detected. Cached UI remains readable; mutations require network.</span>
          </div>
        )}

        {/* Role Context Strip */}
        <section className="bento-card flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <div className="font-mono-tech text-xs text-[var(--accent)]">ROLE CONTEXT STRIP</div>
            <h1 className="text-2xl font-bold">GSI Operational Workspace</h1>
            <p className="text-sm text-[var(--ink-muted)]">
              Quick shortcuts for Day-1 Playbooks, Corporate Asset Vault, and Ctrl+K Search.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/app/playbooks" className="btn-primary px-4 py-2 text-sm font-medium">
              Open Playbooks
            </Link>
            <Link
              href="/app/vault"
              className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium hover:border-[var(--accent)]"
            >
              Open Asset Vault
            </Link>
          </div>
        </section>

        {showTour && (
          <section className="bento-card border-[var(--accent)] p-5 space-y-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent)]">
                <Sparkles className="h-4 w-4" />
                Quick Tutorial (?reset=1)
              </span>
              <button
                type="button"
                onClick={() => setShowTour(false)}
                className="text-xs text-[var(--ink-muted)] hover:text-[var(--ink)]"
              >
                Dismiss
              </button>
            </div>
            <p className="text-sm text-[var(--ink-muted)]">
              1) Press <kbd className="font-mono-tech rounded bg-[var(--bg)] px-1.5 py-0.5">Ctrl+K</kbd> to
              search across all playbooks and ports. 2) Complete Day-1 Survival Playbooks. 3) Print
              checklists cleanly with Mode Polosan.
            </p>
          </section>
        )}

        <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Link href="/app/playbooks" className="bento-card bento-card-link p-6 space-y-2">
            <BookOpen className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">Day-1 Survival Playbooks</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Division &amp; cohort onboarding checklists (`GSI_REGULER`, `MBKM`, `KEMNAKER`) with
              real-time Mentor readiness tracking.
            </p>
          </Link>

          <Link href="/app/vault" className="bento-card bento-card-link p-6 space-y-2">
            <Package className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">Corporate Asset &amp; Template Vault</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Native `.xlsx` reporting templates with Dry-Run validation, SQL snippets, and WCAG
              HEX division tag studio.
            </p>
          </Link>

          <Link href="/app/projects" className="bento-card bento-card-link p-6 space-y-2">
            <GitBranch className="h-5 w-5 text-[var(--rahma)]" />
            <h2 className="text-lg font-semibold">Project Lineage Registry</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Relay Baton Project Cards across cohorts, allocated ports, and flagship RAHMA/PRESTON
              benchmarks.
            </p>
          </Link>

          <Link href="/app/adrs" className="bento-card bento-card-link p-6 space-y-2">
            <BadgeCheck className="h-5 w-5 text-[var(--rahma)]" />
            <h2 className="text-lg font-semibold">ADRs &amp; Verified Q&amp;A</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Mentor-verified Architecture Decision Records and solved-once operational answers.
            </p>
          </Link>

          <Link href="/app/handovers" className="bento-card bento-card-link p-6 space-y-2">
            <Lock className="h-5 w-5 text-[var(--preston)]" />
            <h2 className="text-lg font-semibold">Exit-Handover Gate</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              VERIFIED &amp; LOCKED pre-exit handover packets with HTTP 422 immutability and v2.0
              cohort forks.
            </p>
          </Link>

          <Link href="/app/radar" className="bento-card bento-card-link p-6 space-y-2">
            <AlertTriangle className="h-5 w-5 text-[var(--accent)]" />
            <h2 className="text-lg font-semibold">Bus-Factor Radar</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              Flags stale docs (&gt;180d) and sole intern maintainers expiring within 30 days with
              A4 Landscape print.
            </p>
          </Link>
        </section>
      </main>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        aria-label="Scroll to top"
        className="no-print fixed right-6 bottom-6 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] p-3 shadow-md hover:border-[var(--accent)]"
      >
        <ArrowUp className="h-4 w-4" />
      </button>
    </div>
  );
}

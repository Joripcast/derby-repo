'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Moon, Sun, BookOpen, FolderGit2, ShieldCheck, Package, ExternalLink } from 'lucide-react';
import { launchDerbyFleetSso } from './FleetAppSwitcher';

interface SearchResultItem {
  entityType: 'PLAYBOOK' | 'PROJECT' | 'ADR' | 'ASSET';
  id: string;
  codeOrSlug: string;
  title: string;
}

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResultItem[]>([]);
  const [isDark, setIsDark] = useState(false);
  const [phase4Enabled, setPhase4Enabled] = useState(false);
  const router = useRouter();

  useEffect(() => {
    fetch('/api/auth/config')
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg?.phase4Enabled) setPhase4Enabled(true);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (!open || query.trim().length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/v1/search?q=${encodeURIComponent(query.trim())}&limit=10`);
        if (res.ok) {
          const data = (await res.json()) as { results: SearchResultItem[] };
          setResults(data.results ?? []);
        }
      } catch {
        setResults([]);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [open, query]);

  const toggleTheme = () => {
    const next = !isDark;
    document.documentElement.classList.toggle('dark', next);
    localStorage.setItem('derby-theme', next ? 'dark' : 'light');
    setIsDark(next);
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="no-print inline-flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink-muted)] hover:border-[var(--accent)]"
        aria-label="Buka Palet Perintah"
      >
        <Search className="h-4 w-4" />
        <span>Cari DERBY</span>
        <kbd className="font-mono-tech rounded bg-[var(--bg)] px-1.5 py-0.5 text-xs">Ctrl+K</kbd>
      </button>
    );
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-950/50 p-4 pt-20 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Palet Perintah"
    >
      <div className="w-full max-w-xl overflow-hidden rounded-[16px] border border-[var(--border)] bg-[var(--surface-elevated)] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[var(--border)] px-4 py-3">
          <Search className="h-4 w-4 text-[var(--accent)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari panduan, port (:3456), ADR, atau proyek..."
            className="w-full bg-transparent text-sm text-[var(--ink)] outline-none placeholder:text-[var(--ink-muted)]"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="font-mono-tech rounded px-2 py-1 text-xs text-[var(--ink-muted)] hover:bg-[var(--bg)]"
          >
            ESC
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-3 space-y-2">
          {results.length > 0 ? (
            results.map((hit) => (
              <button
                key={`${hit.entityType}-${hit.id}`}
                type="button"
                onClick={() => {
                  setOpen(false);
                  const routeMap = {
                    PLAYBOOK: '/app/playbooks',
                    PROJECT: '/app/projects',
                    ADR: '/app/adrs',
                    ASSET: '/app/vault',
                  };
                  router.push(routeMap[hit.entityType]);
                }}
                className="flex w-full items-center justify-between rounded-[10px] px-3 py-2 text-left text-sm hover:bg-[var(--bg)]"
              >
                <span className="font-medium text-[var(--ink)]">{hit.title}</span>
                <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
                  {hit.entityType} · {hit.codeOrSlug}
                </span>
              </button>
            ))
          ) : (
            <div className="grid grid-cols-2 gap-2 text-sm">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push('/app/playbooks');
                }}
                className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] p-2.5 text-left hover:border-[var(--accent)]"
              >
                <BookOpen className="h-4 w-4 text-[var(--accent)]" />
                <span>Buka Panduan Hari-1</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push('/app/knowledge-transfer');
                }}
                className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] p-2.5 text-left hover:border-[var(--accent)]"
              >
                <BookOpen className="h-4 w-4 text-[var(--accent)]" />
                <span>Repositori Knowledge Transfer</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push('/app/vault');
                }}
                className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] p-2.5 text-left hover:border-[var(--accent)]"
              >
                <Package className="h-4 w-4 text-[var(--accent)]" />
                <span>Buka Brankas Aset</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  router.push('/app');
                }}
                className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] p-2.5 text-left hover:border-[var(--accent)]"
              >
                <FolderGit2 className="h-4 w-4 text-[var(--accent)]" />
                <span>Ke Ruang Kerja</span>
              </button>
              <button
                type="button"
                onClick={toggleTheme}
                className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] p-2.5 text-left hover:border-[var(--accent)]"
              >
                {isDark ? (
                  <Sun className="h-4 w-4 text-[var(--accent)]" />
                ) : (
                  <Moon className="h-4 w-4 text-[var(--accent)]" />
                )}
                <span>Ganti ke Mode {isDark ? 'Terang' : 'Gelap Nyaman'}</span>
              </button>
              {phase4Enabled && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      void launchDerbyFleetSso('RAHMA');
                    }}
                    className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] p-2.5 text-left hover:border-[#0084D1]"
                  >
                    <ExternalLink className="h-4 w-4 text-[#0084D1]" />
                    <span>Buka RAHMA (SSO)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      void launchDerbyFleetSso('PRESTON');
                    }}
                    className="flex items-center gap-2 rounded-[10px] border border-[var(--border)] p-2.5 text-left hover:border-[#0A7B83]"
                  >
                    <ExternalLink className="h-4 w-4 text-[#0A7B83]" />
                    <span>Buka PRESTON (SSO)</span>
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[var(--border)] bg-[var(--bg)] px-4 py-2 text-xs text-[var(--ink-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
            Pencarian PostgreSQL 18 tsvector + GIN
          </span>
          <span className="font-mono-tech">Derby v1</span>
        </div>
      </div>
    </div>
  );
}

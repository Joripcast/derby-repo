import Link from 'next/link';
import { ArrowRight, BookOpen, Lock, Search } from 'lucide-react';
import { Simulations } from '@/components/landing/Simulations';
import { FleetAppSwitcher } from '@/components/workspace/FleetAppSwitcher';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--ink)]">
      <header className="border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-xs">
        <div className="wrap flex h-16 items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="inline-block h-3 w-3 rounded-full bg-[var(--accent)]" />
            <span className="text-xl font-bold tracking-tight">Derby</span>
            <span className="font-mono-tech hidden text-xs text-[var(--ink-muted)] sm:inline">
              PT Global Service Indonesia
            </span>
          </div>
          <nav className="flex items-center gap-3 text-sm font-medium">
            <a href="#simulations" className="text-[var(--ink-muted)] hover:text-[var(--ink)]">
              Simulasi
            </a>
            <FleetAppSwitcher />
            <Link href="/app" className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm">
              <span>Buka Ruang Kerja</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          </nav>
        </div>
      </header>

      <main>
        {/* Layar 1: Hero tunggal pada layar pertama */}
        <section data-enter className="flex min-h-[calc(100vh-4rem)] items-center py-16">
          <div className="wrap grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="space-y-6 lg:col-span-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
                <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
                <span>Triad Armada GSI · Seluruh Fase Aktif</span>
              </div>
              <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
                Pusat Pengetahuan &amp; Serah Terima Operasional PT GSI
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-[var(--ink-muted)]">
                Hilangkan kehilangan memori institusi di setiap gelombang magang 3–6 bulan. Panduan
                Hari Pertama per divisi, pencarian teks penuh PostgreSQL instan, dan gerbang serah
                terima terkunci terintegrasi bersama PRESTON dan RAHMA.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/app/playbooks" className="btn-primary inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold">
                  <span>Buka Panduan Hari-1</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#simulations"
                  className="inline-flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] px-5 py-3 text-sm font-semibold hover:border-[var(--accent)]"
                >
                  <span>Jalankan Simulasi</span>
                </a>
              </div>
            </div>

            {/* Pratinjau UI produk nyata (app-frame) */}
            <div className="lg:col-span-6">
              <div className="bento-card overflow-hidden shadow-lg">
                <div className="flex items-center justify-between border-b border-[var(--border)] bg-[var(--bg)] px-4 py-2.5">
                  <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
                    derby://app/handovers/rahma-v2
                  </span>
                  <span className="font-mono-tech rounded bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    VERIFIED_LOCKED
                  </span>
                </div>
                <div className="grid gap-3 p-5 sm:grid-cols-3">
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5">
                    <BookOpen className="mb-2 h-4 w-4 text-[var(--accent)]" />
                    <div className="text-xs font-semibold">Panduan Hari-1</div>
                    <div className="font-mono-tech mt-1 text-xs text-[var(--ink-muted)]">ITDT · HCGA · OPS</div>
                  </div>
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5">
                    <Search className="mb-2 h-4 w-4 text-[var(--rahma)]" />
                    <div className="text-xs font-semibold">Pencarian tsvector</div>
                    <div className="font-mono-tech mt-1 text-xs text-[var(--ink-muted)]">Ctrl+K &lt; 150ms</div>
                  </div>
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--surface-elevated)] p-3.5">
                    <Lock className="mb-2 h-4 w-4 text-[var(--preston)]" />
                    <div className="text-xs font-semibold">Gerbang 422</div>
                    <div className="font-mono-tech mt-1 text-xs text-[var(--ink-muted)]">RAHMA + PRESTON</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Layar 2: Simulasi Interaktif */}
        <section id="simulations" className="border-t border-[var(--border)] py-20">
          <div className="wrap space-y-8">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-3xl font-bold tracking-tight">Simulasi Ruang Kerja Interaktif</h2>
              <p className="text-sm text-[var(--ink-muted)]">
                Uji gerbang imutabilitas serah terima DERBY, daftar periksa kesiapan Hari Pertama,
                perhitungan kontras WCAG HEX, dan matriks izin 5 peran RBAC langsung di peramban.
              </p>
            </div>
            <Simulations />
          </div>
        </section>
      </main>
    </div>
  );
}

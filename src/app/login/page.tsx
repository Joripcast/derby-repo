'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, KeyRound } from 'lucide-react';

export default function DerbyLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [staffordUrl, setStaffordUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/config')
      .then((r) => r.json())
      .then((cfg) => {
        if (cfg?.phase4Enabled) {
          const base = String(cfg?.fleetUrls?.STAFFORD || 'http://localhost:3002').replace(/\/+$/, '');
          const cb = `${window.location.origin}/api/auth/sso-callback`;
          setStaffordUrl(
            `${base}/api/sso/authorize?client_id=DERBY&redirect_uri=${encodeURIComponent(cb)}`
          );
        }
      })
      .catch(() => {});
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        setError('Email atau kata sandi tidak valid.');
        setLoading(false);
        return;
      }
      router.push('/app');
      router.refresh();
    } catch {
      setError('Gagal terhubung ke server autentikasi DERBY.');
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[var(--bg)] text-[var(--ink)] flex items-center justify-center p-4">
      <div className="w-full max-w-md bento-card p-7 space-y-5 shadow-lg">
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-block h-3 w-3 rounded-full bg-[#D97706]" />
            <span className="text-xl font-bold">Derby</span>
          </Link>
          <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
            PT GSI
          </span>
        </div>

        <div>
          <h1 className="text-xl font-bold">Masuk ke Workspace DERBY</h1>
          <p className="text-xs text-[var(--ink-muted)] mt-1">
            Direktori Pengetahuan, Playbooks &amp; Exit-Handover Gate.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@gsi.co.id"
              className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Kata Sandi</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-[12px] border border-[var(--border)] bg-[var(--bg)] px-3.5 py-2.5 text-sm"
            />
          </div>

          {error && (
            <div className="rounded-[12px] bg-red-600 px-3.5 py-2 text-xs font-semibold text-white">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-primary w-full inline-flex items-center justify-center gap-2 py-2.5 text-sm font-bold cursor-pointer disabled:opacity-60"
          >
            <span>{loading ? 'Memverifikasi...' : 'Masuk ke Ruang Kerja'}</span>
            <ArrowRight className="h-4 w-4" />
          </button>

          {staffordUrl && (
            <a
              href={staffordUrl}
              className="w-full inline-flex items-center justify-center gap-2 rounded-[12px] bg-[#4338CA] py-2.5 text-sm font-bold text-white hover:bg-[#3730A3] transition"
            >
              <KeyRound className="h-4 w-4" />
              <span>Masuk dengan STAFFORD (GSI Single Sign-On)</span>
            </a>
          )}
        </form>
      </div>
    </main>
  );
}

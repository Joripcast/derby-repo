'use client';

import { useState } from 'react';
import { Lock, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { evaluateWcagBadge } from '@/lib/wcag';

const RBAC_MATRIX = [
  { role: 'SUPER_ADMIN', playbooks: true, vault: true, verifyHandover: true, deleteLocked: false, radar: true },
  { role: 'HC_ADMIN', playbooks: true, vault: true, verifyHandover: true, deleteLocked: false, radar: true },
  { role: 'MENTOR', playbooks: true, vault: true, verifyHandover: true, deleteLocked: false, radar: true },
  { role: 'DIV_STAFF', playbooks: true, vault: true, verifyHandover: false, deleteLocked: false, radar: false },
  { role: 'INTERN', playbooks: true, vault: false, verifyHandover: false, deleteLocked: false, radar: false },
] as const;

export function Simulations() {
  // Simulasi 01: Alur VERIFIED & LOCKED vs HTTP 422
  const [handoverStatus, setHandoverStatus] = useState<'DRAFT' | 'PENDING_MENTOR_REVIEW' | 'VERIFIED_LOCKED'>('DRAFT');
  const [sim1Feedback, setSim1Feedback] = useState<string>('Paket serah terima siap ditinjau oleh Mentor.');

  // Simulasi 02: Daftar periksa Hari-1 & WCAG HEX
  const [steps, setSteps] = useState([
    { id: '1', label: 'Cadangkan port lokal (:3001 DERBY, :3456 RAHMA, :3000 PRESTON)', done: true },
    { id: '2', label: 'Terapkan skema PostgreSQL 18 & trigger GIN tsvector', done: false },
    { id: '3', label: 'Verifikasi .env SESSION_SECRET (minimal 64 karakter)', done: false },
  ]);
  const [badgeHex, setBadgeHex] = useState('#D9810D');
  const wcag = evaluateWcagBadge(badgeHex);
  const completedSteps = steps.filter((s) => s.done).length;
  const readiness = Math.round((completedSteps / steps.length) * 100);

  // Simulasi 03: Matriks Izin 5 Peran RBAC
  const [selectedRole, setSelectedRole] = useState<string>('MENTOR');

  return (
    <div className="space-y-8">
      {/* Simulasi 01 */}
      <div className="bento-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs font-medium text-[var(--accent)]">SIMULASI 01</span>
            <h3 className="text-xl font-semibold text-[var(--ink)]">Gerbang Serah Terima &amp; Kunci HTTP 422</h3>
          </div>
          <span className="font-mono-tech rounded-full border border-[var(--border)] bg-[var(--bg)] px-3 py-1 text-xs font-medium">
            {handoverStatus}
          </span>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => {
              setHandoverStatus('PENDING_MENTOR_REVIEW');
              setSim1Feedback('Dikirim ke Mentor untuk peninjauan dan verifikasi.');
            }}
            className="rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-4 py-2 text-sm font-medium hover:border-[var(--accent)]"
          >
            Ajukan Tinjauan
          </button>
          <button
            type="button"
            onClick={() => {
              setHandoverStatus('VERIFIED_LOCKED');
              setSim1Feedback('Terkunci dengan checksum SHA-256. Outbox diantrekan untuk PRESTON & RAHMA.');
            }}
            className="btn-primary inline-flex items-center gap-2 px-4 py-2 text-sm font-medium"
          >
            <Lock className="h-4 w-4" />
            <span>Kunci Serah Terima</span>
          </button>
          <button
            type="button"
            onClick={() => {
              if (handoverStatus === 'VERIFIED_LOCKED') {
                setSim1Feedback('HTTP 422 Unprocessable Entity: Paket VERIFIED & LOCKED bersifat permanen. Buat fork penerus v2.0.');
              } else {
                setSim1Feedback('HTTP 200 OK: Draf berhasil diperbarui.');
              }
            }}
            className="inline-flex items-center gap-2 rounded-[10px] border border-amber-600/40 px-4 py-2 text-sm font-medium text-[var(--ink)] hover:border-amber-600"
          >
            <ShieldAlert className="h-4 w-4 text-[var(--accent)]" />
            <span>Coba Sunting/Hapus</span>
          </button>
        </div>

        <p className="font-mono-tech rounded-[10px] bg-[var(--bg)] px-3.5 py-2.5 text-xs text-[var(--ink-muted)]">
          {sim1Feedback}
        </p>
      </div>

      {/* Simulasi 02 */}
      <div className="bento-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs font-medium text-[var(--accent)]">SIMULASI 02</span>
            <h3 className="text-xl font-semibold text-[var(--ink)]">Panduan Hari-1 &amp; Kontras WCAG HEX</h3>
          </div>
          <span className="font-mono-tech text-sm font-semibold text-[var(--accent)]">
            {readiness}% Siap
          </span>
        </div>

        <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--bg)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-200"
            style={{ width: `${readiness}%` }}
          />
        </div>

        <ul className="space-y-2">
          {steps.map((step) => (
            <li key={step.id}>
              <label className="flex cursor-pointer items-center gap-3 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3.5 py-2.5 text-sm">
                <input
                  type="checkbox"
                  checked={step.done}
                  onChange={() =>
                    setSteps((prev) =>
                      prev.map((s) => (s.id === step.id ? { ...s, done: !s.done } : s))
                    )
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
                <span className={step.done ? 'line-through text-[var(--ink-muted)]' : 'text-[var(--ink)]'}>
                  {step.label}
                </span>
              </label>
            </li>
          ))}
        </ul>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--border)] pt-4">
          <label className="flex items-center gap-3 text-sm">
            <span>HEX Divisi:</span>
            <input
              type="color"
              value={wcag.hex}
              onChange={(e) => setBadgeHex(e.target.value)}
              className="h-9 w-12 cursor-pointer rounded border border-[var(--border)]"
              aria-label="Simulasikan warna HEX divisi"
            />
          </label>
          <div className="flex items-center gap-3">
            <span
              style={{ backgroundColor: wcag.hex, color: wcag.inkHex }}
              className="rounded-full px-3.5 py-1 text-xs font-semibold"
            >
              ITDT · {wcag.hex}
            </span>
            <span className="font-mono-tech text-xs text-[var(--ink-muted)]">
              {wcag.contrastRatio}:1 ({wcag.level})
            </span>
          </div>
        </div>
      </div>

      {/* Simulasi 03 */}
      <div className="bento-card p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono-tech text-xs font-medium text-[var(--accent)]">SIMULASI 03</span>
            <h3 className="text-xl font-semibold text-[var(--ink)]">Matriks Izin 5 Peran RBAC</h3>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {RBAC_MATRIX.map((row) => (
              <button
                key={row.role}
                type="button"
                onClick={() => setSelectedRole(row.role)}
                className={`font-mono-tech rounded-[8px] px-2.5 py-1 text-xs font-medium ${
                  selectedRole === row.role
                    ? 'bg-[var(--accent)] text-[var(--accent-ink)]'
                    : 'border border-[var(--border)] bg-[var(--bg)] text-[var(--ink-muted)]'
                }`}
              >
                {row.role}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] text-[var(--ink-muted)]">
                <th className="py-2 pr-4">Peran</th>
                <th className="py-2 px-3">Panduan</th>
                <th className="py-2 px-3">Tulis Brankas</th>
                <th className="py-2 px-3">Verifikasi Serah Terima</th>
                <th className="py-2 px-3">Hapus Terkunci</th>
                <th className="py-2 pl-3">Radar Bus-Factor</th>
              </tr>
            </thead>
            <tbody>
              {RBAC_MATRIX.map((row) => (
                <tr
                  key={row.role}
                  className={`border-b border-[var(--border)] last:border-0 ${
                    selectedRole === row.role ? 'bg-[var(--bg)] font-semibold' : ''
                  }`}
                >
                  <td className="font-mono-tech py-2.5 pr-4">{row.role}</td>
                  <td className="py-2.5 px-3">{row.playbooks ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : '—'}</td>
                  <td className="py-2.5 px-3">{row.vault ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : '—'}</td>
                  <td className="py-2.5 px-3">{row.verifyHandover ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : '—'}</td>
                  <td className="font-mono-tech py-2.5 px-3 text-amber-700 dark:text-amber-400">422</td>
                  <td className="py-2.5 pl-3">{row.radar ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

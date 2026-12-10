'use client';

import { useState } from 'react';
import { evaluateWcagBadge } from '@/lib/wcag';

export function HexPicker({
  initialHex = '#D97706',
  label = 'ITDT · Digital Solution',
}: {
  initialHex?: string;
  label?: string;
}) {
  const [hex, setHex] = useState(initialHex);
  const wcag = evaluateWcagBadge(hex);

  return (
    <div className="bento-card p-5 space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h3 className="text-base font-semibold text-[var(--ink)]">Studio Tag HEX Divisi</h3>
          <p className="text-sm text-[var(--ink-muted)]">
            Penyesuaian otomatis warna teks kontras WCAG AA/AAA.
          </p>
        </div>
        <span
          style={{ backgroundColor: wcag.hex, color: wcag.inkHex }}
          className="rounded-full px-3.5 py-1.5 text-xs font-semibold tracking-wide"
        >
          {label}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-sm text-[var(--ink)]">
          <span>Warna</span>
          <input
            type="color"
            value={wcag.hex}
            onChange={(e) => setHex(e.target.value)}
            className="h-10 w-14 cursor-pointer rounded border border-[var(--border)] bg-transparent"
            aria-label="Pilih warna tag divisi"
          />
        </label>
        <div className="font-mono-tech text-xs text-[var(--ink-muted)] space-x-3">
          <span>HEX: {wcag.hex}</span>
          <span>Teks: {wcag.inkHex}</span>
          <span>Rasio: {wcag.contrastRatio}:1 ({wcag.level})</span>
        </div>
      </div>
    </div>
  );
}

'use client';

import { Printer } from 'lucide-react';
import type { ReactNode } from 'react';

export function ModePolosan({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div className="print-polosan space-y-4 rounded-[16px] border border-[var(--border)] bg-[var(--surface)] p-6">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-[var(--ink)]">{title}</h2>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print inline-flex items-center gap-2 rounded-[10px] border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-2 text-xs font-medium text-[var(--ink)] hover:border-[var(--accent)]"
        >
          <Printer className="h-4 w-4 text-[var(--accent)]" />
          <span>Print Mode Polosan</span>
        </button>
      </div>
      {children}
    </div>
  );
}

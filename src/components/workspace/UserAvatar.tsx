'use client';

import { useState } from 'react';
import { User } from 'lucide-react';

export function UserAvatar({ name = 'GSI Staff' }: { name?: string }) {
  const [hasError, setHasError] = useState(false);

  if (hasError) {
    return (
      <div
        className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg)] text-xs font-semibold text-[var(--ink)]"
        title={name}
      >
        <User className="h-4 w-4 text-[var(--accent)]" />
      </div>
    );
  }

  return (
    <img
      src="/api/v1/workspace/avatar"
      alt={`${name} avatar`}
      onError={() => setHasError(true)}
      className="h-9 w-9 rounded-full border border-[var(--border)] object-cover"
    />
  );
}

'use client';

import { useEffect, useState } from 'react';
import { User } from 'lucide-react';

export function UserAvatar({ name = 'GSI Staff' }: { name?: string }) {
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    fetch('/api/v1/workspace/avatar', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const contentType = res.headers.get('content-type') || '';
        if (!contentType.startsWith('image/')) return null;
        const blob = await res.blob();
        if (!blob.size) return null;
        objectUrl = URL.createObjectURL(blob);
        return objectUrl;
      })
      .then((url) => {
        if (active && url) {
          setAvatarSrc(url);
        } else if (url) {
          URL.revokeObjectURL(url);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, []);

  if (!avatarSrc) {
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
      src={avatarSrc}
      alt={`${name} avatar`}
      onError={() => setAvatarSrc(null)}
      className="h-9 w-9 rounded-full border border-[var(--border)] object-cover"
    />
  );
}

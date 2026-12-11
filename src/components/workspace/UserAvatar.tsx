'use client';

import { useEffect, useState } from 'react';
import { User } from 'lucide-react';

export interface DerbyUserProfile {
  id: string;
  name: string;
  email: string;
  nrp: string | null;
  role: string;
  canonicalRole: string;
  divisionCode: string | null;
  hasAvatar: boolean;
}

function getInitials(name: string): string {
  const clean = name.replace(/\s*\([^)]*\)\s*$/, '').trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  const first = parts[0] ?? '';
  const last = parts[parts.length - 1] ?? '';
  if (!first) return 'GS';
  if (parts.length === 1) return first.slice(0, 2).toUpperCase();
  return `${first[0] ?? ''}${last[0] ?? ''}`.toUpperCase();
}

export function UserAvatar({
  name = 'GSI Staff',
  showDetails = true,
  onProfileLoaded,
}: {
  name?: string;
  showDetails?: boolean;
  onProfileLoaded?: (profile: DerbyUserProfile) => void;
}) {
  const [profile, setProfile] = useState<DerbyUserProfile | null>(null);
  const [avatarSrc, setAvatarSrc] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    fetch('/api/auth/me', { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = (await res.json()) as { user?: DerbyUserProfile };
        return json.user ?? null;
      })
      .then(async (user) => {
        if (!active || !user) return;
        setProfile(user);
        onProfileLoaded?.(user);

        if (!user.hasAvatar) return;
        const avRes = await fetch('/api/v1/workspace/avatar', { cache: 'no-store' });
        if (!avRes.ok) return;
        const contentType = avRes.headers.get('content-type') || '';
        if (!contentType.startsWith('image/')) return;
        const blob = await avRes.blob();
        if (!blob.size || !active) return;
        objectUrl = URL.createObjectURL(blob);
        setAvatarSrc(objectUrl);
      })
      .catch(() => {});

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [onProfileLoaded]);

  const displayName = profile?.name || name;
  const initials = getInitials(displayName);
  const subLabel = [profile?.nrp, profile?.role, profile?.divisionCode]
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="inline-flex items-center gap-2.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] py-1 pl-1 pr-3 transition hover:border-[var(--accent)]">
      {avatarSrc ? (
        <img
          src={avatarSrc}
          alt={`${displayName} avatar`}
          onError={() => setAvatarSrc(null)}
          className="h-8 w-8 rounded-full border border-[var(--border)] object-cover"
        />
      ) : (
        <div
          className="flex h-8 w-8 items-center justify-center rounded-full bg-[#D97706] text-xs font-bold text-white"
          title={displayName}
        >
          {profile ? initials : <User className="h-4 w-4 text-white" />}
        </div>
      )}

      {showDetails ? (
        <div className="hidden sm:flex flex-col text-left leading-tight">
          <span className="max-w-[160px] truncate text-xs font-semibold text-[var(--ink)]">
            {displayName}
          </span>
          <span className="font-mono-tech max-w-[160px] truncate text-[10px] text-[var(--ink-muted)]">
            {subLabel || 'STAFFORD SSO'}
          </span>
        </div>
      ) : null}
    </div>
  );
}

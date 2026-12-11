import crypto from 'node:crypto';
import { prisma } from '@/lib/prisma';
import { signBridgeRequest } from '@/lib/bridge';
import { isPhase4Enabled } from '@/lib/canonical-rbac';

export async function syncAvatarFromStafford(
  userId: string,
  email: string
): Promise<string | null> {
  if (!isPhase4Enabled()) return null;

  const staffordBaseUrl = (
    process.env.STAFFORD_BASE_URL || 'http://localhost:3002'
  ).replace(/\/+$/, '');

  try {
    const headers = signBridgeRequest('', crypto.randomUUID(), 'DERBY');
    const res = await fetch(
      `${staffordBaseUrl}/api/v1/bridge/avatar?email=${encodeURIComponent(email.toLowerCase())}`,
      {
        method: 'GET',
        headers,
        cache: 'no-store',
        signal: AbortSignal.timeout(2500),
      }
    );
    if (!res.ok) return null;

    const json = (await res.json()) as {
      avatarUrl?: string | null;
      fullName?: string | null;
      nrp?: string | null;
    };
    const avatarUrl = json.avatarUrl?.trim() || null;
    if (!avatarUrl) return null;

    await prisma.user.update({
      where: { id: userId },
      data: {
        avatarUrl,
        avatarBytes: null,
        avatarMime: null,
        ...(json.fullName?.trim() ? { name: json.fullName.trim() } : {}),
        ...(json.nrp !== undefined ? { nrp: json.nrp || null } : {}),
      },
    });
    return avatarUrl;
  } catch {
    return null;
  }
}

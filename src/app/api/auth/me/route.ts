import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/guard';
import { syncAvatarFromStafford } from '@/lib/stafford-avatar-sync';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const user = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: {
      id: true,
      name: true,
      email: true,
      nrp: true,
      role: true,
      canonicalRole: true,
      divisionCode: true,
      avatarBytes: true,
      avatarMime: true,
      avatarUrl: true,
    },
  });

  if (!user) {
    return NextResponse.json({ error: 'USER_NOT_FOUND' }, { status: 404 });
  }

  let hasAvatar = Boolean((user.avatarBytes && user.avatarMime) || user.avatarUrl);
  if (!hasAvatar) {
    const synced = await syncAvatarFromStafford(user.id, user.email);
    hasAvatar = Boolean(synced);
  }

  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      nrp: user.nrp,
      role: user.role,
      canonicalRole: user.canonicalRole,
      divisionCode: user.divisionCode,
      hasAvatar,
    },
  });
}

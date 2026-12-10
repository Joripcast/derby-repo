import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { SESSION_COOKIE_NAME, getSessionUser } from '@/lib/guard';
import { verifyCsrfOrigin } from '@/lib/security';
import { isPhase4Enabled } from '@/lib/canonical-rbac';
import { dispatchGlobalLogout } from '@/lib/bridge';

export async function POST(req: NextRequest) {
  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'CSRF_ORIGIN_MISMATCH' }, { status: 403 });
  }

  const isGlobal = req.nextUrl.searchParams.get('global') === '1';
  if (isGlobal && !isPhase4Enabled()) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'Fitur Phase 4 (Global Logout) belum diaktifkan.' },
      { status: 403 }
    );
  }

  const user = await getSessionUser(req);
  if (user) {
    await prisma.revokedToken.upsert({
      where: { jti: user.jti },
      update: {},
      create: {
        jti: user.jti,
        userId: user.id,
        expiresAt: new Date(Date.now() + 8 * 60 * 60 * 1000),
      },
    });
    if (isGlobal) {
      await prisma.user.update({
        where: { id: user.id },
        data: { minTokenIat: BigInt(Date.now()) },
      });
      await dispatchGlobalLogout(user.email);
    }
  }

  const res = NextResponse.json({ ok: true, global: isGlobal });
  res.cookies.delete(SESSION_COOKIE_NAME);
  return res;
}

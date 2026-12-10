import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifySsoHandoffToken } from '@/lib/bridge';
import {
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
  issueSessionToken,
} from '@/lib/guard';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token') ?? '';
  const verified = verifySsoHandoffToken(token);
  if (!verified) {
    return NextResponse.json(
      { error: 'INVALID_OR_EXPIRED_SSO_TOKEN' },
      { status: 401 }
    );
  }

  const user = await prisma.user.findUnique({
    where: { email: verified.email.toLowerCase() },
  });
  if (!user || !user.isActive) {
    return NextResponse.json({ error: 'USER_NOT_ACTIVE' }, { status: 401 });
  }

  const session = await issueSessionToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    divisionId: user.divisionId,
    pwdSig: user.pwdSig,
  });

  const redirectUrl = new URL('/app', req.url);
  const res = NextResponse.redirect(redirectUrl);
  res.cookies.set(SESSION_COOKIE_NAME, session.token, buildSessionCookieOptions(req));
  return res;
}

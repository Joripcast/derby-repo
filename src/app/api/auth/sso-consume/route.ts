import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifySsoHandoffToken } from '@/lib/bridge';
import { buildSessionCookieOptions, issueSessionToken, SESSION_COOKIE_NAME } from '@/lib/guard';
import {
  isPhase4Enabled,
  type CanonicalRoleValue,
} from '@/lib/canonical-rbac';
import { upsertDerbyUserFromSsoClaims } from '@/lib/sso-user-upsert';

export async function GET(req: NextRequest) {
  if (!isPhase4Enabled()) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'Fitur Phase 4 (Unified SSO) belum diaktifkan.' },
      { status: 403 }
    );
  }

  const token = req.nextUrl.searchParams.get('token') ?? '';
  const claims = verifySsoHandoffToken(token);
  if (!claims) {
    return NextResponse.json({ error: 'INVALID_OR_EXPIRED_SSO_TOKEN' }, { status: 401 });
  }

  if (claims.target_app && claims.target_app.toUpperCase() !== 'DERBY') {
    return NextResponse.json({ error: 'INVALID_SSO_TARGET_APP' }, { status: 401 });
  }

  const jti = claims.jti;
  if (!jti) {
    return NextResponse.json({ error: 'MISSING_SSO_NONCE' }, { status: 401 });
  }

  const existingNonce = await prisma.ssoConsumedNonce.findUnique({ where: { jti } });
  if (existingNonce) {
    return NextResponse.json({ error: 'SSO_TOKEN_REPLAYED' }, { status: 401 });
  }

  await prisma.ssoConsumedNonce.create({
    data: {
      jti,
      email: claims.email.toLowerCase(),
      expiresAt: new Date(claims.exp * 1000),
    },
  });

  const upserted = await upsertDerbyUserFromSsoClaims({
    email: claims.email,
    fullName: (claims as { full_name?: string }).full_name ?? null,
    nrp: (claims as { nrp?: string | null }).nrp ?? null,
    avatarUrl: (claims as { avatar_url?: string | null }).avatar_url ?? null,
    canonical_role: claims.canonical_role as CanonicalRoleValue | undefined,
    division_code: claims.division_code,
  });

  if (upserted.inactive || !upserted.user) {
    return NextResponse.json({ error: 'USER_NOT_FOUND_OR_INACTIVE' }, { status: 401 });
  }
  const user = upserted.user;

  const session = await issueSessionToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    divisionId: user.divisionId,
    pwdSig: user.pwdSig,
  });

  const rawNext = req.nextUrl.searchParams.get('next') ?? '';
  const safeNext =
    rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : '/app';

  const redirectTo = new URL(safeNext, req.nextUrl.origin);
  const res = NextResponse.redirect(redirectTo);
  res.cookies.set(SESSION_COOKIE_NAME, session.token, buildSessionCookieOptions(req));
  return res;
}

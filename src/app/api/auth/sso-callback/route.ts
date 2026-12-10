import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { computeBridgeSignature, getBridgeSecret, verifySsoHandoffToken } from '@/lib/bridge';
import {
  buildSessionCookieOptions,
  issueSessionToken,
  SESSION_COOKIE_NAME,
} from '@/lib/guard';
import {
  isPhase4Enabled,
  mapCanonicalToDerbyRole,
  normalizeDivisionCode,
  type CanonicalRoleValue,
} from '@/lib/canonical-rbac';

export async function GET(req: NextRequest) {
  if (!isPhase4Enabled()) {
    return NextResponse.json(
      {
        error: 'FORBIDDEN',
        message: 'Fitur Phase 4 (STAFFORD SSO Callback) belum diaktifkan.',
      },
      { status: 403 }
    );
  }

  const token = req.nextUrl.searchParams.get('token') ?? '';
  if (!token) {
    return NextResponse.json({ error: 'MISSING_SSO_TOKEN' }, { status: 401 });
  }

  let claims: {
    email: string;
    canonical_role?: CanonicalRoleValue;
    division_code?: string | null;
  } | null = null;

  const staffordUrl = (process.env.STAFFORD_BASE_URL ?? '')
    .trim()
    .replace(/\/+$/, '');
  if (staffordUrl) {
    try {
      const rawBody = JSON.stringify({ token, targetApp: 'DERBY' });
      const ts = String(Math.floor(Date.now() / 1000));
      const evtId = crypto.randomUUID();
      const sig = crypto
        .createHmac('sha256', getBridgeSecret())
        .update(`${ts}.${evtId}.${rawBody}`, 'utf8')
        .digest('hex');

      const exRes = await fetch(`${staffordUrl}/api/sso/exchange`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-GSI-Source': 'DERBY',
          'X-GSI-Timestamp': ts,
          'X-GSI-Event-Id': evtId,
          'X-GSI-Signature': sig,
        },
        body: rawBody,
        signal: AbortSignal.timeout(3000),
      });
      if (exRes.ok) {
        const exJson = (await exRes.json()) as {
          success?: boolean;
          data?: {
            user?: {
              email?: string;
              canonicalRole?: CanonicalRoleValue;
              divisionCode?: string | null;
            };
          };
        };
        if (exJson?.success && exJson?.data?.user?.email) {
          claims = {
            email: exJson.data.user.email,
            canonical_role: exJson.data.user.canonicalRole,
            division_code: exJson.data.user.divisionCode,
          };
        }
      } else if (exRes.status === 401) {
        return NextResponse.json(
          { error: 'INVALID_OR_EXPIRED_SSO_TOKEN' },
          { status: 401 }
        );
      }
    } catch {
      // Fallback to local HMAC verification if STAFFORD HTTP is unreachable
    }
  }

  if (!claims) {
    const local = verifySsoHandoffToken(token);
    if (!local) {
      return NextResponse.json(
        { error: 'INVALID_OR_EXPIRED_SSO_TOKEN' },
        { status: 401 }
      );
    }
    if (local.target_app && local.target_app.toUpperCase() !== 'DERBY') {
      return NextResponse.json({ error: 'INVALID_SSO_TARGET_APP' }, { status: 401 });
    }
    const jti = local.jti;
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
        email: local.email.toLowerCase(),
        expiresAt: new Date(local.exp * 1000),
      },
    });
    claims = {
      email: local.email,
      canonical_role: local.canonical_role as CanonicalRoleValue | undefined,
      division_code: local.division_code,
    };
  }

  let user = await prisma.user.findUnique({
    where: { email: claims.email.toLowerCase() },
  });
  if (!user || !user.isActive) {
    return NextResponse.json(
      { error: 'USER_NOT_FOUND_OR_INACTIVE' },
      { status: 401 }
    );
  }

  const tokenCanonical = claims.canonical_role;
  const tokenDivision = normalizeDivisionCode(claims.division_code);
  if (tokenCanonical) {
    const mappedRole = mapCanonicalToDerbyRole(tokenCanonical);
    if (
      user.role !== mappedRole ||
      user.canonicalRole !== tokenCanonical ||
      user.divisionCode !== tokenDivision
    ) {
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          role: mappedRole,
          canonicalRole: tokenCanonical,
          divisionCode: tokenDivision,
        },
      });
    }
  }

  const session = await issueSessionToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    divisionId: user.divisionId,
    pwdSig: user.pwdSig,
  });

  const redirectTo = new URL('/app', req.nextUrl.origin);
  const res = NextResponse.redirect(redirectTo);
  res.cookies.set(SESSION_COOKIE_NAME, session.token, buildSessionCookieOptions(req));
  return res;
}

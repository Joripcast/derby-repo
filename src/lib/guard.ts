import crypto from 'node:crypto';
import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';
import { Role } from '@prisma/client';
import { prisma } from './prisma';
import { getSessionSecret } from './feature-flags';
import { verifyCsrfOrigin } from './security';

export const SESSION_COOKIE_NAME = 'derby_session';
const ROLE_CACHE_TTL_MS = 15_000;

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  divisionId: string | null;
  pwdSig: string;
  isActive: boolean;
  jti: string;
}

interface CachedUserState {
  role: Role;
  isActive: boolean;
  pwdSig: string;
  minTokenIat: bigint | null;
  divisionId: string | null;
  expiresAt: number;
}

const roleSyncCache = new Map<string, CachedUserState>();

export function invalidateUserRoleCache(userId: string): void {
  roleSyncCache.delete(userId);
}

export async function issueSessionToken(user: {
  id: string;
  email: string;
  name: string;
  role: Role;
  divisionId: string | null;
  pwdSig: string;
}): Promise<{ token: string; jti: string; expiresAt: Date }> {
  const jti = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);
  const secret = getSessionSecret();

  const token = await new SignJWT({
    email: user.email,
    name: user.name,
    role: user.role,
    divisionId: user.divisionId,
    pwdSig: user.pwdSig,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.id)
    .setJti(jti)
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(secret);

  return { token, jti, expiresAt };
}

export function buildSessionCookieOptions(req?: NextRequest) {
  const isProd = process.env.NODE_ENV === 'production';
  const isHttps = req?.headers.get('x-forwarded-proto') === 'https' || req?.nextUrl.protocol === 'https:';
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: isProd || isHttps,
    path: '/',
    maxAge: 8 * 60 * 60,
  };
}

export async function getSessionUser(req?: NextRequest): Promise<SessionUser | null> {
  try {
    let rawToken: string | undefined;
    if (req) {
      rawToken = req.cookies.get(SESSION_COOKIE_NAME)?.value;
    } else {
      const store = await cookies();
      rawToken = store.get(SESSION_COOKIE_NAME)?.value;
    }
    if (!rawToken) return null;

    const { payload } = await jwtVerify(rawToken, getSessionSecret(), {
      algorithms: ['HS256'],
    });

    const userId = payload.sub;
    const jti = payload.jti;
    const tokenPwdSig = typeof payload.pwdSig === 'string' ? payload.pwdSig : '';
    if (!userId || !jti) return null;

    // 1. Check jti revocation blocklist
    const revoked = await prisma.revokedToken.findUnique({ where: { jti } });
    if (revoked) return null;

    // 2. Check 15-second in-memory role & active-status cache
    const now = Date.now();
    let userState = roleSyncCache.get(userId);
    if (!userState || userState.expiresAt <= now) {
      const dbUser = await prisma.user.findUnique({
        where: { id: userId },
        select: { role: true, isActive: true, pwdSig: true, minTokenIat: true, divisionId: true },
      });
      if (!dbUser) return null;
      userState = {
        role: dbUser.role,
        isActive: dbUser.isActive,
        pwdSig: dbUser.pwdSig,
        minTokenIat: dbUser.minTokenIat,
        divisionId: dbUser.divisionId,
        expiresAt: now + ROLE_CACHE_TTL_MS,
      };
      roleSyncCache.set(userId, userState);
    }

    // 3. Enforce isActive === true, minTokenIat, and pwdSig fingerprint match
    if (!userState.isActive || userState.pwdSig !== tokenPwdSig) {
      return null;
    }
    if (
      userState.minTokenIat &&
      typeof payload.iat === 'number' &&
      BigInt(payload.iat) * 1000n < userState.minTokenIat
    ) {
      return null;
    }

    return {
      id: userId,
      email: typeof payload.email === 'string' ? payload.email : '',
      name: typeof payload.name === 'string' ? payload.name : '',
      role: userState.role,
      divisionId: userState.divisionId,
      pwdSig: userState.pwdSig,
      isActive: userState.isActive,
      jti,
    };
  } catch {
    return null;
  }
}

export async function requireAuth(
  req: NextRequest,
  allowedRoles?: ReadonlyArray<Role>
): Promise<{ user: SessionUser } | { response: NextResponse }> {
  if (!verifyCsrfOrigin(req)) {
    return {
      response: NextResponse.json(
        { error: 'CSRF_ORIGIN_MISMATCH', message: 'Origin header does not match Host.' },
        { status: 403 }
      ),
    };
  }

  const user = await getSessionUser(req);
  if (!user) {
    return {
      response: NextResponse.json(
        { error: 'UNAUTHORIZED', message: 'Authentication required.' },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      response: NextResponse.json(
        { error: 'FORBIDDEN', message: 'Insufficient role permissions.' },
        { status: 403 }
      ),
    };
  }

  return { user };
}

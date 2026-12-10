import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { hashPassword, verifyCsrfOrigin } from '@/lib/security';
import { isPhase4Enabled } from '@/lib/canonical-rbac';
import { dispatchIdentitySync } from '@/lib/bridge';
import {
  SESSION_COOKIE_NAME,
  buildSessionCookieOptions,
  issueSessionToken,
} from '@/lib/guard';

const signupSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2).max(100),
  password: z.string().min(8).max(128),
});

export async function POST(req: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json(
      { error: 'SIGNUP_DISABLED', message: 'Public signup is disabled in production.' },
      { status: 403 }
    );
  }

  if (!verifyCsrfOrigin(req)) {
    return NextResponse.json({ error: 'CSRF_ORIGIN_MISMATCH' }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: 'EMAIL_EXISTS' }, { status: 409 });
  }

  const { passwordHash, pwdSig } = hashPassword(parsed.data.password);
  const user = await prisma.user.create({
    data: {
      email,
      name: parsed.data.name,
      passwordHash,
      pwdSig,
      role: 'INTERN',
      canonicalRole: 'INTERN',
    },
  });

  if (isPhase4Enabled()) {
    void dispatchIdentitySync({
      email: user.email,
      fullName: user.name,
      passwordHash,
      pwdSig,
      canonicalRole: 'INTERN',
      isActive: true,
      invalidateSessions: false,
    });
  }

  const { token } = await issueSessionToken({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    divisionId: user.divisionId,
    pwdSig: user.pwdSig,
  });

  const res = NextResponse.json(
    { user: { id: user.id, email: user.email, name: user.name, role: user.role } },
    { status: 201 }
  );
  res.cookies.set(SESSION_COOKIE_NAME, token, buildSessionCookieOptions(req));
  return res;
}

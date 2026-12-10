import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/guard';
import { getPrestonBaseUrl, getRahmaBaseUrl, signSsoHandoffToken } from '@/lib/bridge';
import { isPhase4Enabled, mapDerbyRoleToCanonical } from '@/lib/canonical-rbac';
import { prisma } from '@/lib/prisma';

const handoffSchema = z.object({
  target: z.enum(['RAHMA', 'PRESTON', 'DERBY']).optional(),
  targetApp: z.enum(['RAHMA', 'PRESTON', 'DERBY']).optional(),
});

export async function POST(req: NextRequest) {
  if (!isPhase4Enabled()) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'Fitur Phase 4 (Unified SSO) belum diaktifkan.' },
      { status: 403 }
    );
  }

  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const raw = await req.json().catch(() => null);
  const parsed = handoffSchema.safeParse(raw);
  const target = parsed.success ? parsed.data.target ?? parsed.data.targetApp : undefined;
  if (!target) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR' },
      { status: 400 }
    );
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: { canonicalRole: true, divisionCode: true },
  });

  const token = signSsoHandoffToken({
    sub: auth.user.id,
    email: auth.user.email,
    role: auth.user.role,
    canonical_role: dbUser?.canonicalRole ?? mapDerbyRoleToCanonical(auth.user.role),
    division_code: dbUser?.divisionCode ?? null,
    target_app: target,
    ttlSeconds: 60,
  });

  const baseUrl =
    target === 'RAHMA'
      ? getRahmaBaseUrl()
      : target === 'PRESTON'
        ? getPrestonBaseUrl()
        : '';

  return NextResponse.json({
    target,
    expiresInSeconds: 60,
    token,
    consumeUrl: `${baseUrl}/api/auth/sso-consume?token=${encodeURIComponent(token)}`,
  });
}

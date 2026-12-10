import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/guard';
import { getPrestonBaseUrl, getRahmaBaseUrl, signSsoHandoffToken } from '@/lib/bridge';

const handoffSchema = z.object({
  target: z.enum(['RAHMA', 'PRESTON']),
});

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const raw = await req.json().catch(() => null);
  const parsed = handoffSchema.safeParse(raw);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const token = signSsoHandoffToken({
    sub: auth.user.id,
    email: auth.user.email,
    role: auth.user.role,
    ttlSeconds: 60,
  });

  const baseUrl =
    parsed.data.target === 'RAHMA' ? getRahmaBaseUrl() : getPrestonBaseUrl();

  return NextResponse.json({
    target: parsed.data.target,
    expiresInSeconds: 60,
    token,
    consumeUrl: `${baseUrl}/api/auth/sso-consume?token=${encodeURIComponent(token)}`,
  });
}

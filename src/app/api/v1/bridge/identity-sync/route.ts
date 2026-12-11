import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyBridgeRequest } from '@/lib/bridge';
import { invalidateUserRoleCache } from '@/lib/guard';
import {
  isPhase4Enabled,
  mapCanonicalToDerbyRole,
  normalizeDivisionCode,
  type CanonicalRoleValue,
} from '@/lib/canonical-rbac';

export async function POST(req: NextRequest) {
  if (!isPhase4Enabled()) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'Fitur Phase 4 (Identity Sync) belum diaktifkan.' },
      { status: 403 }
    );
  }

  const rawBody = await req.text();
  const verified = verifyBridgeRequest(req, rawBody);
  if (!verified.ok) {
    return NextResponse.json({ error: 'UNAUTHORIZED', message: verified.error }, { status: 401 });
  }

  let body: {
    eventType?: string;
    user?: {
      email?: string;
      fullName?: string;
      passwordHash?: string;
      pwdSig?: string;
      canonicalRole?: CanonicalRoleValue;
      divisionCode?: string | null;
      isActive?: boolean;
      invalidateSessions?: boolean;
    };
  };
  try {
    body = JSON.parse(rawBody || '{}');
  } catch {
    return NextResponse.json({ error: 'VALIDATION_ERROR', message: 'Payload JSON tidak valid' }, { status: 400 });
  }

  const eventType = String(body.eventType ?? '').trim();
  const userPayload = body.user ?? {};
  const email = String(userPayload.email ?? '').trim().toLowerCase();
  if (!email) {
    return NextResponse.json({ error: 'VALIDATION_ERROR', message: 'Email pengguna wajib diisi' }, { status: 400 });
  }

  const existingEvent = await prisma.processedBridgeEvent.findUnique({
    where: { eventId: verified.eventId },
  });
  if (existingEvent) {
    return NextResponse.json({ ok: true, idempotent: true });
  }

  if (eventType === 'user.session.revoked') {
    const existing = await prisma.user.findUnique({ where: { email }, select: { id: true } });
    if (existing) {
      await prisma.user.update({
        where: { id: existing.id },
        data: { minTokenIat: BigInt(Date.now()) },
      });
      invalidateUserRoleCache(existing.id);
    }
    await prisma.processedBridgeEvent.create({
      data: {
        eventId: verified.eventId,
        source: verified.source,
        eventType,
      },
    });
    return NextResponse.json({ ok: true, idempotent: false, email, revoked: true });
  }

  if (eventType !== 'user.identity.synced') {
    return NextResponse.json({ error: 'VALIDATION_ERROR', message: `Event type "${eventType}" tidak didukung` }, { status: 400 });
  }

  const canonicalRole: CanonicalRoleValue = userPayload.canonicalRole ?? 'DIV_STAFF';
  const divisionCode = normalizeDivisionCode(userPayload.divisionCode);
  const localRole = mapCanonicalToDerbyRole(canonicalRole);

  let divisionId: string | null = null;
  if (divisionCode) {
    const div = await prisma.division.findUnique({ where: { code: divisionCode }, select: { id: true } });
    if (div) divisionId = div.id;
  }

  const existingUser = await prisma.user.findUnique({ where: { email } });
  const nextHash = userPayload.passwordHash || existingUser?.passwordHash || '';
  const nextPwdSig =
    userPayload.pwdSig ||
    (nextHash ? crypto.createHash('sha256').update(nextHash).digest('hex').slice(0, 16) : '');
  const nextActive =
    typeof userPayload.isActive === 'boolean' ? userPayload.isActive : existingUser?.isActive ?? true;
  const invalidate =
    Boolean(userPayload.invalidateSessions) ||
    Boolean(
      existingUser &&
        ((userPayload.passwordHash && userPayload.passwordHash !== existingUser.passwordHash) ||
          existingUser.isActive !== nextActive)
    );

  const saved = existingUser
    ? await prisma.user.update({
        where: { id: existingUser.id },
        data: {
          ...(userPayload.fullName?.trim() ? { name: userPayload.fullName.trim() } : {}),
          ...((userPayload as { nrp?: string | null }).nrp !== undefined
            ? { nrp: (userPayload as { nrp?: string | null }).nrp || null }
            : {}),
          ...((userPayload as { avatarUrl?: string | null }).avatarUrl !== undefined
            ? {
                avatarUrl: (userPayload as { avatarUrl?: string | null }).avatarUrl || null,
                avatarBytes: null,
                avatarMime: null,
              }
            : {}),
          role: localRole,
          canonicalRole,
          divisionCode,
          ...(divisionId ? { divisionId } : {}),
          ...(userPayload.passwordHash ? { passwordHash: userPayload.passwordHash } : {}),
          ...(nextPwdSig ? { pwdSig: nextPwdSig } : {}),
          isActive: nextActive,
          ...(invalidate ? { minTokenIat: BigInt(Date.now()) } : {}),
        },
      })
    : await prisma.user.create({
        data: {
          email,
          name: userPayload.fullName?.trim() || email.split('@')[0] || 'User',
          nrp: (userPayload as { nrp?: string | null }).nrp ?? null,
          avatarUrl: (userPayload as { avatarUrl?: string | null }).avatarUrl ?? null,
          passwordHash: nextHash,
          pwdSig: nextPwdSig,
          role: localRole,
          canonicalRole,
          divisionCode,
          divisionId,
          isActive: nextActive,
          ...(invalidate ? { minTokenIat: BigInt(Date.now()) } : {}),
        },
      });

  invalidateUserRoleCache(saved.id);

  await prisma.processedBridgeEvent.create({
    data: {
      eventId: verified.eventId,
      source: verified.source,
      eventType,
    },
  });

  return NextResponse.json({
    ok: true,
    idempotent: false,
    email: saved.email,
    localRole: saved.role,
    canonicalRole,
  });
}

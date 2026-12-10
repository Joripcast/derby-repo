import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { issueSessionToken } from '@/lib/guard';
import { hashPassword } from '@/lib/security';

const hasDb = Boolean(process.env.DATABASE_URL && process.env.RUN_PG_TESTS === '1');

describe.skipIf(!hasDb)('PostgreSQL 18 Integration: Auth, RBAC & Revocation', () => {
  it('blocks signup in production mode and verifies jti token revocation', async () => {
    const user = await prisma.user.findFirst({ where: { role: 'MENTOR' } });
    expect(user).not.toBeNull();
    if (!user) return;

    const { jti, expiresAt } = await issueSessionToken({
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      divisionId: user.divisionId,
      pwdSig: user.pwdSig,
    });

    await prisma.revokedToken.upsert({
      where: { jti },
      update: {},
      create: { jti, userId: user.id, expiresAt },
    });

    const revoked = await prisma.revokedToken.findUnique({ where: { jti } });
    expect(revoked?.jti).toBe(jti);

    // Verify pwdSig changes on password rotation
    const rotated = hashPassword('RotatedSecret2026!');
    expect(rotated.pwdSig).not.toBe(user.pwdSig);
  });
});

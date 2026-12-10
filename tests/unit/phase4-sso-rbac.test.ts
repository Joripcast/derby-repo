import bcrypt from 'bcryptjs';
import { afterEach, describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '@/lib/security';
import {
  getFleetRolesForCanonical,
  isPhase4Enabled,
  mapCanonicalToDerbyRole,
  mapDerbyRoleToCanonical,
} from '@/lib/canonical-rbac';
import { signSsoHandoffToken, verifySsoHandoffToken } from '@/lib/bridge';

describe('Phase 4 Unified SSO, Dual-Hash & Canonical RBAC (DERBY)', () => {
  const originalPhase = process.env.DERBY_ROLLOUT_PHASE;
  const originalAppPhase = process.env.APP_ROLLOUT_PHASE;
  const originalSecret = process.env.GSI_BRIDGE_SECRET;

  afterEach(() => {
    if (originalPhase === undefined) delete process.env.DERBY_ROLLOUT_PHASE;
    else process.env.DERBY_ROLLOUT_PHASE = originalPhase;
    if (originalAppPhase === undefined) delete process.env.APP_ROLLOUT_PHASE;
    else process.env.APP_ROLLOUT_PHASE = originalAppPhase;
    if (originalSecret === undefined) delete process.env.GSI_BRIDGE_SECRET;
    else process.env.GSI_BRIDGE_SECRET = originalSecret;
  });

  it('verifies both scrypt and bcrypt ($2b$) hashes', () => {
    const { passwordHash } = hashPassword('DerbyGsi2026!');
    expect(verifyPassword('DerbyGsi2026!', passwordHash)).toBe(true);

    const bcryptHash = bcrypt.hashSync('DerbyGsi2026!', 10);
    expect(verifyPassword('DerbyGsi2026!', bcryptHash)).toBe(true);
    expect(verifyPassword('WrongPass!', bcryptHash)).toBe(false);
  });

  it('maps canonical roles accurately to DERBY and Fleet roles', () => {
    expect(mapCanonicalToDerbyRole('SYSTEM_ADMIN')).toBe('SUPER_ADMIN');
    expect(mapCanonicalToDerbyRole('EXECUTIVE_BOD')).toBe('HC_ADMIN');
    expect(mapCanonicalToDerbyRole('HC_OFFICER')).toBe('HC_ADMIN');
    expect(mapCanonicalToDerbyRole('DIVISION_MENTOR')).toBe('MENTOR');
    expect(mapCanonicalToDerbyRole('DIV_STAFF')).toBe('DIV_STAFF');
    expect(mapCanonicalToDerbyRole('INTERN')).toBe('INTERN');

    expect(mapDerbyRoleToCanonical('SUPER_ADMIN')).toBe('SYSTEM_ADMIN');
    expect(getFleetRolesForCanonical('EXECUTIVE_BOD')).toEqual({
      RAHMA: 'EXECUTIVE',
      PRESTON: 'HR_MANAGER',
      DERBY: 'HC_ADMIN',
    });
  });

  it('enforces DERBY_ROLLOUT_PHASE >= 4 gate and 60s SSO token validity', () => {
    process.env.DERBY_ROLLOUT_PHASE = '3';
    expect(isPhase4Enabled()).toBe(false);

    process.env.DERBY_ROLLOUT_PHASE = '4';
    expect(isPhase4Enabled()).toBe(true);

    process.env.GSI_BRIDGE_SECRET = 'test-bridge-secret-at-least-32-characters';
    const token = signSsoHandoffToken({
      sub: 'usr-1',
      email: 'mentor.itdt@gsi.co.id',
      role: 'MENTOR',
      canonical_role: 'DIVISION_MENTOR',
      division_code: 'ITDT',
      target_app: 'DERBY',
      ttlSeconds: 60,
    });

    const verified = verifySsoHandoffToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.jti).toBeTruthy();
    expect(verified?.canonical_role).toBe('DIVISION_MENTOR');
  });
});

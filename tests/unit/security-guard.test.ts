import { describe, expect, it } from 'vitest';
import { checkRateLimit, hashPassword, timingSafeCompare, verifyPassword } from '@/lib/security';
import { getRolloutPhase, isPhaseEnabled } from '@/lib/feature-flags';

describe('Security & Rollout Guardrails (Unit)', () => {
  it('hashes and verifies passwords with pwdSig fingerprint', () => {
    const { passwordHash, pwdSig } = hashPassword('GsiGoldenStandard2026!');
    expect(pwdSig).toHaveLength(16);
    expect(verifyPassword('GsiGoldenStandard2026!', passwordHash)).toBe(true);
    expect(verifyPassword('WrongPassword', passwordHash)).toBe(false);
  });

  it('compares OTP secrets in constant time', () => {
    expect(timingSafeCompare('123456', '123456')).toBe(true);
    expect(timingSafeCompare('123456', '654321')).toBe(false);
    expect(timingSafeCompare('123456', '1234')).toBe(false);
  });

  it('enforces sliding-window rate limits with Retry-After', () => {
    const key = `test:${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 60_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it('evaluates APP_ROLLOUT_PHASE=1 gating cleanly', () => {
    const prev = process.env.APP_ROLLOUT_PHASE;
    process.env.APP_ROLLOUT_PHASE = '1';
    expect(getRolloutPhase()).toBe(1);
    expect(isPhaseEnabled(1)).toBe(true);
    expect(isPhaseEnabled(2)).toBe(false);
    expect(isPhaseEnabled(3)).toBe(false);
    process.env.APP_ROLLOUT_PHASE = prev;
  });
});

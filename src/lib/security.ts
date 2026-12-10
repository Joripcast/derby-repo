import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import type { NextRequest } from 'next/server';

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_REQUESTS = 30;
const rateBuckets = new Map<string, number[]>();

/**
 * Sliding-window rate limiter returning retryAfterSeconds when limit exceeded.
 */
export function checkRateLimit(key: string, maxRequests = RATE_MAX_REQUESTS, windowMs = RATE_WINDOW_MS): {
  allowed: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const cutoff = now - windowMs;
  const timestamps = (rateBuckets.get(key) ?? []).filter((t) => t > cutoff);

  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, timestamps);
    return { allowed: false, retryAfterSeconds };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * CSRF Origin vs. Host guard for all state-changing mutations.
 */
export function verifyCsrfOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }

  const host = req.headers.get('host');
  const origin = req.headers.get('origin');
  if (!origin || !host) {
    // Allow non-browser API clients only when explicit Authorization or webhook signature is used
    return Boolean(req.headers.get('x-preston-signature') || req.headers.get('x-cron-secret'));
  }

  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

/**
 * Constant-time OTP / secret comparison using crypto.timingSafeEqual.
 */
export function timingSafeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Perform dummy comparison to avoid leaking length via timing
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Scrypt password hashing and pwdSig fingerprint derivation.
 */
export function hashPassword(password: string): { passwordHash: string; pwdSig: string } {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  const passwordHash = `${salt}:${derived}`;
  const pwdSig = crypto.createHash('sha256').update(passwordHash).digest('hex').slice(0, 16);
  return { passwordHash, pwdSig };
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || typeof storedHash !== 'string') return false;
  if (/^\$2[aby]\$\d{2}\$/.test(storedHash)) {
    try {
      return bcrypt.compareSync(password, storedHash);
    } catch {
      return false;
    }
  }
  const normalized = storedHash.startsWith('scrypt:')
    ? storedHash.slice(7)
    : storedHash;
  const [salt, expectedHex] = normalized.split(':');
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

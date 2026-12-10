import crypto from 'node:crypto';
import type { NextRequest } from 'next/server';
import { prisma } from './prisma';
import { timingSafeCompare } from './security';

const MAX_SKEW_SECONDS = 300; // 5 minutes replay protection window

export interface BridgeHeaders extends Record<string, string> {
  'X-GSI-Source': string;
  'X-GSI-Timestamp': string;
  'X-GSI-Event-Id': string;
  'X-GSI-Signature': string;
}

export function getBridgeSecret(): string {
  const secret = process.env.GSI_BRIDGE_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error('GSI_BRIDGE_SECRET is missing or too short.');
  }
  return secret;
}

export function getPrestonBaseUrl(): string {
  return (process.env.PRESTON_BASE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
}

export function getRahmaBaseUrl(): string {
  return (process.env.RAHMA_BASE_URL ?? 'http://localhost:3456').replace(/\/$/, '');
}

export function computeBridgeSignature(
  timestamp: string,
  eventId: string,
  rawBody: string,
  secret = getBridgeSecret()
): string {
  const canonical = `${timestamp}.${eventId}.${rawBody}`;
  return crypto.createHmac('sha256', secret).update(canonical, 'utf8').digest('hex');
}

export function signBridgeRequest(
  rawBody: string,
  eventId: string = crypto.randomUUID(),
  source = 'DERBY'
): BridgeHeaders {
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = computeBridgeSignature(timestamp, eventId, rawBody);
  return {
    'X-GSI-Source': source,
    'X-GSI-Timestamp': timestamp,
    'X-GSI-Event-Id': eventId,
    'X-GSI-Signature': signature,
  };
}

export interface VerifiedBridgeResult {
  ok: true;
  source: string;
  timestamp: string;
  eventId: string;
}

export interface RejectedBridgeResult {
  ok: false;
  status: 401;
  error: string;
}

export function verifyBridgeRequest(
  req: NextRequest,
  rawBody: string
): VerifiedBridgeResult | RejectedBridgeResult {
  const source = req.headers.get('x-gsi-source') ?? '';
  const timestamp = req.headers.get('x-gsi-timestamp') ?? '';
  const eventId = req.headers.get('x-gsi-event-id') ?? '';
  const signature = req.headers.get('x-gsi-signature') ?? '';

  if (!source || !timestamp || !eventId || !signature) {
    return { ok: false, status: 401, error: 'MISSING_BRIDGE_HEADERS' };
  }

  const tsNum = Number(timestamp);
  const nowSec = Math.floor(Date.now() / 1000);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > MAX_SKEW_SECONDS) {
    return { ok: false, status: 401, error: 'BRIDGE_TIMESTAMP_EXPIRED' };
  }

  const expected = computeBridgeSignature(timestamp, eventId, rawBody);
  if (!timingSafeCompare(signature, expected)) {
    return { ok: false, status: 401, error: 'INVALID_BRIDGE_SIGNATURE' };
  }

  return { ok: true, source, timestamp, eventId };
}

export async function isBridgeEventProcessed(eventId: string): Promise<boolean> {
  const existing = await prisma.processedBridgeEvent.findUnique({
    where: { eventId },
    select: { eventId: true },
  });
  return Boolean(existing);
}

export function signSsoHandoffToken(payload: {
  sub: string;
  email: string;
  role: string;
  canonical_role?: string;
  division_code?: string | null;
  target_app?: 'RAHMA' | 'PRESTON' | 'DERBY';
  ttlSeconds?: number;
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = nowSec + (payload.ttlSeconds ?? 60);
  const jti = crypto.randomUUID();
  const body = Buffer.from(
    JSON.stringify({
      jti,
      nonce: jti,
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      canonical_role: payload.canonical_role,
      division_code: payload.division_code ?? null,
      source: 'DERBY',
      target_app: payload.target_app,
      iat: nowSec,
      exp,
    }),
    'utf8'
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', getBridgeSecret())
    .update(body, 'utf8')
    .digest('base64url');

  return `${body}.${sig}`;
}

export function verifySsoHandoffToken(token: string): {
  jti?: string;
  sub: string;
  email: string;
  role: string;
  canonical_role?: string;
  division_code?: string | null;
  target_app?: string;
  exp: number;
} | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', getBridgeSecret())
    .update(body, 'utf8')
    .digest('base64url');

  if (!timingSafeCompare(sig, expectedSig)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      jti?: string;
      nonce?: string;
      sub?: string;
      email?: string;
      role?: string;
      canonical_role?: string;
      division_code?: string | null;
      target_app?: string;
      target?: string;
      exp?: number;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed.sub || !parsed.email || !parsed.exp || parsed.exp < nowSec) {
      return null;
    }
    return {
      jti: parsed.jti ?? parsed.nonce,
      sub: parsed.sub,
      email: parsed.email,
      role: parsed.role ?? 'INTERN',
      canonical_role: parsed.canonical_role,
      division_code: parsed.division_code ?? null,
      target_app: parsed.target_app ?? parsed.target,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}

export async function sendFleetBridgeEvent(
  targetBaseUrl: string,
  path: string,
  payloadObj: Record<string, unknown>,
  eventId = crypto.randomUUID()
) {
  const baseUrl = String(targetBaseUrl || '').trim().replace(/\/+$/, '');
  const secret = getBridgeSecret();
  if (!baseUrl || !secret) return { ok: false, skipped: true };

  const rawBody = JSON.stringify(payloadObj);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const signature = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${eventId}.${rawBody}`, 'utf8')
    .digest('hex');

  try {
    const res = await fetch(`${baseUrl}${path}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-GSI-Source': 'DERBY',
        'X-GSI-Timestamp': timestamp,
        'X-GSI-Event-Id': eventId,
        'X-GSI-Signature': signature,
      },
      body: rawBody,
      signal: AbortSignal.timeout(4000),
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function dispatchIdentitySync(userPayload: {
  email: string;
  fullName?: string;
  passwordHash?: string;
  pwdSig?: string;
  canonicalRole: string;
  divisionCode?: string | null;
  isActive?: boolean;
  invalidateSessions?: boolean;
}) {
  const targets = [getRahmaBaseUrl(), getPrestonBaseUrl()].filter(Boolean);
  const eventId = crypto.randomUUID();
  const payload = { eventType: 'user.identity.synced', user: userPayload };
  return Promise.all(
    targets.map((url) =>
      sendFleetBridgeEvent(url, '/api/v1/bridge/identity-sync', payload, eventId)
    )
  );
}

export async function dispatchGlobalLogout(email: string) {
  const targets = [getRahmaBaseUrl(), getPrestonBaseUrl()].filter(Boolean);
  const eventId = crypto.randomUUID();
  const payload = {
    eventType: 'user.session.revoked',
    user: { email: email.trim().toLowerCase(), revokedAt: Date.now() },
  };
  return Promise.all(
    targets.map((url) =>
      sendFleetBridgeEvent(url, '/api/v1/bridge/identity-sync', payload, eventId)
    )
  );
}

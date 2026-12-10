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
  ttlSeconds?: number;
}): string {
  const nowSec = Math.floor(Date.now() / 1000);
  const exp = nowSec + (payload.ttlSeconds ?? 60);
  const body = Buffer.from(
    JSON.stringify({
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      iat: nowSec,
      exp,
      nonce: crypto.randomBytes(8).toString('hex'),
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
  sub: string;
  email: string;
  role: string;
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
      sub?: string;
      email?: string;
      role?: string;
      exp?: number;
    };
    const nowSec = Math.floor(Date.now() / 1000);
    if (!parsed.sub || !parsed.email || !parsed.exp || parsed.exp < nowSec) {
      return null;
    }
    return {
      sub: parsed.sub,
      email: parsed.email,
      role: parsed.role ?? 'INTERN',
    };
  } catch {
    return null;
  }
}

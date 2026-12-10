import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import {
  signBridgeRequest,
  signSsoHandoffToken,
  verifyBridgeRequest,
  verifySsoHandoffToken,
} from '@/lib/bridge';

describe('GSI Fleet Bridge HMAC & SSO Handoff (Unit)', () => {
  it('signs and verifies HMAC-SHA256 bridge headers', () => {
    const body = JSON.stringify({ eventType: 'preston.contract.locked' });
    const headers = signBridgeRequest(body, 'evt-123', 'PRESTON');
    const req = new NextRequest('http://localhost:3001/api/v1/bridge/handovers/provision', {
      method: 'POST',
      headers,
      body,
    });

    const verified = verifyBridgeRequest(req, body);
    expect(verified.ok).toBe(true);
    if (verified.ok) {
      expect(verified.source).toBe('PRESTON');
      expect(verified.eventId).toBe('evt-123');
    }
  });

  it('rejects tampered bridge payload with 401 INVALID_BRIDGE_SIGNATURE', () => {
    const body = JSON.stringify({ eventType: 'preston.contract.locked' });
    const headers = signBridgeRequest(body, 'evt-456', 'PRESTON');
    const req = new NextRequest('http://localhost:3001/api/v1/bridge/handovers/provision', {
      method: 'POST',
      headers,
      body: '{"tampered":true}',
    });

    const verified = verifyBridgeRequest(req, '{"tampered":true}');
    expect(verified.ok).toBe(false);
    if (!verified.ok) {
      expect(verified.status).toBe(401);
      expect(verified.error).toBe('INVALID_BRIDGE_SIGNATURE');
    }
  });

  it('signs and verifies 60-second SSO handoff tokens and rejects expired tokens', () => {
    const validToken = signSsoHandoffToken({
      sub: 'usr-1',
      email: 'mentor.itdt@gsi.co.id',
      role: 'MENTOR',
      ttlSeconds: 60,
    });
    const verified = verifySsoHandoffToken(validToken);
    expect(verified?.email).toBe('mentor.itdt@gsi.co.id');

    const expiredToken = signSsoHandoffToken({
      sub: 'usr-1',
      email: 'mentor.itdt@gsi.co.id',
      role: 'MENTOR',
      ttlSeconds: -10,
    });
    expect(verifySsoHandoffToken(expiredToken)).toBeNull();
  });
});

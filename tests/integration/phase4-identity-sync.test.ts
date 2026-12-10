import crypto from 'node:crypto';
import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { signSsoHandoffToken } from '@/lib/bridge';
import { POST as identitySync } from '@/app/api/v1/bridge/identity-sync/route';
import { GET as ssoConsume } from '@/app/api/auth/sso-consume/route';

const runDbTests = Boolean(process.env.DATABASE_URL);

describe.skipIf(!runDbTests)(
  'Phase 4 Identity Sync Idempotency, Gate & SSO Anti-Replay (DERBY)',
  () => {
    const testEmail = 'phase4.derby.sync@gsi.co.id';
    const originalPhase = process.env.DERBY_ROLLOUT_PHASE;
    const originalSecret = process.env.GSI_BRIDGE_SECRET;

    beforeAll(() => {
      process.env.GSI_BRIDGE_SECRET =
        process.env.GSI_BRIDGE_SECRET ||
        'test-bridge-secret-at-least-32-characters';
    });

    afterAll(async () => {
      await prisma.user.deleteMany({ where: { email: testEmail } });
      await prisma.ssoConsumedNonce.deleteMany({ where: { email: testEmail } });
      if (originalPhase === undefined) delete process.env.DERBY_ROLLOUT_PHASE;
      else process.env.DERBY_ROLLOUT_PHASE = originalPhase;
      if (originalSecret === undefined) delete process.env.GSI_BRIDGE_SECRET;
      else process.env.GSI_BRIDGE_SECRET = originalSecret;
      await prisma.$disconnect();
    });

    it('blocks identity-sync with 403 when DERBY_ROLLOUT_PHASE < 4', async () => {
      process.env.DERBY_ROLLOUT_PHASE = '3';
      const res = await identitySync(
        new NextRequest('http://localhost:3001/api/v1/bridge/identity-sync', {
          method: 'POST',
          body: '{}',
        })
      );
      expect(res.status).toBe(403);
    });

    it('upserts user idempotently via identity-sync and blocks SSO replay', async () => {
      process.env.DERBY_ROLLOUT_PHASE = '4';
      const eventId = crypto.randomUUID();
      const timestamp = String(Math.floor(Date.now() / 1000));
      const payload = JSON.stringify({
        eventType: 'user.identity.synced',
        user: {
          email: testEmail,
          fullName: 'Phase 4 Derby User',
          passwordHash: '$2b$10$abcdefghijklmnopqrstuvABCDEFGHIJKLMNOPQRSTUVWXYZ01234',
          canonicalRole: 'HC_OFFICER',
          divisionCode: 'HCGA',
          isActive: true,
        },
      });
      const sig = crypto
        .createHmac('sha256', process.env.GSI_BRIDGE_SECRET!)
        .update(`${timestamp}.${eventId}.${payload}`, 'utf8')
        .digest('hex');

      const req1 = new NextRequest(
        'http://localhost:3001/api/v1/bridge/identity-sync',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-GSI-Source': 'PRESTON',
            'X-GSI-Timestamp': timestamp,
            'X-GSI-Event-Id': eventId,
            'X-GSI-Signature': sig,
          },
          body: payload,
        }
      );
      const res1 = await identitySync(req1);
      expect(res1.status).toBe(200);
      const json1 = await res1.json();
      expect(json1.idempotent).toBe(false);
      expect(json1.localRole).toBe('HC_ADMIN');

      const req2 = new NextRequest(
        'http://localhost:3001/api/v1/bridge/identity-sync',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-GSI-Source': 'PRESTON',
            'X-GSI-Timestamp': timestamp,
            'X-GSI-Event-Id': eventId,
            'X-GSI-Signature': sig,
          },
          body: payload,
        }
      );
      const res2 = await identitySync(req2);
      const json2 = await res2.json();
      expect(res2.status).toBe(200);
      expect(json2.idempotent).toBe(true);

      const ssoToken = signSsoHandoffToken({
        sub: testEmail,
        email: testEmail,
        role: 'HC_ADMIN',
        canonical_role: 'HC_OFFICER',
        division_code: 'HCGA',
        target_app: 'DERBY',
        ttlSeconds: 60,
      });

      const consume1 = await ssoConsume(
        new NextRequest(
          `http://localhost:3001/api/auth/sso-consume?token=${encodeURIComponent(ssoToken)}`
        )
      );
      expect(consume1.status).toBe(307);

      const consumeReplay = await ssoConsume(
        new NextRequest(
          `http://localhost:3001/api/auth/sso-consume?token=${encodeURIComponent(ssoToken)}`
        )
      );
      expect(consumeReplay.status).toBe(401);
    });
  }
);

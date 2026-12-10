import { describe, expect, it } from 'vitest';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signBridgeRequest } from '@/lib/bridge';
import { POST as provisionPost } from '@/app/api/v1/bridge/handovers/provision/route';
import { verifyAndLockHandover } from '@/services/handover-service';
import { buildMonthlyKpiSnapshot } from '@/services/kpi-bridge-service';

const hasDb = Boolean(process.env.DATABASE_URL);

describe.skipIf(!hasDb)('PostgreSQL 18 Integration: GSI Fleet Bridge Provision & Outbox', () => {
  it('provisions H-30 DRAFT handover from PRESTON, prevents duplicates, and emits derby.handover.verified on lock', async () => {
    const uniqueSuffix = Date.now();
    const contractRef = `BRIDGE-H30-${uniqueSuffix}`;
    const eventId = `evt-h30-${uniqueSuffix}`;

    const payloadBody = JSON.stringify({
      eventType: 'preston.contract.expiring_30d',
      payload: {
        externalContractRef: contractRef,
        internEmail: 'intern.mbkm@gsi.co.id',
        internName: 'Bima Nugroho (Intern MBKM)',
        mentorEmail: 'mentor.itdt@gsi.co.id',
        mentorName: 'Raka Pratama',
        projectSlug: 'rahma',
        taskSummary: ['Migrasi dashboard PICA', 'Dokumentasi port :3456'],
      },
    });

    const headers = signBridgeRequest(payloadBody, eventId, 'PRESTON');
    const req1 = new NextRequest('http://localhost:3001/api/v1/bridge/handovers/provision', {
      method: 'POST',
      headers,
      body: payloadBody,
    });

    const res1 = await provisionPost(req1);
    expect(res1.status).toBe(201);
    const data1 = (await res1.json()) as { handover: { id: string; status: string; walkthroughNotesMd: string } };
    expect(data1.handover.status).toBe('DRAFT');
    expect(data1.handover.walkthroughNotesMd).toContain('Migrasi dashboard PICA');

    // Duplicate eventId should return 200 idempotent
    const req2 = new NextRequest('http://localhost:3001/api/v1/bridge/handovers/provision', {
      method: 'POST',
      headers,
      body: payloadBody,
    });
    const res2 = await provisionPost(req2);
    expect(res2.status).toBe(200);
    const data2 = (await res2.json()) as { idempotent: boolean };
    expect(data2.idempotent).toBe(true);

    // Populate mandatory fields & verify/lock -> emits derby.handover.verified to outbox_events
    await prisma.handoverPacket.update({
      where: { id: data1.handover.id },
      data: {
        repoRef: 'https://git.gsi.co.id/digital-solution/rahma@v2.0',
        envRunbookMd: 'Set DATABASE_URL & SESSION_SECRET.',
        credentialsChecklistJson: { rotatedApiKeys: true },
      },
    });

    const mentor = await prisma.user.findUniqueOrThrow({
      where: { email: 'mentor.itdt@gsi.co.id' },
    });
    const locked = await verifyAndLockHandover(data1.handover.id, mentor.id);
    expect(locked.status).toBe('VERIFIED_LOCKED');

    const outbox = await prisma.outboxEvent.findFirst({
      where: {
        eventType: 'derby.handover.verified',
        targetSystem: 'PRESTON',
      },
      orderBy: { createdAt: 'desc' },
    });
    expect(outbox).not.toBeNull();
    expect(JSON.stringify(outbox?.payloadJson)).toContain('verificationChecksum');

    // Verify KPI snapshot includes ITDT and HCGA
    const kpi = await buildMonthlyKpiSnapshot();
    expect(kpi.divisions.map((d) => d.divisionCode)).toEqual(['ITDT', 'HCGA']);

    // Cleanup test records
    await prisma.handoverPacket.delete({ where: { id: data1.handover.id } });
    await prisma.processedBridgeEvent.delete({ where: { eventId } });
  });
});

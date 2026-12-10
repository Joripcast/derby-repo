import { describe, expect, it, vi, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { signBridgeRequest } from '@/lib/bridge';
import { POST as provisionPost } from '@/app/api/v1/bridge/handovers/provision/route';
import { POST as picaPost } from '@/app/api/v1/bridge/pica-remediation/route';
import { GET as healthGet } from '@/app/api/v1/projects/health/route';

const hasDb = Boolean(process.env.DATABASE_URL);

afterEach(() => {
  vi.restoreAllMocks();
});

describe.skipIf(!hasDb)('PostgreSQL 18 Integration: DERBY Bridge Enhancements', () => {
  it('auto-populates Ringkasan Deliverable & Kontribusi from PRESTON summary API', async () => {
    const suffix = Date.now();
    const contractRef = `AUTO-POP-${suffix}`;
    const eventId = `evt-autopop-${suffix}`;

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          internId: 'intern-123',
          doneTasks: [
            { title: 'Optimasi FTS PostgreSQL', description: 'Menambahkan indeks GIN tsvector' },
          ],
          auditEvents: [{ action: 'PR_MERGED_MAIN', timestamp: '2026-12-09T10:00:00Z' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const body = JSON.stringify({
      eventType: 'preston.contract.expiring_30d',
      payload: {
        externalContractRef: contractRef,
        internId: 'intern-123',
        internEmail: 'intern.mbkm@gsi.co.id',
        internName: 'Bima Nugroho',
        projectSlug: 'rahma',
      },
    });

    const req = new NextRequest('http://localhost:3001/api/v1/bridge/handovers/provision', {
      method: 'POST',
      headers: signBridgeRequest(body, eventId, 'PRESTON'),
      body,
    });

    const res = await provisionPost(req);
    expect(res.status).toBe(201);
    const data = (await res.json()) as {
      autoPopulatedFromPreston: boolean;
      handover: { id: string; walkthroughNotesMd: string };
    };
    expect(data.autoPopulatedFromPreston).toBe(true);
    expect(data.handover.walkthroughNotesMd).toContain('Ringkasan Deliverable & Kontribusi');
    expect(data.handover.walkthroughNotesMd).toContain('Optimasi FTS PostgreSQL');
    expect(data.handover.walkthroughNotesMd).toContain('PR_MERGED_MAIN');

    await prisma.handoverPacket.delete({ where: { id: data.handover.id } });
    await prisma.processedBridgeEvent.delete({ where: { eventId } });
  });

  it('triggers PICA Remediation Assist when RAHMA KPI < 85% and returns verified ADRs & SOPs', async () => {
    const eventId = `evt-pica-${Date.now()}`;
    const body = JSON.stringify({
      eventType: 'rahma.kpi.pica_triggered',
      payload: {
        divisionCode: 'ITDT',
        indicatorName: 'Kecepatan Pemulihan Layanan',
        kpiScore: 78.5,
        topicKeywords: ['PostgreSQL'],
      },
    });

    const req = new NextRequest('http://localhost:3001/api/v1/bridge/pica-remediation', {
      method: 'POST',
      headers: signBridgeRequest(body, eventId, 'RAHMA'),
      body,
    });

    const res = await picaPost(req);
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      kpiScore: number;
      correctiveActionKit: { verifiedTroubleshootingQna: Array<{ code: string }> };
    };
    expect(data.kpiScore).toBe(78.5);
    expect(data.correctiveActionKit.verifiedTroubleshootingQna.length).toBeGreaterThan(0);

    await prisma.processedBridgeEvent.delete({ where: { eventId } });
  });

  it('automatically forks ProjectLineage version on preston.cohort.assigned', async () => {
    const eventId = `evt-cohort-${Date.now()}`;
    const body = JSON.stringify({
      eventType: 'preston.cohort.assigned',
      payload: {
        internEmail: 'intern.mbkm@gsi.co.id',
        internName: 'Bima Nugroho',
        projectSlug: 'rahma',
        cohortLabel: 'Batch 3 MBKM',
      },
    });

    const req = new NextRequest('http://localhost:3001/api/v1/bridge/handovers/provision', {
      method: 'POST',
      headers: signBridgeRequest(body, eventId, 'PRESTON'),
      body,
    });

    const res = await provisionPost(req);
    expect(res.status).toBe(201);
    const data = (await res.json()) as {
      forkedProject: { id: string; version: string };
      predecessorHandoverId: string | null;
    };
    expect(data.forkedProject.version).toBe('v3.0');
    expect(data.predecessorHandoverId).not.toBeNull();

    await prisma.projectLineage.delete({ where: { id: data.forkedProject.id } });
    await prisma.processedBridgeEvent.delete({ where: { eventId } });
  });

  it('probes RAHMA and PRESTON /api/health telemetry cleanly', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response('ok', { status: 200 }))
      .mockRejectedValueOnce(new Error('ECONNREFUSED'));

    const res = await healthGet();
    expect(res.status).toBe(200);
    const data = (await res.json()) as {
      telemetry: { rahma: { status: string }; preston: { status: string } };
    };
    expect(data.telemetry.rahma.status).toBe('Operational');
    expect(data.telemetry.preston.status).toBe('Degraded');
  });
});

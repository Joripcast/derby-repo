import { NextResponse, type NextRequest } from 'next/server';
import { DivisionCode } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { isBridgeEventProcessed, verifyBridgeRequest } from '@/lib/bridge';

const picaSchema = z.object({
  eventType: z.literal('rahma.kpi.pica_triggered'),
  payload: z.object({
    divisionCode: z.nativeEnum(DivisionCode),
    indicatorName: z.string().min(2),
    kpiScore: z.number().min(0).max(100),
    topicKeywords: z.array(z.string().min(1)).default([]),
  }),
});

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const verified = verifyBridgeRequest(req, rawBody);
  if (!verified.ok) {
    return NextResponse.json({ error: verified.error }, { status: verified.status });
  }

  if (await isBridgeEventProcessed(verified.eventId)) {
    return NextResponse.json({ idempotent: true, eventId: verified.eventId }, { status: 200 });
  }

  let jsonBody: unknown;
  try {
    jsonBody = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: 'INVALID_JSON' }, { status: 400 });
  }

  const parsed = picaSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { divisionCode, indicatorName, kpiScore, topicKeywords } = parsed.data.payload;
  if (kpiScore >= 85) {
    return NextResponse.json(
      { error: 'KPI_ABOVE_THRESHOLD', message: 'PICA remediation triggers only when KPI < 85%.' },
      { status: 422 }
    );
  }

  const division = await prisma.division.findUnique({ where: { code: divisionCode } });
  if (!division) {
    return NextResponse.json({ error: 'DIVISION_NOT_FOUND' }, { status: 404 });
  }

  const [recommendedAdrs, recommendedSops] = await Promise.all([
    prisma.architectureDecision.findMany({
      where: {
        isMentorVerified: true,
        OR: [
          { divisionId: division.id },
          ...(topicKeywords.length > 0
            ? topicKeywords.map((kw) => ({ title: { contains: kw, mode: 'insensitive' as const } }))
            : []),
        ],
      },
      select: { id: true, code: true, title: true, decisionMd: true },
      orderBy: [{ isPinned: 'desc' }, { upvotes: 'desc' }],
      take: 5,
    }),
    prisma.assetTemplate.findMany({
      where: { divisionId: division.id },
      select: { id: true, title: true, assetType: true, description: true },
      take: 5,
    }),
  ]);

  await prisma.$transaction(async (tx) => {
    await tx.processedBridgeEvent.create({
      data: {
        eventId: verified.eventId,
        source: verified.source,
        eventType: 'rahma.kpi.pica_triggered',
      },
    });

    await tx.auditEvent.create({
      data: {
        action: 'PICA_REMEDIATION_RECOMMENDED',
        entityType: 'Division',
        entityId: division.id,
        metadataJson: {
          eventId: verified.eventId,
          divisionCode,
          indicatorName,
          kpiScore,
          recommendedAdrCodes: recommendedAdrs.map((a) => a.code),
          recommendedSopCount: recommendedSops.length,
        },
      },
    });
  });

  return NextResponse.json({
    eventType: 'rahma.kpi.pica_triggered',
    divisionCode,
    indicatorName,
    kpiScore,
    correctiveActionKit: {
      verifiedTroubleshootingQna: recommendedAdrs,
      sopTemplates: recommendedSops,
    },
  });
}

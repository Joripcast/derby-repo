import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { CohortTrack, DivisionCode } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { isBridgeEventProcessed, verifyBridgeRequest } from '@/lib/bridge';
import { hashPassword } from '@/lib/security';

const contractLockedSchema = z.object({
  eventType: z.literal('preston.contract.locked'),
  payload: z.object({
    internEmail: z.string().email(),
    internName: z.string().min(2),
    divisionCode: z.nativeEnum(DivisionCode),
    cohortTrack: z.nativeEnum(CohortTrack),
    cohortBatch: z.string().optional(),
    contractEndDate: z.string().datetime().optional(),
  }),
});

const contractExpiringSchema = z.object({
  eventType: z.literal('preston.contract.expiring_30d'),
  payload: z.object({
    externalContractRef: z.string().min(3),
    internEmail: z.string().email(),
    internName: z.string().min(2),
    mentorEmail: z.string().email().optional(),
    mentorName: z.string().optional(),
    projectSlug: z.string().min(2),
    taskSummary: z.array(z.string().min(1)).default([]),
  }),
});

const provisionSchema = z.discriminatedUnion('eventType', [
  contractLockedSchema,
  contractExpiringSchema,
]);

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

  const parsed = provisionSchema.safeParse(jsonBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  if (parsed.data.eventType === 'preston.contract.locked') {
    const { internEmail, internName, divisionCode, cohortTrack, cohortBatch, contractEndDate } =
      parsed.data.payload;

    const division = await prisma.division.findUnique({ where: { code: divisionCode } });
    if (!division) {
      return NextResponse.json({ error: 'DIVISION_NOT_FOUND' }, { status: 404 });
    }

    const result = await prisma.$transaction(async (tx) => {
      const tempCreds = hashPassword(crypto.randomBytes(24).toString('base64url'));
      const intern = await tx.user.upsert({
        where: { email: internEmail.toLowerCase() },
        update: {
          name: internName,
          isActive: true,
          divisionId: division.id,
          cohortTrack,
          cohortBatch,
          contractEndDate: contractEndDate ? new Date(contractEndDate) : undefined,
        },
        create: {
          email: internEmail.toLowerCase(),
          name: internName,
          passwordHash: tempCreds.passwordHash,
          pwdSig: tempCreds.pwdSig,
          role: 'INTERN',
          divisionId: division.id,
          cohortTrack,
          cohortBatch,
          contractEndDate: contractEndDate ? new Date(contractEndDate) : undefined,
          isActive: true,
        },
      });

      const playbooks = await tx.playbook.findMany({
        where: {
          OR: [
            { divisionId: division.id, track: cohortTrack },
            { divisionId: division.id, track: null },
            { isCore: true },
          ],
        },
        select: { id: true, slug: true, title: true },
      });

      await tx.processedBridgeEvent.create({
        data: {
          eventId: verified.eventId,
          source: verified.source,
          eventType: 'preston.contract.locked',
        },
      });

      await tx.auditEvent.create({
        data: {
          actorId: intern.id,
          action: 'BRIDGE_CONTRACT_LOCKED_ONBOARDED',
          entityType: 'User',
          entityId: intern.id,
          metadataJson: {
            eventId: verified.eventId,
            divisionCode,
            cohortTrack,
            linkedPlaybookIds: playbooks.map((p) => p.id),
          },
        },
      });

      return { intern, linkedPlaybooks: playbooks };
    });

    return NextResponse.json(
      {
        eventType: 'preston.contract.locked',
        userId: result.intern.id,
        linkedPlaybooks: result.linkedPlaybooks,
      },
      { status: 201 }
    );
  }

  // preston.contract.expiring_30d
  const {
    externalContractRef,
    internEmail,
    internName,
    mentorEmail,
    mentorName,
    projectSlug,
    taskSummary,
  } = parsed.data.payload;

  const [intern, mentor, project] = await Promise.all([
    prisma.user.findUnique({ where: { email: internEmail.toLowerCase() } }),
    mentorEmail ? prisma.user.findUnique({ where: { email: mentorEmail.toLowerCase() } }) : null,
    prisma.projectLineage.findUnique({ where: { slug: projectSlug } }),
  ]);

  if (!intern || !project) {
    return NextResponse.json({ error: 'INTERN_OR_PROJECT_NOT_FOUND' }, { status: 404 });
  }

  const summaryLines = [
    `Pemagang: ${internName} (${internEmail})`,
    `Pembimbing: ${mentorName ?? mentor?.name ?? 'Belum ditetapkan'}`,
    `Proyek: ${project.name} (${project.version})`,
    '',
    'Ringkasan Tugas dari PRESTON:',
    ...(taskSummary.length > 0 ? taskSummary.map((t, i) => `${i + 1}. ${t}`) : ['- Tidak ada ringkasan tugas']),
  ].join('\n');

  const handover = await prisma.$transaction(async (tx) => {
    const existing = await tx.handoverPacket.findUnique({
      where: { externalContractRef },
    });

    const packet =
      existing ??
      (await tx.handoverPacket.create({
        data: {
          projectId: project.id,
          authorId: intern.id,
          mentorId: mentor?.id ?? project.currentMaintainerId ?? undefined,
          version: project.version,
          status: 'DRAFT',
          repoRef: project.repoUrl,
          walkthroughNotesMd: summaryLines,
          externalContractRef,
        },
      }));

    await tx.processedBridgeEvent.create({
      data: {
        eventId: verified.eventId,
        source: verified.source,
        eventType: 'preston.contract.expiring_30d',
      },
    });

    await tx.auditEvent.create({
      data: {
        actorId: intern.id,
        action: 'BRIDGE_HANDOVER_DRAFT_PROVISIONED',
        entityType: 'HandoverPacket',
        entityId: packet.id,
        metadataJson: {
          eventId: verified.eventId,
          externalContractRef,
          projectSlug,
          taskCount: taskSummary.length,
        },
      },
    });

    return packet;
  });

  return NextResponse.json(
    {
      eventType: 'preston.contract.expiring_30d',
      handover,
    },
    { status: 201 }
  );
}

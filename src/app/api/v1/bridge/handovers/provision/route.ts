import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { CohortTrack, DivisionCode } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { isBridgeEventProcessed, verifyBridgeRequest } from '@/lib/bridge';
import { hashPassword } from '@/lib/security';
import {
  buildDeliverableSection,
  fetchPrestonInternSummary,
  incrementSemverTag,
} from '@/services/preston-sync-service';

const contractLockedSchema = z.object({
  eventType: z.literal('preston.contract.locked'),
  payload: z.object({
    internEmail: z.string().email(),
    internName: z.string().min(2),
    divisionCode: z.nativeEnum(DivisionCode),
    cohortTrack: z.nativeEnum(CohortTrack),
    cohortBatch: z.string().optional(),
    contractEndDate: z.string().datetime().optional(),
    projectSlug: z.string().min(2).optional(),
  }),
});

const contractExpiringSchema = z.object({
  eventType: z.literal('preston.contract.expiring_30d'),
  payload: z.object({
    externalContractRef: z.string().min(3),
    internId: z.string().optional(),
    internEmail: z.string().email(),
    internName: z.string().min(2),
    mentorEmail: z.string().email().optional(),
    mentorName: z.string().optional(),
    projectSlug: z.string().min(2),
    taskSummary: z.array(z.string().min(1)).default([]),
  }),
});

const cohortAssignedSchema = z.object({
  eventType: z.literal('preston.cohort.assigned'),
  payload: z.object({
    internEmail: z.string().email(),
    internName: z.string().min(2),
    projectSlug: z.string().min(2),
    cohortLabel: z.string().min(2),
  }),
});

const provisionSchema = z.discriminatedUnion('eventType', [
  contractLockedSchema,
  contractExpiringSchema,
  cohortAssignedSchema,
]);

async function forkProjectLineageForCohort(params: {
  projectSlug: string;
  internId: string;
  cohortLabel: string;
  eventId: string;
}) {
  const parent = await prisma.projectLineage.findUnique({
    where: { slug: params.projectSlug },
    include: {
      handovers: {
        where: { status: 'VERIFIED_LOCKED' },
        orderBy: { lockedAt: 'desc' },
        take: 1,
      },
    },
  });
  if (!parent) return null;

  const nextVersion = incrementSemverTag(parent.version);
  const nextSlug = `${parent.slug}-${nextVersion.replace(/[^a-z0-9]/gi, '').toLowerCase()}-${Date.now().toString(36)}`;
  const predecessorHandover = parent.handovers[0] ?? null;

  return prisma.$transaction(async (tx) => {
    const forkedProject = await tx.projectLineage.create({
      data: {
        slug: nextSlug,
        name: parent.name,
        version: nextVersion,
        cohortLabel: params.cohortLabel,
        parentProjectId: parent.id,
        divisionId: parent.divisionId,
        status: 'ACTIVE_PRODUCTION',
        techStack: parent.techStack,
        allocatedPorts: parent.allocatedPorts,
        repoUrl: parent.repoUrl,
        runbookMd: predecessorHandover
          ? `${parent.runbookMd ?? ''}\n\nRujukan Handover Wajib (${parent.version}): Packet ${predecessorHandover.id}`.trim()
          : parent.runbookMd,
        currentMaintainerId: params.internId,
      },
    });

    await tx.auditEvent.create({
      data: {
        actorId: params.internId,
        action: 'BRIDGE_COHORT_LINEAGE_FORKED',
        entityType: 'ProjectLineage',
        entityId: forkedProject.id,
        metadataJson: {
          eventId: params.eventId,
          parentProjectId: parent.id,
          parentVersion: parent.version,
          nextVersion,
          predecessorHandoverId: predecessorHandover?.id ?? null,
        },
      },
    });

    return { forkedProject, predecessorHandoverId: predecessorHandover?.id ?? null };
  });
}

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
    const {
      internEmail,
      internName,
      divisionCode,
      cohortTrack,
      cohortBatch,
      contractEndDate,
      projectSlug,
    } = parsed.data.payload;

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

    const lineageFork = projectSlug
      ? await forkProjectLineageForCohort({
          projectSlug,
          internId: result.intern.id,
          cohortLabel: cohortBatch ?? 'Cohort Baru',
          eventId: verified.eventId,
        })
      : null;

    return NextResponse.json(
      {
        eventType: 'preston.contract.locked',
        userId: result.intern.id,
        linkedPlaybooks: result.linkedPlaybooks,
        lineageFork,
      },
      { status: 201 }
    );
  }

  if (parsed.data.eventType === 'preston.cohort.assigned') {
    const { internEmail, internName, projectSlug, cohortLabel } = parsed.data.payload;
    const intern = await prisma.user.findUnique({ where: { email: internEmail.toLowerCase() } });
    if (!intern) {
      return NextResponse.json({ error: 'INTERN_NOT_FOUND' }, { status: 404 });
    }

    const forked = await forkProjectLineageForCohort({
      projectSlug,
      internId: intern.id,
      cohortLabel,
      eventId: verified.eventId,
    });
    if (!forked) {
      return NextResponse.json({ error: 'PROJECT_NOT_FOUND' }, { status: 404 });
    }

    await prisma.processedBridgeEvent.create({
      data: {
        eventId: verified.eventId,
        source: verified.source,
        eventType: 'preston.cohort.assigned',
      },
    });

    return NextResponse.json(
      {
        eventType: 'preston.cohort.assigned',
        internName,
        ...forked,
      },
      { status: 201 }
    );
  }

  // preston.contract.expiring_30d -> auto-populate from GET /api/v1/bridge/interns/:id/summary
  const {
    externalContractRef,
    internId,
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

  const prestonSummary = await fetchPrestonInternSummary(internId ?? intern.id);
  const summaryLines = buildDeliverableSection({
    internName,
    internEmail,
    mentorName: mentorName ?? mentor?.name ?? 'Belum ditetapkan',
    projectName: project.name,
    projectVersion: project.version,
    fallbackTasks: taskSummary,
    prestonSummary,
  });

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
          autoPopulatedFromPreston: Boolean(prestonSummary),
          taskCount: prestonSummary?.doneTasks.length ?? taskSummary.length,
        },
      },
    });

    return packet;
  });

  return NextResponse.json(
    {
      eventType: 'preston.contract.expiring_30d',
      autoPopulatedFromPreston: Boolean(prestonSummary),
      handover,
    },
    { status: 201 }
  );
}

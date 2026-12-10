import { HandoverStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export class HandoverLockError extends Error {
  readonly statusCode = 422;
  readonly code = 'HANDOVER_LOCKED';
  constructor(message = 'VERIFIED & LOCKED handover packets are immutable. Fork a v2.0 successor instead.') {
    super(message);
  }
}

export class HandoverIncompleteError extends Error {
  readonly statusCode = 422;
  readonly code = 'HANDOVER_INCOMPLETE';
  constructor(public readonly missingFields: string[]) {
    super(`Missing mandatory handover sections: ${missingFields.join(', ')}`);
  }
}

export function assertPacketMutable(status: HandoverStatus): void {
  if (status === 'VERIFIED_LOCKED') {
    throw new HandoverLockError();
  }
}

export function validateMandatoryHandoverSections(packet: {
  repoRef: string | null;
  envRunbookMd: string | null;
  credentialsChecklistJson: unknown;
  walkthroughNotesMd: string | null;
}): string[] {
  const missing: string[] = [];
  if (!packet.repoRef?.trim()) missing.push('repoRef');
  if (!packet.envRunbookMd?.trim()) missing.push('envRunbookMd');
  if (!packet.credentialsChecklistJson || typeof packet.credentialsChecklistJson !== 'object') {
    missing.push('credentialsChecklistJson');
  }
  if (!packet.walkthroughNotesMd?.trim()) missing.push('walkthroughNotesMd');
  return missing;
}

export async function updateHandoverPacket(
  packetId: string,
  actorId: string,
  data: {
    repoRef?: string;
    envRunbookMd?: string;
    credentialsChecklistJson?: Record<string, unknown>;
    walkthroughNotesMd?: string;
  }
) {
  const existing = await prisma.handoverPacket.findUnique({ where: { id: packetId } });
  if (!existing) throw new Error('HANDOVER_NOT_FOUND');

  if (existing.status === 'VERIFIED_LOCKED') {
    await prisma.auditEvent.create({
      data: {
        actorId,
        action: 'HANDOVER_MUTATION_BLOCKED',
        entityType: 'HandoverPacket',
        entityId: packetId,
      },
    });
    throw new HandoverLockError();
  }

  return prisma.handoverPacket.update({
    where: { id: packetId },
    data: {
      ...data,
      credentialsChecklistJson: data.credentialsChecklistJson as object | undefined,
    },
  });
}

export async function deleteHandoverPacket(packetId: string, actorId: string) {
  const existing = await prisma.handoverPacket.findUnique({ where: { id: packetId } });
  if (!existing) throw new Error('HANDOVER_NOT_FOUND');

  if (existing.status === 'VERIFIED_LOCKED') {
    await prisma.auditEvent.create({
      data: {
        actorId,
        action: 'HANDOVER_DELETE_BLOCKED',
        entityType: 'HandoverPacket',
        entityId: packetId,
      },
    });
    throw new HandoverLockError();
  }

  return prisma.handoverPacket.delete({ where: { id: packetId } });
}

export async function submitHandoverForReview(packetId: string, actorId: string) {
  const existing = await prisma.handoverPacket.findUnique({ where: { id: packetId } });
  if (!existing) throw new Error('HANDOVER_NOT_FOUND');
  assertPacketMutable(existing.status);

  const missing = validateMandatoryHandoverSections(existing);
  if (missing.length > 0) {
    throw new HandoverIncompleteError(missing);
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.handoverPacket.update({
      where: { id: packetId },
      data: { status: 'PENDING_MENTOR_REVIEW', submittedAt: new Date() },
    });
    await tx.auditEvent.create({
      data: {
        actorId,
        action: 'HANDOVER_SUBMITTED',
        entityType: 'HandoverPacket',
        entityId: packetId,
      },
    });
    return updated;
  });
}

export async function verifyAndLockHandover(packetId: string, mentorId: string) {
  const existing = await prisma.handoverPacket.findUnique({
    where: { id: packetId },
    include: { project: true },
  });
  if (!existing) throw new Error('HANDOVER_NOT_FOUND');
  assertPacketMutable(existing.status);

  const missing = validateMandatoryHandoverSections(existing);
  if (missing.length > 0) {
    throw new HandoverIncompleteError(missing);
  }

  return prisma.$transaction(async (tx) => {
    const locked = await tx.handoverPacket.update({
      where: { id: packetId },
      data: {
        status: 'VERIFIED_LOCKED',
        mentorId,
        lockedAt: new Date(),
      },
    });

    await tx.auditEvent.create({
      data: {
        actorId: mentorId,
        action: 'HANDOVER_LOCKED',
        entityType: 'HandoverPacket',
        entityId: packetId,
        metadataJson: { projectId: existing.projectId, version: existing.version },
      },
    });

    await tx.outboxEvent.createMany({
      data: [
        {
          eventType: 'HANDOVER_CLEARED',
          targetSystem: 'PRESTON',
          payloadJson: {
            handoverPacketId: packetId,
            projectId: existing.projectId,
            authorId: existing.authorId,
            externalContractRef: existing.externalContractRef,
          },
        },
        {
          eventType: 'KPI_HANDOVER_UPDATED',
          targetSystem: 'RAHMA',
          payloadJson: {
            handoverPacketId: packetId,
            projectId: existing.projectId,
            divisionId: existing.project.divisionId,
          },
        },
      ],
    });

    return locked;
  });
}

export async function forkSuccessorHandover(
  parentPacketId: string,
  authorId: string,
  newVersion = 'v2.0'
) {
  const parent = await prisma.handoverPacket.findUnique({ where: { id: parentPacketId } });
  if (!parent) throw new Error('HANDOVER_NOT_FOUND');

  return prisma.$transaction(async (tx) => {
    const forked = await tx.handoverPacket.create({
      data: {
        projectId: parent.projectId,
        authorId,
        parentPacketId: parent.id,
        version: newVersion,
        status: 'DRAFT',
        repoRef: parent.repoRef,
        envRunbookMd: parent.envRunbookMd,
      },
    });

    await tx.auditEvent.create({
      data: {
        actorId: authorId,
        action: 'HANDOVER_FORKED',
        entityType: 'HandoverPacket',
        entityId: forked.id,
        metadataJson: { parentPacketId, version: newVersion },
      },
    });

    return forked;
  });
}

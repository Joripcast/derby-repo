import type { DivisionCode } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export async function listAdrs() {
  return prisma.architectureDecision.findMany({
    include: {
      division: { select: { code: true, name: true, hexColor: true } },
      author: { select: { id: true, name: true, role: true } },
      verifiedBy: { select: { id: true, name: true, role: true } },
    },
    orderBy: [{ isPinned: 'desc' }, { isMentorVerified: 'desc' }, { upvotes: 'desc' }],
  });
}

export async function createAdr(
  authorId: string,
  input: {
    title: string;
    contextMd: string;
    decisionMd: string;
    divisionCode?: DivisionCode;
  }
) {
  const count = await prisma.architectureDecision.count();
  const code = `ADR-${String(count + 1).padStart(3, '0')}`;

  let divisionId: string | undefined;
  if (input.divisionCode) {
    const div = await prisma.division.findUnique({ where: { code: input.divisionCode } });
    divisionId = div?.id;
  }

  return prisma.architectureDecision.create({
    data: {
      code,
      title: input.title,
      contextMd: input.contextMd,
      decisionMd: input.decisionMd,
      divisionId,
      authorId,
    },
  });
}

export async function verifyAdr(adrId: string, verifierId: string) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.architectureDecision.update({
      where: { id: adrId },
      data: {
        isMentorVerified: true,
        verifiedById: verifierId,
        verifiedAt: new Date(),
      },
    });

    await tx.auditEvent.create({
      data: {
        actorId: verifierId,
        action: 'ADR_MENTOR_VERIFIED',
        entityType: 'ArchitectureDecision',
        entityId: adrId,
        metadataJson: { code: updated.code },
      },
    });

    return updated;
  });
}

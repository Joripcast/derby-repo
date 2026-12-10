import {
  CohortTrack,
  DivisionCode,
  KnowledgeTransferStatus,
  KnowledgeTransferType,
  type Role,
} from '@prisma/client';
import { prisma } from '@/lib/prisma';

export interface ListKnowledgeTransfersFilter {
  q?: string;
  docType?: KnowledgeTransferType;
  status?: KnowledgeTransferStatus;
  divisionCode?: DivisionCode;
  cohortTrack?: CohortTrack;
}

export async function listKnowledgeTransfers(
  filter: ListKnowledgeTransfersFilter = {}
) {
  const q = filter.q?.trim();
  return prisma.knowledgeTransfer.findMany({
    where: {
      ...(filter.docType ? { docType: filter.docType } : {}),
      ...(filter.status ? { status: filter.status } : {}),
      ...(filter.cohortTrack ? { cohortTrack: filter.cohortTrack } : {}),
      ...(filter.divisionCode
        ? { division: { code: filter.divisionCode } }
        : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { summary: { contains: q, mode: 'insensitive' } },
              { code: { contains: q, mode: 'insensitive' } },
              { tags: { has: q.toLowerCase() } },
            ],
          }
        : {}),
    },
    include: {
      author: { select: { id: true, name: true, email: true, role: true } },
      reviewer: { select: { id: true, name: true, role: true } },
      division: { select: { id: true, code: true, name: true, hexColor: true } },
    },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
    take: 100,
  });
}

export async function createKnowledgeTransfer(
  authorId: string,
  authorRole: Role,
  input: {
    title: string;
    summary: string;
    contentMd: string;
    docType: KnowledgeTransferType;
    cohortTrack?: CohortTrack;
    cohortBatch?: string;
    divisionCode?: DivisionCode;
    tags?: string[];
    externalUrl?: string;
  }
) {
  let divisionId: string | null = null;
  if (input.divisionCode) {
    const div = await prisma.division.findUnique({
      where: { code: input.divisionCode },
      select: { id: true },
    });
    if (div) divisionId = div.id;
  }

  const count = await prisma.knowledgeTransfer.count();
  const year = new Date().getFullYear();
  const code = `KT-${year}-${String(count + 1).padStart(3, '0')}`;

  const autoPublish =
    authorRole === 'MENTOR' ||
    authorRole === 'HC_ADMIN' ||
    authorRole === 'SUPER_ADMIN';

  const normalizedTags = (input.tags ?? [])
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .slice(0, 10);

  return prisma.knowledgeTransfer.create({
    data: {
      code,
      title: input.title.trim(),
      summary: input.summary.trim(),
      contentMd: input.contentMd.trim(),
      docType: input.docType,
      status: autoPublish ? 'PUBLISHED' : 'PENDING_REVIEW',
      cohortTrack: input.cohortTrack ?? null,
      cohortBatch: input.cohortBatch?.trim() || null,
      tags: normalizedTags,
      externalUrl: input.externalUrl?.trim() || null,
      authorId,
      reviewerId: autoPublish ? authorId : null,
      divisionId,
      publishedAt: autoPublish ? new Date() : null,
    },
    include: {
      author: { select: { id: true, name: true, email: true, role: true } },
      reviewer: { select: { id: true, name: true, role: true } },
      division: { select: { id: true, code: true, name: true, hexColor: true } },
    },
  });
}

export async function verifyAndPublishKnowledgeTransfer(
  id: string,
  reviewerId: string
) {
  const existing = await prisma.knowledgeTransfer.findUnique({
    where: { id },
  });
  if (!existing) return null;

  return prisma.knowledgeTransfer.update({
    where: { id },
    data: {
      status: 'PUBLISHED',
      reviewerId,
      publishedAt: existing.publishedAt ?? new Date(),
    },
    include: {
      author: { select: { id: true, name: true, email: true, role: true } },
      reviewer: { select: { id: true, name: true, role: true } },
      division: { select: { id: true, code: true, name: true, hexColor: true } },
    },
  });
}

export async function upvoteKnowledgeTransfer(id: string) {
  const existing = await prisma.knowledgeTransfer.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) return null;

  return prisma.knowledgeTransfer.update({
    where: { id },
    data: { upvotes: { increment: 1 } },
    select: { id: true, upvotes: true },
  });
}

import type { DivisionCode, ProjectStatus } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export interface CreateProjectInput {
  name: string;
  slug: string;
  version: string;
  cohortLabel?: string;
  parentProjectId?: string;
  divisionCode: DivisionCode;
  status: ProjectStatus;
  techStack: string[];
  allocatedPorts: number[];
  repoUrl?: string;
  runbookMd?: string;
  currentMaintainerId?: string;
}

export async function listProjects() {
  return prisma.projectLineage.findMany({
    include: {
      division: { select: { code: true, name: true, hexColor: true } },
      currentMaintainer: { select: { id: true, name: true, email: true, role: true } },
      parentProject: { select: { id: true, name: true, version: true, slug: true } },
      handovers: {
        select: { id: true, version: true, status: true, lockedAt: true },
        orderBy: { createdAt: 'desc' },
      },
    },
    orderBy: [{ isFlagshipSeed: 'desc' }, { updatedAt: 'desc' }],
  });
}

export async function createOrForkProject(actorId: string, input: CreateProjectInput) {
  const division = await prisma.division.findUnique({
    where: { code: input.divisionCode },
  });
  if (!division) {
    throw new Error('DIVISION_NOT_FOUND');
  }

  if (input.parentProjectId) {
    const parent = await prisma.projectLineage.findUnique({
      where: { id: input.parentProjectId },
    });
    if (!parent) {
      throw new Error('PARENT_PROJECT_NOT_FOUND');
    }
  }

  const project = await prisma.$transaction(async (tx) => {
    const created = await tx.projectLineage.create({
      data: {
        name: input.name,
        slug: input.slug,
        version: input.version,
        cohortLabel: input.cohortLabel,
        parentProjectId: input.parentProjectId,
        divisionId: division.id,
        status: input.status,
        techStack: input.techStack,
        allocatedPorts: input.allocatedPorts,
        repoUrl: input.repoUrl,
        runbookMd: input.runbookMd,
        currentMaintainerId: input.currentMaintainerId ?? actorId,
      },
    });

    await tx.auditEvent.create({
      data: {
        actorId,
        action: input.parentProjectId ? 'PROJECT_FORKED' : 'PROJECT_CREATED',
        entityType: 'ProjectLineage',
        entityId: created.id,
        metadataJson: { version: created.version, parentProjectId: input.parentProjectId ?? null },
      },
    });

    return created;
  });

  return project;
}

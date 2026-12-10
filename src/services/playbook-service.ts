import type { CohortTrack, DivisionCode } from '@prisma/client';
import { prisma } from '@/lib/prisma';

export interface PlaybookWithProgress {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: string;
  divisionCode: DivisionCode | null;
  track: CohortTrack | null;
  readinessPercent: number;
  completedCount: number;
  totalSteps: number;
  steps: Array<{
    id: string;
    orderIndex: number;
    title: string;
    instructionMd: string;
    isRequired: boolean;
    completed: boolean;
  }>;
}

export async function listPlaybooksForUser(
  userId: string,
  filters?: { division?: DivisionCode; track?: CohortTrack }
): Promise<PlaybookWithProgress[]> {
  const playbooks = await prisma.playbook.findMany({
    where: {
      ...(filters?.division ? { division: { code: filters.division } } : {}),
      ...(filters?.track ? { OR: [{ track: filters.track }, { isCore: true }] } : {}),
    },
    include: {
      division: { select: { code: true } },
      steps: {
        orderBy: { orderIndex: 'asc' },
        include: {
          progress: {
            where: { userId },
            select: { id: true },
          },
        },
      },
    },
    orderBy: [{ isCore: 'desc' }, { title: 'asc' }],
  });

  return playbooks.map((pb) => {
    const totalSteps = pb.steps.length;
    const completedCount = pb.steps.filter((s) => s.progress.length > 0).length;
    const readinessPercent =
      totalSteps === 0 ? 100 : Math.round((completedCount / totalSteps) * 100);

    return {
      id: pb.id,
      slug: pb.slug,
      title: pb.title,
      summary: pb.summary,
      category: pb.category,
      divisionCode: pb.division?.code ?? null,
      track: pb.track,
      readinessPercent,
      completedCount,
      totalSteps,
      steps: pb.steps.map((s) => ({
        id: s.id,
        orderIndex: s.orderIndex,
        title: s.title,
        instructionMd: s.instructionMd,
        isRequired: s.isRequired,
        completed: s.progress.length > 0,
      })),
    };
  });
}

export async function togglePlaybookStep(
  userId: string,
  playbookId: string,
  stepId: string
): Promise<{ stepId: string; completed: boolean; readinessPercent: number }> {
  const step = await prisma.playbookStep.findFirst({
    where: { id: stepId, playbookId },
  });
  if (!step) {
    throw new Error('PLAYBOOK_STEP_NOT_FOUND');
  }

  const existing = await prisma.playbookProgress.findUnique({
    where: { userId_stepId: { userId, stepId } },
  });

  let completed: boolean;
  if (existing) {
    await prisma.playbookProgress.delete({ where: { id: existing.id } });
    completed = false;
  } else {
    await prisma.playbookProgress.create({ data: { userId, stepId } });
    completed = true;
  }

  const [totalSteps, completedCount] = await Promise.all([
    prisma.playbookStep.count({ where: { playbookId } }),
    prisma.playbookProgress.count({
      where: { userId, step: { playbookId } },
    }),
  ]);

  const readinessPercent =
    totalSteps === 0 ? 100 : Math.round((completedCount / totalSteps) * 100);

  return { stepId, completed, readinessPercent };
}

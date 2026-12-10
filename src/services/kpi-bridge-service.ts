import { prisma } from '@/lib/prisma';
import { evaluateBusFactorRadar } from './radar-service';

export interface DivisionKpiSnapshot {
  divisionCode: 'ITDT' | 'HCGA';
  playbookCompletionRatio: number;
  onTimeHandoverPercent: number;
  busFactorHealthScore: number;
}

export async function buildMonthlyKpiSnapshot(): Promise<{
  generatedAt: string;
  divisions: DivisionKpiSnapshot[];
}> {
  const targetCodes: Array<'ITDT' | 'HCGA'> = ['ITDT', 'HCGA'];
  const radarAlerts = await evaluateBusFactorRadar();

  const divisions: DivisionKpiSnapshot[] = [];

  for (const code of targetCodes) {
    const division = await prisma.division.findUnique({ where: { code } });
    if (!division) {
      divisions.push({
        divisionCode: code,
        playbookCompletionRatio: 0,
        onTimeHandoverPercent: 100,
        busFactorHealthScore: 100,
      });
      continue;
    }

    const [totalSteps, completedProgress, totalHandovers, lockedHandovers, projectCount] =
      await Promise.all([
        prisma.playbookStep.count({ where: { playbook: { divisionId: division.id } } }),
        prisma.playbookProgress.count({
          where: { step: { playbook: { divisionId: division.id } } },
        }),
        prisma.handoverPacket.count({ where: { project: { divisionId: division.id } } }),
        prisma.handoverPacket.count({
          where: { project: { divisionId: division.id }, status: 'VERIFIED_LOCKED' },
        }),
        prisma.projectLineage.count({
          where: { divisionId: division.id, status: 'ACTIVE_PRODUCTION' },
        }),
      ]);

    const playbookCompletionRatio =
      totalSteps === 0 ? 100 : Math.min(100, Math.round((completedProgress / totalSteps) * 100));

    const onTimeHandoverPercent =
      totalHandovers === 0 ? 100 : Math.round((lockedHandovers / totalHandovers) * 100);

    const divAlerts = radarAlerts.filter((a) => a.divisionCode === code).length;
    const busFactorHealthScore =
      projectCount === 0
        ? 100
        : Math.max(0, Math.round(((projectCount - divAlerts) / projectCount) * 100));

    divisions.push({
      divisionCode: code,
      playbookCompletionRatio,
      onTimeHandoverPercent,
      busFactorHealthScore,
    });
  }

  return {
    generatedAt: new Date().toISOString(),
    divisions,
  };
}

export async function enqueueMonthlyKpiSnapshotOutbox(): Promise<string> {
  const snapshot = await buildMonthlyKpiSnapshot();
  const outbox = await prisma.outboxEvent.create({
    data: {
      eventType: 'derby.kpi.monthly_snapshot',
      targetSystem: 'RAHMA',
      payloadJson: snapshot as unknown as object,
      status: 'PENDING',
    },
  });
  return outbox.id;
}

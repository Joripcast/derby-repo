import { prisma } from '@/lib/prisma';

export interface BusFactorAlert {
  projectId: string;
  projectName: string;
  version: string;
  divisionCode: string;
  riskType: 'STALE_DOCS' | 'BUS_FACTOR_CRITICAL';
  detail: string;
  daysSinceVerified: number;
  maintainerName: string | null;
  contractDaysRemaining: number | null;
}

export async function evaluateBusFactorRadar(): Promise<BusFactorAlert[]> {
  const now = Date.now();
  const staleThresholdMs = 180 * 24 * 60 * 60 * 1000;
  const expiryThresholdMs = 30 * 24 * 60 * 60 * 1000;

  const activeProjects = await prisma.projectLineage.findMany({
    where: { status: 'ACTIVE_PRODUCTION' },
    include: {
      division: { select: { code: true } },
      currentMaintainer: {
        select: { id: true, name: true, role: true, contractEndDate: true },
      },
      handovers: {
        where: { status: 'VERIFIED_LOCKED' },
        select: { id: true },
      },
    },
  });

  const alerts: BusFactorAlert[] = [];

  for (const proj of activeProjects) {
    const ageMs = now - proj.lastVerifiedAt.getTime();
    const daysSinceVerified = Math.floor(ageMs / (24 * 60 * 60 * 1000));

    if (ageMs > staleThresholdMs) {
      alerts.push({
        projectId: proj.id,
        projectName: proj.name,
        version: proj.version,
        divisionCode: proj.division.code,
        riskType: 'STALE_DOCS',
        detail: `Documentation unverified for ${daysSinceVerified} days (> 180d threshold).`,
        daysSinceVerified,
        maintainerName: proj.currentMaintainer?.name ?? null,
        contractDaysRemaining: null,
      });
    }

    const maintainer = proj.currentMaintainer;
    if (maintainer?.role === 'INTERN' && maintainer.contractEndDate) {
      const remainingMs = maintainer.contractEndDate.getTime() - now;
      const contractDaysRemaining = Math.ceil(remainingMs / (24 * 60 * 60 * 1000));
      if (remainingMs <= expiryThresholdMs && proj.handovers.length === 0) {
        alerts.push({
          projectId: proj.id,
          projectName: proj.name,
          version: proj.version,
          divisionCode: proj.division.code,
          riskType: 'BUS_FACTOR_CRITICAL',
          detail: `Sole intern maintainer contract ends in ${contractDaysRemaining} days with no VERIFIED & LOCKED handover.`,
          daysSinceVerified,
          maintainerName: maintainer.name,
          contractDaysRemaining,
        });
      }
    }
  }

  return alerts;
}

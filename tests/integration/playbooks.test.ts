import { describe, expect, it } from 'vitest';
import { listPlaybooksForUser, togglePlaybookStep } from '@/services/playbook-service';
import { prisma } from '@/lib/prisma';

const hasDb = Boolean(process.env.DATABASE_URL && process.env.RUN_PG_TESTS === '1');

describe.skipIf(!hasDb)('PostgreSQL 18 Integration: Day-1 Survival Playbooks', () => {
  it('filters playbooks by division/track and toggles step readiness', async () => {
    const intern = await prisma.user.findUnique({ where: { email: 'intern.mbkm@gsi.co.id' } });
    expect(intern).not.toBeNull();
    if (!intern) return;

    const playbooks = await listPlaybooksForUser(intern.id, { division: 'ITDT', track: 'MBKM' });
    expect(playbooks.length).toBeGreaterThan(0);

    const first = playbooks[0];
    const firstStep = first?.steps[0];
    if (!first || !firstStep) return;

    const toggled = await togglePlaybookStep(intern.id, first.id, firstStep.id);
    expect(toggled.stepId).toBe(firstStep.id);
    expect(toggled.readinessPercent).toBeGreaterThanOrEqual(0);
  });
});

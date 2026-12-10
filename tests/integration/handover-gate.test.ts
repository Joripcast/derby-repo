import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';

const hasDb = Boolean(process.env.DATABASE_URL && process.env.RUN_PG_TESTS === '1');

describe.skipIf(!hasDb)('PostgreSQL 18 Integration: Handover Gate & RBAC', () => {
  it('verifies flagship RAHMA and PRESTON seeds exist as VERIFIED_LOCKED', async () => {
    const packets = await prisma.handoverPacket.findMany({
      where: {
        externalContractRef: { in: ['SEED-RAHMA-V2', 'SEED-PRESTON-V2'] },
      },
    });
    expect(packets).toHaveLength(2);
    expect(packets.every((p) => p.status === 'VERIFIED_LOCKED')).toBe(true);
  });
});

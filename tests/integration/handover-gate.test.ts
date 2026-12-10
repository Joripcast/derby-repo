import { describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import {
  HandoverLockError,
  deleteHandoverPacket,
  updateHandoverPacket,
} from '@/services/handover-service';

const hasDb = Boolean(process.env.DATABASE_URL && process.env.RUN_PG_TESTS === '1');

describe.skipIf(!hasDb)('PostgreSQL 18 Integration: Handover Gate & 422 Immutability', () => {
  it('verifies flagship RAHMA and PRESTON seeds are VERIFIED_LOCKED and rejects edits with 422', async () => {
    const packets = await prisma.handoverPacket.findMany({
      where: {
        externalContractRef: { in: ['SEED-RAHMA-V2', 'SEED-PRESTON-V2'] },
      },
    });
    expect(packets).toHaveLength(2);
    expect(packets.every((p) => p.status === 'VERIFIED_LOCKED')).toBe(true);

    const locked = packets[0];
    if (!locked) return;

    await expect(
      updateHandoverPacket(locked.id, locked.authorId, { repoRef: 'https://tamper.example' })
    ).rejects.toThrow(HandoverLockError);

    await expect(deleteHandoverPacket(locked.id, locked.authorId)).rejects.toThrow(
      HandoverLockError
    );
  });
});

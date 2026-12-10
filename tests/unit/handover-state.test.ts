import { describe, expect, it } from 'vitest';
import {
  HandoverLockError,
  assertPacketMutable,
  validateMandatoryHandoverSections,
} from '@/services/handover-service';

describe('HandoverPacket VERIFIED_LOCKED State Machine (Unit)', () => {
  it('blocks destructive edits on VERIFIED_LOCKED packets with 422 HandoverLockError', () => {
    expect(() => assertPacketMutable('DRAFT')).not.toThrow();
    expect(() => assertPacketMutable('PENDING_MENTOR_REVIEW')).not.toThrow();
    expect(() => assertPacketMutable('VERIFIED_LOCKED')).toThrow(HandoverLockError);
    try {
      assertPacketMutable('VERIFIED_LOCKED');
    } catch (err) {
      expect(err).toBeInstanceOf(HandoverLockError);
      expect((err as HandoverLockError).statusCode).toBe(422);
    }
  });

  it('validates all 4 mandatory sections before PENDING_MENTOR_REVIEW transition', () => {
    const missing = validateMandatoryHandoverSections({
      repoRef: 'https://git.gsi.co.id/itdt/derby',
      envRunbookMd: '',
      credentialsChecklistJson: null,
      walkthroughNotesMd: 'Walkthrough complete.',
    });
    expect(missing).toEqual(['envRunbookMd', 'credentialsChecklistJson']);

    const complete = validateMandatoryHandoverSections({
      repoRef: 'https://git.gsi.co.id/itdt/derby',
      envRunbookMd: 'DATABASE_URL + SESSION_SECRET',
      credentialsChecklistJson: { rotatedApiKeys: true },
      walkthroughNotesMd: 'Walkthrough complete.',
    });
    expect(complete).toEqual([]);
  });
});

import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/guard';
import { isPhaseEnabled } from '@/lib/feature-flags';
import {
  HandoverIncompleteError,
  HandoverLockError,
  verifyAndLockHandover,
} from '@/services/handover-service';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isPhaseEnabled(3)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 3 }, { status: 403 });
  }
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HC_ADMIN', 'MENTOR']);
  if ('response' in auth) return auth.response;

  const { id } = await context.params;
  try {
    const handover = await verifyAndLockHandover(id, auth.user.id);
    return NextResponse.json({ handover });
  } catch (err) {
    if (err instanceof HandoverLockError || err instanceof HandoverIncompleteError) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: 422 });
    }
    if (err instanceof Error && err.message === 'HANDOVER_NOT_FOUND') {
      return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    }
    throw err;
  }
}

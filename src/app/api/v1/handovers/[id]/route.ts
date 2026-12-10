import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/guard';
import { isPhaseEnabled } from '@/lib/feature-flags';
import {
  HandoverLockError,
  deleteHandoverPacket,
  updateHandoverPacket,
} from '@/services/handover-service';

const patchSchema = z.object({
  repoRef: z.string().min(1).optional(),
  envRunbookMd: z.string().min(1).optional(),
  credentialsChecklistJson: z.record(z.string(), z.unknown()).optional(),
  walkthroughNotesMd: z.string().min(1).optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isPhaseEnabled(3)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 3 }, { status: 403 });
  }
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const { id } = await context.params;
  try {
    const handover = await updateHandoverPacket(id, auth.user.id, parsed.data);
    return NextResponse.json({ handover });
  } catch (err) {
    if (err instanceof HandoverLockError) {
      return NextResponse.json(
        { error: err.code, message: err.message },
        { status: 422 }
      );
    }
    if (err instanceof Error && err.message === 'HANDOVER_NOT_FOUND') {
      return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    }
    throw err;
  }
}

export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isPhaseEnabled(3)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 3 }, { status: 403 });
  }
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HC_ADMIN']);
  if ('response' in auth) return auth.response;

  const { id } = await context.params;
  try {
    await deleteHandoverPacket(id, auth.user.id);
    return NextResponse.json({ deleted: true });
  } catch (err) {
    if (err instanceof HandoverLockError) {
      return NextResponse.json(
        { error: err.code, message: err.message },
        { status: 422 }
      );
    }
    if (err instanceof Error && err.message === 'HANDOVER_NOT_FOUND') {
      return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    }
    throw err;
  }
}

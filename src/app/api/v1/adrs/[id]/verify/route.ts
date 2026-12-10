import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/guard';
import { isPhaseEnabled } from '@/lib/feature-flags';
import { verifyAdr } from '@/services/adr-service';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isPhaseEnabled(2)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 2 }, { status: 403 });
  }
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HC_ADMIN', 'MENTOR']);
  if ('response' in auth) return auth.response;

  const { id } = await context.params;
  const adr = await verifyAdr(id, auth.user.id);
  return NextResponse.json({ adr });
}

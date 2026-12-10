import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/guard';
import { isPhaseEnabled } from '@/lib/feature-flags';
import { evaluateBusFactorRadar } from '@/services/radar-service';

export async function GET(req: NextRequest) {
  if (!isPhaseEnabled(3)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 3 }, { status: 403 });
  }
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HC_ADMIN', 'MENTOR']);
  if ('response' in auth) return auth.response;

  const alerts = await evaluateBusFactorRadar();
  return NextResponse.json({ alerts });
}

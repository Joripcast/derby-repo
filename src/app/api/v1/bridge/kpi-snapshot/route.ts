import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/guard';
import { enqueueMonthlyKpiSnapshotOutbox } from '@/services/kpi-bridge-service';

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HC_ADMIN', 'MENTOR']);
  if ('response' in auth) return auth.response;

  const outboxEventId = await enqueueMonthlyKpiSnapshotOutbox();
  return NextResponse.json({
    queued: true,
    eventType: 'derby.kpi.monthly_snapshot',
    targetSystem: 'RAHMA',
    outboxEventId,
  });
}

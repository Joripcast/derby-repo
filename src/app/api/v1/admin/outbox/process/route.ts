import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/guard';
import { isPhaseEnabled } from '@/lib/feature-flags';
import { timingSafeCompare } from '@/lib/security';
import { PrismaOutboxWorkerService } from '@/adapters/outbox/outbox-worker';

export async function POST(req: NextRequest) {
  if (!isPhaseEnabled(3)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 3 }, { status: 403 });
  }

  const cronHeader = req.headers.get('x-cron-secret') ?? '';
  const cronSecret = process.env.OUTBOX_CRON_SECRET ?? '';
  const isValidCron = Boolean(cronSecret && cronHeader && timingSafeCompare(cronHeader, cronSecret));

  if (!isValidCron) {
    const auth = await requireAuth(req, ['SUPER_ADMIN']);
    if ('response' in auth) return auth.response;
  }

  const worker = new PrismaOutboxWorkerService();
  const summary = await worker.processPendingBatch(25);
  return NextResponse.json({ summary });
}

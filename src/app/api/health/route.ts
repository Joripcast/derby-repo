import { NextResponse } from 'next/server';
import { getDerbyRolloutPhase } from '@/lib/canonical-rbac';

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: 'DERBY',
    phase: getDerbyRolloutPhase(),
    timestamp: new Date().toISOString(),
  });
}

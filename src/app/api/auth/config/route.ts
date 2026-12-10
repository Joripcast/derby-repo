import { NextResponse, type NextRequest } from 'next/server';
import { getDerbyRolloutPhase, isPhase4Enabled } from '@/lib/canonical-rbac';
import { getPrestonBaseUrl, getRahmaBaseUrl } from '@/lib/bridge';
import { getSessionUser } from '@/lib/guard';

export async function GET(req: NextRequest) {
  const isProd = process.env.NODE_ENV === 'production';
  const phase4Enabled = isPhase4Enabled();
  const session = phase4Enabled ? await getSessionUser(req) : null;

  return NextResponse.json({
    showDemoQuickLogin: !isProd,
    allowPublicSignup: !isProd,
    rolloutPhase: getDerbyRolloutPhase(),
    phase4Enabled,
    currentUserRole: session?.role ?? null,
    fleetUrls: phase4Enabled
      ? {
          STAFFORD: (process.env.STAFFORD_BASE_URL || 'http://localhost:3002').replace(/\/+$/, ''),
          RAHMA: getRahmaBaseUrl(),
          PRESTON: getPrestonBaseUrl(),
          DERBY: process.env.DERBY_BASE_URL || 'http://localhost:3001',
        }
      : null,
  });
}

import { NextResponse } from 'next/server';
import { isPhase4Enabled } from '@/lib/canonical-rbac';

export async function GET() {
  if (!isPhase4Enabled()) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'Fitur Phase 4 (Fleet Manifest) belum diaktifkan.' },
      { status: 403 }
    );
  }

  const staffordUrl = (
    process.env.STAFFORD_BASE_URL || 'http://localhost:3002'
  )
    .trim()
    .replace(/\/+$/, '');

  try {
    const res = await fetch(`${staffordUrl}/api/v1/fleet/manifest`, {
      signal: AbortSignal.timeout(2000),
    });
    if (res.ok) {
      const json = await res.json();
      return NextResponse.json(json, {
        headers: { 'Cache-Control': 'private, max-age=10' },
      });
    }
  } catch {
    // Fallback below when STAFFORD is unreachable
  }

  return NextResponse.json({
    success: true,
    data: {
      idp: { app: 'STAFFORD', baseUrl: staffordUrl, rolloutPhase: 4 },
      apps: [
        { id: 'RAHMA', health: { ok: false, status: 'OFFLINE', latencyMs: 0 } },
        { id: 'PRESTON', health: { ok: false, status: 'OFFLINE', latencyMs: 0 } },
        { id: 'DERBY', health: { ok: true, status: 'HEALTHY', latencyMs: 1 } },
      ],
    },
  });
}

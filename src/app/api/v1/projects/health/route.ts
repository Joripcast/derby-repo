import { NextResponse } from 'next/server';
import { getPrestonBaseUrl, getRahmaBaseUrl } from '@/lib/bridge';

export interface ServiceHealthSnapshot {
  service: 'RAHMA' | 'PRESTON';
  url: string;
  status: 'Operational' | 'Degraded';
  latencyMs: number | null;
}

async function probeHealth(
  service: 'RAHMA' | 'PRESTON',
  baseUrl: string
): Promise<ServiceHealthSnapshot> {
  const healthUrl = `${baseUrl}/api/health`;
  const started = Date.now();
  try {
    const res = await fetch(healthUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(1500),
      cache: 'no-store',
    });
    const latencyMs = Date.now() - started;
    return {
      service,
      url: healthUrl,
      status: res.ok ? 'Operational' : 'Degraded',
      latencyMs,
    };
  } catch {
    return {
      service,
      url: healthUrl,
      status: 'Degraded',
      latencyMs: null,
    };
  }
}

export async function GET() {
  const [rahma, preston] = await Promise.all([
    probeHealth('RAHMA', getRahmaBaseUrl()),
    probeHealth('PRESTON', getPrestonBaseUrl()),
  ]);

  return NextResponse.json({
    checkedAt: new Date().toISOString(),
    telemetry: { rahma, preston },
  });
}

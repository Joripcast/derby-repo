import { NextResponse } from 'next/server';
import { getRolloutPhase } from '@/lib/feature-flags';

export async function GET() {
  const isProd = process.env.NODE_ENV === 'production';
  return NextResponse.json({
    showDemoQuickLogin: !isProd,
    allowPublicSignup: !isProd,
    rolloutPhase: getRolloutPhase(),
  });
}

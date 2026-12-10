import { NextResponse, type NextRequest } from 'next/server';
import { DivisionCode } from '@prisma/client';
import { z } from 'zod';
import { requireAuth } from '@/lib/guard';
import { isPhaseEnabled } from '@/lib/feature-flags';
import { createAdr, listAdrs } from '@/services/adr-service';

const createAdrSchema = z.object({
  title: z.string().min(5).max(180),
  contextMd: z.string().min(10).max(10_000),
  decisionMd: z.string().min(10).max(10_000),
  divisionCode: z.nativeEnum(DivisionCode).optional(),
});

export async function GET(req: NextRequest) {
  if (!isPhaseEnabled(2)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 2 }, { status: 403 });
  }
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const adrs = await listAdrs();
  return NextResponse.json({ adrs });
}

export async function POST(req: NextRequest) {
  if (!isPhaseEnabled(2)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 2 }, { status: 403 });
  }
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createAdrSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const adr = await createAdr(auth.user.id, parsed.data);
  return NextResponse.json({ adr }, { status: 201 });
}

import { NextResponse, type NextRequest } from 'next/server';
import { CohortTrack, DivisionCode } from '@prisma/client';
import { z } from 'zod';
import { requireAuth } from '@/lib/guard';
import { listPlaybooksForUser } from '@/services/playbook-service';

const querySchema = z.object({
  division: z.nativeEnum(DivisionCode).optional(),
  track: z.nativeEnum(CohortTrack).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const parsed = querySchema.safeParse({
    division: req.nextUrl.searchParams.get('division') ?? undefined,
    track: req.nextUrl.searchParams.get('track') ?? undefined,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const playbooks = await listPlaybooksForUser(auth.user.id, parsed.data);
  return NextResponse.json({ playbooks });
}

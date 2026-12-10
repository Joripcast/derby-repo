import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/guard';
import { isPhaseEnabled } from '@/lib/feature-flags';
import { forkSuccessorHandover } from '@/services/handover-service';

const createHandoverSchema = z.object({
  projectId: z.string().min(1),
  parentPacketId: z.string().optional(),
  version: z.string().min(2).max(20).default('v1.0'),
});

export async function GET(req: NextRequest) {
  if (!isPhaseEnabled(3)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 3 }, { status: 403 });
  }
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const handovers = await prisma.handoverPacket.findMany({
    include: {
      project: { select: { id: true, name: true, slug: true, version: true } },
      author: { select: { id: true, name: true, email: true } },
      mentor: { select: { id: true, name: true, email: true } },
      artifacts: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ handovers });
}

export async function POST(req: NextRequest) {
  if (!isPhaseEnabled(3)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 3 }, { status: 403 });
  }
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createHandoverSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  if (parsed.data.parentPacketId) {
    const forked = await forkSuccessorHandover(
      parsed.data.parentPacketId,
      auth.user.id,
      parsed.data.version
    );
    return NextResponse.json({ handover: forked }, { status: 201 });
  }

  const handover = await prisma.handoverPacket.create({
    data: {
      projectId: parsed.data.projectId,
      authorId: auth.user.id,
      version: parsed.data.version,
      status: 'DRAFT',
    },
  });

  return NextResponse.json({ handover }, { status: 201 });
}

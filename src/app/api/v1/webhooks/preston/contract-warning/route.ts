import crypto from 'node:crypto';
import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { isPhaseEnabled } from '@/lib/feature-flags';
import { timingSafeCompare } from '@/lib/security';

const webhookSchema = z.object({
  externalContractRef: z.string().min(3).max(120),
  internEmail: z.string().email(),
  projectSlug: z.string().min(2),
});

export async function POST(req: NextRequest) {
  if (!isPhaseEnabled(3)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 3 }, { status: 403 });
  }

  const rawBody = await req.text();
  const signature = req.headers.get('x-preston-signature') ?? '';
  const secret = process.env.PRESTON_WEBHOOK_SECRET ?? '';
  if (!secret || !signature) {
    return NextResponse.json({ error: 'UNAUTHORIZED_WEBHOOK' }, { status: 401 });
  }

  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  if (!timingSafeCompare(signature, expected)) {
    return NextResponse.json({ error: 'INVALID_SIGNATURE' }, { status: 401 });
  }

  const parsed = webhookSchema.safeParse(JSON.parse(rawBody || '{}'));
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  // Idempotency check via externalContractRef
  const existing = await prisma.handoverPacket.findUnique({
    where: { externalContractRef: parsed.data.externalContractRef },
  });
  if (existing) {
    return NextResponse.json({ idempotent: true, handover: existing }, { status: 200 });
  }

  const [intern, project] = await Promise.all([
    prisma.user.findUnique({ where: { email: parsed.data.internEmail.toLowerCase() } }),
    prisma.projectLineage.findUnique({ where: { slug: parsed.data.projectSlug } }),
  ]);

  if (!intern || !project) {
    return NextResponse.json({ error: 'TARGET_USER_OR_PROJECT_NOT_FOUND' }, { status: 404 });
  }

  const handover = await prisma.$transaction(async (tx) => {
    const created = await tx.handoverPacket.create({
      data: {
        projectId: project.id,
        authorId: intern.id,
        status: 'DRAFT',
        externalContractRef: parsed.data.externalContractRef,
      },
    });
    await tx.auditEvent.create({
      data: {
        actorId: intern.id,
        action: 'PRESTON_30D_HANDOVER_PROVISIONED',
        entityType: 'HandoverPacket',
        entityId: created.id,
        metadataJson: { externalContractRef: parsed.data.externalContractRef },
      },
    });
    return created;
  });

  return NextResponse.json({ idempotent: false, handover }, { status: 201 });
}

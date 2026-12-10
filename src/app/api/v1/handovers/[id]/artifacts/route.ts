import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/guard';
import { isPhaseEnabled } from '@/lib/feature-flags';
import { LocalStorageAdapter } from '@/adapters/storage/local-storage';
import { HandoverLockError, assertPacketMutable } from '@/services/handover-service';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isPhaseEnabled(3)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 3 }, { status: 403 });
  }
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const { id } = await context.params;
  const packet = await prisma.handoverPacket.findUnique({ where: { id } });
  if (!packet) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  try {
    assertPacketMutable(packet.status);
  } catch (err) {
    if (err instanceof HandoverLockError) {
      return NextResponse.json({ error: err.code, message: err.message }, { status: 422 });
    }
    throw err;
  }

  const formData = await req.formData().catch(() => null);
  const file = formData?.get('file');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'MISSING_FILE' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const storage = new LocalStorageAdapter();

  try {
    const stored = await storage.putArtifact({
      fileName: file.name,
      mimeType: file.type || 'application/octet-stream',
      buffer,
      handoverPacketId: id,
    });

    const artifact = await prisma.artifact.create({
      data: {
        handoverPacketId: id,
        fileName: file.name,
        mimeType: file.type || 'application/octet-stream',
        sizeBytes: stored.sizeBytes,
        storageKey: stored.storageKey,
        storageProvider: stored.storageProvider,
        sha256Checksum: stored.sha256Checksum,
      },
    });

    return NextResponse.json({ artifact }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: 'ARTIFACT_REJECTED', message: err instanceof Error ? err.message : 'Invalid file' },
      { status: 422 }
    );
  }
}

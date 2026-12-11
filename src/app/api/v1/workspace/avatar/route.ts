import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/guard';
import { isPhase4Enabled } from '@/lib/canonical-rbac';

const MAX_AVATAR_BYTES = 512 * 1024; // 512 KB
const ALLOWED_AVATAR_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const user = await prisma.user.findUnique({
    where: { id: auth.user.id },
    select: { avatarBytes: true, avatarMime: true, avatarUrl: true },
  });

  if (user?.avatarBytes && user.avatarMime) {
    return new NextResponse(new Uint8Array(user.avatarBytes), {
      status: 200,
      headers: {
        'Content-Type': user.avatarMime,
        'Cache-Control': 'private, max-age=60',
      },
    });
  }

  if (user?.avatarUrl) {
    const dataMatch = /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/i.exec(
      user.avatarUrl
    );
    if (dataMatch && dataMatch[1] && dataMatch[2]) {
      const buf = Buffer.from(dataMatch[2], 'base64');
      return new NextResponse(new Uint8Array(buf), {
        status: 200,
        headers: {
          'Content-Type': dataMatch[1],
          'Cache-Control': 'private, max-age=60',
        },
      });
    }
    return NextResponse.redirect(user.avatarUrl, 302);
  }

  return NextResponse.json({ error: 'AVATAR_NOT_FOUND' }, { status: 404 });
}

export async function POST(req: NextRequest) {
  if (isPhase4Enabled()) {
    return NextResponse.json(
      { error: 'FORBIDDEN', message: 'Perubahan avatar dikelola terpusat di STAFFORD pada Phase 4.' },
      { status: 403 }
    );
  }
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const formData = await req.formData().catch(() => null);
  const file = formData?.get('avatar');
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'MISSING_AVATAR_FILE' }, { status: 400 });
  }
  if (!ALLOWED_AVATAR_MIMES.has(file.type)) {
    return NextResponse.json({ error: 'UNSUPPORTED_AVATAR_MIME' }, { status: 422 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  if (bytes.byteLength > MAX_AVATAR_BYTES) {
    return NextResponse.json({ error: 'AVATAR_TOO_LARGE' }, { status: 422 });
  }

  await prisma.user.update({
    where: { id: auth.user.id },
    data: {
      avatarBytes: bytes,
      avatarMime: file.type,
    },
  });

  return NextResponse.json({ updated: true, mime: file.type, sizeBytes: bytes.byteLength });
}

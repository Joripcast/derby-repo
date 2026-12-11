import { NextResponse, type NextRequest } from 'next/server';
import { AssetType, DivisionCode } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/guard';
import { normalizeHex } from '@/lib/wcag';

const createAssetSchema = z.object({
  title: z.string().min(3).max(160),
  description: z.string().min(3).max(500),
  assetType: z.nativeEnum(AssetType),
  divisionCode: z.nativeEnum(DivisionCode),
  hexTag: z.string().default('#D9810D'),
  payloadJson: z.record(z.string(), z.unknown()).optional(),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const assets = await prisma.assetTemplate.findMany({
    include: { division: { select: { code: true, name: true } } },
    orderBy: { createdAt: 'desc' },
  });

  return NextResponse.json({ assets });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HC_ADMIN', 'MENTOR', 'DIV_STAFF']);
  if ('response' in auth) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createAssetSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const division = await prisma.division.findUnique({
    where: { code: parsed.data.divisionCode },
  });
  if (!division) {
    return NextResponse.json({ error: 'DIVISION_NOT_FOUND' }, { status: 404 });
  }

  const asset = await prisma.assetTemplate.create({
    data: {
      title: parsed.data.title,
      description: parsed.data.description,
      assetType: parsed.data.assetType,
      divisionId: division.id,
      hexTag: normalizeHex(parsed.data.hexTag),
      payloadJson: (parsed.data.payloadJson ?? {}) as object,
    },
  });

  return NextResponse.json({ asset }, { status: 201 });
}

import { NextResponse, type NextRequest } from 'next/server';
import {
  CohortTrack,
  DivisionCode,
  KnowledgeTransferStatus,
  KnowledgeTransferType,
} from '@prisma/client';
import { z } from 'zod';
import { requireAuth } from '@/lib/guard';
import {
  createKnowledgeTransfer,
  listKnowledgeTransfers,
} from '@/services/knowledge-transfer-service';

const createSchema = z.object({
  title: z.string().min(5).max(200),
  summary: z.string().min(10).max(500),
  contentMd: z.string().min(15).max(30_000),
  docType: z.nativeEnum(KnowledgeTransferType),
  cohortTrack: z.nativeEnum(CohortTrack).optional(),
  cohortBatch: z.string().max(60).optional(),
  divisionCode: z.nativeEnum(DivisionCode).optional(),
  tags: z.array(z.string().max(40)).max(10).optional(),
  externalUrl: z
    .string()
    .url()
    .refine((u) => u.startsWith('https://') || u.startsWith('http://'), {
      message: 'URL harus diawali http:// atau https://',
    })
    .optional()
    .or(z.literal('')),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const sp = req.nextUrl.searchParams;
  const docTypeRaw = sp.get('docType');
  const statusRaw = sp.get('status');
  const divRaw = sp.get('divisionCode');
  const trackRaw = sp.get('cohortTrack');

  const items = await listKnowledgeTransfers({
    q: sp.get('q') ?? undefined,
    docType:
      docTypeRaw && docTypeRaw in KnowledgeTransferType
        ? (docTypeRaw as KnowledgeTransferType)
        : undefined,
    status:
      statusRaw && statusRaw in KnowledgeTransferStatus
        ? (statusRaw as KnowledgeTransferStatus)
        : undefined,
    divisionCode:
      divRaw && divRaw in DivisionCode
        ? (divRaw as DivisionCode)
        : undefined,
    cohortTrack:
      trackRaw && trackRaw in CohortTrack
        ? (trackRaw as CohortTrack)
        : undefined,
  });

  return NextResponse.json({ items });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const item = await createKnowledgeTransfer(auth.user.id, auth.user.role, {
    ...parsed.data,
    externalUrl: parsed.data.externalUrl || undefined,
  });
  return NextResponse.json({ item }, { status: 201 });
}

import { NextResponse, type NextRequest } from 'next/server';
import {
  CohortTrack,
  DivisionCode,
  KnowledgeTransferStatus,
  KnowledgeTransferType,
} from '@prisma/client';
import { verifyBridgeRequest } from '@/lib/bridge';
import { listKnowledgeTransfers } from '@/services/knowledge-transfer-service';

export async function GET(req: NextRequest) {
  const verified = verifyBridgeRequest(req, '');
  if (!verified.ok) {
    return NextResponse.json(
      { error: 'UNAUTHORIZED', message: verified.error },
      { status: 401 }
    );
  }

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

  return NextResponse.json({
    source: 'DERBY',
    total: items.length,
    items,
  });
}

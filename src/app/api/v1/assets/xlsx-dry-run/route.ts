import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/guard';
import { generateXlsxBuffer, validateXlsxDryRun, xlsxTemplateSchema } from '@/lib/xlsx';

export async function POST(req: NextRequest) {
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HC_ADMIN', 'MENTOR', 'DIV_STAFF']);
  if ('response' in auth) return auth.response;

  const body = await req.json().catch(() => null);
  const dryRun = validateXlsxDryRun(body);
  const download = req.nextUrl.searchParams.get('download') === '1';

  if (!dryRun.valid) {
    return NextResponse.json(
      { error: 'XLSX_DRY_RUN_FAILED', dryRun },
      { status: 422 }
    );
  }

  if (!download) {
    return NextResponse.json({ dryRun });
  }

  const payload = xlsxTemplateSchema.parse(body);
  const buffer = await generateXlsxBuffer(payload);
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${payload.sheetName}.xlsx"`,
    },
  });
}

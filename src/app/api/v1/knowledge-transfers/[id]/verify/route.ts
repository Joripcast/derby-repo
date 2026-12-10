import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/guard';
import { verifyAndPublishKnowledgeTransfer } from '@/services/knowledge-transfer-service';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth(req, ['MENTOR', 'HC_ADMIN', 'SUPER_ADMIN']);
  if ('response' in auth) return auth.response;

  const { id } = await context.params;
  const item = await verifyAndPublishKnowledgeTransfer(id, auth.user.id);
  if (!item) {
    return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
  }

  return NextResponse.json({ item });
}

import { NextResponse, type NextRequest } from 'next/server';
import { requireAuth } from '@/lib/guard';
import { togglePlaybookStep } from '@/services/playbook-service';

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string; stepId: string }> }
) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const { id, stepId } = await context.params;
  try {
    const result = await togglePlaybookStep(auth.user.id, id, stepId);
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof Error && err.message === 'PLAYBOOK_STEP_NOT_FOUND') {
      return NextResponse.json({ error: 'NOT_FOUND' }, { status: 404 });
    }
    throw err;
  }
}

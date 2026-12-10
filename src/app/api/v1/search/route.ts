import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { requireAuth } from '@/lib/guard';
import { searchKnowledgeBase } from '@/services/search-service';

const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(120),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const parsed = searchQuerySchema.safeParse({
    q: req.nextUrl.searchParams.get('q') ?? '',
    limit: req.nextUrl.searchParams.get('limit') ?? 20,
  });

  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  const results = await searchKnowledgeBase(parsed.data.q, parsed.data.limit);
  return NextResponse.json({ query: parsed.data.q, results });
}

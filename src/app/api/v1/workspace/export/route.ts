import { NextResponse, type NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAuth } from '@/lib/guard';

export async function GET(req: NextRequest) {
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const [playbooks, assets, progress] = await Promise.all([
    prisma.playbook.findMany({ include: { steps: true } }),
    prisma.assetTemplate.findMany(),
    prisma.playbookProgress.findMany({ where: { userId: auth.user.id } }),
  ]);

  const snapshot = {
    exportedAt: new Date().toISOString(),
    exportedBy: auth.user.email,
    role: auth.user.role,
    playbooksCount: playbooks.length,
    assetsCount: assets.length,
    myCompletedSteps: progress.length,
    data: { playbooks, assets, progress },
  };

  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': `attachment; filename="derby-workspace-backup-${Date.now()}.json"`,
    },
  });
}

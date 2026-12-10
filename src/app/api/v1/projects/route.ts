import { NextResponse, type NextRequest } from 'next/server';
import { DivisionCode, ProjectStatus } from '@prisma/client';
import { z } from 'zod';
import { requireAuth } from '@/lib/guard';
import { isPhaseEnabled } from '@/lib/feature-flags';
import { createOrForkProject, listProjects } from '@/services/project-service';

const createProjectSchema = z.object({
  name: z.string().min(2).max(100),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/),
  version: z.string().min(2).max(20).default('v1.0'),
  cohortLabel: z.string().max(80).optional(),
  parentProjectId: z.string().optional(),
  divisionCode: z.nativeEnum(DivisionCode),
  status: z.nativeEnum(ProjectStatus).default('ACTIVE_PRODUCTION'),
  techStack: z.array(z.string().min(1)).default([]),
  allocatedPorts: z.array(z.number().int().min(1).max(65535)).default([]),
  repoUrl: z.string().url().optional(),
  runbookMd: z.string().max(10_000).optional(),
  currentMaintainerId: z.string().optional(),
});

export async function GET(req: NextRequest) {
  if (!isPhaseEnabled(2)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 2 }, { status: 403 });
  }
  const auth = await requireAuth(req);
  if ('response' in auth) return auth.response;

  const projects = await listProjects();
  return NextResponse.json({ projects });
}

export async function POST(req: NextRequest) {
  if (!isPhaseEnabled(2)) {
    return NextResponse.json({ error: 'FEATURE_PHASE_LOCKED', requiredPhase: 2 }, { status: 403 });
  }
  const auth = await requireAuth(req, ['SUPER_ADMIN', 'HC_ADMIN', 'MENTOR']);
  if ('response' in auth) return auth.response;

  const body = await req.json().catch(() => null);
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'VALIDATION_ERROR', issues: parsed.error.issues },
      { status: 400 }
    );
  }

  try {
    const project = await createOrForkProject(auth.user.id, parsed.data);
    return NextResponse.json({ project }, { status: 201 });
  } catch (err) {
    if (err instanceof Error && err.message.includes('NOT_FOUND')) {
      return NextResponse.json({ error: err.message }, { status: 404 });
    }
    throw err;
  }
}

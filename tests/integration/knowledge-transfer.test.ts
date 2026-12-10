import { NextRequest } from 'next/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '@/lib/prisma';
import { issueSessionToken, SESSION_COOKIE_NAME } from '@/lib/guard';
import { GET as listKts, POST as createKt } from '@/app/api/v1/knowledge-transfers/route';
import { POST as verifyKt } from '@/app/api/v1/knowledge-transfers/[id]/verify/route';
import { POST as upvoteKt } from '@/app/api/v1/knowledge-transfers/[id]/upvote/route';

const runDbTests = Boolean(process.env.DATABASE_URL);

describe.skipIf(!runDbTests)(
  'DERBY Knowledge Transfer Repository (Research, Articles & Intern Outputs)',
  () => {
    let internCookie = '';
    let mentorCookie = '';
    let createdId = '';

    beforeAll(async () => {
      const intern = await prisma.user.findFirstOrThrow({ where: { role: 'INTERN' } });
      const mentor = await prisma.user.findFirstOrThrow({ where: { role: 'MENTOR' } });

      const internSess = await issueSessionToken({
        id: intern.id,
        email: intern.email,
        name: intern.name,
        role: intern.role,
        divisionId: intern.divisionId,
        pwdSig: intern.pwdSig,
      });
      const mentorSess = await issueSessionToken({
        id: mentor.id,
        email: mentor.email,
        name: mentor.name,
        role: mentor.role,
        divisionId: mentor.divisionId,
        pwdSig: mentor.pwdSig,
      });

      internCookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(internSess.token)}`;
      mentorCookie = `${SESSION_COOKIE_NAME}=${encodeURIComponent(mentorSess.token)}`;
    });

    afterAll(async () => {
      if (createdId) {
        await prisma.knowledgeTransfer.deleteMany({ where: { id: createdId } });
      }
      await prisma.$disconnect();
    });

    it('allows INTERN to submit research output (PENDING_REVIEW) and MENTOR to publish (PUBLISHED)', async () => {
      const createRes = await createKt(
        new NextRequest('http://localhost:3001/api/v1/knowledge-transfers', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Host: 'localhost:3001',
            Origin: 'http://localhost:3001',
            Cookie: internCookie,
          },
          body: JSON.stringify({
            title: 'Riset Implementasi Cache PostgreSQL pada Modul Magang GSI',
            summary: 'Penelitian pengujian latensi query dan indexing untuk laporan akhir magang.',
            contentMd: '## Pendahuluan\nStudi performa query pada skala data kohort 2026.',
            docType: 'RESEARCH_PAPER',
            divisionCode: 'ITDT',
            cohortTrack: 'MBKM',
            cohortBatch: 'Batch 2026-Q4',
            tags: ['riset', 'postgresql'],
          }),
        })
      );
      expect(createRes.status).toBe(201);
      const createdJson = (await createRes.json()) as {
        item: { id: string; status: string; code: string };
      };
      createdId = createdJson.item.id;
      expect(createdJson.item.status).toBe('PENDING_REVIEW');
      expect(createdJson.item.code).toMatch(/^KT-\d{4}-\d{3}$/);

      // INTERN cannot verify/publish -> 403
      const internVerify = await verifyKt(
        new NextRequest(`http://localhost:3001/api/v1/knowledge-transfers/${createdId}/verify`, {
          method: 'POST',
          headers: { Host: 'localhost:3001', Origin: 'http://localhost:3001', Cookie: internCookie },
        }),
        { params: Promise.resolve({ id: createdId }) }
      );
      expect(internVerify.status).toBe(403);

      // MENTOR verifies & publishes -> 200 PUBLISHED
      const mentorVerify = await verifyKt(
        new NextRequest(`http://localhost:3001/api/v1/knowledge-transfers/${createdId}/verify`, {
          method: 'POST',
          headers: { Host: 'localhost:3001', Origin: 'http://localhost:3001', Cookie: mentorCookie },
        }),
        { params: Promise.resolve({ id: createdId }) }
      );
      expect(mentorVerify.status).toBe(200);
      const verifiedJson = (await mentorVerify.json()) as { item: { status: string } };
      expect(verifiedJson.item.status).toBe('PUBLISHED');

      // Upvote -> 200
      const upRes = await upvoteKt(
        new NextRequest(`http://localhost:3001/api/v1/knowledge-transfers/${createdId}/upvote`, {
          method: 'POST',
          headers: { Host: 'localhost:3001', Origin: 'http://localhost:3001', Cookie: internCookie },
        }),
        { params: Promise.resolve({ id: createdId }) }
      );
      expect(upRes.status).toBe(200);
      const upJson = (await upRes.json()) as { upvotes: number };
      expect(upJson.upvotes).toBe(1);

      // Search & list
      const listRes = await listKts(
        new NextRequest('http://localhost:3001/api/v1/knowledge-transfers?q=Cache+PostgreSQL', {
          headers: { Cookie: internCookie },
        })
      );
      expect(listRes.status).toBe(200);
      const listJson = (await listRes.json()) as { items: Array<{ id: string }> };
      expect(listJson.items.some((i) => i.id === createdId)).toBe(true);
    });
  }
);

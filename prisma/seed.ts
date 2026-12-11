import { PrismaClient } from '@prisma/client';
import { hashPassword } from '../src/lib/security';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_DEV_SEED !== 'true') {
    throw new Error(
      'SEED_ABORTED: prisma/seed.ts cannot run in production without ALLOW_DEV_SEED=true.'
    );
  }

  const divisions = [
    { code: 'DS' as const, name: 'Digital Solution', hexColor: '#0084D1' },
    { code: 'FAT' as const, name: 'Finance, Accounting & Tax', hexColor: '#B45309' },
    { code: 'HCGA' as const, name: 'Human Capital & General Affairs', hexColor: '#0A7B83' },
    { code: 'MKT' as const, name: 'Marketing', hexColor: '#7C3AED' },
    { code: 'MS' as const, name: 'Maintenance Service', hexColor: '#D97706' },
    { code: 'PS' as const, name: 'Procurement & Support', hexColor: '#0F766E' },
    { code: 'SCS' as const, name: 'Supply Chain Solution', hexColor: '#0369A1' },
    // Legacy codes kept for backward compatibility with existing tests/records
    { code: 'ITDT' as const, name: 'Digital Solution & IT (Legacy)', hexColor: '#0084D1' },
    { code: 'OPS' as const, name: 'Operations (Legacy)', hexColor: '#D97706' },
    { code: 'COM' as const, name: 'Commercial (Legacy)', hexColor: '#0F766E' },
    { code: 'FIN' as const, name: 'Finance & Accounting (Legacy)', hexColor: '#B45309' },
  ];

  for (const div of divisions) {
    await prisma.division.upsert({
      where: { code: div.code },
      update: { name: div.name, hexColor: div.hexColor },
      create: div,
    });
  }

  const itdt = await prisma.division.findUniqueOrThrow({ where: { code: 'ITDT' } });
  const ds = await prisma.division.findUniqueOrThrow({ where: { code: 'DS' } });
  const fat = await prisma.division.findUniqueOrThrow({ where: { code: 'FAT' } });
  const hcga = await prisma.division.findUniqueOrThrow({ where: { code: 'HCGA' } });
  const ms = await prisma.division.findUniqueOrThrow({ where: { code: 'MS' } });
  const scs = await prisma.division.findUniqueOrThrow({ where: { code: 'SCS' } });

  const { passwordHash, pwdSig } = hashPassword('DerbyGsi2026!');

  const mentor = await prisma.user.upsert({
    where: { email: 'mentor.itdt@gsi.co.id' },
    update: {},
    create: {
      email: 'mentor.itdt@gsi.co.id',
      name: 'Raka Pratama (Mentor ITDT)',
      passwordHash,
      pwdSig,
      role: 'MENTOR',
      divisionId: itdt.id,
      isActive: true,
    },
  });

  const hcAdmin = await prisma.user.upsert({
    where: { email: 'hc.admin@gsi.co.id' },
    update: {},
    create: {
      email: 'hc.admin@gsi.co.id',
      name: 'Sinta Dewi (HC Admin)',
      passwordHash,
      pwdSig,
      role: 'HC_ADMIN',
      divisionId: hcga.id,
      isActive: true,
    },
  });

  await prisma.user.upsert({
    where: { email: 'intern.mbkm@gsi.co.id' },
    update: {},
    create: {
      email: 'intern.mbkm@gsi.co.id',
      name: 'Bima Nugroho (Intern MBKM)',
      passwordHash,
      pwdSig,
      role: 'INTERN',
      divisionId: itdt.id,
      cohortTrack: 'MBKM',
      cohortBatch: 'Batch 2026-Q4',
      contractEndDate: new Date(Date.now() + 24 * 24 * 60 * 60 * 1000),
      isActive: true,
    },
  });

  // Day-1 Survival Playbooks
  const stackPlaybook = await prisma.playbook.upsert({
    where: { slug: 'digital-solution-stack-ports' },
    update: {},
    create: {
      slug: 'digital-solution-stack-ports',
      title: 'Digital Solution Stack & Local Ports',
      summary: 'Setup PostgreSQL 18, Node 22 LTS, and local port allocations (:3001 DERBY, :3456 RAHMA, :3000 PRESTON).',
      divisionId: itdt.id,
      track: 'MBKM',
      category: 'STACK_PORTS',
      isCore: true,
    },
  });

  const existingSteps = await prisma.playbookStep.count({ where: { playbookId: stackPlaybook.id } });
  if (existingSteps === 0) {
    await prisma.playbookStep.createMany({
      data: [
        {
          playbookId: stackPlaybook.id,
          orderIndex: 1,
          title: 'Install Node.js 22 LTS & verify npm run typecheck',
          instructionMd: 'Run `node -v` (>=22.0.0) and verify workspace TypeScript passes.',
          isRequired: true,
        },
        {
          playbookId: stackPlaybook.id,
          orderIndex: 2,
          title: 'Reserve local ports (:3001 DERBY, :3456 RAHMA, :3000 PRESTON)',
          instructionMd: 'Ensure no port collisions before starting local dev servers.',
          isRequired: true,
        },
        {
          playbookId: stackPlaybook.id,
          orderIndex: 3,
          title: 'Apply PostgreSQL 18 schema & tsvector GIN triggers',
          instructionMd: 'Run `npx prisma migrate deploy` and `psql -f prisma/sql/001_tsvector_fts.sql`.',
          isRequired: true,
        },
      ],
    });
  }

  await prisma.playbook.upsert({
    where: { slug: 'corporate-security-access' },
    update: {},
    create: {
      slug: 'corporate-security-access',
      title: 'Corporate Security & Access',
      summary: 'VPN onboarding, .env secret hygiene, and GSI RBAC policy.',
      divisionId: hcga.id,
      category: 'SECURITY_ACCESS',
      isCore: true,
    },
  });

  // Inaugural Flagship Seed Entries: RAHMA & PRESTON
  const rahma = await prisma.projectLineage.upsert({
    where: { slug: 'rahma' },
    update: {},
    create: {
      slug: 'rahma',
      name: 'RAHMA',
      version: 'v2.0',
      cohortLabel: 'Batch 2 Production',
      divisionId: itdt.id,
      status: 'ACTIVE_PRODUCTION',
      techStack: ['Next.js 16', 'PostgreSQL 18', 'Prisma', 'Tailwind v4'],
      allocatedPorts: [3456, 5432],
      repoUrl: 'https://git.gsi.co.id/digital-solution/rahma',
      runbookMd: 'Real-time Analytical Hub for Management & Accountability (< 85% PICA governance).',
      currentMaintainerId: mentor.id,
      isFlagshipSeed: true,
    },
  });

  const preston = await prisma.projectLineage.upsert({
    where: { slug: 'preston' },
    update: {},
    create: {
      slug: 'preston',
      name: 'PRESTON',
      version: 'v2.0',
      cohortLabel: 'Batch 2 Production',
      divisionId: hcga.id,
      status: 'ACTIVE_PRODUCTION',
      techStack: ['Next.js 16', 'PostgreSQL 18', 'pg.Pool', 'Outbox'],
      allocatedPorts: [3000, 5432],
      repoUrl: 'https://git.gsi.co.id/hcga/preston',
      runbookMd: 'Pusat Rekrutmen, E-Dokumen, Kanban Tugas & Otomasi Nirkertas (30-day contract warning).',
      currentMaintainerId: hcAdmin.id,
      isFlagshipSeed: true,
    },
  });

  // Inaugural VERIFIED & LOCKED HandoverPackets
  await prisma.handoverPacket.upsert({
    where: { externalContractRef: 'SEED-RAHMA-V2' },
    update: {},
    create: {
      projectId: rahma.id,
      authorId: mentor.id,
      mentorId: hcAdmin.id,
      version: 'v2.0',
      status: 'VERIFIED_LOCKED',
      repoRef: 'https://git.gsi.co.id/digital-solution/rahma@v2.0',
      envRunbookMd: 'Set DATABASE_URL, SESSION_SECRET (64 chars), and run prisma migrate deploy.',
      credentialsChecklistJson: { rotatedApiKeys: true, revokedInternTokens: true },
      walkthroughNotesMd: 'Inaugural flagship handover benchmark for RAHMA.',
      externalContractRef: 'SEED-RAHMA-V2',
      submittedAt: new Date(),
      lockedAt: new Date(),
    },
  });

  await prisma.handoverPacket.upsert({
    where: { externalContractRef: 'SEED-PRESTON-V2' },
    update: {},
    create: {
      projectId: preston.id,
      authorId: hcAdmin.id,
      mentorId: mentor.id,
      version: 'v2.0',
      status: 'VERIFIED_LOCKED',
      repoRef: 'https://git.gsi.co.id/hcga/preston@v2.0',
      envRunbookMd: 'Configure PRESTON_WEBHOOK_SECRET and outbox cron schedule.',
      credentialsChecklistJson: { rotatedApiKeys: true, revokedInternTokens: true },
      walkthroughNotesMd: 'Inaugural flagship handover benchmark for PRESTON.',
      externalContractRef: 'SEED-PRESTON-V2',
      submittedAt: new Date(),
      lockedAt: new Date(),
    },
  });

  // Seed ADR-001 & Asset Template
  await prisma.architectureDecision.upsert({
    where: { code: 'ADR-001' },
    update: {},
    create: {
      code: 'ADR-001',
      title: 'Hybrid PostgreSQL 18 Data Layer (Prisma ORM + pg.Pool tsvector)',
      contextMd: 'DERBY needs deterministic migrations plus sub-150ms ranked full-text search.',
      decisionMd: 'Use Prisma for schema/CRUD and parameterized pg.Pool ($1, $2) for GIN tsvector FTS.',
      divisionId: itdt.id,
      authorId: mentor.id,
      isMentorVerified: true,
      verifiedById: mentor.id,
      verifiedAt: new Date(),
      upvotes: 12,
      isPinned: true,
    },
  });

  const existingAsset = await prisma.assetTemplate.findFirst({
    where: { title: 'GSI Cohort Handover & Readiness Matrix (.xlsx)' },
  });
  if (!existingAsset) {
    await prisma.assetTemplate.create({
      data: {
        title: 'GSI Cohort Handover & Readiness Matrix (.xlsx)',
        description: 'Division-approved Excel template with Dry-Run schema validation.',
        assetType: 'XLSX',
        divisionId: hcga.id,
        hexTag: '#0A7B83',
        payloadJson: {
          sheetName: 'CohortReadiness',
          columns: ['InternName', 'Division', 'Track', 'ReadinessPct', 'HandoverStatus'],
        },
      },
    });
  }

  const internUser = await prisma.user.findUnique({
    where: { email: 'intern.mbkm@gsi.co.id' },
  });

  const ktEntries = [
    {
      code: 'KT-2026-001',
      title: 'Riset Arsitektur Hybrid PostgreSQL 18 & tsvector GIN Full-Text Search pada DERBY',
      summary:
        'Laporan penelitian performa pencarian berbasis PostgreSQL 18 GIN index untuk 10.000+ dokumen pengetahuan internal PT GSI dengan latensi < 150ms.',
      contentMd:
        '## Latar Belakang\nPemagang dan staf baru sering kesulitan mencari alokasi port lokal (:3000, :3001, :3456), runbook `.env`, dan solusi error PostgreSQL.\n\n## Metodologi & Hasil\n- Menggunakan kombinasi Prisma ORM untuk migrasi & CRUD terstruktur, serta `pg.Pool` berparameter dengan indeks GIN `tsvector`.\n- Uji beban 10.000 kueri `websearch_to_tsquery` menunjukkan latensi rata-rata di bawah anggaran SLA.\n\n## Rekomendasi\nPertahankan pemisahan query FTS di `src/services/search-service.ts` dan indeks GIN pada setiap entitas pengetahuan baru.',
      docType: 'RESEARCH_PAPER' as const,
      status: 'PUBLISHED' as const,
      cohortTrack: 'MBKM' as const,
      cohortBatch: 'Batch 2026-Q4',
      tags: ['postgresql', 'fts', 'gin', 'architecture', 'derby'],
      externalUrl: 'https://git.gsi.co.id/digital-solution/derby-repo',
      upvotes: 14,
      authorId: internUser?.id ?? mentor.id,
      reviewerId: mentor.id,
      divisionId: itdt.id,
      publishedAt: new Date(),
    },
    {
      code: 'KT-2026-002',
      title: 'Artikel Teknis: Implementasi Gerbang Mitigasi PICA (< 85%) & Target Lock pada RAHMA',
      summary:
        'Studi kasus penerapan aturan validasi keras HTTP 422 untuk KPI di bawah ambang 85% serta penguncian target tahunan guna menjaga akuntabilitas divisi.',
      contentMd:
        '## Ringkasan\nSetiap indikator KPI yang jatuh di bawah 85% wajib disertai kode PICA, Problem Identification, Corrective Action, Need Support, PIC, dan Due Date.\n\n## Poin Pembelajaran\n- Validasi dilakukan di level server (`app/api/records/save/route.js`), bukan sekadar UI.\n- Fitur Target Lock mencegah perubahan target sepihak saat input realisasi bulanan.',
      docType: 'TECH_ARTICLE' as const,
      status: 'PUBLISHED' as const,
      cohortTrack: 'GSI_REGULER' as const,
      cohortBatch: 'Batch 2026-Q4',
      tags: ['rahma', 'kpi', 'pica', 'governance'],
      externalUrl: 'https://git.gsi.co.id/cpmd/rahma-kpi',
      upvotes: 9,
      authorId: hcAdmin.id,
      reviewerId: hcAdmin.id,
      divisionId: hcga.id,
      publishedAt: new Date(),
    },
    {
      code: 'KT-2026-003',
      title: 'Laporan Proyek: Otomasi Rekrutmen Nirkertas (C1 → SO1 → PKWT) & Kanban Ad-Hoc PRESTON',
      summary:
        'Dokumentasi output magang divisi HCGA & Digital Solution dalam mengeliminasi duplikasi entri data kandidat dan penguncian kontrak pasca-persetujuan.',
      contentMd:
        '## Hasil Proyek\n1. Input data kandidat satu kali pada C1 mengalir otomatis ke Offering Letter (SO1) dan Kontrak (PKWT).\n2. Dokumen berstatus `LOCKED` tidak dapat diubah oleh peran mana pun.\n3. Papan Kanban mendukung delegasi Ad-Hoc lintas divisi dengan gerbang validasi Mentor.',
      docType: 'PROJECT_REPORT' as const,
      status: 'PENDING_REVIEW' as const,
      cohortTrack: 'MBKM' as const,
      cohortBatch: 'Batch 2026-Q4',
      tags: ['preston', 'paperless', 'rbac', 'kanban'],
      externalUrl: 'https://git.gsi.co.id/hcga/preston-magang',
      upvotes: 5,
      authorId: internUser?.id ?? mentor.id,
      reviewerId: null,
      divisionId: hcga.id,
      publishedAt: null,
    },
    {
      code: 'KT-2026-004',
      title: 'Best Practice Otomasi Rekonsiliasi Invoice & BAST Vendor (Divisi FAT)',
      summary:
        'Ringkasan best practice pemagang FAT dalam mempercepat verifikasi BAST dan mengurangi keterlambatan penagihan invoice hingga 40%.',
      contentMd:
        '## Best Practice yang Dapat Dipelajari Karyawan\n1. Gunakan template checklist digital pra-verifikasi BAST sebelum diteruskan ke tim Finance.\n2. Terapkan pengingat jatuh tempo H-7 untuk invoice > 30 hari.\n\n## Dokumen & Referensi\nTersedia format lembar kerja rekonsiliasi pada lampiran internal FAT.',
      docType: 'SOP_CASE_STUDY' as const,
      status: 'PUBLISHED' as const,
      cohortTrack: 'KEMNAKER' as const,
      cohortBatch: 'Batch 2026-Q4',
      tags: ['fat', 'finance', 'bast', 'best-practice'],
      externalUrl: 'https://git.gsi.co.id/fat/bast-reconciliation-sop',
      upvotes: 11,
      authorId: internUser?.id ?? mentor.id,
      reviewerId: hcAdmin.id,
      divisionId: fat.id,
      publishedAt: new Date(),
    },
    {
      code: 'KT-2026-005',
      title: 'Laporan Magang: Preventive Maintenance Checklist & MTTR Tracking (Divisi MS)',
      summary:
        'Hasil riset dan laporan magang divisi Maintenance Service mengenai standarisasi inspeksi berkala aset lapangan dan pelaporan SLA.',
      contentMd:
        '## Ringkasan Penelitian\n- Standarisasi form inspeksi harian menurunkan waktu rata-rata perbaikan (MTTR) sebesar 22%.\n- Karyawan operasional di seluruh cabang dapat mengadopsi template checklist yang terlampir.\n\n## Rekomendasi\nIntegrasikan status komponen kritis dengan papan tindak lanjut PICA di RAHMA.',
      docType: 'PROJECT_REPORT' as const,
      status: 'PUBLISHED' as const,
      cohortTrack: 'GSI_REGULER' as const,
      cohortBatch: 'Batch 2026-Q4',
      tags: ['ms', 'maintenance', 'mttr', 'laporan-magang'],
      externalUrl: 'https://git.gsi.co.id/ms/preventive-maintenance-report',
      upvotes: 8,
      authorId: internUser?.id ?? mentor.id,
      reviewerId: mentor.id,
      divisionId: ms.id,
      publishedAt: new Date(),
    },
    {
      code: 'KT-2026-006',
      title: 'Studi Kasus Optimasi Lead-Time Pengadaan & Inventori Suku Cadang (Divisi SCS)',
      summary:
        'Kajian best practice pemagang Supply Chain Solution untuk pemetaan buffer stock dan koordinasi vendor lintas regional.',
      contentMd:
        '## Temuan Utama\n- Klasifikasi ABC-XYZ pada suku cadang kritis mencegah stockout berulang.\n- Dapat langsung dipelajari oleh tim Procurement (PS), Maintenance (MS), dan Supply Chain (SCS).',
      docType: 'TECH_ARTICLE' as const,
      status: 'PUBLISHED' as const,
      cohortTrack: 'MBKM' as const,
      cohortBatch: 'Batch 2026-Q4',
      tags: ['scs', 'supply-chain', 'inventory', 'best-practice'],
      externalUrl: 'https://git.gsi.co.id/scs/inventory-abc-study',
      upvotes: 10,
      authorId: mentor.id,
      reviewerId: hcAdmin.id,
      divisionId: scs.id,
      publishedAt: new Date(),
    },
    {
      code: 'KT-2026-007',
      title: 'Panduan Best Practice Design System & Aksesibilitas WCAG AA Ekosistem GSI (Divisi DS)',
      summary:
        'Rangkuman standar UI/UX, token warna kontras tinggi, dan pola SSO lintas aplikasi (STAFFORD, RAHMA, PRESTON, DERBY).',
      contentMd:
        '## Poin Kunci\n- Gunakan font Figtree + IBM Plex Mono untuk keterbacaan angka & kode.\n- Validasi kontras HEX minimal 4.5:1 sebelum rilis produksi.',
      docType: 'TECH_ARTICLE' as const,
      status: 'PUBLISHED' as const,
      cohortTrack: 'MBKM' as const,
      cohortBatch: 'Batch 2026-Q4',
      tags: ['ds', 'ui-ux', 'wcag', 'best-practice'],
      externalUrl: 'https://git.gsi.co.id/digital-solution/design-system',
      upvotes: 12,
      authorId: internUser?.id ?? mentor.id,
      reviewerId: mentor.id,
      divisionId: ds.id,
      publishedAt: new Date(),
    },
  ];

  for (const kt of ktEntries) {
    await prisma.knowledgeTransfer.upsert({
      where: { code: kt.code },
      update: {},
      create: kt,
    });
  }
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (err) => {
    console.error(err);
    await prisma.$disconnect();
    process.exit(1);
  });

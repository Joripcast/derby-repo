-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'HC_ADMIN', 'MENTOR', 'DIV_STAFF', 'INTERN');

-- CreateEnum
CREATE TYPE "DivisionCode" AS ENUM ('OPS', 'COM', 'FIN', 'HCGA', 'ITDT');

-- CreateEnum
CREATE TYPE "CohortTrack" AS ENUM ('GSI_REGULER', 'MBKM', 'KEMNAKER');

-- CreateEnum
CREATE TYPE "PlaybookCategory" AS ENUM ('STACK_PORTS', 'HCGA_WORKFLOW', 'SECURITY_ACCESS');

-- CreateEnum
CREATE TYPE "ProjectStatus" AS ENUM ('ACTIVE_PRODUCTION', 'NEEDS_MAINTAINER', 'HANDOVER_PENDING', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "HandoverStatus" AS ENUM ('DRAFT', 'PENDING_MENTOR_REVIEW', 'VERIFIED_LOCKED');

-- CreateEnum
CREATE TYPE "AssetType" AS ENUM ('SLIDE', 'SQL', 'XLSX', 'UI_PRIMITIVE');

-- CreateEnum
CREATE TYPE "OutboxStatus" AS ENUM ('PENDING', 'DELIVERED', 'FAILED');

-- CreateEnum
CREATE TYPE "TriadSystem" AS ENUM ('PRESTON', 'RAHMA');

-- CreateTable
CREATE TABLE "Division" (
    "id" TEXT NOT NULL,
    "code" "DivisionCode" NOT NULL,
    "name" TEXT NOT NULL,
    "hexColor" TEXT NOT NULL DEFAULT '#D97706',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Division_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "pwdSig" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'INTERN',
    "divisionId" TEXT,
    "cohortTrack" "CohortTrack",
    "cohortBatch" TEXT,
    "contractEndDate" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "avatarBytes" BYTEA,
    "avatarMime" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Playbook" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "divisionId" TEXT,
    "track" "CohortTrack",
    "category" "PlaybookCategory" NOT NULL,
    "isCore" BOOLEAN NOT NULL DEFAULT false,
    "searchVector" tsvector,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Playbook_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlaybookStep" (
    "id" TEXT NOT NULL,
    "playbookId" TEXT NOT NULL,
    "orderIndex" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "instructionMd" TEXT NOT NULL,
    "isRequired" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PlaybookStep_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PlaybookProgress" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "stepId" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PlaybookProgress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProjectLineage" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "version" TEXT NOT NULL DEFAULT 'v1.0',
    "cohortLabel" TEXT,
    "parentProjectId" TEXT,
    "divisionId" TEXT NOT NULL,
    "status" "ProjectStatus" NOT NULL DEFAULT 'ACTIVE_PRODUCTION',
    "techStack" TEXT[],
    "allocatedPorts" INTEGER[],
    "repoUrl" TEXT,
    "runbookMd" TEXT,
    "currentMaintainerId" TEXT,
    "lastVerifiedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "isFlagshipSeed" BOOLEAN NOT NULL DEFAULT false,
    "searchVector" tsvector,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectLineage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "HandoverPacket" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "authorId" TEXT NOT NULL,
    "mentorId" TEXT,
    "version" TEXT NOT NULL DEFAULT 'v1.0',
    "parentPacketId" TEXT,
    "status" "HandoverStatus" NOT NULL DEFAULT 'DRAFT',
    "repoRef" TEXT,
    "envRunbookMd" TEXT,
    "credentialsChecklistJson" JSONB,
    "walkthroughNotesMd" TEXT,
    "externalContractRef" TEXT,
    "submittedAt" TIMESTAMP(3),
    "lockedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HandoverPacket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Artifact" (
    "id" TEXT NOT NULL,
    "handoverPacketId" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "mimeType" TEXT NOT NULL,
    "sizeBytes" INTEGER NOT NULL,
    "storageKey" TEXT NOT NULL,
    "storageProvider" TEXT NOT NULL DEFAULT 'local',
    "sha256Checksum" TEXT NOT NULL,
    "signatureProvider" TEXT NOT NULL DEFAULT 'manual',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Artifact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ArchitectureDecision" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "contextMd" TEXT NOT NULL,
    "decisionMd" TEXT NOT NULL,
    "divisionId" TEXT,
    "authorId" TEXT NOT NULL,
    "isMentorVerified" BOOLEAN NOT NULL DEFAULT false,
    "verifiedById" TEXT,
    "verifiedAt" TIMESTAMP(3),
    "upvotes" INTEGER NOT NULL DEFAULT 0,
    "isPinned" BOOLEAN NOT NULL DEFAULT false,
    "searchVector" tsvector,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ArchitectureDecision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AssetTemplate" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "assetType" "AssetType" NOT NULL,
    "divisionId" TEXT NOT NULL,
    "hexTag" TEXT NOT NULL DEFAULT '#D97706',
    "payloadJson" JSONB,
    "storageKey" TEXT,
    "searchVector" tsvector,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AssetTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditEvent" (
    "id" TEXT NOT NULL,
    "actorId" TEXT,
    "action" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "metadataJson" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OutboxEvent" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "targetSystem" "TriadSystem" NOT NULL,
    "payloadJson" JSONB NOT NULL,
    "status" "OutboxStatus" NOT NULL DEFAULT 'PENDING',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "processedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OutboxEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RevokedToken" (
    "jti" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "RevokedToken_pkey" PRIMARY KEY ("jti")
);

-- CreateIndex
CREATE UNIQUE INDEX "Division_code_key" ON "Division"("code");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_isActive_idx" ON "User"("role", "isActive");

-- CreateIndex
CREATE INDEX "User_contractEndDate_idx" ON "User"("contractEndDate");

-- CreateIndex
CREATE UNIQUE INDEX "Playbook_slug_key" ON "Playbook"("slug");

-- CreateIndex
CREATE INDEX "Playbook_divisionId_track_idx" ON "Playbook"("divisionId", "track");

-- CreateIndex
CREATE UNIQUE INDEX "PlaybookStep_playbookId_orderIndex_key" ON "PlaybookStep"("playbookId", "orderIndex");

-- CreateIndex
CREATE INDEX "PlaybookProgress_userId_idx" ON "PlaybookProgress"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "PlaybookProgress_userId_stepId_key" ON "PlaybookProgress"("userId", "stepId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectLineage_slug_key" ON "ProjectLineage"("slug");

-- CreateIndex
CREATE INDEX "ProjectLineage_status_lastVerifiedAt_idx" ON "ProjectLineage"("status", "lastVerifiedAt");

-- CreateIndex
CREATE INDEX "ProjectLineage_currentMaintainerId_idx" ON "ProjectLineage"("currentMaintainerId");

-- CreateIndex
CREATE UNIQUE INDEX "HandoverPacket_externalContractRef_key" ON "HandoverPacket"("externalContractRef");

-- CreateIndex
CREATE INDEX "HandoverPacket_status_projectId_idx" ON "HandoverPacket"("status", "projectId");

-- CreateIndex
CREATE INDEX "HandoverPacket_authorId_idx" ON "HandoverPacket"("authorId");

-- CreateIndex
CREATE INDEX "Artifact_handoverPacketId_idx" ON "Artifact"("handoverPacketId");

-- CreateIndex
CREATE UNIQUE INDEX "ArchitectureDecision_code_key" ON "ArchitectureDecision"("code");

-- CreateIndex
CREATE INDEX "ArchitectureDecision_isPinned_isMentorVerified_upvotes_idx" ON "ArchitectureDecision"("isPinned", "isMentorVerified", "upvotes");

-- CreateIndex
CREATE INDEX "AssetTemplate_assetType_divisionId_idx" ON "AssetTemplate"("assetType", "divisionId");

-- CreateIndex
CREATE INDEX "AuditEvent_entityType_entityId_idx" ON "AuditEvent"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditEvent_createdAt_idx" ON "AuditEvent"("createdAt");

-- CreateIndex
CREATE INDEX "OutboxEvent_status_createdAt_idx" ON "OutboxEvent"("status", "createdAt");

-- CreateIndex
CREATE INDEX "RevokedToken_expiresAt_idx" ON "RevokedToken"("expiresAt");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_divisionId_fkey" FOREIGN KEY ("divisionId") REFERENCES "Division"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Playbook" ADD CONSTRAINT "Playbook_divisionId_fkey" FOREIGN KEY ("divisionId") REFERENCES "Division"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlaybookStep" ADD CONSTRAINT "PlaybookStep_playbookId_fkey" FOREIGN KEY ("playbookId") REFERENCES "Playbook"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlaybookProgress" ADD CONSTRAINT "PlaybookProgress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PlaybookProgress" ADD CONSTRAINT "PlaybookProgress_stepId_fkey" FOREIGN KEY ("stepId") REFERENCES "PlaybookStep"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectLineage" ADD CONSTRAINT "ProjectLineage_parentProjectId_fkey" FOREIGN KEY ("parentProjectId") REFERENCES "ProjectLineage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectLineage" ADD CONSTRAINT "ProjectLineage_divisionId_fkey" FOREIGN KEY ("divisionId") REFERENCES "Division"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectLineage" ADD CONSTRAINT "ProjectLineage_currentMaintainerId_fkey" FOREIGN KEY ("currentMaintainerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HandoverPacket" ADD CONSTRAINT "HandoverPacket_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "ProjectLineage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HandoverPacket" ADD CONSTRAINT "HandoverPacket_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HandoverPacket" ADD CONSTRAINT "HandoverPacket_mentorId_fkey" FOREIGN KEY ("mentorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "HandoverPacket" ADD CONSTRAINT "HandoverPacket_parentPacketId_fkey" FOREIGN KEY ("parentPacketId") REFERENCES "HandoverPacket"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Artifact" ADD CONSTRAINT "Artifact_handoverPacketId_fkey" FOREIGN KEY ("handoverPacketId") REFERENCES "HandoverPacket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArchitectureDecision" ADD CONSTRAINT "ArchitectureDecision_divisionId_fkey" FOREIGN KEY ("divisionId") REFERENCES "Division"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArchitectureDecision" ADD CONSTRAINT "ArchitectureDecision_authorId_fkey" FOREIGN KEY ("authorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ArchitectureDecision" ADD CONSTRAINT "ArchitectureDecision_verifiedById_fkey" FOREIGN KEY ("verifiedById") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AssetTemplate" ADD CONSTRAINT "AssetTemplate_divisionId_fkey" FOREIGN KEY ("divisionId") REFERENCES "Division"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditEvent" ADD CONSTRAINT "AuditEvent_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "RevokedToken" ADD CONSTRAINT "RevokedToken_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

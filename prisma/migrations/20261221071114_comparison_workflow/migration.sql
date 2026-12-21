-- CreateEnum
CREATE TYPE "ChangeStatus" AS ENUM ('PROCESSING', 'FAILED', 'PENDING_REVIEW', 'SUPERSEDED', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "Certainty" AS ENUM ('stated', 'inferred', 'uncertain');

-- CreateTable
CREATE TABLE "ChangeSet" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "baseVersionId" TEXT NOT NULL,
    "newVersionId" TEXT NOT NULL,
    "status" "ChangeStatus" NOT NULL DEFAULT 'PROCESSING',
    "attempt" INTEGER NOT NULL DEFAULT 0,
    "startedAt" TIMESTAMP(3),
    "failureReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ChangeSet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ChangeItem" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "changeSetId" TEXT NOT NULL,
    "field" TEXT NOT NULL,
    "oldValue" TEXT,
    "newValue" TEXT,
    "oldEvidence" TEXT NOT NULL,
    "newEvidence" TEXT NOT NULL,
    "affectedDepartments" "Department"[],
    "suggestedAction" TEXT NOT NULL,
    "certainty" "Certainty" NOT NULL,

    CONSTRAINT "ChangeItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ComparisonQuota" (
    "organisationId" TEXT NOT NULL,
    "windowStart" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL,

    CONSTRAINT "ComparisonQuota_pkey" PRIMARY KEY ("organisationId")
);

-- CreateIndex
CREATE INDEX "ChangeSet_organisationId_projectId_status_idx" ON "ChangeSet"("organisationId", "projectId", "status");

-- CreateIndex
CREATE INDEX "ChangeSet_organisationId_status_createdAt_idx" ON "ChangeSet"("organisationId", "status", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ChangeSet_organisationId_id_key" ON "ChangeSet"("organisationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "ChangeSet_organisationId_projectId_newVersionId_key" ON "ChangeSet"("organisationId", "projectId", "newVersionId");

-- CreateIndex
CREATE INDEX "ChangeItem_organisationId_changeSetId_idx" ON "ChangeItem"("organisationId", "changeSetId");

-- AddForeignKey
ALTER TABLE "ChangeSet" ADD CONSTRAINT "ChangeSet_organisationId_projectId_fkey" FOREIGN KEY ("organisationId", "projectId") REFERENCES "Project"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChangeSet" ADD CONSTRAINT "ChangeSet_organisationId_projectId_baseVersionId_fkey" FOREIGN KEY ("organisationId", "projectId", "baseVersionId") REFERENCES "DocumentVersion"("organisationId", "projectId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChangeSet" ADD CONSTRAINT "ChangeSet_organisationId_projectId_newVersionId_fkey" FOREIGN KEY ("organisationId", "projectId", "newVersionId") REFERENCES "DocumentVersion"("organisationId", "projectId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ChangeItem" ADD CONSTRAINT "ChangeItem_organisationId_changeSetId_fkey" FOREIGN KEY ("organisationId", "changeSetId") REFERENCES "ChangeSet"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ComparisonQuota" ADD CONSTRAINT "ComparisonQuota_organisationId_fkey" FOREIGN KEY ("organisationId") REFERENCES "Organisation"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Make already-uploaded revisions available for comparison after upgrading.
WITH revisions AS (
  SELECT p."organisationId", p.id AS project_id, current.id AS base_id, revision.id AS revision_id,
    row_number() OVER (PARTITION BY p.id ORDER BY revision."versionNumber" DESC) AS recency
  FROM "Project" p
  JOIN "DocumentVersion" current ON current.id = p."currentVersionId"
  JOIN "DocumentVersion" revision
    ON revision."projectId" = p.id AND revision."organisationId" = p."organisationId"
    AND revision."versionNumber" > current."versionNumber"
)
INSERT INTO "ChangeSet" (id, "organisationId", "projectId", "baseVersionId", "newVersionId", status, "failureReason")
SELECT 'upgrade-' || revision_id, "organisationId", project_id, base_id, revision_id,
  CASE WHEN recency = 1 THEN 'FAILED'::"ChangeStatus" ELSE 'SUPERSEDED'::"ChangeStatus" END,
  CASE WHEN recency = 1 THEN 'This revision is saved. Run the comparison to review it.' END
FROM revisions;

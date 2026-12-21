-- AlterTable
ALTER TABLE "Project" ADD COLUMN     "currentVersionId" TEXT;

-- CreateTable
CREATE TABLE "DocumentVersion" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "uploaderId" TEXT NOT NULL,
    "versionNumber" INTEGER NOT NULL,
    "fileName" TEXT NOT NULL,
    "mediaType" TEXT NOT NULL,
    "originalBytes" BYTEA NOT NULL,
    "extractedText" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DocumentVersion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "DocumentVersion_organisationId_projectId_id_key" ON "DocumentVersion"("organisationId", "projectId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "DocumentVersion_organisationId_projectId_versionNumber_key" ON "DocumentVersion"("organisationId", "projectId", "versionNumber");

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_organisationId_id_currentVersionId_fkey" FOREIGN KEY ("organisationId", "id", "currentVersionId") REFERENCES "DocumentVersion"("organisationId", "projectId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentVersion" ADD CONSTRAINT "DocumentVersion_organisationId_projectId_fkey" FOREIGN KEY ("organisationId", "projectId") REFERENCES "Project"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DocumentVersion" ADD CONSTRAINT "DocumentVersion_organisationId_uploaderId_fkey" FOREIGN KEY ("organisationId", "uploaderId") REFERENCES "User"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Keep the exact uploaded source available for evidence and version history.
CREATE FUNCTION prevent_document_version_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Document versions are immutable';
END;
$$;

CREATE TRIGGER document_version_immutable
BEFORE UPDATE OR DELETE ON "DocumentVersion"
FOR EACH ROW EXECUTE FUNCTION prevent_document_version_mutation();

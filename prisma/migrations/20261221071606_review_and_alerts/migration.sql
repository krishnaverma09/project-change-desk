-- CreateEnum
CREATE TYPE "DecisionAction" AS ENUM ('APPROVE', 'REJECT');

-- CreateTable
CREATE TABLE "Decision" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "changeSetId" TEXT NOT NULL,
    "reviewerId" TEXT NOT NULL,
    "action" "DecisionAction" NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Decision_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alert" (
    "id" TEXT NOT NULL,
    "organisationId" TEXT NOT NULL,
    "changeSetId" TEXT NOT NULL,
    "department" "Department" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Alert_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlertRead" (
    "organisationId" TEXT NOT NULL,
    "alertId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "readAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlertRead_pkey" PRIMARY KEY ("organisationId","alertId","userId")
);

-- CreateIndex
CREATE INDEX "Decision_organisationId_action_createdAt_idx" ON "Decision"("organisationId", "action", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Decision_organisationId_changeSetId_key" ON "Decision"("organisationId", "changeSetId");

-- CreateIndex
CREATE INDEX "Alert_organisationId_department_createdAt_idx" ON "Alert"("organisationId", "department", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "Alert_organisationId_id_key" ON "Alert"("organisationId", "id");

-- CreateIndex
CREATE UNIQUE INDEX "Alert_organisationId_changeSetId_department_key" ON "Alert"("organisationId", "changeSetId", "department");

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_organisationId_changeSetId_fkey" FOREIGN KEY ("organisationId", "changeSetId") REFERENCES "ChangeSet"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Decision" ADD CONSTRAINT "Decision_organisationId_reviewerId_fkey" FOREIGN KEY ("organisationId", "reviewerId") REFERENCES "User"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alert" ADD CONSTRAINT "Alert_organisationId_changeSetId_fkey" FOREIGN KEY ("organisationId", "changeSetId") REFERENCES "ChangeSet"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlertRead" ADD CONSTRAINT "AlertRead_organisationId_alertId_fkey" FOREIGN KEY ("organisationId", "alertId") REFERENCES "Alert"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlertRead" ADD CONSTRAINT "AlertRead_organisationId_userId_fkey" FOREIGN KEY ("organisationId", "userId") REFERENCES "User"("organisationId", "id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Preserve the audit trail after a reviewer records a decision.
CREATE FUNCTION prevent_decision_mutation() RETURNS trigger
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'Decisions are append-only';
END;
$$;

CREATE TRIGGER decision_append_only
BEFORE UPDATE OR DELETE ON "Decision"
FOR EACH ROW EXECUTE FUNCTION prevent_decision_mutation();

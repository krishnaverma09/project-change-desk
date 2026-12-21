ALTER TYPE "Role" ADD VALUE 'SALES';
CREATE TYPE "Confidence" AS ENUM ('low', 'medium', 'high');
ALTER TABLE "ChangeItem" ADD COLUMN "confidence" "Confidence";

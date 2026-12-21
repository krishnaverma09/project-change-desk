import { db } from "@/server/db";
import { HttpError } from "@/server/http";
import { lockProject } from "@/server/documents/versions";
import { comparisonInterrupted } from "./list";
import { compareBriefs } from "./provider";
import { ComparisonError } from "./schema";

const hourlyLimit = 10;

export async function runComparison(organisationId: string, projectId: string, changeSetId: string) {
  const where = { organisationId, projectId, id: changeSetId };
  const claim = await db.$transaction(async tx => {
    await lockProject(tx, organisationId, projectId);
    const change = await tx.changeSet.findFirst({
      where,
      select: {
        status: true, attempt: true, startedAt: true, failureReason: true,
        baseVersion: { select: { extractedText: true } },
        newVersion: { select: { extractedText: true } },
      },
    });
    if (!change) throw new HttpError(404, "Comparison not found.");
    const now = new Date();
    const canStart = change.status === "FAILED" || (
      change.status === "PROCESSING" &&
      comparisonInterrupted(change.startedAt, now)
    );
    if (!canStart) return { result: { status: change.status, failureReason: change.failureReason } };

    // One row per organisation shares a fixed UTC-hour budget across all Vercel instances.
    const hour = new Date(now);
    hour.setUTCMinutes(0, 0, 0);
    const claimed = await tx.$executeRaw`
      INSERT INTO "ComparisonQuota" ("organisationId", "windowStart", "attempts")
      VALUES (${organisationId}, ${hour}, 1)
      ON CONFLICT ("organisationId") DO UPDATE SET
        "windowStart" = EXCLUDED."windowStart",
        "attempts" = CASE WHEN "ComparisonQuota"."windowStart" < EXCLUDED."windowStart"
          THEN 1 ELSE "ComparisonQuota"."attempts" + 1 END
      WHERE "ComparisonQuota"."windowStart" < EXCLUDED."windowStart"
        OR ("ComparisonQuota"."windowStart" = EXCLUDED."windowStart"
          AND "ComparisonQuota"."attempts" < ${hourlyLimit})
    `;
    if (!claimed) {
      const result = {
        status: "FAILED" as const,
        failureReason: "This organisation reached its hourly comparison limit. Try again next hour.",
      };
      await tx.changeSet.updateMany({ where, data: result });
      return { result };
    }

    const attempt = change.attempt + 1;
    await tx.changeSet.updateMany({
      where, data: { attempt, status: "PROCESSING", startedAt: now, failureReason: null },
    });
    return { attempt, oldText: change.baseVersion.extractedText, newText: change.newVersion.extractedText };
  });

  if (claim.result) return claim.result;

  const activeAttempt = { ...where, status: "PROCESSING" as const, attempt: claim.attempt };
  try {
    const items = await compareBriefs(claim.oldText, claim.newText, { organisationId, changeSetId });
    await db.$transaction(async tx => {
      // A newer upload or a recovered attempt may have won while the API call ran.
      const saved = await tx.changeSet.updateMany({ where: activeAttempt, data: { status: "PENDING_REVIEW" } });
      if (saved.count && items.length) {
        await tx.changeItem.createMany({ data: items.map(item => ({ ...item, organisationId, changeSetId })) });
      }
    });
  } catch (error) {
    if (!(error instanceof ComparisonError)) {
      console.error("comparison_save_failed", {
        organisationId, changeSetId, error: error instanceof Error ? error.name : "UnknownError",
      });
    }
    const failureReason = error instanceof ComparisonError ? error.message : "Comparison failed. Try again.";
    await db.changeSet.updateMany({ where: activeAttempt, data: { status: "FAILED", failureReason } });
  }
  return db.changeSet.findFirstOrThrow({ where, select: { status: true, failureReason: true } });
}

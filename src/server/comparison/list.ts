import { HttpError } from "@/server/http";
import { db } from "@/server/db";

const staleComparisonMs = 75_000;

export function comparisonInterrupted(startedAt: Date | null, now: Date) {
  return !startedAt || now.getTime() - startedAt.getTime() >= staleComparisonMs;
}

export async function listProjectComparisons(organisationId: string, projectId: string) {
  const comparisons = await db.changeSet.findMany({
    where: { organisationId, projectId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true, status: true, failureReason: true, startedAt: true,
      baseVersion: { select: { versionNumber: true } },
      newVersion: { select: { versionNumber: true } },
    },
  });
  const now = new Date();
  return comparisons.map(change => ({
    ...change,
    interrupted: change.status === "PROCESSING" && comparisonInterrupted(change.startedAt, now),
  }));
}

export async function requireComparison(organisationId: string, projectId: string, changeSetId: string) {
  const change = await db.changeSet.findFirst({
    where: { organisationId, projectId, id: changeSetId },
    select: { id: true },
  });
  if (!change) throw new HttpError(404, "Comparison not found.");
  return change;
}

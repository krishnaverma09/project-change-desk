import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { HttpError } from "@/server/http";
import type { extractDocument } from "./extract";

export async function lockProject(tx: Prisma.TransactionClient, organisationId: string, projectId: string) {
  // Uploads and approval take this lock first, so both agree on the current version.
  const [project] = await tx.$queryRaw<{ id: string; currentVersionId: string | null }[]>`
    SELECT "id", "currentVersionId" FROM "Project"
    WHERE "organisationId" = ${organisationId} AND "id" = ${projectId}
    FOR UPDATE
  `;
  if (!project) throw new HttpError(404, "Project not found.");
  return project;
}

export async function saveDocument(
  user: { organisationId: string; id: string },
  projectId: string,
  document: Awaited<ReturnType<typeof extractDocument>>,
) {
  const { organisationId } = user;
  return db.$transaction(async tx => {
    const project = await lockProject(tx, organisationId, projectId);
    const previous = await tx.documentVersion.findFirst({
      where: { organisationId, projectId },
      orderBy: { versionNumber: "desc" },
      select: { versionNumber: true },
    });
    const version = await tx.documentVersion.create({
      data: {
        ...document, organisationId, projectId, uploaderId: user.id,
        versionNumber: (previous?.versionNumber ?? 0) + 1,
      },
      select: { id: true, versionNumber: true },
    });

    if (!project.currentVersionId) {
      await tx.project.update({
        where: { organisationId_id: { organisationId, id: projectId } },
        data: { currentVersionId: version.id },
      });
    }
    if (!project.currentVersionId) return { ...version, changeSetId: null };

    await tx.changeSet.updateMany({
      where: { organisationId, projectId, status: { in: ["PROCESSING", "FAILED", "PENDING_REVIEW"] } },
      data: { status: "SUPERSEDED", failureReason: null },
    });
    const changeSet = await tx.changeSet.create({
      data: { organisationId, projectId, baseVersionId: project.currentVersionId, newVersionId: version.id },
      select: { id: true },
    });
    return { ...version, changeSetId: changeSet.id };
  });
}

export function listVersions(organisationId: string, projectId: string) {
  return db.documentVersion.findMany({
    where: { organisationId, projectId },
    orderBy: { versionNumber: "desc" },
    select: {
      id: true, versionNumber: true, fileName: true, uploadedAt: true,
      uploader: { select: { name: true } },
    },
  });
}

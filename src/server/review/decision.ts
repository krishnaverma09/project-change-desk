import { z } from "zod";
import { DecisionAction } from "@/generated/prisma/enums";
import { db } from "@/server/db";
import { lockProject } from "@/server/documents/versions";
import { HttpError } from "@/server/http";

export const decisionInput = z.object({
  action: z.enum(DecisionAction),
  comment: z.string().trim().max(1_000).optional(),
}).strict();

export async function decideChange(
  reviewer: { organisationId: string; id: string; organisation: { commentRequired: boolean } },
  projectId: string,
  changeSetId: string,
  input: z.infer<typeof decisionInput>,
) {
  const { organisationId } = reviewer;
  const { action, comment } = input;
  if (reviewer.organisation.commentRequired && !comment) {
    throw new HttpError(400, "This organisation requires a review comment.");
  }

  return db.$transaction(async tx => {
    // Among uploads and reviews for this project, only one transaction proceeds at a time.
    const project = await lockProject(tx, organisationId, projectId);
    const where = { organisationId, projectId, id: changeSetId };
    const change = await tx.changeSet.findFirst({
      where,
      select: {
        status: true, baseVersionId: true, newVersionId: true,
        items: { select: { affectedDepartments: true } },
      },
    });

    if (!change) throw new HttpError(404, "Comparison not found.");
    if (change.status !== "PENDING_REVIEW" || project.currentVersionId !== change.baseVersionId) {
      throw new HttpError(409, "This comparison is no longer pending review for the current version.");
    }

    const approved = action === "APPROVE";
    const status = approved ? "APPROVED" : "REJECTED";
    const claimed = await tx.changeSet.updateMany({
      where: { ...where, status: "PENDING_REVIEW" },
      data: { status },
    });
    if (!claimed.count) throw new HttpError(409, "This comparison has already been decided.");

    const decision = await tx.decision.create({
      data: { organisationId, changeSetId, reviewerId: reviewer.id, action, comment: comment || null },
      select: { id: true, action: true, comment: true, createdAt: true },
    });
    if (approved) {
      await tx.project.update({
        where: { organisationId_id: { organisationId, id: projectId } },
        data: { currentVersionId: change.newVersionId },
      });
      // A department receives one alert even if several items affect it.
      const departments = new Set(change.items.flatMap(item => item.affectedDepartments));
      if (departments.size) {
        await tx.alert.createMany({
          data: [...departments].map(department => ({ organisationId, changeSetId, department })),
        });
      }
    }
    return { status, decision };
  });
}

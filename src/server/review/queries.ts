import { db } from "@/server/db";
import type { Role } from "@/generated/prisma/enums";

export function listReviewQueue(organisationId: string) {
  return db.changeSet.findMany({
    where: { organisationId, status: { in: ["PENDING_REVIEW", "APPROVED", "REJECTED"] } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true, status: true,
      project: { select: { name: true } },
      baseVersion: { select: { versionNumber: true } },
      newVersion: { select: { versionNumber: true } },
    },
  });
}

export function getReview(organisationId: string, changeSetId: string) {
  return db.changeSet.findUnique({
    where: { organisationId_id: { organisationId, id: changeSetId } },
    select: {
      id: true, projectId: true, status: true,
      project: { select: { name: true } },
      baseVersion: { select: { versionNumber: true } },
      newVersion: { select: { versionNumber: true } },
      items: {
        orderBy: [{ field: "asc" }, { id: "asc" }],
        select: {
          id: true, field: true, oldValue: true, newValue: true, oldEvidence: true, newEvidence: true,
          affectedDepartments: true, certainty: true, confidence: true, suggestedAction: true,
        },
      },
      decision: {
        select: {
          action: true, comment: true, createdAt: true,
          reviewer: { select: { name: true } },
        },
      },
    },
  });
}

export function listApprovedChanges(user: { organisationId: string; role: Role }) {
  const { role } = user;
  const departmentViewer = role === "MARKETING" || role === "SALES";
  const itemFilter = departmentViewer
    ? { affectedDepartments: { has: role } }
    : {};
  return db.decision.findMany({
    where: {
      organisationId: user.organisationId,
      action: "APPROVE",
      changeSet: { status: "APPROVED", ...(departmentViewer ? { items: { some: itemFilter } } : {}) },
    },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      createdAt: true,
      changeSet: {
        select: {
          id: true,
          project: { select: { name: true } },
          baseVersion: { select: { versionNumber: true } },
          newVersion: { select: { versionNumber: true } },
          items: {
            where: itemFilter,
            orderBy: [{ field: "asc" }, { id: "asc" }],
            select: {
              id: true, field: true, oldValue: true, newValue: true, affectedDepartments: true, certainty: true, confidence: true, suggestedAction: true,
            },
          },
        },
      },
    },
  });
}

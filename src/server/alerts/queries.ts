import { db } from "@/server/db";
import { HttpError } from "@/server/http";
import type { Department } from "@/generated/prisma/enums";

type Recipient = { id: string; organisationId: string; department: Department | null };

export function listAlerts(user: Recipient) {
  if (!user.department) return [];
  return db.alert.findMany({
    where: { organisationId: user.organisationId, department: user.department, changeSet: { status: "APPROVED" } },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    select: {
      id: true, department: true, createdAt: true,
      reads: { where: { organisationId: user.organisationId, userId: user.id }, select: { readAt: true } },
      changeSet: {
        select: {
          id: true,
          project: { select: { name: true } },
          newVersion: { select: { versionNumber: true } },
          items: {
            where: { affectedDepartments: { has: user.department } },
            orderBy: { field: "asc" },
            select: { field: true },
          },
        },
      },
    },
  });
}

export async function readAlert(user: Recipient, alertId: string) {
  const { organisationId } = user;
  const alert = await db.alert.findUnique({
    where: { organisationId_id: { organisationId, id: alertId } },
    select: { department: true },
  });
  if (!alert) throw new HttpError(404, "Alert not found.");
  if (user.department !== alert.department) throw new HttpError(403, "This alert is for another department.");
  const key = { organisationId, alertId, userId: user.id };
  await db.alertRead.upsert({
    where: { organisationId_alertId_userId: key },
    create: key,
    update: {},
  });
}

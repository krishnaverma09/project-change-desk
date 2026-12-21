import type { Role } from "../../generated/prisma/enums";
import { db } from "../db";
import { HttpError } from "../http";
import { getSession } from "./session";

export async function requireSession() {
  const user = await getSession();
  if (!user) throw new HttpError(401, "Sign in first.");
  return user;
}

export function requireRole(user: { role: Role }, ...allowed: Role[]) {
  if (!allowed.includes(user.role)) throw new HttpError(403, "This role cannot perform that action.");
}

export async function findProject(organisationId: string, projectId: string) {
  return db.project.findUnique({
    where: { organisationId_id: { organisationId, id: projectId } },
  });
}

export async function requireProject(organisationId: string, projectId: string) {
  const project = await findProject(organisationId, projectId);
  if (!project) throw new HttpError(404, "Project not found.");
  return project;
}

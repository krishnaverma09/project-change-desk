import { requireProject, requireRole, requireSession } from "@/server/auth/access";
import { handleRequest } from "@/server/http";

export function GET(_request: Request, context: { params: Promise<{ projectId: string }> }) {
  return handleRequest(async () => {
    const user = await requireSession();
    const { projectId } = await context.params;
    const project = await requireProject(user.organisationId, projectId);
    requireRole(user, "DESIGNER", "REVIEWER");
    return Response.json({ id: project.id, name: project.name });
  });
}

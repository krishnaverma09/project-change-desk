import { requireProject, requireRole, requireSession } from "@/server/auth/access";
import { requireComparison } from "@/server/comparison/list";
import { runComparison } from "@/server/comparison/run";
import { handleRequest, requireSameOrigin } from "@/server/http";

export const runtime = "nodejs";
export const maxDuration = 60;

export function POST(request: Request, context: { params: Promise<{ projectId: string; changeSetId: string }> }) {
  return handleRequest(async () => {
    requireSameOrigin(request);
    const user = await requireSession();
    const { projectId, changeSetId } = await context.params;
    await requireProject(user.organisationId, projectId);
    await requireComparison(user.organisationId, projectId, changeSetId);
    requireRole(user, "DESIGNER");
    return Response.json(await runComparison(user.organisationId, projectId, changeSetId));
  });
}

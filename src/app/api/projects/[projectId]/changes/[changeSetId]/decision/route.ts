import { requireProject, requireRole, requireSession } from "@/server/auth/access";
import { requireComparison } from "@/server/comparison/list";
import { decideChange, decisionInput } from "@/server/review/decision";
import { handleRequest, HttpError, requireSameOrigin } from "@/server/http";

export function POST(request: Request, context: { params: Promise<{ projectId: string; changeSetId: string }> }) {
  return handleRequest(async () => {
    requireSameOrigin(request);
    const user = await requireSession();
    const { projectId, changeSetId } = await context.params;
    await requireProject(user.organisationId, projectId);
    await requireComparison(user.organisationId, projectId, changeSetId);
    requireRole(user, "REVIEWER");
    const input = decisionInput.safeParse(await request.json().catch(() => null));
    if (!input.success) throw new HttpError(400, "Choose approve or reject and limit the comment to 1,000 characters.");
    return Response.json(await decideChange(user, projectId, changeSetId, input.data), { status: 201 });
  });
}

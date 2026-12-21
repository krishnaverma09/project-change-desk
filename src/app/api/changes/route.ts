import { requireRole, requireSession } from "@/server/auth/access";
import { handleRequest } from "@/server/http";
import { listApprovedChanges } from "@/server/review/queries";

export function GET() {
  return handleRequest(async () => {
    const user = await requireSession();
    requireRole(user, "DESIGNER", "REVIEWER", "MARKETING", "SALES");
    return Response.json(await listApprovedChanges(user));
  });
}

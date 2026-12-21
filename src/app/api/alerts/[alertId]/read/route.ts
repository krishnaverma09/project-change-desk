import { NextResponse } from "next/server";
import { requireRole, requireSession } from "@/server/auth/access";
import { readAlert } from "@/server/alerts/queries";
import { handleRequest, requireSameOrigin } from "@/server/http";

export function POST(request: Request, context: { params: Promise<{ alertId: string }> }) {
  return handleRequest(async () => {
    requireSameOrigin(request);
    const user = await requireSession();
    const { alertId } = await context.params;
    requireRole(user, "DESIGNER", "REVIEWER", "MARKETING", "SALES");
    await readAlert(user, alertId);
    return NextResponse.redirect(new URL("/alerts", request.url), 303);
  });
}

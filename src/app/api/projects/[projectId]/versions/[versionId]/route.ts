import { requireProject, requireRole, requireSession } from "@/server/auth/access";
import { db } from "@/server/db";
import { handleRequest, HttpError } from "@/server/http";

export function GET(_request: Request, context: { params: Promise<{ projectId: string; versionId: string }> }) {
  return handleRequest(async () => {
    const user = await requireSession();
    const { projectId, versionId } = await context.params;
    await requireProject(user.organisationId, projectId);
    const version = await db.documentVersion.findUnique({
      where: { organisationId_projectId_id: { organisationId: user.organisationId, projectId, id: versionId } },
      select: { fileName: true, originalBytes: true },
    });
    if (!version) throw new HttpError(404, "Document version not found.");
    requireRole(user, "DESIGNER", "REVIEWER");
    const filename = encodeURIComponent(version.fileName.toWellFormed()).replace(/['()*]/g, char => "%" + char.charCodeAt(0).toString(16));
    return new Response(new Uint8Array(version.originalBytes), {
      headers: {
        "content-type": "application/octet-stream",
        "content-disposition": "attachment; filename*=UTF-8''" + filename,
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    });
  });
}

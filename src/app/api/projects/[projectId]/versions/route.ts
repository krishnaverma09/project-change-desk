import { requireProject, requireRole, requireSession } from "@/server/auth/access";
import { runComparison } from "@/server/comparison/run";
import { extractDocument, maxFileBytes } from "@/server/documents/extract";
import { listVersions, saveDocument } from "@/server/documents/versions";
import { handleRequest, HttpError, requireSameOrigin } from "@/server/http";

export const runtime = "nodejs";
export const maxDuration = 60;
type Context = { params: Promise<{ projectId: string }> };

export function GET(_request: Request, context: Context) {
  return handleRequest(async () => {
    const user = await requireSession();
    const { projectId } = await context.params;
    const project = await requireProject(user.organisationId, projectId);
    requireRole(user, "DESIGNER", "REVIEWER");
    const versions = await listVersions(user.organisationId, projectId);
    return Response.json({ currentVersionId: project.currentVersionId, versions });
  });
}

export function POST(request: Request, context: Context) {
  return handleRequest(async () => {
    requireSameOrigin(request);
    const user = await requireSession();
    const { projectId } = await context.params;
    await requireProject(user.organisationId, projectId);
    requireRole(user, "DESIGNER");
    if (Number(request.headers.get("content-length")) > maxFileBytes + 64 * 1024) {
      throw new HttpError(413, "Files may be up to 2 MiB.");
    }
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) throw new HttpError(400, "Select a document to upload.");
    const version = await saveDocument(user, projectId, await extractDocument(file));
    // The upload transaction has committed before the external request starts.
    const comparison = version.changeSetId
      ? await runComparison(user.organisationId, projectId, version.changeSetId)
      : null;
    return Response.json({ ...version, comparison }, { status: 201 });
  });
}

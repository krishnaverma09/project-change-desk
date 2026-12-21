import Link from "next/link";
import { forbidden, notFound, redirect } from "next/navigation";
import { RetryComparison } from "@/components/retry-comparison";
import { listProjectComparisons } from "@/server/comparison/list";
import { WorkspaceHeader } from "@/components/workspace-header";
import { UploadForm } from "@/components/upload-form";
import { findProject } from "@/server/auth/access";
import { getSession } from "@/server/auth/session";
import { listVersions } from "@/server/documents/versions";

export const metadata = { title: "Project brief" };

export default async function ProjectPage({ params }: { params: Promise<{ projectId: string }> }) {
  const user = await getSession();
  if (!user) redirect("/login");
  const { projectId } = await params;
  const project = await findProject(user.organisationId, projectId);
  if (!project) notFound();
  if (user.role === "MARKETING" || user.role === "SALES") forbidden();

  const [versions, comparisons] = await Promise.all([
    listVersions(user.organisationId, projectId),
    listProjectComparisons(user.organisationId, projectId),
  ]);
  return (
    <main id="main-content" tabIndex={-1} className="workspace">
      <WorkspaceHeader user={user} />
      <h1>{project.name}</h1>
      <div className={user.role === "DESIGNER" ? "project-detail" : undefined}>
      <div className="project-primary">
      {comparisons.length > 0 && (
        <section className="space-y-3">
          <h2>Comparisons</h2>
          <ul className="space-y-2">{comparisons.map(change => (
              <li key={change.id} className="space-y-2 rounded-lg border border-slate-200 bg-white p-4">
                <p className="font-medium">Version {change.baseVersion.versionNumber} → {change.newVersion.versionNumber}</p>
                <p>{change.interrupted ? "Processing interrupted" : change.status.toLowerCase().replaceAll("_", " ")}</p>
                {change.failureReason && <p>{change.failureReason}</p>}
                {["PENDING_REVIEW", "APPROVED", "REJECTED"].includes(change.status) && (
                  <Link href={`/review/${change.id}`}>{user.role === "REVIEWER" ? "Open review" : "View comparison"}</Link>
                )}
                {user.role === "DESIGNER" && (change.status === "FAILED" || change.interrupted) && (
                  <RetryComparison projectId={projectId} changeSetId={change.id} />
                )}
              </li>
          ))}</ul>
        </section>
      )}
      <section className="space-y-3">
        <h2>Version history</h2>
        {versions.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse bg-white text-left">
              <thead className="bg-slate-100"><tr>
                <th className="p-3">Version</th><th className="p-3">File</th>
                <th className="p-3">Uploader</th><th className="p-3">Uploaded (UTC)</th>
              </tr></thead>
              <tbody>{versions.map(version => (
                <tr key={version.id} className="border-b border-slate-200">
                  <td className="p-3">{version.versionNumber}{version.id === project.currentVersionId && " · Current"}</td>
                  <td className="p-3"><a href={`/api/projects/${projectId}/versions/${version.id}`}>{version.fileName}</a></td><td className="p-3">{version.uploader.name}</td>
                  <td className="p-3"><time dateTime={version.uploadedAt.toISOString()}>{version.uploadedAt.toISOString().slice(0, 16).replace("T", " ")}</time></td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        ) : <p className="empty-history">No versions uploaded yet.</p>}
      </section>
      </div>
      {user.role === "DESIGNER" && <UploadForm projectId={project.id} />}
      </div>
    </main>
  );
}

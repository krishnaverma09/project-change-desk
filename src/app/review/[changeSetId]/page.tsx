import { forbidden, notFound, redirect } from "next/navigation";
import { DecisionForm } from "@/components/decision-form";
import { WorkspaceHeader } from "@/components/workspace-header";
import { getSession } from "@/server/auth/session";
import { getReview } from "@/server/review/queries";

export const metadata = { title: "Comparison evidence" };

export default async function ReviewDetail({ params }: { params: Promise<{ changeSetId: string }> }) {
  const user = await getSession();
  if (!user) redirect("/login");
  const { changeSetId } = await params;
  const change = await getReview(user.organisationId, changeSetId);
  if (!change) notFound();
  if (user.role !== "REVIEWER" && user.role !== "DESIGNER") forbidden();

  return (
    <main id="main-content" tabIndex={-1} className="workspace">
      <WorkspaceHeader user={user} />
      <header>
        <h1>{change.project.name}</h1>
        <p>Version {change.baseVersion.versionNumber} → {change.newVersion.versionNumber} · {change.status.toLowerCase().replaceAll("_", " ")}</p>
      </header>
      {change.items.length ? (
        <section aria-label="Changes" className="space-y-4">
          {change.items.map(item => (
            <article key={item.id} className="space-y-3 rounded-lg border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-baseline gap-x-3"><h2>{item.field}</h2><p className="text-sm text-slate-600">{item.certainty} impact · {item.confidence ? `${item.confidence} confidence` : "confidence not recorded"}</p></div>
              <div className="grid gap-4 md:grid-cols-2">
                <Evidence label="Old value" value={item.oldValue} quote={item.oldEvidence} />
                <Evidence label="New value" value={item.newValue} quote={item.newEvidence} />
              </div>
              <p><strong>Departments</strong> {item.affectedDepartments.map(dept => dept.toLowerCase()).join(", ") || "None identified"}</p>
              <p><strong>Suggested action</strong> {item.suggestedAction}</p>
            </article>
          ))}
        </section>
      ) : <p>No material changes were identified.</p>}
      {user.role === "REVIEWER" && change.status === "PENDING_REVIEW" && (
        <DecisionForm projectId={change.projectId} changeSetId={change.id} commentRequired={user.organisation.commentRequired} />
      )}
      {change.decision && (
        <section className="space-y-2 rounded-lg border border-slate-200 bg-white p-5">
          <h2>Decision history</h2>
          <p>{change.decision.action === "APPROVE" ? "Approved" : "Rejected"} by {change.decision.reviewer.name} on {change.decision.createdAt.toISOString().slice(0, 16).replace("T", " ")} UTC.</p>
          {change.decision.comment && <p className="whitespace-pre-wrap">{change.decision.comment}</p>}
        </section>
      )}
    </main>
  );
}

function Evidence({ label, value, quote }: { label: string; value: string | null; quote: string }) {
  return (
    <div className="space-y-2 rounded-md bg-slate-100 p-3">
      <p className="text-sm text-slate-700">{label}</p>
      <p className="font-semibold">{value ?? "Not specified"}</p>
      <blockquote className="whitespace-pre-wrap break-words text-sm">“{quote}”</blockquote>
    </div>
  );
}

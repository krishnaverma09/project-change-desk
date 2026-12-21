import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { WorkspaceHeader } from "@/components/workspace-header";
import { getSession } from "@/server/auth/session";
import { listReviewQueue } from "@/server/review/queries";

export const metadata = { title: "Review queue" };

export default async function ReviewQueue() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (user.role !== "REVIEWER") forbidden();
  const changes = await listReviewQueue(user.organisationId);

  const sections = [
    { title: "Pending review", changes: changes.filter(change => change.status === "PENDING_REVIEW") },
    { title: "Decision history", changes: changes.filter(change => change.status !== "PENDING_REVIEW") },
  ];
  return (
    <main id="main-content" tabIndex={-1} className="workspace">
      <WorkspaceHeader user={user} />
      <h1>Review queue</h1>
      {sections.map(section => (
        <section key={section.title} className="space-y-3">
          <h2>{section.title}</h2>
          {section.changes.length ? (
            <ul className="space-y-2">{section.changes.map(change => (
              <li key={change.id} className="rounded-lg border border-slate-200 bg-white p-4">
                <Link href={`/review/${change.id}`}>
                  {change.project.name} · v{change.baseVersion.versionNumber} → v{change.newVersion.versionNumber}
                </Link>
                {change.status !== "PENDING_REVIEW" && <p>{change.status.toLowerCase()}</p>}
              </li>
            ))}</ul>
          ) : <p>No entries.</p>}
        </section>
      ))}
    </main>
  );
}

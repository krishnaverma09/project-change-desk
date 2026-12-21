import { redirect } from "next/navigation";
import { WorkspaceHeader } from "@/components/workspace-header";
import { getSession } from "@/server/auth/session";
import { listApprovedChanges } from "@/server/review/queries";

export const metadata = { title: "Approved changes" };

export default async function ApprovedChanges() {
  const user = await getSession();
  if (!user) redirect("/login");
  const feed = await listApprovedChanges(user);
  return (
    <main id="main-content" tabIndex={-1} className="workspace">
      <WorkspaceHeader user={user} />
      <h1>Approved changes</h1>
      {feed.length ? feed.map(({ changeSet, createdAt }) => (
        <article id={`change-${changeSet.id}`} key={changeSet.id} className="space-y-3 rounded-lg border border-slate-200 bg-white p-5">
          <h2>{changeSet.project.name}</h2>
          <p>Version {changeSet.baseVersion.versionNumber} → {changeSet.newVersion.versionNumber} · {createdAt.toISOString().slice(0, 10)}</p>
          {changeSet.items.length ? (
            <ul className="divide-y divide-slate-200">{changeSet.items.map(item => (
              <li key={item.id} className="py-3">
                <p><strong>{item.field}</strong> · {item.oldValue ?? "Not specified"} → {item.newValue ?? "Not specified"}</p>
                <p className="text-sm text-slate-600">Departments · {item.affectedDepartments.map(dept => dept.toLowerCase()).join(", ") || "None identified"}</p>
                <p>{item.suggestedAction} <span className="text-sm text-slate-600">({item.certainty})</span></p>
              </li>
            ))}</ul>
          ) : <p>No material changes.</p>}
        </article>
      )) : <p>No approved changes to show.</p>}
    </main>
  );
}

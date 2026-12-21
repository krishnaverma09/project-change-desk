import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceHeader } from "@/components/workspace-header";
import { listAlerts } from "@/server/alerts/queries";
import { getSession } from "@/server/auth/session";

export const metadata = { title: "Alerts" };

export default async function Alerts() {
  const user = await getSession();
  if (!user) redirect("/login");
  const alerts = await listAlerts(user);
  return (
    <main id="main-content" tabIndex={-1} className="workspace">
      <WorkspaceHeader user={user} />
      <h1>Alerts</h1>
      {alerts.length ? (
        <ul className="space-y-3">{alerts.map(alert => (
          <li key={alert.id} className="space-y-2 rounded-lg border border-slate-200 bg-white p-5">
            <p className="text-sm text-slate-600">{alert.department.toLowerCase()} · {alert.reads.length ? "Read" : "Unread"}</p>
            <h2>{alert.changeSet.project.name} version {alert.changeSet.newVersion.versionNumber} approved</h2>
            <p>{alert.changeSet.items.map(item => item.field).join(", ")}</p>
            <div className="flex flex-wrap items-center gap-4">
              <Link href={`/changes#change-${alert.changeSet.id}`}>View approved changes</Link>
              {!alert.reads.length && (
                <form action={`/api/alerts/${alert.id}/read`} method="post"><button type="submit">Mark as read</button></form>
              )}
            </div>
          </li>
        ))}</ul>
      ) : <p>No department alerts to show.</p>}
    </main>
  );
}

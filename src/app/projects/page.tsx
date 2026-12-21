import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceHeader } from "@/components/workspace-header";
import { getSession } from "@/server/auth/session";
import { db } from "@/server/db";

export default async function Projects() {
  const user = await getSession();
  if (!user) redirect("/login");
  if (user.role === "MARKETING" || user.role === "SALES") redirect("/changes");
  const projects = await db.project.findMany({
    where: { organisationId: user.organisationId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return (
    <main>
      <WorkspaceHeader user={user} />
      <h1>Projects</h1>
      {projects.length ? <ul className="space-y-2">{projects.map(project =>
        <li className="rounded-lg border border-slate-200 bg-white p-4" key={project.id}><Link href={`/projects/${project.id}`}>{project.name}</Link></li>
      )}</ul> : <p>No projects available.</p>}
    </main>
  );
}

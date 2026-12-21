import Link from "next/link";
import { redirect } from "next/navigation";
import { WorkspaceHeader } from "@/components/workspace-header";
import { getSession } from "@/server/auth/session";
import { db } from "@/server/db";

export const metadata = { title: "Projects" };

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
    <main id="main-content" tabIndex={-1} className="workspace">
      <WorkspaceHeader user={user} />
      <h1>Projects</h1>
      {projects.length ? <ul className="project-register">{projects.map(project =>
        <li key={project.id}><Link href={`/projects/${project.id}`}>{project.name}<span aria-hidden="true">↗</span></Link></li>
      )}</ul> : <p>No projects available.</p>}
    </main>
  );
}

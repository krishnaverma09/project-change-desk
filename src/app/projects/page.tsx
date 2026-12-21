import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/server/auth/session";
import { db } from "@/server/db";

export default async function Projects() {
  const user = await getSession();
  if (!user) redirect("/login");
  const projects = user.role === "MARKETING" ? [] : await db.project.findMany({
    where: { organisationId: user.organisationId },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });
  return (
    <main>
      <header className="flex flex-wrap items-center justify-between gap-4 border-l-4 pl-4" style={{ borderColor: user.organisation.brandColor }}>
        <div><h1>{user.organisation.name}</h1><p>{user.name} · {user.role.toLowerCase()}</p></div>
        <form action="/api/auth/logout" method="post"><button type="submit">Sign out</button></form>
      </header>
      <h2>Projects</h2>
      {projects.length ? <ul className="space-y-2">{projects.map(project =>
        <li className="rounded-lg border border-slate-200 bg-white p-4" key={project.id}><Link href={`/projects/${project.id}`}>{project.name}</Link></li>
      )}</ul> : <p>No projects available.</p>}
    </main>
  );
}

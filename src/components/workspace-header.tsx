import Link from "next/link";
import type { Role } from "@/generated/prisma/enums";

export function WorkspaceHeader({ user }: {
  user: { name: string; role: Role; organisation: { name: string; brandColor: string } };
}) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 border-l-4 pl-4" style={{ borderColor: user.organisation.brandColor }}>
        <div>
          <p className="text-lg font-semibold">{user.organisation.name} · Project Change Desk</p>
          <p>{user.name} · {user.role.toLowerCase()}</p>
        </div>
        <form action="/api/auth/logout" method="post"><button type="submit">Sign out</button></form>
      </header>
      <nav aria-label="Workspace" className="flex flex-wrap gap-x-5 gap-y-2 border-b border-slate-200 pb-4">
        {user.role !== "MARKETING" && <Link href="/projects">Projects</Link>}
        {user.role === "REVIEWER" && <Link href="/review">Review queue</Link>}
        <Link href="/changes">Approved changes</Link>
        <Link href="/alerts">Alerts</Link>
      </nav>
    </>
  );
}

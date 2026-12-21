import Link from "next/link";
import type { Role } from "@/generated/prisma/enums";

export function WorkspaceHeader({ user }: {
  user: { name: string; role: Role; organisation: { name: string; brandColor: string } };
}) {
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 border-l-4 bg-white p-4 shadow-sm sm:p-5" style={{ borderColor: user.organisation.brandColor }}>
        <div>
          <p className="text-lg font-semibold tracking-tight">{user.organisation.name} · Project Change Desk</p>
          <p className="text-sm text-slate-600">{user.name} · {user.role.toLowerCase()}</p>
        </div>
        <form action="/api/auth/logout" method="post"><button type="submit">Sign out</button></form>
      </header>
      <nav aria-label="Workspace" className="flex flex-wrap gap-x-5 gap-y-3 border-b border-slate-300 pb-4 text-sm font-medium">
        {user.role !== "MARKETING" && user.role !== "SALES" && <Link href="/projects">Projects</Link>}
        {user.role === "REVIEWER" && <Link href="/review">Review queue</Link>}
        <Link href="/changes">Approved changes</Link>
        <Link href="/alerts">Alerts</Link>
      </nav>
    </>
  );
}

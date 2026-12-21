import type { Role } from "@/generated/prisma/enums";
import { Wordmark } from "@/components/site-chrome";
import { WorkspaceNav } from "@/components/workspace-nav";

export function WorkspaceHeader({ user }: {
  user: { name: string; role: Role; organisation: { name: string; brandColor: string } };
}) {
  return (
    <header>
      <div className="workspace-bar">
        <div className="workspace-identity">
          <Wordmark />
          <div style={{ borderColor: user.organisation.brandColor }}>
            <p className="technical">{user.organisation.name} / {user.role.toLowerCase()}</p>
            <p className="text-sm text-slate-600">{user.name}</p>
          </div>
        </div>
        <form action="/api/auth/logout" method="post"><button type="submit">Sign out</button></form>
      </div>
      <WorkspaceNav role={user.role} />
    </header>
  );
}

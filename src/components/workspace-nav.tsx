"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { Role } from "@/generated/prisma/enums";

export function WorkspaceNav({ role }: { role: Role }) {
  const pathname = usePathname();
  const links = [
    ...(role === "DESIGNER" || role === "REVIEWER" ? [["/projects", "Projects"]] : []),
    ...(role === "REVIEWER" ? [["/review", "Review queue"]] : []),
    ["/changes", "Approved changes"], ["/alerts", "Alerts"],
  ];
  return (
    <nav aria-label="Workspace" className="workspace-nav">
      {links.map(([href, label]) => (
        <Link key={href} href={href} aria-current={pathname === href ? "page" : pathname.startsWith(href + "/") ? "location" : undefined}>{label}</Link>
      ))}
    </nav>
  );
}

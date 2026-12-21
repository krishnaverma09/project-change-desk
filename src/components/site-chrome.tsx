import Link from "next/link";

const trustLinks = [
  ["Terms", "/terms"], ["Privacy", "/privacy"], ["Cookies", "/cookies"],
  ["Cookie preferences", "/cookie-preferences"], ["Copyright", "/copyright"],
  ["Accessibility", "/accessibility"], ["Support", "/contact"],
] as const;

export function Wordmark() {
  return (
    <Link href="/" className="wordmark">
      <span aria-hidden="true" className="desk-mark"><i /><i /><i /></span>
      <span>Project Change Desk</span>
    </Link>
  );
}

export function PublicHeader({ current }: { current?: "login" | "contact" } = {}) {
  return (
    <header className="public-header">
      <Wordmark />
      <nav aria-label="Site">
        <Link href="/contact" aria-current={current === "contact" ? "page" : undefined} className="site-support">Support</Link>
        <Link className="text-action" href="/login" aria-current={current === "login" ? "page" : undefined}>Sign in <span aria-hidden="true">↗</span></Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <Wordmark />
      <nav aria-label="Policies and support">
        {trustLinks.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
      </nav>
    </footer>
  );
}

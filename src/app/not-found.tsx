import Link from "next/link";
import { PublicHeader } from "@/components/site-chrome";

export default function NotFound() {
  return (
    <>
      <PublicHeader />
      <main id="main-content" tabIndex={-1} className="state-page">
        <p className="technical eyebrow">404 / Unavailable</p>
        <h1>Page not found.</h1>
        <p>The link may have changed or the record may be outside your workspace.</p>
        <Link className="primary-action" href="/projects">Return to your workspace <span aria-hidden="true">↗</span></Link>
      </main>
    </>
  );
}

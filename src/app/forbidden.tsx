import Link from "next/link";

export const metadata = { title: "Access denied" };

export default function Forbidden() {
  return (
    <main id="main-content" tabIndex={-1} className="state-page">
      <h1>Access denied</h1>
      <p>Your role cannot open this page.</p>
      <Link href="/">Back to your workspace</Link>
    </main>
  );
}

import Link from "next/link";

export default function Forbidden() {
  return (
    <main>
      <h1>Access denied</h1>
      <p>Your role cannot open this page.</p>
      <Link href="/">Back to your workspace</Link>
    </main>
  );
}

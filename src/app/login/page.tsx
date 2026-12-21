import type { Metadata } from "next";
import { PublicHeader } from "@/components/site-chrome";

export const metadata: Metadata = { title: "Sign in" };

export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <>
      <PublicHeader current="login" />
      <main id="main-content" tabIndex={-1} className="login-layout">
        <section>
          <p className="technical eyebrow">Project workspace</p>
          <h1>Sign in.</h1>
          <p className="lede">Use the account provided by your organisation or demo host.</p>
        </section>
        <form action="/api/auth/login" method="post" className="login-form">
          {error === "credentials" && <p id="login-error" role="alert" className="form-alert">Email or password is incorrect.</p>}
          <label className="block">Email<input name="email" type="email" autoComplete="username" required aria-describedby={error === "credentials" ? "login-error" : undefined} /></label>
          <label className="block">Password<input name="password" type="password" autoComplete="current-password" required /></label>
          <button type="submit" className="w-full">Sign in</button>
        </form>
      </main>
    </>
  );
}

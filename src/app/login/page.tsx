export default async function Login({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="max-w-md pt-16 sm:pt-24">
      <h1>Project Change Desk</h1>
      <form action="/api/auth/login" method="post" className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-lg shadow-slate-200/70 sm:p-8">
        <h2>Sign in</h2>
        {error === "credentials" && <p role="alert" className="text-red-800">Email or password is incorrect.</p>}
        <label className="block">Email<input name="email" type="email" autoComplete="username" required /></label>
        <label className="block">Password<input name="password" type="password" autoComplete="current-password" required /></label>
        <button type="submit" className="w-full">Sign in</button>
      </form>
    </main>
  );
}

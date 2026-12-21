"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function DecisionForm({ projectId, changeSetId, commentRequired }: {
  projectId: string; changeSetId: string; commentRequired: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    if (!(submitter instanceof HTMLButtonElement)) return;
    const input = { action: submitter.value, comment: new FormData(event.currentTarget).get("comment") };
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/projects/${projectId}/changes/${changeSetId}/decision`, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(input),
      });
      if (!response.ok) {
        const result = await response.json();
        setError(result.error || "The decision could not be saved.");
        return;
      }
      router.refresh();
    } catch {
      setError("The response was interrupted. Refresh the page to check the decision history.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-3 rounded-lg border border-slate-200 bg-white p-5">
      <h2>Record a decision</h2>
      <label className="block">Review comment {commentRequired ? "(required)" : "(optional)"}
        <textarea name="comment" rows={3} maxLength={1000} required={commentRequired} />
      </label>
      <div className="flex flex-wrap gap-3">
        <button type="submit" value="APPROVE" disabled={pending}>Approve</button>
        <button type="submit" value="REJECT" disabled={pending} className="bg-red-900 hover:bg-red-800">Reject</button>
      </div>
      {pending && <p role="status">Saving decision…</p>}
      {error && <p role="alert" className="text-red-800">{error}</p>}
    </form>
  );
}

"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

export function UploadForm({ projectId }: { projectId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    setError("");
    setMessage("");
    setPending(true);
    try {
      const response = await fetch(`/api/projects/${projectId}/versions`, {
        method: "POST", body: new FormData(form),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Upload failed.");
        return;
      }
      form.reset();
      setMessage(result.comparison?.status === "FAILED"
        ? `Version ${result.versionNumber} saved. Comparison failed. You can retry below.`
        : `Version ${result.versionNumber} saved.`);
      router.refresh();
    } catch {
      setError("The upload response was interrupted. Refresh the history before trying again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form onSubmit={upload} className="upload-panel space-y-3 rounded-lg border border-slate-200 bg-white p-5">
      <h2>Upload a version</h2>
      <label className="block">Project brief
        <input name="file" type="file" accept=".txt,.pdf,text/plain,application/pdf" required disabled={pending} />
      </label>
      <p className="text-sm text-slate-600">UTF-8 TXT or text-based PDF, up to 2 MiB.</p>
      <button type="submit" disabled={pending}>{pending ? "Saving and comparing…" : "Upload brief"}</button>
      {error && <p role="alert" className="text-red-800">{error}</p>}
      {message && <p role="status">{message}</p>}
    </form>
  );
}

"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function RetryComparison({ projectId, changeSetId }: { projectId: string; changeSetId: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");

  async function retry() {
    setPending(true);
    setMessage("");
    try {
      const response = await fetch(`/api/projects/${projectId}/changes/${changeSetId}/retry`, { method: "POST" });
      if (!response.ok) {
        const result = await response.json();
        setMessage(result.error || "Retry failed.");
      }
      router.refresh();
    } catch {
      setMessage("The response was interrupted. Refresh this page to check the comparison.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" disabled={pending} onClick={retry}>{pending ? "Comparing…" : "Retry comparison"}</button>
      {message && <p role="alert" className="text-red-800">{message}</p>}
    </div>
  );
}

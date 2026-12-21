"use client";

export default function WorkspaceError({ reset }: { reset: () => void }) {
  return (
    <main id="main-content" tabIndex={-1} className="state-page">
      <h1>The page couldn’t load</h1>
      <p>Try again. If you were saving a document or decision, check the history before resubmitting.</p>
      <button type="button" onClick={reset}>Try again</button>
    </main>
  );
}

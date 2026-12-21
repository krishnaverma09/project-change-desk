# Project Change Desk live demo

## Preparation

Use a fresh migrated demo database. Run the seed so Beta has v1 and Alpha starts with a project ready for uploads. Configure the server-side model and key. OpenAI is the assessment default. For a Groq demonstration, disclose the provider during the walkthrough and configure it using the README. Keep the four demo passwords in a secure channel. Have a local run ready and know which checks were made with the mocked provider.

## 0–5 minutes · Architecture

- Open the README diagram and Prisma schema. Trace the session cookie to the current user and show a project lookup that matches the session organisation and the requested project ID.
- Point out the project current-version pointer, immutable document bytes, change set, and append-only decision. Show how the compound foreign keys keep references within an organisation and project.
- Show the upload and decision handlers. Explain that they share a project row lock and that the external API call runs outside the upload transaction.

## 5–15 minutes · Upload, compare, decide

- Sign in as Alpha Designer. Open Cedar Heights and upload `alpha-project-a-v1.txt`, then `alpha-project-a-v2.txt` from `fixtures/`.
- Show both rows in history while v1 is current. Check that the revision moves to pending review.
- Sign in as Alpha Reviewer. Open the review queue and inspect the old and new evidence. Expect limestone → terracotta, 1,200 → 1,350 sqm, and 15 → 22 March 2027. Confirm apartment mix is absent.
- Approve with a comment. Show the decision history and v2 as current.
- Sign in as Alpha Marketing. Open the approved changes and alerts, then mark the alert as read.

## 15–20 minutes · Denials

- Sign in as Beta Reviewer. Open Project B and show its seeded v1. Request `/api/projects/project-a` as Beta and expect 404.
- From an Alpha Designer session on the app, open DevTools and call the decision handler with the comparison ID from the review URL. Expect 403. With the reviewer session, repeating the existing decision returns 409.

```js
await fetch("/api/projects/project-a/changes/<change-set-id>/decision", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ action: "APPROVE", comment: "Demo access check" }),
}).then(response => response.status)
```

## 20–25 minutes · Live edit

- Let the interviewer pick a small change. For a review-status filter, start in `src/app/review/page.tsx` and keep the organisation filter in the server query.
- Run `npm run typecheck` and the relevant test. Use the browser to show the new behavior.

## 25–30 minutes · Deployment and recovery

- Show the Vercel and Neon setup and the difference between the pooled runtime URL and direct migration URL. Identify where the credentials are configured without displaying values.
- Trace the timeout and retry path. A failed model call preserves the upload. A newer upload supersedes open changes. A late response can only update the same still-processing attempt.
- Show the model usage log, approximate cost, and onboarding command. Explain that shared queries, organisation settings, and pooling support adding tenants without separate deployments.
- State the actual build time, any incomplete items, and which checks used live cloud services.

## Implementation record

Local implementation and verification took approximately 0.45 hours of elapsed time after plan approval. Local tests used PostgreSQL and mocked OpenAI. The protected Vercel Preview was tested end to end with Neon and live Groq. The Alpha fixture comparison returned the three expected changes and omitted apartment mix. Approval advanced the current version, and Marketing received and acknowledged an alert. Cross-organisation requests returned 404, the wrong role received 403, and repeated approval returned 409.

For the assessment, open the [protected Preview](https://project-change-desk-pnexg30z3-krishnaverma09s-projects.vercel.app). Verify that Alpha has no uploaded versions and Beta has its seeded baseline before starting. Arrange evaluator access and share demo account details through a private channel if the evaluator needs to sign in. The hosted demo uses Groq; confirm that the evaluator accepts this for the assessment's OpenAI requirement.

# Project Change Desk progress

## Objective and constraints

Deliver the FUTÉ assessment project in the existing Next.js and Prisma repository. Use synthetic fixtures, Groq as the only AI provider, tenant and role checks on the server, and protected Vercel Preview with Neon. Keep Alpha Project A empty for the candidate’s live run and preserve Beta’s baseline. Keep credentials private.

## Recovery checkpoint

- Branch `codex/project-change-desk`; audited application commit `e0d72a4`. At recovery, origin was at `4489c2b`; no files were staged.
- Recovered edits were `src/app/favicon.ico`, `vercel.json` and `docs/demo-script.md`. Browser inspection identified the remaining console error as the missing `/favicon.ico`. The favicon fix and Vercel region update are implemented and awaiting a new Preview check.
- Verified before interruption: fresh PostgreSQL migration and seed, all 16 Vitest tests, lint, TypeScript, local production build and Vercel build; production npm audit reported zero vulnerabilities. Hosted Chrome verified real Groq’s three expected changes, Designer evidence on mobile, tenant and role denial, approval and Marketing/Sales alert read receipts. A reverse comparison with invalid evidence was safely withheld and the upload survived. Browser retry reached pending review, then Neon confirmed the reviewer rejected it while v2 remained approved.
- Hosted test data remains under the disposable Alpha project `audit-cedar`. Alpha Project A and Beta Project B were untouched by the audit. Instead of deleting prior audit records, a separate assessment database has been provisioned on the same Neon branch.
- Priority: verify the favicon and console on the redeployed build; switch the Preview to a clean assessment database on the same Neon project, preserving prior audit data; update the Preview link; push the branch.
- Assessment exception: the live build uses Groq by request. Confirm evaluator acceptance because the PDF names a different provider. Browser audit is a targeted Chrome run, not a cross-browser compatibility suite.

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

## Cutover milestone

- Favicon confirmed missing on the previous deployed build; the repaired icon is tracked in `f85c820`. The production build succeeded with the icon present in the generated route manifest.
- Five migrations and the seed completed on `change_desk_assessment`. The protected Preview now uses a pooled connection to this database with TLS verification. The earlier `change_desk` database retains the test records.
- `f85c820` is pushed. The new Preview build is in progress. Next action is a read-only Chrome verification of sign-in, favicon, health, role/tenant denials, and the clean baseline.

## Final verification checkpoint

- Protected assessment Preview: https://project-change-desk-be8r20u10-krishnaverma09s-projects.vercel.app
- Vercel deployment `dpl_3gfvDKwTJ7yCZoSsAh68cp4w3efN` is READY and runs application commit `f85c820`. Post-deployment mobile Chrome verified health and favicon HTTP 200, no browser console errors in the read-only smoke run, five seeded logins, tenant 404 and wrong-role 403. Alpha has no versions or Marketing alerts; Beta has its seeded current version.
- The earlier audit deployment verified the unchanged live comparison, approval, notifications and rejection code on disposable records. The final Preview was left clean without a new AI call or approval.
- Completed: application audit, Groq-only integration, role and document access, original downloads, Sales and Marketing, health, migrations, seed, production builds, browser verification, and the final demo handoff. All 16 automated tests passed; the later favicon and region changes were covered by build and hosted smoke tests.
- Pending external decision: evaluator acceptance of the Groq-only provider. Arrange protected Preview access and share any test credentials privately if the evaluator needs to sign in. During the assessment, begin the candidate upload workflow on clean Alpha Project A.

## Frontend design milestone

- Added the editorial landing and sign-in screens, active workspace navigation, a responsive project register, trust routes and persistent footer. Core business logic and the clean assessment database were preserved.
- Added an on-demand Three.js facade study and a GSAP material transition. The initial view is a compressed still generated from the same scene, with functional revision buttons on the no-WebGL and reduced-motion paths.
- Local verification: all 16 Vitest tests, the production build, lint and TypeScript passed. Chrome passed all eight requested widths and the targeted Axe scan. Mobile Lighthouse lab results were 100 performance, 100 accessibility and 100 best practices; protected noindex SEO measured 60. Detailed evidence and the design rubric are in [the frontend report](docs/frontend-design.md).
- Owner review of legal drafts, independent accessibility conformance, and field performance remain unverified.

### Frontend deployment verification

- Protected redesign Preview: https://project-change-desk-kpvwxiipn-krishnaverma09s-projects.vercel.app
- Application commit `2fb4cbe`, deployment `dpl_CBFhcqBYjKuh7Vb468hJbxnoYq4h`. Chrome verified the hosted landing, explicit WebGL activation, material switch, all seven trust routes, workspace entry when signed in and signed out, health, and an empty Alpha assessment project.
- Mobile local browser verification also exercised uploading both fixtures, download, failure and retry without deleting either revision. Production dependency audit reported zero vulnerabilities.

### Eight-feature verification

- Chrome on a disposable, freshly migrated local production database verified five seeded logins; Designer uploads of both Alpha fixtures; live Groq comparison of the three expected fields with evidence, confidence, affected departments and actions; Reviewer approval and rejection; separate Marketing and Sales alerts with personal read state; preserved history and byte-for-byte originals; and tenant/role denial for projects, documents, review and decisions. The supplied v3 brief was rejected on the disposable database, leaving v2 current. The initial date assertion in the browser harness was corrected to compare case consistently with the data; no application defect was found.
- All five migrations, seeding, all 16 Vitest tests, ESLint, TypeScript, and the production build passed. The protected redesign Preview was verified separately in Chrome, including health, five logins, access control, empty Alpha and seeded Beta. The local and hosted assessment projects were kept intact. No application change or redeploy was required.

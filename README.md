# Project Change Desk

Project Change Desk keeps the teams around a real-estate project aligned when a brief changes. Designers submit a revision, Groq identifies evidence-backed differences, and an authorised reviewer decides whether to publish the changes to affected departments.

Next.js App Router serves the interface and Node API routes. Prisma and PostgreSQL store tenant-scoped versions and audit records. Zod validates the structured Groq response, PDF.js extracts text from PDFs, and Vitest covers the core workflow.

## Local setup

Use Node.js 22 and a PostgreSQL database. Copy `.env.example` to `.env`, set `DATABASE_URL`, and set each seed password to a distinct value of at least 12 characters.

```sh
npm ci
npm run db:deploy
npm run db:seed
npm run dev
```

Open [the local app](http://localhost:3000). Sign in with one of the accounts below using the password from your local environment.

| Account | Email | Password environment variable |
| --- | --- | --- |
| Alpha Designer | `designer@alpha.example` | `ALPHA_DESIGNER_PASSWORD` |
| Alpha Reviewer | `reviewer@alpha.example` | `ALPHA_REVIEWER_PASSWORD` |
| Alpha Marketing | `marketing@alpha.example` | `ALPHA_MARKETING_PASSWORD` |
| Alpha Sales (optional) | `sales@alpha.example` | `ALPHA_SALES_PASSWORD` |
| Beta Reviewer | `reviewer@beta.example` | `BETA_REVIEWER_PASSWORD` |

## Auth and isolation

Sign in as Alpha Designer and verify that the project screen shows Cedar Heights. Sign out and sign in as Beta Reviewer. The screen should show Maple Court. In the same browser, open `/api/projects/project-a` and expect a 404. As Alpha Marketing, the same request should return 403.

Next.js reads the session cookie server-side. The session and its associated user determine the organisation, role, and department. Prisma matches project lookups on both organisation and project IDs. The project endpoint takes the organisation ID from the signed-in session.

Run `npm run typecheck` and `npm run lint` for static checks.

## Document uploads

Sign in as Alpha Designer, open Cedar Heights, and upload `fixtures/alpha-project-a-v1.txt`, followed by `fixtures/alpha-project-a-v2.txt`. The history lists both versions. Version 1 remains current until a later version is approved. Beta's first version is seeded from its fixture.

Uploads accept UTF-8 TXT or text-based PDF. The file limit is 2 MiB. Extracted text is limited to 20,000 characters and PDFs to 30 pages. Scanned PDFs require an external OCR step before upload.

## AI comparison

Set the server-only `GROQ_API_KEY` and `GROQ_MODEL`. The example model, Groq's GPT-OSS 20B, supports strict JSON Schema through Chat Completions. Only synthetic documents are in scope for the assessment. [Groq Structured Outputs](https://console.groq.com/docs/structured-outputs)

The server validates the result with Zod and checks that quotes and values occur in the corresponding source. It displays confidence separately from whether a department impact is stated, inferred, or uncertain. Each request has a 30-second timeout, a combined 14,000-character input limit, and a 3,000-token completion cap. Each organisation can attempt 10 comparisons per UTC hour. An identical brief needs no model request. A failed attempt keeps the revision and offers a manual retry. For provider throttling, the failure message includes wait guidance when Groq supplies it. [Groq rate limits](https://console.groq.com/docs/rate-limits)

## Review and alerts

Sign in as Alpha Reviewer and open **Review queue**. Compare the quoted evidence and submit a comment to approve or reject the revision. New uploads can supersede work that is still open, including a comparison whose AI request is in flight. The reviewer can open finalized decisions from the history section.

Marketing and Sales users see their department’s approved items and notifications, with a personal read state. Set `ALPHA_SALES_PASSWORD` before seeding to create the optional Sales tester. Designers can inspect comparison evidence and download immutable originals from version history.

## Architecture

```mermaid
flowchart LR
  Browser["Browser · signed-in workspace"] --> App["Next.js pages and Node route handlers"]
  App --> Access["Session lookup and role checks"]
  Access --> Services["Document, comparison, and review services"]
  Services --> DB["PostgreSQL · tenant-scoped queries and transactions"]
  Services --> Groq["Groq Chat Completions · structured comparison"]
```

- [Prisma schema](prisma/schema.prisma) and [migrations](prisma/migrations) define tenant-aware relationships, immutable document versions, and append-only decisions.
- [Document storage](src/server/documents/versions.ts) takes a project row lock when assigning the next version and opening a comparison. The same lock protects [review decisions](src/server/review/decision.ts), so a concurrent upload either follows a completed approval or supersedes a comparison before it can be approved.
- [Comparison runner](src/server/comparison/run.ts) commits each upload before contacting Groq. It checks the attempt number and current status before storing a result, so an older request cannot reopen a superseded comparison.
- Department alerts and personal read receipts use separate tables so a department can receive an alert before it has any users. Role and department values are resolved server-side from the signed-in user.

## Tests

Run model and parser tests without credentials or a database.

```sh
npm test
```

Create an empty PostgreSQL database for integration tests and provide its connection string as `TEST_DATABASE_URL`. The tests create uniquely named synthetic tenants on each run and preserve their history. Use a disposable test database.

```sh
DATABASE_URL="$TEST_DATABASE_URL" DIRECT_URL="$TEST_DATABASE_URL" npm run db:deploy
npm test
npm run lint
npm run typecheck
npm run build
```

Export `TEST_DATABASE_URL` before running these commands. With it set, Vitest exercises the actual login, upload, project, decision, approved-feed, and alert handlers with PostgreSQL. The Groq HTTP boundary and the Next.js request cookie adapter are mocked in these tests. Live provider verification uses the protected demo separately.

## Onboard an organisation

Set `ONBOARD_REVIEWER_PASSWORD` in your local environment. Run one command with the organisation settings and a fictional reviewer email.

```sh
npm run org:onboard -- gamma "Gamma" "#6355a6" reviewer@gamma.example optional "Project C"
```

The command creates the organisation, its first reviewer, and a starter project in one database transaction. Each organisation stores its own theme and comment requirement. For 100 organisations, run the same command with different inputs against one application and database. Leading organisation IDs in indexes keep queries scoped. As parallel use grows, use a pooled Neon connection, monitor query and service latency by tenant, and paginate histories. If comparison traffic needs longer execution or automatic recovery, move the comparison runner to a durable queue while retaining the same tenant and attempt checks.

## AI use and cost

Codex assisted with implementation, tests, and documentation. Dependencies include Next.js, React, Tailwind, Prisma, `pg`, Zod, PDF.js and Vitest. Exact versions are in the lockfile. The backend uses Node's Fetch API to call Groq directly.

Groq's free plan is subject to request and token limits. Check the account limits before the demo and use the `comparison_token_usage` log to measure usage. For paid projections, multiply logged input and output tokens by the selected model's current published rates. [Groq billing](https://console.groq.com/docs/billing-faqs) · [Groq models](https://console.groq.com/docs/models)

## Repository and API

| Path | Purpose |
| --- | --- |
| `src/app` | Pages and Node route handlers |
| `src/server` | Session, tenant access, documents, comparison, review and alert services |
| `prisma` | Schema, migrations and seed |
| `fixtures`, `tests` | Synthetic documents and automated tests |

- `GET /api/health` checks PostgreSQL and responds with 200 or 503.
- `POST /api/auth/login` and `POST /api/auth/logout` manage server-side sessions.
- `GET /api/projects/:projectId/versions` lists versions. `POST` uploads a brief. The version ID endpoint serves the original as an attachment.
- Comparison retry and decision handlers live under `/api/projects/:projectId/changes/:changeSetId`.
- `GET /api/changes` returns the approved feed. `POST /api/alerts/:alertId/read` records a department member’s read receipt.

The app uses one origin for pages and APIs. Mutating routes check the request origin, and sessions use HttpOnly cookies. In production the cookies also require HTTPS. No cross-origin API access is configured.

## Known limitations

- Evidence checks prove that values and quotes appear in their associated briefs. Reviewers still verify that the quote describes the intended field, the comparison is complete, and the department impact is reasonable.
- PDF text follows the parser's extraction order. Complex layouts can need cleanup. OCR and BIM/CAD comparison are outside the demo scope.
- The demo uses a single reviewer decision per revision, compact synchronous calls with a retry window, and unpaginated histories. Before enterprise use, add identity lifecycle and rate limiting for public sign-in, operational monitoring, and a defined retention policy for original files and decisions.
- The four required test accounts are seeded across two organisations. The Sales account is optional.

Use the [30-minute demo script](docs/demo-script.md) for the interviewer walkthrough.

## Deploy to Vercel with Neon

1. Create a Neon project or dedicated demo branch. From **Connect**, copy its pooled URL for `DATABASE_URL` and its direct URL for `DIRECT_URL`. Keep the SSL parameters Neon supplies. Use the same database for the runtime connection and migrations. [Prisma on Neon](https://neon.com/docs/guides/prisma)
2. With the Neon URLs and four seed passwords set in a private local environment, run `npm ci`, `npm run db:deploy`, and `npm run db:seed`. Run this against the intended demo database. Vercel builds generate the Prisma client. Schema changes are applied explicitly before deployment.
3. Sign in to Vercel and use `npx vercel@latest link` from this checkout. Select Node.js 22.x and choose a function region close to Neon. Configure `DATABASE_URL`, `GROQ_MODEL`, and `GROQ_API_KEY` for Preview. Use Vercel sensitive variables for the database URL and API key. Provide the direct database URL and seed passwords only to the migration and seeding operator. [Vercel sensitive variables](https://vercel.com/docs/environment-variables/sensitive-environment-variables)
4. Enable Deployment Protection for the demo preview. From the checkout, run `npx vercel@latest deploy` and share the restricted preview URL with the evaluator. This CLI path also works with a local-only branch. Send demo account passwords separately through a secure channel. [Deploy from the CLI](https://vercel.com/docs/cli/deploying-from-cli) · [Deployment Protection](https://vercel.com/docs/deployment-protection)
5. On the preview, sign in over HTTPS and confirm the cookie has `Secure` and `HttpOnly`. Follow the [demo script](docs/demo-script.md) on a fresh demo database. Check the Vercel function logs for token usage, and verify Alpha's three expected changes, both denial statuses, approval, current version, and Marketing alerts.

Production builds use the [Vercel configuration](vercel.json). Both routes that call Groq set a 60-second function limit, above the 30-second request timeout. [Vercel function duration](https://vercel.com/docs/functions/configuring-functions/duration)

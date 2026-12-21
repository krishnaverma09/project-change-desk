# Project Change Desk

Project Change Desk is a tenant-scoped review tool for fictional real-estate project briefs.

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
| Beta Reviewer | `reviewer@beta.example` | `BETA_REVIEWER_PASSWORD` |

## Auth and isolation

Sign in as Alpha Designer and verify that the project screen shows Cedar Heights. Sign out and sign in as Beta Reviewer. The screen should show Maple Court. In the same browser, open `/api/projects/project-a` and expect a 404. As Alpha Marketing, the same request should return 403.

Next.js reads the session cookie server-side. The session and its associated user determine the organisation, role, and department. Prisma matches project lookups on both organisation and project IDs. The project endpoint takes the organisation ID from the signed-in session.

Run `npm run typecheck` and `npm run lint` for static checks.

## Document uploads

Sign in as Alpha Designer, open Cedar Heights, and upload `fixtures/alpha-project-a-v1.txt`, followed by `fixtures/alpha-project-a-v2.txt`. The history lists both versions. Version 1 remains current until a later version is approved. Beta's first version is seeded from its fixture.

Uploads accept UTF-8 TXT or text-based PDF. The file limit is 2 MiB. Extracted text is limited to 20,000 characters and PDFs to 30 pages. Scanned PDFs require an external OCR step before upload.

## AI comparison

Set `OPENAI_API_KEY` and `OPENAI_MODEL` on the server. Uploading a revision starts a comparison against the current version. If it fails, the saved file stays in history and the Designer can select **Retry comparison**. A comparison interrupted by the host also becomes eligible for retry after 75 seconds.

OpenAI is the default and uses the Responses API in Structured Outputs mode. For a demo with a Groq account, set `AI_PROVIDER=groq`, `GROQ_MODEL=openai/gpt-oss-20b`, and the server-only `GROQ_API_KEY`. Groq uses strict Structured Outputs via Chat Completions. Confirm with the evaluator whether Groq is acceptable for the live demonstration of the OpenAI requirement. [Groq Structured Outputs](https://console.groq.com/docs/structured-outputs)

The server validates the result with Zod and checks evidence against the original extracted text before making it available for review. Usage logs contain model and token counts. The provider timeout is 30 seconds and both comparison routes have a 60-second function limit. Each organisation can attempt 10 comparisons per UTC hour.

Run `npm test` for the mocked OpenAI comparison checks.

## Review and alerts

Sign in as Alpha Reviewer and open **Review queue**. Compare the quoted evidence and submit a comment to approve or reject the revision. New uploads can supersede work that is still open, including a comparison whose AI request is in flight. The reviewer can open finalized decisions from the history section.

Sign in as Alpha Marketing and open **Approved changes** or **Alerts**. The approved feed shows Marketing's affected items and the alerts page shows Marketing alerts with a personal read state. A Sales alert is created whenever Sales is affected, even when no Sales users are present.

## Architecture

```mermaid
flowchart LR
  Browser["Browser · signed-in workspace"] --> App["Next.js pages and Node route handlers"]
  App --> Access["Session lookup and role checks"]
  Access --> Services["Document, comparison, and review services"]
  Services --> DB["PostgreSQL · tenant-scoped queries and transactions"]
  Services --> OpenAI["OpenAI Responses API · structured comparison"]
```

- [Prisma schema](prisma/schema.prisma) and [migrations](prisma/migrations) define tenant-aware relationships, immutable document versions, and append-only decisions.
- [Document storage](src/server/documents/versions.ts) takes a project row lock when assigning the next version and opening a comparison. The same lock protects [review decisions](src/server/review/decision.ts), so a concurrent upload either follows a completed approval or supersedes a comparison before it can be approved.
- [Comparison runner](src/server/comparison/run.ts) commits each upload before contacting OpenAI. It checks the attempt number and current status before storing a result, so an older request cannot reopen a superseded comparison.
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

Export `TEST_DATABASE_URL` before running these commands. With it set, Vitest exercises the actual login, upload, project, decision, approved-feed, and alert handlers with PostgreSQL. OpenAI and the Next.js request cookie adapter are mocked in these tests.

## Onboard an organisation

Set `ONBOARD_REVIEWER_PASSWORD` in your local environment. Run one command with the organisation settings and a fictional reviewer email.

```sh
npm run org:onboard -- gamma "Gamma" "#6355a6" reviewer@gamma.example optional "Project C"
```

The command creates the organisation, its first reviewer, and a starter project in one database transaction. Each organisation stores its own theme and comment requirement. For 100 organisations, run the same command with different inputs against one application and database. Leading organisation IDs in indexes keep queries scoped. As parallel use grows, use a pooled Neon connection, monitor query and service latency by tenant, and paginate histories. If comparison traffic needs longer execution or automatic recovery, move the comparison runner to a durable queue while retaining the same tenant and attempt checks.

## AI use and cost

Codex assisted with implementation, test design, and documentation. The application uses the official OpenAI SDK, PostgreSQL's `pg` driver, Prisma ORM, Zod, Mozilla PDF.js, Next.js, React, Tailwind and Vitest. Exact versions are in the lockfile. All demo content is fictional.

With `gpt-4.1-mini`, the listed prices are USD 0.40 per million input tokens and USD 1.60 per million output tokens. As a planning estimate, 1,000 input and 750 output tokens cost about **USD 0.0016 per comparison**, or **USD 0.16 for 100**. Actual usage depends on document length, model, and retries. Check the `comparison_token_usage` log to measure a real run. [OpenAI model and pricing](https://developers.openai.com/api/docs/models/gpt-4.1-mini)

## Known limitations

- Evidence checks prove that values and quotes appear in their associated briefs. Reviewers still verify that the quote describes the intended field, the comparison is complete, and the department impact is reasonable.
- PDF text follows the parser's extraction order. Complex layouts can need cleanup. OCR and BIM/CAD comparison are outside the demo scope.
- The demo uses a single reviewer decision per revision, compact synchronous calls with a retry window, and unpaginated histories. Before enterprise use, add identity lifecycle and rate limiting for public sign-in, operational monitoring, and a defined retention policy for original files and decisions.
- The included fixtures seed four users across two organisations. Sales alerts are available to accounts assigned to Sales. The seeded accounts include an Alpha Marketing recipient.

Use the [30-minute demo script](docs/demo-script.md) for the interviewer walkthrough.

## Deploy to Vercel with Neon

1. Create a Neon project or dedicated demo branch. From **Connect**, copy its pooled URL for `DATABASE_URL` and its direct URL for `DIRECT_URL`. Keep the SSL parameters Neon supplies. Use the same database for the runtime connection and migrations. [Prisma on Neon](https://neon.com/docs/guides/prisma)
2. With the Neon URLs and four seed passwords set in a private local environment, run `npm ci`, `npm run db:deploy`, and `npm run db:seed`. Run this against the intended demo database. Vercel builds generate the Prisma client. Schema changes are applied explicitly before deployment.
3. Sign in to Vercel and use `npx vercel@latest link` from this checkout. Select Node.js 22.x and choose a function region close to Neon. Configure `DATABASE_URL` and the model and API key for your selected provider in Preview. When using Groq, also set `AI_PROVIDER=groq`. Use Vercel sensitive variables for the database URL and API key. Provide the direct database URL and seed passwords only to the migration and seeding operator. [Vercel sensitive variables](https://vercel.com/docs/environment-variables/sensitive-environment-variables)
4. Enable Deployment Protection for the demo preview. From the checkout, run `npx vercel@latest deploy` and share the restricted preview URL with the evaluator. This CLI path also works with a local-only branch. Send demo account passwords separately through a secure channel. [Deploy from the CLI](https://vercel.com/docs/cli/deploying-from-cli) · [Deployment Protection](https://vercel.com/docs/deployment-protection)
5. On the preview, sign in over HTTPS and confirm the cookie has `Secure` and `HttpOnly`. Follow the [demo script](docs/demo-script.md) on a fresh demo database. Check the Vercel function logs for token usage, and verify Alpha's three expected changes, both denial statuses, approval, current version, and Marketing alerts.

Production builds use the [Vercel configuration](vercel.json). Both routes that call OpenAI set their own 60-second function duration, above the SDK's 30-second timeout. [Vercel function duration](https://vercel.com/docs/functions/configuring-functions/duration)

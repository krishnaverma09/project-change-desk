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

The comparison uses the OpenAI Responses API in Structured Outputs mode. The server validates the result with Zod and checks evidence against the original extracted text before making it available for review. Usage logs contain model and token counts. The provider timeout is 30 seconds and both comparison routes have a 60-second function limit. Each organisation can attempt 10 comparisons per UTC hour.

Run `npm test` for the mocked OpenAI comparison checks.

## Review and alerts

Sign in as Alpha Reviewer and open **Review queue**. Compare the quoted evidence and submit a comment to approve or reject the revision. New uploads can supersede work that is still open, including a comparison whose AI request is in flight. The reviewer can open finalized decisions from the history section.

Sign in as Alpha Marketing and open **Approved changes** or **Alerts**. The approved feed shows Marketing's affected items and the alerts page shows Marketing alerts with a personal read state. A Sales alert is created whenever Sales is affected, even when no Sales users are present.

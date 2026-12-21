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

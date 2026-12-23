# Project Change Desk

A document review workspace for real-estate teams. Designers upload project briefs, Groq identifies changes and quotes the supporting text, and reviewers decide which revisions become current. Marketing and Sales receive in-app notifications for approved changes that affect their departments.

[Public Vercel demo](https://project-change-desk-indol.vercel.app/) · [Demo walkthrough](#walk-through-the-eight-features)

The assessment uses fictional briefs and two independent organisations, Alpha and Beta. Anyone can open the public demo and use the demo accounts below. Visitors share the public demo's project history. The [protected assessment preview](https://project-change-desk-kpvwxiipn-krishnaverma09s-projects.vercel.app) uses a separate database and requires Vercel access before application sign-in. The live comparison uses Groq. If the assessment requires the provider named in its brief, confirm that the evaluator accepts Groq.

## Run locally

Use Node.js 22 and a PostgreSQL database. On a new checkout, copy `.env.example` to `.env`. If you already have a local `.env`, keep it and add any missing settings. Use distinct demo passwords of at least 12 characters.

```sh
npm ci
npm run db:deploy
npm run db:seed
npm run dev
```

Open [the local workspace](http://localhost:3000).

| Environment variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Application and seed connection to PostgreSQL. Use a pooled URL on Neon. |
| `DIRECT_URL` | Direct connection for Prisma migrations. If unset, Prisma uses `DATABASE_URL`. Both URLs must point to the same database. |
| `GROQ_API_KEY` | Server-side credential for live comparisons. |
| `GROQ_MODEL` | A model that supports strict JSON Schema in Groq Chat Completions. The example uses `openai/gpt-oss-20b` on Groq. |
| `ONBOARD_REVIEWER_PASSWORD` | Initial reviewer password used only by the organisation onboarding command. |

Keep database credentials and API keys in your local environment or Vercel Secrets. See `.env.example` for the expected variable names.

### Demo accounts

> **Demo credentials.** These accounts are for the hosted synthetic assessment workspace.

| Account | Role | Email | Password |
| --- | --- | --- | --- |
| Alpha Designer | `DESIGNER` | `designer@alpha.example` | `L-QJtjfdlSdqs2QKwZVojd2a` |
| Alpha Reviewer | `REVIEWER` | `reviewer@alpha.example` | `SWX5T7iQT8rL25QPyJ7cvNfE` |
| Alpha Marketing | `MARKETING` | `marketing@alpha.example` | `U3abVwLjdMnXikOjp7Ecw4-M` |
| Beta Reviewer | `REVIEWER` | `reviewer@beta.example` | `5HhoRhqHF7xHKH5xAhfOBp3v` |

For local seeding, set the corresponding password variables in `.env` as listed in `.env.example`. To include the optional Sales tester, set `ALPHA_SALES_PASSWORD` before seeding and sign in as `sales@alpha.example` using that value.

Sign out between roles or use separate browser profiles. Tabs in the same profile share the application session.

> **Updating an existing database**
>
> Run `npm run db:deploy` after pulling changes that add migrations. If Prisma reports a missing column such as `ChangeItem.confidence`, check that the migration command and running app point to the same database. Apply the pending migration, then use **Retry comparison** on the saved revision. There is no need to reset the database or upload the file again.

## Walk through the eight features

Start with a fresh seeded demo database. Alpha's Cedar Heights project begins empty. Beta's Maple Court project has its seeded v1. The seed creates or updates demo accounts and preserves existing project history.

| Feature | What to do and what to expect |
| --- | --- |
| Login | Sign in with an assigned test account. Designers and Reviewers can open their organisation's projects. Marketing and Sales start in the approved feed. |
| Document upload | As Alpha Designer, open **Project A — Cedar Heights**. Upload [v1](fixtures/alpha-project-a-v1.txt) first and [v2](fixtures/alpha-project-a-v2.txt) second. The first upload becomes the baseline. The second starts a comparison automatically. |
| AI comparison | Open **View comparison** as Designer or use the **Review queue** as Reviewer. Verify the three expected changes below and their source quotes. |
| Impact analysis | Check the affected departments, suggested action, confidence and whether the impact is stated, inferred or uncertain. |
| Approval | As Alpha Reviewer, add a comment and approve the revision. Decision history records the reviewer and outcome, and v2 becomes current. A repeated decision returns `409`. Rejecting a later pending revision leaves the approved version current. |
| Notifications | Sign in separately as Alpha Marketing and Alpha Sales. Open **Alerts**, follow **View approved changes**, then mark the alert as read. Each department receives the approved items that affect it. |
| Version history | Back in Cedar Heights, check the version numbers, timestamps, uploaders and current marker. Designers and Reviewers can download the original files. |
| Organisation security | As Beta Reviewer, open Maple Court and verify its v1. While signed in as Beta, request `/api/projects/project-a` and expect `404`. A same-organisation user without reviewer permissions receives `403` when attempting a decision. |

Expected Alpha changes:

- Entrance facade: limestone → terracotta.
- Clubhouse area: 1,200 sqm → 1,350 sqm.
- Sales gallery opening: 15 March 2027 → 22 March 2027.
- Apartment mix remains unchanged and should be absent from the change list.

Upload the files in `fixtures/`, rather than the assessment handout. Version numbers follow upload order; filenames do not set the version number. If you want to rehearse without consuming the live assessment run, use a separate demo database.

## Architecture

```mermaid
flowchart LR
  Browser["Browser · landing and role-based workspace"] --> App["Next.js App Router · pages and API"]
  App --> Access["Server-side session, role and organisation checks"]
  Access --> Services["Upload, comparison, review and notifications"]
  Services --> DB["PostgreSQL · immutable originals and decision history"]
  Services --> Groq["Groq · strict structured comparison"]
```

- **Frontend** — Next.js, React and Tailwind power the public pages and workspaces. The Cedar Heights facade study loads Three.js and GSAP on demand. The same revision controls work with pre-rendered WebP views when WebGL is unavailable or reduced motion is enabled.
- **Documents** — PDF.js extracts text from text-based PDFs. Uploads accept UTF-8 TXT or PDF, up to 2 MiB per file, 20,000 extracted characters per document, and 30 PDF pages. Original bytes and version metadata are preserved.
- **Comparison** — Each revision is compared with the current approved baseline. Groq output is checked with Zod, and quotes and values are checked against their source briefs. Identical extracted text skips the provider call. Comparison requests allow 14,000 combined input characters and up to 3,000 output tokens, with a 30-second provider timeout.
- **Failure recovery** — A failed comparison preserves its upload. Designers can retry the saved revision, and interrupted attempts become retryable after 75 seconds. The app permits ten comparisons per organisation per UTC hour. Groq applies a separate account limit. When Groq returns a wait time for throttling, the app shows it.
- **Security and concurrency** — HTTP-only session cookies identify users server-side. Mutations check the request origin, and API queries enforce organisation membership and role permissions. Uploads and decisions use the same project row lock. New revisions supersede open comparisons, and late AI responses cannot reopen them. Approvals create department alerts with separate read receipts per user.

## Verification

Run the unit tests with `npm test`. To also run the integration tests, set and export `TEST_DATABASE_URL` for an empty, disposable PostgreSQL database. The suite creates synthetic tenants and writes version and decision records.

```sh
export TEST_DATABASE_URL='postgresql://postgres:postgres@localhost:5432/change_desk_test'
DATABASE_URL="$TEST_DATABASE_URL" DIRECT_URL="$TEST_DATABASE_URL" npm run db:deploy
npm test
npm run lint
npm run typecheck
npm run build
```

The last verification passed all **16 Vitest tests**, lint, TypeScript and the production build. A separate Chrome run tested all eight features against live Groq and a disposable database. A read-only Chrome check on the protected Preview verified the seeded logins, role restrictions, organisation isolation, and demo baselines.

## Deploy to Vercel and Neon

1. Provision a dedicated Neon database. Use the pooled URL for `DATABASE_URL` and the direct URL for `DIRECT_URL`, with Neon's SSL parameters. From a private operator environment, run `npm ci`, `npm run db:deploy`, and `npm run db:seed` against that database. [Prisma on Neon](https://neon.com/docs/guides/prisma)
2. Link the checkout with `npx vercel@latest link`. Select Node.js 22 and configure `DATABASE_URL`, `GROQ_API_KEY`, and `GROQ_MODEL` for each deployed environment. Use separate databases for Production and Preview. Store the credential values as Vercel Secrets. Seeding passwords and the direct migration URL are only needed by the operator. [Vercel environment variables](https://vercel.com/docs/environment-variables)
3. Set Vercel Authentication to **Standard Protection**. Run `npx vercel@latest deploy --prod` for the public production domain or `npx vercel@latest deploy` for a restricted Preview. [Vercel CLI deployment](https://vercel.com/docs/cli/deploying-from-cli) · [Deployment Protection](https://vercel.com/docs/deployment-protection)
4. Check `/api/health`, which returns `200` when it can reach PostgreSQL and `503` when it cannot. Sign in and verify the tenant baselines before the live walkthrough. Check the `comparison_token_usage` log after a comparison.

[vercel.json](vercel.json) defines the build and function region. The comparison routes have 60-second function limits. Migrations and seeding run separately from the Vercel build.

## Repository map

| Path | Contents |
| --- | --- |
| [`src/app`](src/app) | Public pages, trust routes, role-based workspaces and Node API handlers |
| [`src/components`](src/components) | Navigation, upload and decision controls, and the facade study |
| [`src/server`](src/server) | Authentication, tenant access, extraction, comparison, review and alerts |
| [`prisma`](prisma) | Schema, migrations and demo seed |
| [`fixtures`](fixtures) and [`tests`](tests) | Synthetic project briefs and automated checks |

Onboard another fictional organisation with its own branding, reviewer and starter project. Set `ONBOARD_REVIEWER_PASSWORD` privately, then run:

```sh
npm run org:onboard -- gamma "Gamma" "#6355a6" reviewer@gamma.example optional "Project C"
```

## Limitations and disclosures

- Model evidence checks confirm that quoted text and values exist in their sources. Reviewers still need to check completeness, field interpretation and department impact.
- PDFs with complex layouts can extract in an unexpected reading order. Image-only PDFs require OCR before upload.
- Groq usage depends on the selected model, document length and retries. Check your account limits and use token logs to estimate paid usage against current rates. [Groq rate limits](https://console.groq.com/docs/rate-limits) · [Groq models](https://console.groq.com/docs/models)
- Trust pages describe the demo and include draft policies. Owner review, independent accessibility conformance and field performance measurements remain outstanding.
- Codex assisted with implementation, testing and documentation. Third-party dependencies and their exact versions are listed in the lockfile.

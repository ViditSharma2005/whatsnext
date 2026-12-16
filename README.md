# Whats Next

A responsive calendar for coding contests, college assessments, and hackathons. See what's happening today, check the week ahead, and open event links directly.

## Features

- LeetCode, CodeChef, Codeforces, and AtCoder contest schedules
- Weekly calendar, local-time display, and countdowns
- Admin-managed events with categories, optional homepage banners, and direct links
- Quote-engine controls, anonymous voting, and admin activity logs
- Responsive layout with dark and light themes

## Run locally

Requirements: Node.js 20+ and npm.

```sh
npm install
npm run dev
```

Create `.env.local` from `.env.example` before using Supabase-backed features:

```powershell
Copy-Item .env.example .env.local
```

On macOS/Linux, use `cp .env.example .env.local`.

| Variable | Used for |
| --- | --- |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | Events, admin, quotes, votes, and contest snapshots |
| `ADMIN_TOKEN` | Signing in at `/Admin` |
| `CRON_SECRET` | Authorizing scheduled cleanup |
| `CLIST_USERNAME`, `CLIST_API_KEY` | Optional AtCoder schedule |
| `GEMINI_API_KEY` | GitHub Actions quote generation only |

Keep secrets server-side: never use a `NEXT_PUBLIC_` prefix or commit `.env.local`.

## Supabase setup

In the Supabase SQL Editor, run:

1. [`supabase/schema.sql`](supabase/schema.sql)
2. [`supabase/admin_events.sql`](supabase/admin_events.sql)

These create the quote, voting, snapshot, scheduled-event, and admin-log tables. Row-level security is enabled; the app accesses them server-side with the service-role key. `schema.sql` creates `quote_generation_control`; `quote_generation_control.sql` is only needed if that table is missing from an existing project.

## Deploy to Vercel

1. Import the GitHub repository as a Next.js project.
2. Run the two Supabase SQL files above.
3. Add `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_TOKEN`, and `CRON_SECRET` in Vercel. Add the two CLIST variables if AtCoder data is wanted.
4. Deploy, then check the homepage, `/Admin`, and `/api/contests`.

`vercel.json` runs `/api/cron/cleanup` daily at 03:00 UTC. Set `CRON_SECRET` in the production environment. Ended events are removed after their purge date; admin logs older than 30 days are deleted.

For daily quote generation, add `GEMINI_API_KEY`, `SUPABASE_URL`, and `SUPABASE_SERVICE_ROLE_KEY` as GitHub Actions secrets. The workflow runs daily at 00:30 UTC and supports manual runs. Quote generation can be paused at `/Admin/quotefunction`.

## Commands and checks

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start local development |
| `npm run build` | Create the production build and check TypeScript |
| `npm start` | Run the built app |
| `npm run generate-quotes` | Generate quotes locally |

Run `npm run build` before deployment. There is no automated test script. `npm run lint` currently opens an interactive ESLint setup prompt and is not suitable for CI.

## Data sources and troubleshooting

- LeetCode and CodeChef use CompeteAPI; Codeforces uses its official API; AtCoder uses CLIST.
- AtCoder is unavailable until CLIST credentials are configured.
- If admin features fail, confirm both Supabase SQL files were run and the Supabase credentials and `ADMIN_TOKEN` are set.
- If scheduled cleanup fails, check that `vercel.json` is deployed and `CRON_SECRET` is set in Vercel.
- Contest providers may occasionally be unavailable; the app reports partial failures and uses saved data when available.

More details: [Supabase](https://supabase.com/), [Vercel](https://vercel.com/), [CLIST](https://clist.by/).

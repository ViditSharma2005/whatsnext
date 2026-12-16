# Whats Next...

> A fast, unified coding-contest calendar that helps competitive programmers know what is happening, what starts next, and what to practice.

[![Next.js](https://img.shields.io/badge/Next.js-15-000000?logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3-38B2AC?logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)

## About the Project

**Whats Next** brings coding contests from LeetCode, CodeChef, Codeforces, and AtCoder into one responsive calendar. It highlights contests happening today, shows countdowns to upcoming rounds, and provides an at-a-glance Monday-to-Sunday schedule in the user's local time zone.

The project is designed for quick contest discovery and low-friction planning. It requires no account for normal use, works on desktop and mobile, and can operate with built-in fallback quotes when optional services are not configured.

**Developed by [Vidit Sharma](https://github.com/ViditSharma2005).**

## Features

- Live and upcoming contest information
- Dedicated filters for LeetCode, CodeChef, Codeforces, and AtCoder
- Monday-to-Sunday weekly calendar
- Countdown timers and local-time scheduling
- Direct links to official contest pages
- Dark and light themes
- Shareable platform-filter URLs
- Optional anonymous quote voting
- Scheduled AI-generated motivational quotes
- Lottie-powered live-status and footer animations with reduced-motion support
- Server-side contest caching and database snapshots
- Responsive layout for desktop, tablet, and mobile
- Safe fallback behavior when a provider or integration is unavailable

## Technology Stack

| Area | Technology |
| --- | --- |
| Framework | Next.js 15 (App Router) |
| Interface | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Icons | Lucide React |
| Animations | Lottie React |
| Database | Supabase / PostgreSQL |
| Quote generation | Google Gemini |
| Automation | GitHub Actions |
| Deployment | Vercel |
| Analytics | Vercel Analytics |

## How the Application Works

The contest data is fetched through the following sources:

- **LeetCode and CodeChef:** CompeteAPI
- **Codeforces:** Official Codeforces API
- **AtCoder:** CLIST, when account credentials are configured

Contest results are normalized into a shared data format, cached in memory for 30 minutes, and optionally saved to Supabase as a latest snapshot. If all providers fail, the application can return the most recent available snapshot instead of crashing.

Optional Supabase integration provides:

- Stored contest snapshots
- Daily motivational quotes
- Anonymous, one-vote-per-quote state
- Upvote and downvote totals
- Basic server-side rate limiting
- Controls for pausing scheduled quote generation

## Getting Started

### Prerequisites

Install the following before running the project:

- [Node.js](https://nodejs.org/) 20 or newer
- npm
- A terminal
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/ViditSharma2005/whatsnext.git
cd whatsnext
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Create the Local Environment File

Create `.env.local` in the project root:

```bash
cp .env.example .env.local
```

On Windows Command Prompt, use:

```bat
copy .env.example .env.local
```

The complete environment variable reference is documented below.

### 4. Start the Development Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The app can start without optional environment variables. In that mode, it uses built-in quotes and limited fallback behavior. Supabase and CLIST integrations require the appropriate credentials.

## Environment Variables

Create a `.env.local` file with the variables your setup needs:

```env
# Supabase server credentials
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=

# Protected quote-generation controls
ADMIN_TOKEN=

# Protects the daily event and log cleanup endpoint
CRON_SECRET=

# Required only by the GitHub Actions quote-generation script
GEMINI_API_KEY=

# Optional AtCoder provider credentials
CLIST_USERNAME=
CLIST_API_KEY=
```

| Variable | Required | Purpose |
| --- | --- | --- |
| `SUPABASE_URL` | For database features | Supabase project REST API URL |
| `SUPABASE_SERVICE_ROLE_KEY` | For database features | Server-only Supabase secret key |
| `ADMIN_TOKEN` | For admin controls | Strong random shared token for `/Admin` and quote-generation controls |
| `CRON_SECRET` | For scheduled cleanup | Secret used by Vercel's daily event and log cleanup job |
| `GEMINI_API_KEY` | For scheduled quote generation | Google AI Studio API key |
| `CLIST_USERNAME` | For AtCoder | CLIST account username |
| `CLIST_API_KEY` | For AtCoder | CLIST account API key |

Never add a `NEXT_PUBLIC_` prefix to server secrets. Never commit `.env.local`, service-role keys, API keys, or admin tokens.

## Supabase Setup

1. Create a project at [supabase.com](https://supabase.com/).
2. Open the project's **SQL Editor**.
3. Run the contents of [`supabase/schema.sql`](supabase/schema.sql).
4. Run the contents of [`supabase/admin_events.sql`](supabase/admin_events.sql) to add the admin event and audit-log tables.
5. Copy the project URL and `sb_secret_...` service-role key.
6. Add those values, `ADMIN_TOKEN`, and `CRON_SECRET` to `.env.local`.
7. Restart the Next.js development server.

The schema creates and secures the following tables:

- `quotes`
- `quote_votes`
- `vote_attempts`
- `contest_snapshots`
- `quote_generation_control`
- `scheduled_events`
- `admin_logs`

It also creates the `cast_quote_vote` PostgreSQL function used for atomic vote updates and adds four starter quotes.

Row-level security is enabled, and direct access by anonymous or authenticated browser clients is revoked. Database operations use the server-side service-role key.

The admin panel is available at `/Admin`. A successful token login creates a two-hour, HTTP-only session cookie. Event times are entered in the admin's local time and rendered in each visitor's local time. Admin-flagged events starting within seven days (and ongoing events) rotate in the homepage banner; all current events are placed on their start date in the week calendar.

Ended events disappear from the public banner and calendar immediately. Their database rows are removed after the event's local Monday-to-Sunday week has ended. Admin activity is shown for the previous 30 days; IP addresses are masked, and the cleanup job deletes older log rows.

### Configure Vercel cleanup

The repository's `vercel.json` runs `/api/cron/cleanup` daily at 03:00 UTC. In Vercel project settings, add `CRON_SECRET` as a strong, separate random secret for each environment. Vercel sends it as a bearer token when invoking the scheduled route. The cleanup job removes expired event rows and admin logs older than 30 days.

For local development, set `CRON_SECRET` in `.env.local` if you want to test the cleanup endpoint manually. Do not expose it through a `NEXT_PUBLIC_` variable.

## AtCoder Setup

AtCoder contest data is retrieved from CLIST.

1. Create or sign in to a [CLIST](https://clist.by/) account.
2. Obtain your account username and API key.
3. Add both values to `.env.local`:

```env
CLIST_USERNAME=your_username
CLIST_API_KEY=your_api_key
```

AtCoder is unavailable when credentials are missing or CLIST cannot be reached. The application continues to load providers that are still available.

## Quote Generation

Motivational quotes can be generated automatically once per day through GitHub Actions.

### Configure GitHub Secrets

In the GitHub repository, open **Settings > Secrets and variables > Actions** and add:

| Secret | Value |
| --- | --- |
| `GEMINI_API_KEY` | Google AI Studio API key |
| `SUPABASE_URL` | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase server secret key |

The workflow is defined in [`.github/workflows/generate-quotes.yml`](.github/workflows/generate-quotes.yml). It runs at 00:30 UTC (06:00 IST) and can also be started manually from **Actions > Generate daily quotes > Run workflow**.

The generator accepts only original, valid-length quote strings and skips duplicates. If Gemini or Supabase fails, existing database records remain unchanged.

### Pause or Resume Generation

1. Set a strong, random `ADMIN_TOKEN` in your local or production environment.
2. Open `/Admin/quotefunction`.
3. Enter the token.
4. Use the controls to view the quote count or pause/resume generation.

The token is sent to the server in the request header and is not stored in browser local storage.

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server on all network interfaces |
| `npm run build` | Create an optimized production build |
| `npm start` | Start the production server |
| `npm run lint` | Run the configured Next.js lint command |
| `npm run generate-quotes` | Generate and store quotes from local environment variables |

Build and run locally in production mode:

```bash
npm run build
npm start
```

The production server will be available at [http://localhost:3000](http://localhost:3000).

## Project Structure

```text
.
├── app/
│   ├── Admin/              # Event dashboard, event forms, and quote controls
│   ├── api/                # Contest, quote, event, admin, and cleanup routes
│   ├── globals.css         # Global and theme styles
│   ├── layout.tsx          # Root layout and metadata
│   └── page.tsx            # Main application page
├── components/
│   ├── Board.tsx           # Contest calendar and interactive interface
│   ├── live-wave.json      # Live contest indicator animation
│   └── loading.json        # Footer animation
├── lib/
│   ├── contests.ts         # Provider integration and contest normalization
│   ├── db.ts               # Supabase server helpers
│   ├── platforms.ts        # Platform metadata
│   ├── quotes.ts           # Quote loading and fallback data
│   └── types.ts            # Shared application types
├── scripts/
│   └── generate-quotes.mjs # Gemini quote-generation automation
├── supabase/
│   ├── schema.sql          # Database schema and starter data
│   ├── admin_events.sql    # Scheduled events and admin activity schema
│   └── quote_generation_control.sql
└── .github/workflows/      # Scheduled quote generation
```

## API Routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/contests` | `GET` | Return normalized contest data |
| `/api/quotes` | `GET` | Return stored or fallback quotes |
| `/api/vote` | `POST` | Cast or remove an anonymous quote vote |
| `/api/events` | `GET` | Return upcoming and ongoing scheduled events |
| `/api/admin/session` | `GET`, `POST`, `DELETE` | Check, create, or end the admin session |
| `/api/admin/events` | `GET`, `POST` | List or create scheduled events |
| `/api/admin/events/:id` | `GET`, `PATCH`, `DELETE` | Read, edit, or delete an event |
| `/api/admin/logs` | `GET` | Read paginated admin activity from the last 30 days |
| `/api/admin/quote-function` | `GET` | Read quote-generation status |
| `/api/admin/quote-function` | `POST` | Pause or resume quote generation |
| `/api/cron/cleanup` | `GET` | Remove expired events and old logs; called by Vercel Cron |

Admin endpoints require a valid two-hour HTTP-only session cookie issued after checking `ADMIN_TOKEN`. The quote-control API also accepts bearer tokens for compatibility.

## Deployment

### Deploy on Vercel

1. Push the repository to GitHub.
2. Import the repository at [vercel.com/new](https://vercel.com/new).
3. Keep the framework preset as **Next.js**.
4. Add the required environment variables:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `CLIST_USERNAME`
   - `CLIST_API_KEY`
   - `ADMIN_TOKEN`
   - `CRON_SECRET`
5. Deploy the project.

Store `GEMINI_API_KEY` in GitHub Actions secrets when using scheduled quote generation. It is not needed by the website at runtime.

Environment names and values should be changed when moving between development, preview, and production deployments.

## Data and Privacy

- Contest schedules are sourced from third-party providers.
- Provider availability, completeness, and update frequency may vary.
- Contest data is cached and optionally backed up to Supabase.
- Anonymous vote identifiers are hashed and used to maintain voting state.
- No user account or personal profile is required for normal use.
- Secret keys are accessed only by server-side code or GitHub Actions.

Supabase Row-Level Security and server-side operations protect database access, but no public voting system is completely resistant to automated abuse. The implemented rate limit reduces simple repeated voting but is not intended as a substitute for a comprehensive abuse-prevention service.

## Troubleshooting

### Port 3000 is already in use

Stop the process using the port or run Next.js on another port:

```bash
npm run dev -- --port 3001
```

### Contest data is stale or missing

Check network access and provider availability. For CLIST or database integrations, verify the environment variables and restart the server after changing `.env.local`.

### Quotes or voting are unavailable

Confirm that `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are valid and that [`supabase/schema.sql`](supabase/schema.sql) was run successfully.

### Admin access fails

The `ADMIN_TOKEN` used in `.env.local` must match the token entered on `/Admin`. Admin login also requires the Supabase tables from both `schema.sql` and `admin_events.sql`. Restart the server after changing environment variables.

If cleanup is not running on Vercel, verify that `CRON_SECRET` is configured for the deployment and that the Vercel deployment includes `vercel.json`.

### GitHub quote generation fails

Verify the GitHub Actions secrets, the Gemini API key, and the Supabase control table. If quote generation is paused, scheduled runs intentionally stop without changing existing quotes.

## Contributing

Contributions are welcome.

1. Fork the repository.
2. Create a focused feature or bug-fix branch.
3. Make and test your changes.
4. Open a pull request with a clear description and testing notes.

Please keep changes accessible, responsive, and consistent with the existing Next.js, TypeScript, and Tailwind patterns.

## Security

Do not commit credentials or use a browser-visible `NEXT_PUBLIC_` variable for secrets. Rotate exposed keys immediately and remove them from Git history where necessary.

If you discover a security issue, report it privately to the repository owner rather than posting sensitive details in a public issue.

## License

No license is currently defined in this repository. A license must be added before the project can be considered open for unrestricted reuse or redistribution.

## Author

Created by **Vidit Sharma**.

GitHub: [@ViditSharma2005](https://github.com/ViditSharma2005)

---

<p align="center">Whats Next... — Know what's next. Show up ready.</p>

# Bitcoins @ Infinite Games

Website of **Bitcoins @ Infinite Games 2026**: an offline Bitcoin tournament series in Próspera, Roatán (Honduras),
March 4–22, 2026. Twelve competitions (poker, ping pong, Mario Kart, chess, sailing, vibe coding and more), a shared
satoshi-point leaderboard (the "Championslist") and 2.1+ BTC in prizes. Organised by
[Bitcoin District](https://thebitcoindistrict.com) and [Infinita City](https://www.infinita.city).

Live: https://games.thebitcoindistrict.com

## What is on the site

- **Home, About, All games, one page per game:** schedule, rules, prizes, FAQ.
- **Championslist** (`/leaderboard`, also on the home page and the TV screens): satoshi points per player and game.
- **Ping pong league** (`/pingpong`): result entry, Elo rankings, doubles, finals bracket, TV views.
- **Duna league** (`/duna`): ping pong, Mario Kart and rock-paper-scissors results for the April 2026 edition.
- **Vibe coding jam** (`/vibecoding`, `/vibecoding/vote`): presenter screen and phone voting.
- **TV screens** (`/tv`, `/pingpong/tv`, `/duna/tv`) for venue displays.
- **Admin pages** (`/leaderboard/admin`, `/pingpong/admin`, `/pingpong/finals`, `/duna/admin`): password login.

## How it works

- **Frontend:** Vite + React + TypeScript + Tailwind (shadcn/ui).
- **Backend:** [Cloudflare Pages Functions](https://developers.cloudflare.com/pages/functions/) in `functions/api/`,
  with a [D1](https://developers.cloudflare.com/d1/) (SQLite) database. Schema: `db/schema.sql`.
- **Data access from the pages:** `src/lib/db.ts` offers the same call chain the pages used with Supabase
  (`from(table).select().eq().order()`, `insert`, `update`, `delete`). It posts to `/api/db/<table>`, which allows only
  the tables, columns and operations listed in `functions/api/db/[table].ts`. Live updates are polled every 5 seconds.
- **Email:** a new signup sends a notification to the organiser through the [Resend](https://resend.com) HTTP API.
  Without `RESEND_API_KEY` and `EMAIL_FROM` the send is skipped and logged; the signup still works.
- **Hosting:** Cloudflare Pages. A static host is not enough: the forms and leaderboards need a server and a database.

| Route | What it does |
|---|---|
| `POST /api/db/<table>` | Read and write the game tables. Public: reads, match results, votes, project entries, email signups (insert only). Admin token: edits, deletes, finals bracket. Invalid input answers 422, missing admin login 401. |
| `GET /api/leaderboard` | Championslist: rank, player, prize, points per game, total. Addresses are never published. |
| `POST /api/leaderboard-admin` | Admin. List players with points, add a player, change points. |
| `POST /api/admin` | `{action: "verify", password}` returns a 12-hour admin token (sent as `x-admin-token`). 5 wrong passwords per IP lock that IP out for the rest of a 15-minute window (429 with `Retry-After`). |
| `GET/POST /api/email-unsubscribe?token=` | Checks or uses an unsubscribe token (also RFC 8058 one-click). Token use and suppression are one D1 transaction. Page: `/unsubscribe?token=`. |

### Abuse limits on public writes

Admin writes are not limited. Public writes are counted per client IP in the D1 table `rate_limits`; only a salted
hash of the IP is stored (`RATE_LIMIT_SALT`). Limits per 10 minutes, sized from the busiest 10 minutes in the old data
times three or more, because a whole venue often shares one Wi-Fi address:

| Bucket | Tables | Rows per IP per 10 min | Table cap |
|---|---|---:|---:|
| signup | email_signups | 60 | 20,000 |
| match | pingpong_matches, pingpong_doubles_matches | 60 | 20,000 / 5,000 |
| vote | hackathon_votes (insert and update) | 300 | 20,000 |
| project | hackathon_projects | 20 | 500 |

Request bodies over 64 KB answer 413, a public insert takes at most 5 rows, and text fields have length caps.
Over the limit: 429. Table cap reached: 503.

## Develop

```bash
npm ci
npm run dev                      # http://localhost:8080 (frontend only, API calls fail without functions)
npm run build                    # output in dist/
npx tsc -p functions/tsconfig.json
npm test                         # unit tests for the functions (node:test + node:sqlite, no wrangler)
npx wrangler@4 d1 execute bitcoins-infinite-games --local --file db/schema.sql
npx wrangler@4 pages dev dist    # frontend + functions with a local D1
```

## Deploy

Every push to `main` builds and deploys through GitHub Actions (`.github/workflows/deploy.yml`). The Cloudflare
credentials are repository secrets.

Manual deploy, with `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` in your environment (never commit them):

```bash
npm run build
npx wrangler@4 pages deploy dist --project-name bitcoins-infinite-games --branch main
```

### Configuration

| Name | Where | Purpose |
|---|---|---|
| `DB` | `wrangler.toml` | D1 binding |
| `NOTIFY_EMAIL` | `wrangler.toml` | Receives new-signup notifications |
| `SITE_URL` | `wrangler.toml` | Base URL for unsubscribe links in emails |
| `ADMIN_PASSWORD` | Pages secret | Admin login; also signs admin tokens |
| `RATE_LIMIT_SALT` | Pages secret | Salt for the hashed client IP in `rate_limits` (falls back to `ADMIN_PASSWORD`) |
| `RESEND_API_KEY` | Pages secret (optional) | Resend API key; without it emails are skipped |
| `EMAIL_FROM` | Pages secret (optional) | Sender, e.g. `Bitcoin Games <noreply@thebitcoindistrict.com>` (domain verified in Resend) |

Set a secret with `npx wrangler@4 pages secret put <NAME> --project-name bitcoins-infinite-games` (value on stdin).

## Contributing

Issues and pull requests are welcome. Keep personal data (emails, player contact details) out of commits, issues and
screenshots.

## License

MIT, see `LICENSE`.

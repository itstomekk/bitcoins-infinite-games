# Bitcoins @ Infinite Games migration handoff

Status: DONE (round 2, 2026-12-24). Only two things are left: switching the domain (needs Tomek's approval) and the
email key (Resend account, paused by Tomek).

- Repository: https://github.com/itstomekk/bitcoins-infinite-games (public)
- Preview: https://bitcoins-infinite-games.pages.dev (X-Robots-Tag: noindex on pages.dev)
- Old site, still live and unchanged: https://games.thebitcoindistrict.com (no DNS, domain or Lovable setting touched)
- D1: `bitcoins-infinite-games`, id `536d6ecc-9fa5-47dc-8868-f1331bf5b0dd`
- Round 2 commits: `7d8fa2f` (TV screen QR and link use the site's own address), `d3ccb4d` (admin lockout, public
  write limits and size caps, atomic unsubscribe, unit tests), `034e4c0` (README). GitHub Actions runs 51601114027
  and 51606299223: green (typecheck, `npm test`, build, deploy).

## Data: fresh backup (2026-12-24 08:37) vs D1

| Table | Backup | D1 |
|---|---:|---:|
| email_signups | 135 | 135 |
| pingpong_matches | 118 | 118 |
| pingpong_doubles_matches | 10 | 10 |
| pingpong_finals | 12 | 12 |
| hackathon_projects | 8 | 8 |
| hackathon_votes | 65 | 65 |
| email_send_log | 8 | 8 |
| email_send_state | 1 | 1 |
| suppressed_emails | 0 | 0 |
| email_unsubscribe_tokens | 1 | 1 |

Row by row by id (`ops/merge_diff.py`): no new rows, no rows only in D1, no changed values. 44 timestamps differ only
in how trailing zeros of the microseconds are written (`.33378` vs `.333780`), so they are the same moment and nothing
was merged. D1 was backed up first to `ops/d1-before-round2.sql` (gitignored). No source row was deleted. Infrastructure
table `rate_limits` is kept (it holds only salted IP hashes; counters older than a day are pruned).

## Code

- The fresh Lovable code in the backup is byte-identical to the older export for every text file (only the 9 binary
  files the backup skips are missing there), so there was nothing new to port.
- `/pingpong/tv/2` now shows and encodes `window.location.origin + /pingpong/finals` (checked in the browser: pages.dev
  encodes `https://bitcoins-infinite-games.pages.dev/pingpong/finals`; after cutover it will be the real domain).
- No lovable.app, supabase.co, Supabase project id or lovable-tagger reference is left. The name `supabase` survives only
  as the export name of the local API client in `src/lib/db.ts`, which talks to the Pages Functions.

## Replacements

- Database: Supabase tables and edge functions -> D1 + Pages Functions (`/api/db/:table`, `/api/leaderboard`,
  `/api/leaderboard-admin`, `/api/admin`, `/api/email-unsubscribe`). Realtime -> polling every 5 seconds.
- Admin: password login (`ADMIN_PASSWORD`, value in `C:\Users\Lenovo\.secrets\bitcoins-infinite-games-admin.txt`),
  12-hour HMAC token. 5 wrong passwords per IP lock that IP out for the rest of a 15-minute window (429 with Retry-After,
  even for the right password). The Lovable site had no admin login at all.
- Public writes: per-IP limits per 10 minutes in D1 (signup 60, matches 60, votes 300, projects 20), table caps,
  64 KB body cap, max 5 rows per public insert, field length and range checks. Details in README.
- Unsubscribe: token use and suppression run in one D1 batch (one transaction).
- Email: signup notification written against the Resend HTTP API; without `RESEND_API_KEY`/`EMAIL_FROM` it is skipped and
  logged as `skipped`. Storage: none in the source; bundled images are in the repo. AI: none in the source.
- Legacy auth user: the source has 1 Supabase auth user, but no page, edge function or row policy uses login
  (all policies are `true` or `service_role`). Nothing needs that login, so no login was built.

## What was tested and how

- Unit tests (`npm test`, node:test with a D1 stand-in on node:sqlite): admin lockout per IP, other IPs unaffected,
  limits and caps, atomic unsubscribe. 7/7 pass locally and in CI.
- Live on pages.dev (`ops/live_round2.py`, 35/35 pass): valid signup (row stored, notification logged as skipped, rate
  counter written with a hashed key, no raw IP stored), bad email 422, leaderboard-admin add/list/update and 401 without
  token, finals insert/update/delete and 401 for the public, match and doubles insert, admin accept and delete, project
  and vote insert, vote owner update and 403 without device id, project lock and delete, 6-row insert 422, 70 KB body 413,
  unsubscribe GET/POST/second POST. All test rows removed; every table count back to the start.
- Live (`ops/live_round2_b.py`, 12/12): unsubscribe with an isolated token (token used and exactly one suppression row
  with the same timestamp, unknown token 404), then 5 wrong admin passwords 401, 6th 429 with Retry-After, right
  password while locked 429. The test's own admin-login counter was deleted afterwards and the right password worked.
- Leaderboard parity (`ops/lb_parity.py`, old public get-leaderboard vs new `/api/leaderboard`): 135 of 135 positions
  identical in rank, total, prize and every per-game score; total 7555 points on both.
- Visual QA, old vs new, Firefox, desktop 1366 full page and mobile 390, all 28 routes including the 4 admin pages
  (logged in on the new site) and the 4 TV screens: `ops/qa-r2/composites/`. No changed pixel at all on 38 of 56 pairs.
  Every remaining difference has a cause:
  - Home desktop: the old site's leaderboard edge function had not answered yet ("Loading..." and an empty box), so its
    page was shorter; the new site shows the data. Home hero: different frame of the background video.
  - `/screen` desktop: slower load on the old site; a 15-second reshoot is pixel-identical.
  - Leaderboard: masked emails show fewer characters on the new site (intended privacy change); scores identical.
  - Ping pong list and admin lists: matches with the same `created_at` (several were imported in one batch) come back
    in a different order; the order of ties was never defined. Ratings and totals are identical.
  - `/pingpong/tv/2`: the QR code and address now point to the site itself instead of bitcoingames.lovable.app.
  - `/tv`, `/pingpong/tv`, `/duna/tv`, `/vibecoding`: the screenshot caught a progress bar or a glow animation at a
    different moment.
- Not tested: real phones and a real TV, real email delivery (no key), the domain itself.

## Secrets

Set: `ADMIN_PASSWORD`, `RATE_LIMIT_SALT` (Pages); `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` (GitHub repo).
Still to set when email is wanted: `RESEND_API_KEY`, `EMAIL_FROM` (Pages secrets; sender domain verified in Resend).

## Cutover, only with Tomek's explicit approval

1. Pick a quiet moment. Take a fresh read-only backup of the Lovable data, run `ops/merge_diff.py` against it, and
   insert any new rows into D1 (the old site keeps accepting signups and scores until the switch). Back up D1 first.
2. Cloudflare dashboard: Pages project `bitcoins-infinite-games` -> Custom domains -> add `games.thebitcoindistrict.com`.
   Point the `games` record at `bitcoins-infinite-games.pages.dev` (CNAME) where thebitcoindistrict.com's DNS is managed,
   and remove the custom domain from the Lovable project settings.
3. Check on the real domain: home, leaderboard, ping pong submit, `/pingpong/tv/2` QR, admin login, unsubscribe, and
   that the domain is indexable (the noindex header applies to pages.dev only). `SITE_URL` already is the real domain.
4. Keep the Lovable project untouched for two weeks as a rollback, then decide about it.

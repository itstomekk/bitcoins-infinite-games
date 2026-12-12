# Bitcoins @ Infinite Games migration handoff

Status: PARTIAL, 2026-12-11. The preview is deployed, but is not ready for domain cutover until the open items below are resolved and verified.

- Repository: https://github.com/itstomekk/bitcoins-infinite-games (public). Initial source commit `676d0e9`.
- Preview: https://bitcoins-infinite-games.pages.dev (homepage returns 200 with X-Robots-Tag: noindex).
- Existing site remains https://games.thebitcoindistrict.com; no DNS, domain or Lovable settings changed.
- D1 ID: `536d6ecc-9fa5-47dc-8868-f1331bf5b0dd`.
- GitHub Actions initial deployment: https://github.com/itstomekk/bitcoins-infinite-games/actions/runs/48929978427, successful. Local production build and Functions typecheck passed.

## Database: source dump vs D1

Compared 2026-12-11 against the existing 2026-12-07 dump, not a fresh live export. Counts below are old dump / D1:

| Table | Dump | D1 |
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

All 10 public source tables are included. Additional D1 infrastructure tables are not source tables. Exported personal data and seed SQL are outside git.

## Replacements and verification

- Supabase calls used by the site now go to Pages Functions and D1; live change subscriptions are emulated by polling every 5 seconds. API field checks, validation and authorization: 18/18 read-only and rejected-input probes passed after the GitHub deployment (`ops/safe_probe.py`, local and gitignored). This includes admin password login, protected admin list, all five public game tables, and lookup of the migrated unsubscribe token. Controlled test match and vote insert/update/read/delete round trips passed with deletion verified (`ops/write_probe.py`, gitignored). These checks do not prove valid signup writes, browser form submission, one-click unsubscribe POST or email delivery.
- Admin uses an HMAC-signed 12-hour bearer token and a regenerated `ADMIN_PASSWORD` Pages secret. Password file is outside the repository at `C:\Users\Lenovo\.secrets\bitcoins-infinite-games-admin.txt`. The inventory records one Supabase auth user; no magic-link or general user login was implemented or verified. Determine whether that user needs access and migrate identity/auth if so. Password-reset and session revocation require rotating the admin secret; admin login has no effective per-IP rate limit (a delay alone is insufficient).
- Signup notifications use Resend HTTP API rather than the Lovable queue; missing `RESEND_API_KEY` or `EMAIL_FROM` skips email while accepting signup. Set these Pages secret names and verify a real delivery from a verified sender before relying on notifications. Only signup notification was ported; other legacy transactional templates and queued emails have not been proven equivalent. The preview's `SITE_URL` points at the old domain, so do not enable outgoing mail there without checking unsubscribe links and token consistency across both databases.
- Unsubscribe endpoint accepts the migrated token on GET; actual POST/suppression and old-email link behavior after cutover still require a safe end-to-end test. Token consumption and suppression use separate DB operations, so failure between them needs an atomicity fix before cutover.
- No source storage objects were inventoried; bundled assets are served by Pages. No AI binding was added; AI feature parity was not established.
- Old/new screenshots exist under gitignored `ops/qa/`: home, about, all-games, poker, leaderboard, pingpong, Duna and vote, desktop and mobile. Existing comparison used Firefox `load` plus 5 s. Vision reviewed home, pingpong, leaderboard, Duna, all-games, poker, vote and about: the home video background differs frame/brightness because it is dynamic; some pingpong rows with identical ordering keys appear in a different order; masked leaderboard names expose fewer characters intentionally. Other inspected layouts broadly match. Cell-level leaderboard parity and all mobile/admin/TV views remain unverified. Screenshot composites crop tall desktop pages at 6000 px.
- Re-ran standard `qa_compare.py` after deployment on home and pingpong with Firefox `networkidle` plus 2.5 s; both sites loaded at desktop and mobile. Both homepages produced third-party YouTube cookie warnings; pingpong reported no console errors. Screenshots: `ops/qa-standard/`.

## Open items before cutover

1. Implement and test effective per-IP admin login rate limiting, public-write abuse controls, and atomic unsubscribe/suppression. Review public vote/match write permissions and device-ID ownership model.
2. Test valid signup and admin writes and cleanup; unsubscribe POST with an isolated token; verify actual notification delivery and other required legacy transactional email behavior. Confirm whether the one legacy auth user needs a replacement login.
3. Complete old-vs-new visual and functional QA, including admin and TV on actual devices, remaining page composites, leaderboard score parity and full-height pages. Current screenshots do not establish these.
4. Re-export and reconcile all changed source data before any switch; this snapshot may now be stale. Review backup/rollback and any links still using old services.
5. Set `RESEND_API_KEY` and `EMAIL_FROM` Pages secrets, with a verified sender, if mail is wanted. `ADMIN_PASSWORD` is already set; GitHub Actions has the Cloudflare repository secrets. No secret values belong in git.

## Cutover, only with explicit approval for this project

1. Resolve the open items above, re-export/reconcile all changed records and confirm D1 counts; back up both databases. Check domain registration and existing DNS/hosting arrangement.
2. Attach `games.thebitcoindistrict.com` to this Pages project, update the required DNS/proxy records without disturbing other services, and remove the domain from Lovable as required. Do not perform these changes without approval.
3. Check live routes, valid forms, admin, unsubscribe, notifications, SEO and social preview; ensure production domain can be indexed while pages.dev stays noindex.
4. Keep the old deployment available for rollback for two weeks; monitor and do not delete source data.

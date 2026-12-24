// Shared helpers for the Pages Functions in ./functions.
export interface Env {
  DB: D1Database;
  // Password for the admin pages (Pages secret). Without it, admin routes answer 500.
  ADMIN_PASSWORD?: string;
  // Salt for the hashed client IP in rate_limits (Pages secret, optional; falls back to ADMIN_PASSWORD).
  RATE_LIMIT_SALT?: string;
  // Resend (optional). Without both, emails are skipped and logged as 'skipped' in email_send_log.
  RESEND_API_KEY?: string;
  EMAIL_FROM?: string; // e.g. "Bitcoin Games <noreply@thebitcoindistrict.com>" (domain verified in Resend)
  // Plain vars (wrangler.toml)
  NOTIFY_EMAIL?: string; // receives the new-signup notification
  SITE_URL?: string; // public base URL used in email links
}

export const json = (body: unknown, status = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });

const enc = new TextEncoder();

export async function hmacHex(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(msg));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Admin session token: "<expiry ms>.<hmac(ADMIN_PASSWORD, expiry)>". 12 hours, enough for an event evening.
export const ADMIN_TTL_MS = 12 * 3600_000;

export async function makeAdminToken(secret: string): Promise<string> {
  const exp = String(Date.now() + ADMIN_TTL_MS);
  return `${exp}.${await hmacHex(secret, 'admin:' + exp)}`;
}

export async function adminTokenOk(env: Env, token: unknown): Promise<boolean> {
  const secret = env.ADMIN_PASSWORD;
  if (!secret || typeof token !== 'string') return false;
  const [exp, sig] = token.split('.');
  if (!exp || !sig || !/^\d+$/.test(exp) || Number(exp) < Date.now()) return false;
  return safeEqual(sig, await hmacHex(secret, 'admin:' + exp));
}

export async function isAdmin(request: Request, env: Env): Promise<boolean> {
  return adminTokenOk(env, request.headers.get('x-admin-token'));
}

// Timestamps in the same shape Postgres used: 2026-03-07T21:15:55.123000+00:00
export function nowIso(): string {
  return new Date().toISOString().replace(/\.(\d{3})Z$/, '.$1000+00:00');
}

export const GAME_KEYS = [
  'poker', 'pingpong', 'speedway', 'blockheight', 'vibecoding', 'dicemine', 'perfectcircle', 'chainduel', 'rps', 'sail', 'chess', 'openmic',
];

export const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

// Fixed-window per-client limiter stored in D1 (table rate_limits).
// The row key is a salted hash of the client IP: HMAC-SHA256 keyed with RATE_LIMIT_SALT (a Pages secret;
// falls back to ADMIN_PASSWORD), truncated, plus the bucket name. The IP itself is never stored.
export async function clientKey(request: Request, env: Env, bucket: string): Promise<string> {
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const salt = env.RATE_LIMIT_SALT || env.ADMIN_PASSWORD || 'bitcoin-games-rl';
  return (await hmacHex(salt, `rl:${ip}`)).slice(0, 32) + ':' + bucket;
}

function windowStart(windowSec: number): number {
  const now = Math.floor(Date.now() / 1000);
  return now - (now % windowSec);
}

// Adds `amount` to the client's counter for this window and returns true when the new total is over `max`.
export async function rateLimited(request: Request, env: Env, bucket: string, max: number, windowSec: number, amount = 1): Promise<boolean> {
  const key = await clientKey(request, env, bucket);
  const start = windowStart(windowSec);
  const row = await env.DB.prepare(
    `INSERT INTO rate_limits (key, window_start, count) VALUES (?1, ?2, ?3)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN rate_limits.window_start = ?2 THEN rate_limits.count + ?3 ELSE ?3 END,
       window_start = ?2
     RETURNING count`,
  )
    .bind(key, start, amount)
    .first<{ count: number }>();
  return (row?.count ?? 0) > max;
}

// Reads the client's counter for the current window without changing it.
export async function rateCount(request: Request, env: Env, bucket: string, windowSec: number): Promise<number> {
  const key = await clientKey(request, env, bucket);
  const row = await env.DB.prepare('SELECT count FROM rate_limits WHERE key = ? AND window_start = ?')
    .bind(key, windowStart(windowSec))
    .first<{ count: number }>();
  return row?.count ?? 0;
}

// Drops counters older than a day so the table stays small. Called now and then from write paths.
export async function pruneRateLimits(env: Env): Promise<void> {
  await env.DB.prepare('DELETE FROM rate_limits WHERE window_start < ?').bind(Math.floor(Date.now() / 1000) - 86400).run();
}

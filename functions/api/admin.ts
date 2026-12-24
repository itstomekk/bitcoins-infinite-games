// POST /api/admin {action:'verify', password} -> {success, token}
// The token is an HMAC-signed expiry time (12 h); the pages send it back as the x-admin-token header.
// Brute force guard: each client IP (stored only as a salted hash, see server/lib.ts) gets
// ADMIN_MAX_FAILS wrong passwords per ADMIN_WINDOW_SEC. After that every attempt, right or wrong,
// answers 429 with Retry-After until the window ends. The password is not checked while locked.
import { json, makeAdminToken, pruneRateLimits, rateCount, rateLimited, safeEqual, type Env } from '../../server/lib';

const ADMIN_MAX_FAILS = 5;
const ADMIN_WINDOW_SEC = 15 * 60;
const BUCKET = 'admin-login';

function retryAfter(): string {
  const now = Math.floor(Date.now() / 1000);
  return String(ADMIN_WINDOW_SEC - (now % ADMIN_WINDOW_SEC));
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env, waitUntil }) => {
  const secret = env.ADMIN_PASSWORD;
  if (!secret) return json({ error: 'Server configuration error' }, 500);
  const raw = await request.text();
  if (raw.length > 4096) return json({ error: 'payload_too_large' }, 413);
  let body: { action?: string; password?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }
  if (!body || body.action !== 'verify') return json({ error: 'Invalid action' }, 400);

  if ((await rateCount(request, env, BUCKET, ADMIN_WINDOW_SEC)) >= ADMIN_MAX_FAILS) {
    return json({ success: false, error: 'too_many_attempts' }, 429, { 'retry-after': retryAfter() });
  }
  const ok = typeof body.password === 'string' && body.password.length <= 512 && safeEqual(body.password, secret);
  if (!ok) {
    await rateLimited(request, env, BUCKET, ADMIN_MAX_FAILS, ADMIN_WINDOW_SEC);
    if (Math.random() < 0.05) waitUntil(pruneRateLimits(env));
    await new Promise((r) => setTimeout(r, 500)); // also slows a single client down
    return json({ success: false }, 401);
  }
  return json({ success: true, token: await makeAdminToken(secret) });
};

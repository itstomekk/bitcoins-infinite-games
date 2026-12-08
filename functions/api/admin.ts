// POST /api/admin {action:'verify', password} -> {success, token}
// The token is an HMAC-signed expiry time (12 h); the pages send it back as the x-admin-token header.
import { json, makeAdminToken, safeEqual, type Env } from '../../server/lib';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  const secret = env.ADMIN_PASSWORD;
  if (!secret) return json({ error: 'Server configuration error' }, 500);
  let body: { action?: string; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_json' }, 400);
  }
  if (body.action === 'verify') {
    const ok = typeof body.password === 'string' && safeEqual(body.password, secret);
    if (!ok) {
      await new Promise((r) => setTimeout(r, 800)); // slow down guessing
      return json({ success: false }, 401);
    }
    return json({ success: true, token: await makeAdminToken(secret) });
  }
  return json({ error: 'Invalid action' }, 400);
};

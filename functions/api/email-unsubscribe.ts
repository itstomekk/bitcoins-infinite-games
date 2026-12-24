// /api/email-unsubscribe: ported from the Lovable `handle-email-unsubscribe` edge function.
// GET  ?token=...                       -> {valid:true} | {valid:false, reason:'already_unsubscribed'} | 404
// POST {token} (JSON), form token=..., or RFC 8058 one-click (?token=... + List-Unsubscribe=One-Click)
//                                       -> {success:true} | {success:false, reason:'already_unsubscribed'} | 404
// Tokens migrated from Lovable keep working: same table, same token values.
import { json, nowIso, type Env } from '../../server/lib';

const TOKEN_RE = /^[A-Za-z0-9_-]{16,128}$/;

async function readToken(request: Request): Promise<string | null> {
  const url = new URL(request.url);
  let token = url.searchParams.get('token');
  if (request.method === 'POST') {
    const ct = request.headers.get('content-type') ?? '';
    if (ct.includes('application/x-www-form-urlencoded')) {
      const params = new URLSearchParams(await request.text());
      if (!params.get('List-Unsubscribe')) token = params.get('token') || token;
    } else {
      try {
        const body = (await request.json()) as { token?: unknown };
        if (typeof body.token === 'string') token = body.token;
      } catch {
        /* token stays from the query string */
      }
    }
  }
  return token;
}

export const onRequest: PagesFunction<Env> = async ({ request, env }) => {
  if (request.method !== 'GET' && request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const token = await readToken(request);
  if (!token) return json({ error: 'Token is required' }, 400);
  if (!TOKEN_RE.test(token)) return json({ error: 'Invalid or expired token' }, 404);

  const rec = await env.DB.prepare('SELECT email, used_at FROM email_unsubscribe_tokens WHERE token = ?')
    .bind(token)
    .first<{ email: string; used_at: string | null }>();
  if (!rec) return json({ error: 'Invalid or expired token' }, 404);
  if (rec.used_at) return json({ valid: false, reason: 'already_unsubscribed' });
  if (request.method === 'GET') return json({ valid: true });

  // Token use and suppression run in one D1 batch, which is a single transaction: either both land or
  // neither does. The suppression insert only fires for the request whose UPDATE claimed the token
  // (it matches used_at = this request's timestamp), so a concurrent second POST changes nothing.
  const now = nowIso();
  const [upd] = await env.DB.batch([
    env.DB.prepare('UPDATE email_unsubscribe_tokens SET used_at = ?1 WHERE token = ?2 AND used_at IS NULL').bind(now, token),
    env.DB.prepare(
      `INSERT INTO suppressed_emails (id, email, reason, created_at)
       SELECT ?1, lower(email), 'unsubscribe', ?2 FROM email_unsubscribe_tokens WHERE token = ?3 AND used_at = ?2
       ON CONFLICT(email) DO UPDATE SET reason = 'unsubscribe'`,
    ).bind(crypto.randomUUID(), now, token),
  ]);
  if (!upd.meta.changes) return json({ success: false, reason: 'already_unsubscribed' });
  return json({ success: true });
};

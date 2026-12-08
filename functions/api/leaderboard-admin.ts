// POST /api/leaderboard-admin (header x-admin-token): ported from the Lovable `leaderboard-admin` edge function,
// which had no auth at all. Same actions and answers:
//   {} or {action:'list'}               -> [ { id, email, name, source, points_* } ]
//   {action:'add', name, email}         -> { success: true }   (source 'system')
//   {action:'update', id, updates}      -> { success: true }   (points_* and name only)
import { EMAIL_RE, GAME_KEYS, isAdmin, json, nowIso, type Env } from '../../server/lib';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (!env.ADMIN_PASSWORD) return json({ error: 'Server configuration error' }, 500);
  if (!(await isAdmin(request, env))) return json({ error: 'Unauthorized' }, 401);

  let body: Record<string, unknown> = {};
  try {
    body = ((await request.json()) as Record<string, unknown>) || {};
  } catch {
    /* empty body = list */
  }
  const action = body.action;

  if (action === 'add') {
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    if (!name || !email) return json({ error: 'Missing name or email' }, 400);
    if (name.length > 100 || email.length > 255 || !EMAIL_RE.test(email)) return json({ error: 'Invalid name or email' }, 422);
    await env.DB.prepare("INSERT INTO email_signups (id, email, name, source, created_at) VALUES (?, ?, ?, 'system', ?)")
      .bind(crypto.randomUUID(), email, name, nowIso())
      .run();
    return json({ success: true });
  }

  if (action === 'update') {
    const id = body.id;
    const updates = body.updates as Record<string, unknown> | undefined;
    if (typeof id !== 'string' || !updates || typeof updates !== 'object') return json({ error: 'Missing id or updates' }, 400);
    const sets: string[] = [];
    const args: unknown[] = [];
    for (const key of GAME_KEYS) {
      const col = `points_${key}`;
      if (col in updates) {
        sets.push(`${col} = ?`);
        args.push(Math.max(0, Math.floor(Number(updates[col]) || 0)));
      }
    }
    if ('name' in updates && typeof updates.name === 'string') {
      sets.push('name = ?');
      args.push(updates.name.trim().slice(0, 100));
    }
    if (sets.length) await env.DB.prepare(`UPDATE email_signups SET ${sets.join(', ')} WHERE id = ?`).bind(...args, id).run();
    return json({ success: true });
  }

  const cols = ['id', 'email', 'name', 'source', ...GAME_KEYS.map((k) => `points_${k}`)].join(', ');
  // Postgres sorted NULL names last in ascending order; keep that.
  const { results } = await env.DB.prepare(`SELECT ${cols} FROM email_signups ORDER BY name IS NULL, name ASC`).all();
  return json(results);
};

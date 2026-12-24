// POST /api/db/<table>: small, whitelisted query endpoint that replaces the direct Supabase table calls.
// The browser client in src/lib/db.ts builds the request with the same chain the pages used before
// (select/eq/neq/is/order/limit, insert, update, delete). Every table, column and operation is checked
// against TABLES below; nothing outside it reaches SQL.
//
// Body: { action: 'select'|'insert'|'update'|'delete', columns?, filters?: [col, 'eq'|'neq'|'is', value][],
//         order?: [col, ascending][], limit?, count?: 'exact', head?: boolean, values?, returning?: boolean }
// Answer: 200 { data, count? } | 4xx { error: { message } }
import { EMAIL_RE, isAdmin, json, nowIso, pruneRateLimits, rateLimited, type Env } from '../../../server/lib';
import { sendNewSignupNotification } from '../../../server/email';

type ColType = 'text' | 'int' | 'bool' | 'real' | 'uuid' | 'ts';
interface Col {
  type: ColType;
  min?: number; // number bound, or min length for text
  max?: number; // number bound, or max length for text
  nullable?: boolean;
  oneOf?: string[];
  pattern?: RegExp;
}
type Access = 'public' | 'admin' | 'none';
interface TableSpec {
  cols: Record<string, Col>;
  read: Access;
  insert: Access;
  update: Access | 'owner';
  del: Access;
  publicInsertCols?: string[]; // columns a public insert may set
  required?: string[]; // must be present on insert
  clientId?: boolean; // public insert may choose its own uuid id
  ownerUpdateCols?: string[]; // 'owner' update: columns, needs eq filters on id and device_id
  // Public (non-admin) write limits. Admin writes are not limited.
  limit?: { bucket: string; max: number }; // rows written per client IP per WRITE_WINDOW_SEC (insert + update)
  maxRows?: number; // table size cap for public inserts: 503 once reached
}

// Per-IP limits are sized from the real peaks in the Lovable data (busiest 10 minutes: 22 signups,
// 24 votes, 7 singles matches, 3 projects), times 3 or more, because a whole venue often shares one
// Wi-Fi IP. Buckets are per table, so a vote rush does not block score entry.
const WRITE_WINDOW_SEC = 600;
const MAX_BODY_BYTES = 64 * 1024;
const MAX_PUBLIC_ROWS_PER_INSERT = 5;

const NAME: Col = { type: 'text', min: 1, max: 60 };
const SETS: Col = { type: 'int', min: 0, max: 99 };

const TABLES: Record<string, TableSpec> = {
  pingpong_matches: {
    cols: {
      id: { type: 'uuid' },
      player1_name: NAME,
      player2_name: NAME,
      player1_sets: SETS,
      player2_sets: SETS,
      accepted: { type: 'bool' },
      created_at: { type: 'ts' },
      is_test: { type: 'bool' },
      game_type: { type: 'text', min: 1, max: 30, pattern: /^[a-z0-9_-]+$/ },
    },
    read: 'public',
    insert: 'public',
    update: 'admin',
    del: 'admin',
    publicInsertCols: ['player1_name', 'player2_name', 'player1_sets', 'player2_sets', 'accepted', 'is_test', 'game_type'],
    required: ['player1_name', 'player2_name'],
    limit: { bucket: 'match', max: 60 },
    maxRows: 20000,
  },
  pingpong_doubles_matches: {
    cols: {
      id: { type: 'uuid' },
      team1_player1: NAME,
      team1_player2: NAME,
      team2_player1: NAME,
      team2_player2: NAME,
      team1_sets: SETS,
      team2_sets: SETS,
      is_test: { type: 'bool' },
      accepted: { type: 'bool' },
      created_at: { type: 'ts' },
    },
    read: 'public',
    insert: 'public',
    update: 'admin',
    del: 'admin',
    publicInsertCols: ['team1_player1', 'team1_player2', 'team2_player1', 'team2_player2', 'team1_sets', 'team2_sets', 'is_test', 'accepted'],
    required: ['team1_player1', 'team1_player2', 'team2_player1', 'team2_player2'],
    limit: { bucket: 'match', max: 60 },
    maxRows: 5000,
  },
  pingpong_finals: {
    cols: {
      id: { type: 'uuid' },
      round: { type: 'text', oneOf: ['QF', 'SF', 'F', '3RD', '5SF', '5TH', '7TH'] },
      match_number: { type: 'int', min: 1, max: 16 },
      seed1: { type: 'int', min: 1, max: 64, nullable: true },
      seed2: { type: 'int', min: 1, max: 64, nullable: true },
      player1_name: { ...NAME, nullable: true },
      player2_name: { ...NAME, nullable: true },
      player1_sets: SETS,
      player2_sets: SETS,
      winner_name: { ...NAME, nullable: true },
      created_at: { type: 'ts' },
    },
    read: 'public',
    insert: 'admin',
    update: 'admin',
    del: 'admin',
    required: ['round', 'match_number'],
  },
  hackathon_projects: {
    cols: {
      id: { type: 'uuid' },
      name: { type: 'text', min: 1, max: 100 },
      team_name: { type: 'text', min: 1, max: 100 },
      description: { type: 'text', min: 0, max: 2000 },
      track: { type: 'text', oneOf: ['bitcoin', 'prospera', 'demo'] },
      voting_locked: { type: 'bool' },
      created_at: { type: 'ts' },
    },
    read: 'public',
    insert: 'public',
    update: 'admin',
    del: 'admin',
    publicInsertCols: ['name', 'team_name', 'description', 'track', 'voting_locked'],
    required: ['name', 'team_name', 'track'],
    limit: { bucket: 'project', max: 20 },
    maxRows: 500,
  },
  hackathon_votes: {
    cols: {
      id: { type: 'uuid' },
      project_id: { type: 'uuid' },
      score: { type: 'int', min: 0, max: 10 },
      device_id: { type: 'text', min: 8, max: 64, pattern: /^[A-Za-z0-9-]+$/ },
      created_at: { type: 'ts' },
      creativity_score: { type: 'real', min: 0, max: 10 },
      utility_score: { type: 'real', min: 0, max: 10 },
    },
    read: 'public',
    insert: 'public',
    update: 'owner',
    del: 'admin',
    publicInsertCols: ['project_id', 'score', 'device_id', 'creativity_score', 'utility_score'],
    required: ['project_id', 'score', 'device_id'],
    ownerUpdateCols: ['score', 'creativity_score', 'utility_score'],
    limit: { bucket: 'vote', max: 300 },
    maxRows: 20000,
  },
  email_signups: {
    cols: {
      id: { type: 'uuid' },
      email: { type: 'text', min: 3, max: 255, pattern: EMAIL_RE },
      source: { type: 'text', min: 1, max: 64, pattern: /^[A-Za-z0-9 _.-]+$/ },
      created_at: { type: 'ts' },
    },
    read: 'none', // reads go through /api/leaderboard (masked) and /api/leaderboard-admin (admin)
    insert: 'public',
    update: 'none',
    del: 'none',
    publicInsertCols: ['id', 'email', 'source'],
    required: ['email'],
    clientId: true,
    limit: { bucket: 'signup', max: 60 },
    maxRows: 20000,
  },
};

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TS_RE = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:?\d{2})?$/;

class Bad extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

function checkValue(table: string, name: string, col: Col, v: unknown): unknown {
  const where = `${table}.${name}`;
  if (v === null || v === undefined) {
    if (col.nullable) return null;
    throw new Bad(422, `${where} is required`);
  }
  switch (col.type) {
    case 'bool':
      if (typeof v !== 'boolean') throw new Bad(422, `${where} must be a boolean`);
      return v ? 1 : 0;
    case 'int':
    case 'real': {
      const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
      if (typeof n !== 'number' || !Number.isFinite(n)) throw new Bad(422, `${where} must be a number`);
      if (col.type === 'int' && !Number.isInteger(n)) throw new Bad(422, `${where} must be an integer`);
      if ((col.min !== undefined && n < col.min) || (col.max !== undefined && n > col.max))
        throw new Bad(422, `${where} out of range`);
      return n;
    }
    case 'uuid':
      if (typeof v !== 'string' || !UUID_RE.test(v)) throw new Bad(422, `${where} must be a uuid`);
      return v.toLowerCase();
    case 'ts':
      if (typeof v !== 'string' || !TS_RE.test(v)) throw new Bad(422, `${where} must be an ISO timestamp`);
      return v;
    case 'text': {
      if (typeof v !== 'string') throw new Bad(422, `${where} must be text`);
      const s = v.trim();
      if (col.oneOf && !col.oneOf.includes(s)) throw new Bad(422, `${where} has an invalid value`);
      if (col.min !== undefined && s.length < col.min) throw new Bad(422, `${where} is too short`);
      if (col.max !== undefined && s.length > col.max) throw new Bad(422, `${where} is too long`);
      if (col.pattern && !col.pattern.test(s)) throw new Bad(422, `${where} has an invalid format`);
      if (/[<>]/.test(s)) throw new Bad(422, `${where} contains markup`);
      return s;
    }
  }
}

function boolsOut(spec: TableSpec, rows: Record<string, unknown>[]) {
  const bools = Object.entries(spec.cols).filter(([, c]) => c.type === 'bool').map(([k]) => k);
  for (const r of rows) for (const b of bools) if (b in r && r[b] !== null) r[b] = r[b] === 1 || r[b] === true;
  return rows;
}

type Filter = [string, 'eq' | 'neq' | 'is', unknown];

function whereSql(table: string, spec: TableSpec, filters: unknown): { sql: string; args: unknown[]; list: Filter[] } {
  if (filters === undefined || filters === null) return { sql: '', args: [], list: [] };
  if (!Array.isArray(filters) || filters.length > 10) throw new Bad(400, 'filters must be an array');
  const parts: string[] = [];
  const args: unknown[] = [];
  for (const f of filters as unknown[]) {
    if (!Array.isArray(f) || f.length !== 3) throw new Bad(400, 'bad filter');
    const [col, op, val] = f as Filter;
    const c = spec.cols[col];
    if (!c) throw new Bad(400, `unknown column ${col}`);
    if (op === 'is') {
      if (val !== null) throw new Bad(400, 'only is(null) is supported');
      parts.push(`"${col}" IS NULL`);
    } else if (op === 'eq' || op === 'neq') {
      let v: unknown = val;
      if (c.type === 'bool') {
        if (typeof val !== 'boolean') throw new Bad(400, `${col} filter must be a boolean`);
        v = val ? 1 : 0;
      } else if (typeof val !== 'string' && typeof val !== 'number') throw new Bad(400, `${col} filter must be a value`);
      parts.push(`"${col}" ${op === 'eq' ? '=' : '!='} ?`);
      args.push(v);
    } else throw new Bad(400, `unsupported filter ${String(op)}`);
  }
  return { sql: parts.length ? ' WHERE ' + parts.join(' AND ') : '', args, list: filters as Filter[] };
}

function columnsSql(spec: TableSpec, columns: unknown): string {
  if (columns === undefined || columns === '*' || columns === '') return '*';
  if (typeof columns !== 'string') throw new Bad(400, 'columns must be a string');
  const list = columns.split(',').map((s) => s.trim()).filter(Boolean);
  for (const c of list) if (!spec.cols[c]) throw new Bad(400, `unknown column ${c}`);
  return list.map((c) => `"${c}"`).join(', ');
}

async function publicWriteGuard(request: Request, env: Env, spec: TableSpec, rows: number, waitUntil: (p: Promise<unknown>) => void) {
  if (!spec.limit) throw new Bad(403, 'not allowed');
  if (await rateLimited(request, env, spec.limit.bucket, spec.limit.max, WRITE_WINDOW_SEC, rows))
    throw new Bad(429, 'too many writes, try again later');
  if (Math.random() < 0.02) waitUntil(pruneRateLimits(env));
}

async function handle(table: string, body: Record<string, unknown>, request: Request, env: Env, waitUntil: (p: Promise<unknown>) => void) {
  const spec = TABLES[table];
  if (!spec) throw new Bad(404, 'unknown table');
  const action = body.action;
  const admin = await isAdmin(request, env);
  const need = (access: Access | 'owner') => {
    if (access === 'none') throw new Bad(403, 'not allowed');
    if (access === 'admin' && !admin) throw new Bad(401, 'admin login required');
  };

  if (action === 'select') {
    need(spec.read);
    const cols = columnsSql(spec, body.columns);
    const w = whereSql(table, spec, body.filters);
    let order = '';
    if (body.order !== undefined && body.order !== null) {
      if (!Array.isArray(body.order) || body.order.length > 5) throw new Bad(400, 'bad order');
      const parts = (body.order as unknown[]).map((o) => {
        if (!Array.isArray(o) || !spec.cols[o[0]]) throw new Bad(400, 'bad order column');
        return `"${o[0]}" ${o[1] === false ? 'DESC' : 'ASC'}`;
      });
      if (parts.length) order = ' ORDER BY ' + parts.join(', ');
    }
    let limit = ' LIMIT 5000';
    if (body.limit !== undefined && body.limit !== null) {
      const n = Number(body.limit);
      if (!Number.isInteger(n) || n < 0 || n > 5000) throw new Bad(400, 'bad limit');
      limit = ` LIMIT ${n}`;
    }
    let count: number | undefined;
    if (body.count === 'exact') {
      const r = await env.DB.prepare(`SELECT COUNT(*) AS n FROM "${table}"${w.sql}`).bind(...w.args).first<{ n: number }>();
      count = r?.n ?? 0;
    }
    if (body.head) return json({ data: null, count });
    const { results } = await env.DB.prepare(`SELECT ${cols} FROM "${table}"${w.sql}${order}${limit}`).bind(...w.args).all();
    const rows = boolsOut(spec, results as Record<string, unknown>[]);
    // Vote device ids are only returned to a caller that already knows its own device id.
    if (table === 'hackathon_votes' && !w.list.some(([c, op]) => c === 'device_id' && op === 'eq')) {
      for (const r of rows) delete r.device_id;
    }
    return json({ data: rows, count });
  }

  if (action === 'insert') {
    need(spec.insert);
    const values = body.values;
    const list = (Array.isArray(values) ? values : [values]) as unknown[];
    if (!list.length || list.length > 50) throw new Bad(422, 'insert 1 to 50 rows');
    if (!admin && list.length > MAX_PUBLIC_ROWS_PER_INSERT) throw new Bad(422, `insert 1 to ${MAX_PUBLIC_ROWS_PER_INSERT} rows`);
    const allowed = admin ? Object.keys(spec.cols).filter((c) => c !== 'id' && c !== 'created_at') : spec.publicInsertCols ?? [];
    const rows: Record<string, unknown>[] = [];
    for (const v of list) {
      if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Bad(422, 'row must be an object');
      const row: Record<string, unknown> = {};
      for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
        if (!spec.cols[k]) throw new Bad(422, `unknown column ${k}`);
        if (!allowed.includes(k)) throw new Bad(422, `column ${k} cannot be set`);
        row[k] = checkValue(table, k, spec.cols[k], val);
      }
      for (const r of spec.required ?? []) if (row[r] === undefined || row[r] === null) throw new Bad(422, `${table}.${r} is required`);
      if (!(spec.clientId && typeof row.id === 'string')) row.id = crypto.randomUUID();
      row.created_at = nowIso();
      rows.push(row);
    }
    if (!admin) {
      await publicWriteGuard(request, env, spec, rows.length, waitUntil);
      if (spec.maxRows) {
        const n = await env.DB.prepare(`SELECT COUNT(*) AS n FROM "${table}"`).first<{ n: number }>();
        if ((n?.n ?? 0) + rows.length > spec.maxRows) throw new Bad(503, 'table is full, contact the organisers');
      }
    }
    if (table === 'hackathon_votes') {
      for (const r of rows) {
        const p = await env.DB.prepare('SELECT id FROM hackathon_projects WHERE id = ?').bind(r.project_id).first();
        if (!p) throw new Bad(422, 'unknown project');
      }
    }
    const stmts = rows.map((r) => {
      const keys = Object.keys(r);
      return env.DB.prepare(
        `INSERT INTO "${table}" (${keys.map((k) => `"${k}"`).join(', ')}) VALUES (${keys.map(() => '?').join(', ')}) RETURNING *`,
      ).bind(...keys.map((k) => r[k]));
    });
    let res: D1Result[];
    try {
      res = await env.DB.batch(stmts);
    } catch (e) {
      throw new Bad(409, String((e as Error).message || e).includes('UNIQUE') ? 'duplicate' : 'insert failed');
    }
    if (table === 'email_signups') {
      for (const r of rows)
        waitUntil(sendNewSignupNotification(env, { email: String(r.email), source: String(r.source ?? 'bitcoin-games-roatan'), timestamp: String(r.created_at) }));
      return json({ data: null }, 201);
    }
    const out = boolsOut(spec, res.flatMap((x) => (x.results ?? []) as Record<string, unknown>[]));
    return json({ data: body.returning ? out : null }, 201);
  }

  if (action === 'update') {
    const w = whereSql(table, spec, body.filters);
    if (!w.list.length) throw new Bad(400, 'update needs a filter');
    let allowed: string[];
    if (admin) {
      if (spec.update === 'none') throw new Bad(403, 'not allowed');
      allowed = Object.keys(spec.cols).filter((c) => c !== 'id');
    } else if (spec.update === 'owner') {
      const hasId = w.list.some(([c, op]) => c === 'id' && op === 'eq');
      const hasDev = w.list.some(([c, op]) => c === 'device_id' && op === 'eq');
      if (!hasId || !hasDev) throw new Bad(403, 'update needs id and device_id');
      allowed = spec.ownerUpdateCols ?? [];
    } else {
      need(spec.update);
      allowed = [];
    }
    const v = body.values;
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Bad(422, 'values must be an object');
    const sets: string[] = [];
    const args: unknown[] = [];
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (!spec.cols[k]) throw new Bad(422, `unknown column ${k}`);
      if (!allowed.includes(k)) throw new Bad(422, `column ${k} cannot be changed`);
      sets.push(`"${k}" = ?`);
      args.push(checkValue(table, k, spec.cols[k], val));
    }
    if (!sets.length) throw new Bad(422, 'nothing to update');
    if (!admin) await publicWriteGuard(request, env, spec, 1, waitUntil);
    const { results } = await env.DB.prepare(`UPDATE "${table}" SET ${sets.join(', ')}${w.sql} RETURNING *`).bind(...args, ...w.args).all();
    const out = boolsOut(spec, results as Record<string, unknown>[]);
    return json({ data: body.returning ? out : null, count: out.length });
  }

  if (action === 'delete') {
    need(spec.del);
    const w = whereSql(table, spec, body.filters);
    if (!w.list.length) throw new Bad(400, 'delete needs a filter');
    const r = await env.DB.prepare(`DELETE FROM "${table}"${w.sql}`).bind(...w.args).run();
    return json({ data: null, count: r.meta.changes ?? 0 });
  }

  throw new Bad(400, 'unknown action');
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env, params, waitUntil }) => {
  const table = String(params.table || '');
  const declared = Number(request.headers.get('content-length') || 0);
  if (declared > MAX_BODY_BYTES) return json({ error: { message: 'request too large' } }, 413);
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return json({ error: { message: 'request too large' } }, 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return json({ error: { message: 'invalid JSON' } }, 400);
  }
  if (!body || typeof body !== 'object') return json({ error: { message: 'invalid body' } }, 400);
  try {
    return await handle(table, body, request, env, waitUntil);
  } catch (e) {
    if (e instanceof Bad) return json({ error: { message: e.message } }, e.status);
    console.error('db error', String(e));
    return json({ error: { message: 'server error' } }, 500);
  }
};

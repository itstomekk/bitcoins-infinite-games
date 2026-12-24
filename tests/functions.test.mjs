// Unit tests for the Pages Functions, run with `npm test` (node:test, no wrangler needed).
// Each function file is bundled with esbuild, and env.DB is a small D1 stand-in on node:sqlite
// loaded with db/schema.sql. One wrangler or pages.dev run is still needed for the real binding.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { build } from 'esbuild';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'big-fn-test-'));
process.on('exit', () => rmSync(outDir, { recursive: true, force: true }));

async function load(rel) {
  const outfile = join(outDir, rel.replace(/[\\/[\]]/g, '_') + '.mjs');
  await build({ entryPoints: [join(root, rel)], bundle: true, format: 'esm', platform: 'neutral', outfile, logLevel: 'silent' });
  return import(pathToFileURL(outfile).href);
}

// Minimal D1 stand-in: prepare/bind/first/all/run and batch inside one transaction.
function makeDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(readFileSync(join(root, 'db', 'schema.sql'), 'utf8'));
  const norm = (a) => a.map((v) => (typeof v === 'boolean' ? (v ? 1 : 0) : v === undefined ? null : v));
  class Stmt {
    constructor(sql, args = []) { this.sql = sql; this.args = args; }
    bind(...a) { return new Stmt(this.sql, a); }
    exec() {
      const st = db.prepare(this.sql);
      if (/^\s*(SELECT|WITH)|RETURNING/i.test(this.sql)) {
        const rows = st.all(...norm(this.args)).map((r) => ({ ...r }));
        return { results: rows, meta: { changes: /^\s*SELECT/i.test(this.sql) ? 0 : rows.length } };
      }
      const r = st.run(...norm(this.args));
      return { results: [], meta: { changes: Number(r.changes) } };
    }
    async first() { return this.exec().results[0] ?? null; }
    async all() { return this.exec(); }
    async run() { return this.exec(); }
  }
  return {
    raw: db,
    prepare: (sql) => new Stmt(sql),
    async batch(stmts) {
      db.exec('BEGIN');
      try {
        const out = stmts.map((s) => s.exec());
        db.exec('COMMIT');
        return out;
      } catch (e) {
        db.exec('ROLLBACK');
        throw e;
      }
    },
  };
}

const PASSWORD = 'test-password-0123456789';
const makeEnv = () => ({ DB: makeDb(), ADMIN_PASSWORD: PASSWORD, RATE_LIMIT_SALT: 'test-salt' });
const waitUntil = () => {};
function req(path, { method = 'POST', body, ip = '203.0.113.7', headers = {} } = {}) {
  return new Request('https://example.test' + path, {
    method,
    headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...headers },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  });
}

const admin = await load('functions/api/admin.ts');
const dbFn = await load('functions/api/db/[table].ts');
const unsub = await load('functions/api/email-unsubscribe.ts');

const login = (env, password, ip) => admin.onRequestPost({ request: req('/api/admin', { body: { action: 'verify', password }, ip }), env, waitUntil });

test('admin login: 5 wrong passwords per IP, then 429 even for the right one; other IPs unaffected', async () => {
  const env = makeEnv();
  for (let i = 0; i < 5; i++) assert.equal((await login(env, 'wrong', '198.51.100.1')).status, 401);
  const locked = await login(env, 'wrong', '198.51.100.1');
  assert.equal(locked.status, 429);
  assert.ok(Number(locked.headers.get('retry-after')) > 0);
  assert.equal((await login(env, PASSWORD, '198.51.100.1')).status, 429, 'right password is not checked while locked');
  const other = await login(env, PASSWORD, '198.51.100.2');
  assert.equal(other.status, 200);
  assert.ok((await other.json()).token);
  // Only a salted hash of the IP is stored.
  const keys = env.DB.raw.prepare('SELECT key, count FROM rate_limits').all();
  assert.equal(keys.length, 1);
  assert.ok(!keys[0].key.includes('198.51.100'));
  assert.match(keys[0].key, /^[0-9a-f]{32}:admin-login$/);
  assert.equal(keys[0].count, 5);
});

test('admin login: lock ends when the 15 minute window ends', async () => {
  const env = makeEnv();
  const realNow = Date.now;
  try {
    for (let i = 0; i < 5; i++) await login(env, 'wrong', '198.51.100.3');
    assert.equal((await login(env, PASSWORD, '198.51.100.3')).status, 429);
    const t = realNow();
    Date.now = () => t + 15 * 60 * 1000;
    assert.equal((await login(env, PASSWORD, '198.51.100.3')).status, 200);
  } finally {
    Date.now = realNow;
  }
});

const dbCall = (env, table, body, ip, headers) => dbFn.onRequestPost({ request: req('/api/db/' + table, { body, ip, headers }), env, params: { table }, waitUntil });
const signup = (env, email, ip) => dbCall(env, 'email_signups', { action: 'insert', values: { id: crypto.randomUUID(), email, source: 'hero-form' } }, ip);

test('signup: valid insert 201, invalid 422, 60 per IP per 10 min then 429, other IP still works', async () => {
  const env = makeEnv();
  assert.equal((await signup(env, 'a@example.com', '192.0.2.1')).status, 201);
  assert.equal((await signup(env, 'not-an-email', '192.0.2.1')).status, 422);
  for (let i = 1; i < 60; i++) assert.equal((await signup(env, `u${i}@example.com`, '192.0.2.1')).status, 201);
  assert.equal((await signup(env, 'over@example.com', '192.0.2.1')).status, 429);
  assert.equal((await signup(env, 'b@example.com', '192.0.2.2')).status, 201);
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) n FROM email_signups').get().n, 61);
});

test('public writes: size caps and row caps', async () => {
  const env = makeEnv();
  const six = Array.from({ length: 6 }, (_, i) => ({ player1_name: 'A' + i, player2_name: 'B' + i }));
  assert.equal((await dbCall(env, 'pingpong_matches', { action: 'insert', values: six })).status, 422);
  const big = JSON.stringify({ action: 'insert', values: { player1_name: 'A', player2_name: 'B' }, pad: 'x'.repeat(70000) });
  assert.equal((await dbCall(env, 'pingpong_matches', big)).status, 413);
  assert.equal((await dbCall(env, 'pingpong_matches', { action: 'insert', values: { player1_name: 'x'.repeat(61), player2_name: 'B' } })).status, 422);
  // Table cap: hackathon_projects allows 500 rows.
  const ins = env.DB.raw.prepare("INSERT INTO hackathon_projects (id, name, team_name, track, created_at) VALUES (?, 'p', 't', 'demo', '2026-01-01T00:00:00Z')");
  for (let i = 0; i < 500; i++) ins.run(crypto.randomUUID());
  const full = await dbCall(env, 'hackathon_projects', { action: 'insert', values: { name: 'n', team_name: 't', track: 'demo' } });
  assert.equal(full.status, 503);
});

test('votes: buckets are per table; a vote rush does not block match entry; admin is not limited', async () => {
  const env = makeEnv();
  env.DB.raw.prepare("INSERT INTO hackathon_projects (id, name, team_name, track, created_at) VALUES ('11111111-1111-4111-8111-111111111111', 'p', 't', 'demo', '2026-01-01T00:00:00Z')").run();
  let last;
  for (let i = 0; i < 301; i++)
    last = await dbCall(env, 'hackathon_votes', { action: 'insert', values: { project_id: '11111111-1111-4111-8111-111111111111', score: 5, device_id: 'device-' + String(i).padStart(4, '0') } }, '192.0.2.9');
  assert.equal(last.status, 429);
  assert.equal((await dbCall(env, 'pingpong_matches', { action: 'insert', values: { player1_name: 'A', player2_name: 'B' } }, '192.0.2.9')).status, 201);
  const tok = await (await login(env, PASSWORD, '192.0.2.10')).json();
  for (let i = 0; i < 3; i++)
    assert.equal((await dbCall(env, 'hackathon_votes', { action: 'insert', values: { project_id: '11111111-1111-4111-8111-111111111111', score: 5, device_id: 'admin-dev-' + i } }, '192.0.2.9', { 'x-admin-token': tok.token })).status, 201);
});

async function unsubCall(env, method, token) {
  const r = method === 'GET' ? req('/api/email-unsubscribe?token=' + token, { method: 'GET' }) : req('/api/email-unsubscribe', { body: { token } });
  return unsub.onRequest({ request: r, env, waitUntil });
}

test('unsubscribe: GET valid, POST uses token and suppresses in one step, second POST is a no-op', async () => {
  const env = makeEnv();
  const token = 'tok_' + 'a'.repeat(40);
  env.DB.raw.prepare("INSERT INTO email_unsubscribe_tokens (id, token, email, created_at) VALUES ('t1', ?, 'Person@Example.com', '2026-01-01T00:00:00Z')").run(token);
  assert.deepEqual(await (await unsubCall(env, 'GET', token)).json(), { valid: true });
  assert.deepEqual(await (await unsubCall(env, 'POST', token)).json(), { success: true });
  const t = env.DB.raw.prepare('SELECT used_at FROM email_unsubscribe_tokens WHERE id = ?').get('t1');
  const s = env.DB.raw.prepare('SELECT email, reason, created_at FROM suppressed_emails').all();
  assert.ok(t.used_at);
  assert.equal(s.length, 1);
  assert.equal(s[0].email, 'person@example.com');
  assert.equal(s[0].created_at, t.used_at);
  assert.deepEqual(await (await unsubCall(env, 'POST', token)).json(), { valid: false, reason: 'already_unsubscribed' });
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) n FROM suppressed_emails').get().n, 1);
  assert.equal((await unsubCall(env, 'POST', 'nope_' + 'b'.repeat(30))).status, 404);
});

test('unsubscribe: if the suppression insert fails, the token stays unused (atomic)', async () => {
  const env = makeEnv();
  const token = 'tok_' + 'c'.repeat(40);
  env.DB.raw.prepare("INSERT INTO email_unsubscribe_tokens (id, token, email, created_at) VALUES ('t2', ?, 'x@example.com', '2026-01-01T00:00:00Z')").run(token);
  env.DB.raw.exec("CREATE TRIGGER fail_suppress BEFORE INSERT ON suppressed_emails BEGIN SELECT RAISE(ABORT, 'forced failure'); END;");
  await assert.rejects(unsubCall(env, 'POST', token));
  assert.equal(env.DB.raw.prepare('SELECT used_at FROM email_unsubscribe_tokens WHERE id = ?').get('t2').used_at, null);
  env.DB.raw.exec('DROP TRIGGER fail_suppress');
  assert.deepEqual(await (await unsubCall(env, 'POST', token)).json(), { success: true });
});

// GET /api/leaderboard: overall championslist, ported from the Lovable `get-leaderboard` edge function.
// Same response shape: [{ rank, player, email, prize, scores: { signup, <game>... }, total }].
// Change from Lovable: `player` falls back to a short masked handle (first 2 letters) instead of the full
// local part of the address, and `email` is an opaque row key, so no address part is published.
import { EMAIL_RE, GAME_KEYS, json, type Env } from '../../server/lib';

const PRIZES = [
  5000000, 3295000, 2621000, 2083000, 1657000, 1317000, 1046000, 830000, 658000, 520000, 410000, 322000, 252000, 197000,
  153000, 118000, 95000, 77000, 63000, 61000, 50000,
];

function maskEmail(email: string): string {
  const [local, domain] = email.split('@');
  if (!domain) return '*****';
  const parts = domain.split('.');
  const tld = parts.length > 1 ? parts[parts.length - 1] : '';
  return `${local.slice(0, 2)}***@*****.${tld}`;
}

type Row = Record<string, unknown> & { email: string; name: string | null; source: string | null };

export const onRequestGet: PagesFunction<Env> = async ({ env }) => {
  const cols = ['id', 'email', 'name', 'source', 'created_at', ...GAME_KEYS.map((k) => `points_${k}`)].join(', ');
  const { results } = await env.DB.prepare(`SELECT ${cols} FROM email_signups ORDER BY created_at ASC`).all<Row>();
  const valid = results.filter((r) => EMAIL_RE.test(r.email));

  const withScores = valid.map((row) => {
    const scores: Record<string, number> = {};
    let gameTotal = 0;
    for (const key of GAME_KEYS) {
      const pts = Number(row[`points_${key}`]) || 0;
      scores[key] = pts;
      gameTotal += pts;
    }
    // Players added only for game tracking (source='system') get 0 signup points
    const signup = row.source === 'system' ? 0 : 5;
    return { row, scores, signup, total: signup + gameTotal };
  });

  const sorted = [...withScores].sort((a, b) => {
    if (b.total !== a.total) return b.total - a.total;
    const nameA = (a.row.name || a.row.email).toLowerCase();
    const nameB = (b.row.name || b.row.email).toLowerCase();
    return nameA.localeCompare(nameB);
  });

  const leaderboard = sorted.map((r, index) => {
    let rank = index + 1;
    for (let i = 0; i < index; i++) {
      if (sorted[i].total === r.total) {
        rank = i + 1;
        break;
      }
    }
    return {
      rank,
      player: r.row.name || maskEmail(r.row.email),
      email: `#${index + 1}`,
      prize: index < PRIZES.length ? PRIZES[index] : 0,
      scores: { signup: r.signup, ...r.scores },
      total: r.total,
    };
  });

  return json(leaderboard, 200, { 'cache-control': 'public, max-age=15' });
};

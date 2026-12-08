/**
 * Ping Pong Ranking System
 * 
 * Calculates three ranking metrics from a match results matrix:
 * 1. Batched Elo - Order-independent logistic paired-comparison ratings (centered ~1000)
 * 2. Bradley-Terry - Latent strength model from series outcomes (centered ~1000)
 * 3. Final Score = 100 * (WinRate + 0.25 * OpponentAvgWinRate + 0.5 * BeatenOpponentAvgWinRate)
 * 
 * All calculations use series-level outcomes (who won more sets in a pairing).
 * Recalculated from scratch on every submission.
 * 
 * Assumptions:
 * - Each pair of players has at most one series (aggregated sets)
 * - A pairing is "played" if total sets > 0
 * - Ties (equal sets) are ignored for win/loss but counted as played
 * 
 * Tuning parameters:
 * - ELO_K: learning rate for batched Elo iterations (default 32)
 * - ELO_ITERATIONS: convergence iterations (default 50)
 * - BT_ITERATIONS: Bradley-Terry EM iterations (default 100)
 * - BT_EPSILON: small value for numerical stability
 */

// Name aliases: merge alternate names into canonical names
const NAME_ALIASES: Record<string, string> = {
  "Manuel A": "Manu",
};

export function normalizeName(name: string): string {
  return NAME_ALIASES[name] || name;
}

export type Match = {
  id: string;
  player1_name: string;
  player2_name: string;
  player1_sets: number;
  player2_sets: number;
  created_at: string;
};

export type PlayerRanking = {
  name: string;
  matchesPlayed: number;
  opponentsFaced: number;
  wins: number;
  losses: number;
  setsWon: number;
  setsLost: number;
  winRate: number;
  opponentAvgWinRate: number;
  beatenOpponentAvgWinRate: number;
  finalScore: number;
  rScore: number;
  gScore: number;
  batchedElo: number;
  bradleyTerryScore: number;
  provisional: boolean;
};

// --- Matrix building ---

type Matrix = Record<string, Record<string, number>>;

/**
 * Build a sets-won matrix from matches.
 * matrix[A][B] = total sets A won against B (aggregated across all matches).
 */
function buildMatrix(matches: Match[]): { matrix: Matrix; players: string[] } {
  const matrix: Matrix = {};
  const playerSet = new Set<string>();

  for (const m of matches) {
    const p1 = normalizeName(m.player1_name);
    const p2 = normalizeName(m.player2_name);
    playerSet.add(p1);
    playerSet.add(p2);

    if (!matrix[p1]) matrix[p1] = {};
    if (!matrix[p2]) matrix[p2] = {};
    matrix[p1][p2] = (matrix[p1][p2] || 0) + m.player1_sets;
    matrix[p2][p1] = (matrix[p2][p1] || 0) + m.player2_sets;
  }

  return { matrix, players: Array.from(playerSet).sort() };
}

// --- Derived values ---

type DerivedStats = {
  matchesPlayed: number;
  wins: number;
  losses: number;
  setsWon: number;
  setsLost: number;
  winRate: number;
  opponents: string[];
  beaten: string[];
};

/**
 * Compute derived stats from individual matches (not aggregated matrix).
 * Each match row counts as one game played.
 * The player with more sets in that match gets a win.
 */
function computeDerived(matches: Match[], players: string[]): Record<string, DerivedStats> {
  const stats: Record<string, DerivedStats> = {};

  for (const p of players) {
    stats[p] = {
      matchesPlayed: 0, wins: 0, losses: 0,
      setsWon: 0, setsLost: 0, winRate: 0,
      opponents: [], beaten: [],
    };
  }

  // Track sets won per opponent pair: setsAgainst[player][opponent] = sets won by player vs opponent
  const setsAgainst: Record<string, Record<string, number>> = {};
  for (const p of players) setsAgainst[p] = {};

  for (const m of matches) {
    const p1 = m.player1_name;
    const p2 = m.player2_name;

    // Count each match as a game played for both
    if (stats[p1]) {
      stats[p1].matchesPlayed++;
      stats[p1].setsWon += m.player1_sets;
      stats[p1].setsLost += m.player2_sets;
    }
    if (stats[p2]) {
      stats[p2].matchesPlayed++;
      stats[p2].setsWon += m.player2_sets;
      stats[p2].setsLost += m.player1_sets;
    }

    // Track opponents (unique)
    if (stats[p1] && !stats[p1].opponents.includes(p2)) stats[p1].opponents.push(p2);
    if (stats[p2] && !stats[p2].opponents.includes(p1)) stats[p2].opponents.push(p1);

    // Determine winner (game-level, for wins/losses count)
    if (m.player1_sets > m.player2_sets) {
      if (stats[p1]) stats[p1].wins++;
      if (stats[p2]) stats[p2].losses++;
    } else if (m.player2_sets > m.player1_sets) {
      if (stats[p2]) stats[p2].wins++;
      if (stats[p1]) stats[p1].losses++;
    }

    // Accumulate sets per opponent pair
    if (setsAgainst[p1]) setsAgainst[p1][p2] = (setsAgainst[p1][p2] || 0) + m.player1_sets;
    if (setsAgainst[p2]) setsAgainst[p2][p1] = (setsAgainst[p2][p1] || 0) + m.player2_sets;
  }

  for (const p of players) {
    const s = stats[p];
    const totalSets = s.setsWon + s.setsLost;
    s.winRate = totalSets > 0 ? s.setsWon / totalSets : 0;
    // "Beaten" = opponents against whom you won more total sets than you lost
    s.beaten = s.opponents.filter(opp => {
      const won = setsAgainst[p]?.[opp] || 0;
      const lost = setsAgainst[opp]?.[p] || 0;
      return won > lost;
    });
  }

  return stats;
}

// --- Final Score ---

function computeFinalScores(stats: Record<string, DerivedStats>): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const [p, s] of Object.entries(stats)) {
    const oppAvgWR = s.opponents.length > 0
      ? s.opponents.reduce((sum, o) => sum + stats[o].winRate, 0) / s.opponents.length
      : 0;
    const beatenAvgWR = s.beaten.length > 0
      ? s.beaten.reduce((sum, o) => sum + stats[o].winRate, 0) / s.beaten.length
      : 0;
    scores[p] = 100 * (s.winRate + 0.25 * oppAvgWR + 0.5 * beatenAvgWR);
  }
  return scores;
}

function computeOpponentAvgWinRates(stats: Record<string, DerivedStats>): Record<string, { oppAvg: number; beatenAvg: number }> {
  const result: Record<string, { oppAvg: number; beatenAvg: number }> = {};
  for (const [p, s] of Object.entries(stats)) {
    result[p] = {
      oppAvg: s.opponents.length > 0
        ? s.opponents.reduce((sum, o) => sum + stats[o].winRate, 0) / s.opponents.length
        : 0,
      beatenAvg: s.beaten.length > 0
        ? s.beaten.reduce((sum, o) => sum + stats[o].winRate, 0) / s.beaten.length
        : 0,
    };
  }
  return result;
}

// --- Batched Elo ---
// Order-independent: iteratively adjusts ratings using all pairings until convergence.
// K = learning rate per iteration, decreasing for stability.

const ELO_ITERATIONS = 50;
const ELO_BASE_K = 32;

type SeriesResult = { winner: string; loser: string };

/**
 * Extract one SeriesResult per set won (not per series).
 * A match with p1_sets=2, p2_sets=1 produces 3 entries:
 *   2× {winner: p1, loser: p2} + 1× {winner: p2, loser: p1}
 */
function extractSeriesResults(matrix: Matrix, players: string[]): SeriesResult[] {
  const results: SeriesResult[] = [];
  const seen = new Set<string>();

  for (const a of players) {
    for (const b of players) {
      if (a === b) continue;
      const key = [a, b].sort().join('|');
      if (seen.has(key)) continue;
      seen.add(key);

      const sAB = matrix[a]?.[b] || 0;
      const sBA = matrix[b]?.[a] || 0;
      if (sAB + sBA === 0) continue;

      for (let i = 0; i < sAB; i++) results.push({ winner: a, loser: b });
      for (let i = 0; i < sBA; i++) results.push({ winner: b, loser: a });
    }
  }
  return results;
}

function computeBatchedElo(players: string[], series: SeriesResult[]): Record<string, number> {
  const ratings: Record<string, number> = {};
  for (const p of players) ratings[p] = 1000;

  if (series.length === 0) return ratings;

  for (let iter = 0; iter < ELO_ITERATIONS; iter++) {
    const k = ELO_BASE_K * (1 - iter / (ELO_ITERATIONS * 2)); // decay K
    const deltas: Record<string, number> = {};
    for (const p of players) deltas[p] = 0;

    for (const { winner, loser } of series) {
      const expected = 1 / (1 + Math.pow(10, (ratings[loser] - ratings[winner]) / 400));
      const update = k * (1 - expected);
      deltas[winner] += update;
      deltas[loser] -= update;
    }

    for (const p of players) {
      ratings[p] += deltas[p];
    }
  }

  // Re-center around 1000
  const avg = players.reduce((s, p) => s + ratings[p], 0) / players.length;
  for (const p of players) ratings[p] += 1000 - avg;

  return ratings;
}

// --- Bradley-Terry ---
// EM algorithm for maximum likelihood estimation of strength parameters.
// p(A beats B) = strength_A / (strength_A + strength_B)

const BT_ITERATIONS = 100;
const BT_EPSILON = 1e-6;

function computeBradleyTerry(players: string[], series: SeriesResult[]): Record<string, number> {
  const strengths: Record<string, number> = {};
  for (const p of players) strengths[p] = 1.0;

  if (series.length === 0) {
    // Return centered 1000 for all
    const result: Record<string, number> = {};
    for (const p of players) result[p] = 1000;
    return result;
  }

  // Build win counts and matchup counts
  const winsAgainst: Record<string, Record<string, number>> = {};
  const totalGames: Record<string, Record<string, number>> = {};

  for (const p of players) {
    winsAgainst[p] = {};
    totalGames[p] = {};
  }

  for (const { winner, loser } of series) {
    winsAgainst[winner][loser] = (winsAgainst[winner][loser] || 0) + 1;
    totalGames[winner][loser] = (totalGames[winner][loser] || 0) + 1;
    totalGames[loser][winner] = (totalGames[loser][winner] || 0) + 1;
  }

  // EM iterations
  for (let iter = 0; iter < BT_ITERATIONS; iter++) {
    const newStrengths: Record<string, number> = {};

    for (const i of players) {
      let numerator = 0;
      let denominator = 0;

      for (const j of players) {
        if (i === j) continue;
        const nij = totalGames[i]?.[j] || 0;
        if (nij === 0) continue;

        const wij = winsAgainst[i]?.[j] || 0;
        numerator += wij;
        denominator += nij / (strengths[i] + strengths[j]);
      }

      newStrengths[i] = denominator > BT_EPSILON ? numerator / denominator : BT_EPSILON;
    }

    // Normalize to prevent drift
    const sum = Object.values(newStrengths).reduce((a, b) => a + b, 0);
    const scale = players.length / sum;
    for (const p of players) {
      strengths[p] = newStrengths[p] * scale;
    }
  }

  // Convert to 1000-centered scale using log transform
  const logStrengths = players.map(p => Math.log(Math.max(strengths[p], BT_EPSILON)));
  const avgLog = logStrengths.reduce((a, b) => a + b, 0) / players.length;

  const result: Record<string, number> = {};
  for (const p of players) {
    // Scale: 400 * log10 ratio, centered at 1000 (similar to Elo scale)
    const logS = Math.log(Math.max(strengths[p], BT_EPSILON));
    result[p] = 1000 + (logS - avgLog) * 400 / Math.LN10;
  }

  return result;
}

// --- Main calculation ---

export function calculateRankings(matches: Match[], allPlayers?: string[]): PlayerRanking[] {
  const { matrix, players: matchPlayers } = buildMatrix(matches);

  // Merge in any extra players that haven't played yet
  const playerSet = new Set(matchPlayers);
  if (allPlayers) {
    for (const p of allPlayers) playerSet.add(p);
  }
  const players = Array.from(playerSet).sort();

  if (matches.length === 0) {
    // Return all players with zero stats
    return players.map(p => ({
      name: p,
      matchesPlayed: 0,
      opponentsFaced: 0,
      wins: 0,
      losses: 0,
      setsWon: 0,
      setsLost: 0,
      winRate: 0,
      opponentAvgWinRate: 0,
      beatenOpponentAvgWinRate: 0,
      finalScore: 0,
      rScore: 0,
      gScore: 0,
      batchedElo: 1000,
      bradleyTerryScore: 1000,
      provisional: true,
    }));
  }

  const derived = computeDerived(matches, players);
  const finalScores = computeFinalScores(derived);
  const avgWinRates = computeOpponentAvgWinRates(derived);
  const series = extractSeriesResults(matrix, players);
  const elo = computeBatchedElo(players, series);
  const bt = computeBradleyTerry(players, series);

  return players.map(p => {
    const d = derived[p];
    const avg = avgWinRates[p];
    return {
      name: p,
      matchesPlayed: d.matchesPlayed,
      opponentsFaced: d.opponents.length,
      wins: d.wins,
      losses: d.losses,
      setsWon: d.setsWon,
      setsLost: d.setsLost,
      winRate: d.winRate,
      opponentAvgWinRate: avg.oppAvg,
      beatenOpponentAvgWinRate: avg.beatenAvg,
      finalScore: Math.round(finalScores[p] * 10) / 10,
      rScore: Math.round(d.winRate * (avg.oppAvg + avg.beatenAvg) * 1000) / 10,
      gScore: Math.round(d.winRate * (avg.oppAvg * avg.beatenAvg) * 1000) / 10,
      batchedElo: Math.round(elo[p]),
      bradleyTerryScore: Math.round(bt[p]),
      provisional: d.matchesPlayed < 3,
    };
  }).sort((a, b) => {
    // Primary: W-Score descending
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    // Tiebreak 1: Elo descending
    if (b.batchedElo !== a.batchedElo) return b.batchedElo - a.batchedElo;
    // Tiebreak 2: Games won descending
    return b.wins - a.wins;
  });
}

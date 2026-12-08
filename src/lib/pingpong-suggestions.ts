/**
 * Opponent Suggestion Engine for Ping Pong League
 * 
 * For each player, suggests 1-3 next opponents based on:
 * - Unplayed matchups
 * - Ranking proximity (preferring slightly higher-ranked opponents)
 * - Current leaderboard order as rank source
 */

import type { Match, PlayerRanking } from "./pingpong-rankings";

export type Suggestion = {
  opponent: string;
  reason: string;
};

export type PlayerSuggestions = {
  player: string;
  suggestions: Suggestion[];
};

/**
 * Get all unique played pairings from matches.
 */
function getPlayedPairs(matches: Match[]): Set<string> {
  const played = new Set<string>();
  for (const m of matches) {
    const key = [m.player1_name, m.player2_name].sort().join("|");
    played.add(key);
  }
  return played;
}

/**
 * Calculate suggested opponents for every player.
 * Rankings array must be sorted by rank (index 0 = rank 1).
 */
export function calculateSuggestions(
  rankings: PlayerRanking[],
  matches: Match[]
): PlayerSuggestions[] {
  const played = getPlayedPairs(matches);
  const players = rankings.map((r) => r.name);

  return rankings.map((player, playerRank) => {
    // Find unplayed opponents
    const unplayed = players.filter((opp) => {
      if (opp === player.name) return false;
      const key = [player.name, opp].sort().join("|");
      return !played.has(key);
    });

    if (unplayed.length === 0) {
      return { player: player.name, suggestions: [] };
    }

    // Get rank index for each unplayed opponent
    const oppWithRank = unplayed.map((opp) => {
      const rank = players.indexOf(opp);
      return { name: opp, rank };
    });

    // Sort by preference: higher-ranked first (lower rank number), then by distance
    oppWithRank.sort((a, b) => {
      const distA = a.rank - playerRank;
      const distB = b.rank - playerRank;
      const absA = Math.abs(distA);
      const absB = Math.abs(distB);

      // Prefer opponents ranked above (negative distance)
      const aAbove = distA < 0;
      const bAbove = distB < 0;

      if (aAbove && !bAbove) return -1;
      if (!aAbove && bAbove) return 1;

      // Within same group, sort by absolute distance (closest first)
      return absA - absB;
    });

    const suggestions: Suggestion[] = oppWithRank.slice(0, 3).map((opp) => {
      const dist = opp.rank - playerRank;
      let reason: string;
      if (dist < 0 && Math.abs(dist) <= 2) {
        reason = "Closest higher-ranked unplayed opponent";
      } else if (dist < 0) {
        reason = "Higher-ranked unplayed opponent";
      } else if (dist > 0 && Math.abs(dist) <= 2) {
        reason = "Closest available opponent below you";
      } else {
        reason = "Good nearby matchup";
      }
      return { opponent: opp.name, reason };
    });

    return { player: player.name, suggestions };
  });
}

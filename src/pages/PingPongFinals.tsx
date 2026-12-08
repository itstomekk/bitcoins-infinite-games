import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/db";
import { calculateRankings, type Match } from "@/lib/pingpong-rankings";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Trophy, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

const BRACKET_MATCHUPS = [
  { round: "QF", match_number: 1, seed1: 1, seed2: 8 },
  { round: "QF", match_number: 2, seed1: 4, seed2: 5 },
  { round: "QF", match_number: 3, seed1: 2, seed2: 7 },
  { round: "QF", match_number: 4, seed1: 3, seed2: 6 },
];

type FinalsMatch = {
  id: string;
  round: string;
  match_number: number;
  seed1: number | null;
  seed2: number | null;
  player1_name: string | null;
  player2_name: string | null;
  player1_sets: number;
  player2_sets: number;
  winner_name: string | null;
};

const PingPongFinals = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Fetch ping pong rankings to get top 8
  const { data: matches = [] } = useQuery({
    queryKey: ["pingpong-matches"],
    queryFn: async () => {
      const { data } = await supabase
        .from("pingpong_matches")
        .select("*")
        .eq("accepted", true)
        .eq("is_test", false);
      return (data || []) as Match[];
    },
  });

  const rankings = useMemo(() => calculateRankings(matches), [matches]);
  const eloMap = useMemo(() => {
    const map: Record<string, number> = {};
    rankings.forEach(r => { map[r.name] = r.batchedElo; });
    return map;
  }, [rankings]);
  const [excludedPlayers, setExcludedPlayers] = useState<Set<string>>(new Set());

  // Eligible players: not excluded, min 5 opponents faced, take top 8
  const eligiblePlayers = useMemo(() => {
    const filtered = rankings.filter(p => !excludedPlayers.has(p.name) && p.opponentsFaced >= 5);
    return filtered.slice(0, 8);
  }, [rankings, excludedPlayers]);

  const toggleExclude = (name: string) => {
    setExcludedPlayers(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name); else next.add(name);
      return next;
    });
  };

  // Fetch finals bracket
  const { data: finalsMatches = [], refetch: refetchFinals } = useQuery({
    queryKey: ["pingpong-finals"],
    queryFn: async () => {
      const { data } = await supabase
        .from("pingpong_finals")
        .select("*")
        .order("round")
        .order("match_number");
      return (data || []) as FinalsMatch[];
    },
  });

  // Initialize bracket from top 8
  const initializeBracket = async () => {
    if (eligiblePlayers.length < 8) {
      toast.error("Need at least 8 qualified players");
      return;
    }

    // Delete existing
    await supabase.from("pingpong_finals").delete().neq("id", "00000000-0000-0000-0000-000000000000");

    const placeholder = (round: string, match_number: number) => ({
      round, match_number, seed1: null, seed2: null, player1_name: null, player2_name: null,
      player1_sets: 0, player2_sets: 0, winner_name: null,
    });

    const rows = [
      ...BRACKET_MATCHUPS.map(m => ({
        round: m.round, match_number: m.match_number, seed1: m.seed1, seed2: m.seed2,
        player1_name: eligiblePlayers[m.seed1 - 1]?.name || null, player2_name: eligiblePlayers[m.seed2 - 1]?.name || null,
        player1_sets: 0, player2_sets: 0, winner_name: null,
      })),
      // SF placeholders
      placeholder("SF", 1), placeholder("SF", 2),
      // Final + 3rd place
      placeholder("F", 1), placeholder("3RD", 1),
      // 5th place: QF losers from SF1 side vs SF2 side
      placeholder("5SF", 1), placeholder("5SF", 2),
      placeholder("5TH", 1), placeholder("7TH", 1),
    ];

    const { error } = await supabase.from("pingpong_finals").insert(rows);
    if (error) {
      toast.error("Failed to initialize bracket");
    } else {
      toast.success("Bracket initialized with top 8!");
      refetchFinals();
    }
  };

  // Restart tournament
  const restartTournament = async () => {
    if (!confirm("Are you sure you want to restart the entire tournament? All results will be lost.")) return;
    await supabase.from("pingpong_finals").delete().neq("id", "00000000-0000-0000-0000-000000000000");
    toast.success("Tournament reset!");
    refetchFinals();
  };

  // Submit a match result
  const submitResult = async (match: FinalsMatch, p1Sets: number, p2Sets: number) => {
    const winner = p1Sets > p2Sets ? match.player1_name : match.player2_name;
    const loser = p1Sets > p2Sets ? match.player2_name : match.player1_name;

    await supabase
      .from("pingpong_finals")
      .update({ player1_sets: p1Sets, player2_sets: p2Sets, winner_name: winner })
      .eq("id", match.id);

    // Also record in pingpong_matches for the main leaderboard
    if (match.player1_name && match.player2_name) {
      await supabase.from("pingpong_matches").insert({
        player1_name: match.player1_name,
        player2_name: match.player2_name,
        player1_sets: p1Sets,
        player2_sets: p2Sets,
        accepted: true,
        is_test: false,
      });
    }

    // Advance winner/loser to next round
    if (match.round === "QF") {
      const sfMatch = match.match_number <= 2 ? 1 : 2;
      const sfSlot = match.match_number % 2 === 1 ? "player1_name" : "player2_name";
      // Winner → SF
      await supabase.from("pingpong_finals").update({ [sfSlot]: winner }).eq("round", "SF").eq("match_number", sfMatch);
      // Loser → 5th place semi (5SF)
      const fsfMatch = match.match_number <= 2 ? 1 : 2;
      const fsfSlot = match.match_number % 2 === 1 ? "player1_name" : "player2_name";
      await supabase.from("pingpong_finals").update({ [fsfSlot]: loser }).eq("round", "5SF").eq("match_number", fsfMatch);
    } else if (match.round === "SF") {
      const fSlot = match.match_number === 1 ? "player1_name" : "player2_name";
      await supabase.from("pingpong_finals").update({ [fSlot]: winner }).eq("round", "F").eq("match_number", 1);
      const thirdSlot = match.match_number === 1 ? "player1_name" : "player2_name";
      await supabase.from("pingpong_finals").update({ [thirdSlot]: loser }).eq("round", "3RD").eq("match_number", 1);
    } else if (match.round === "5SF") {
      const fifthSlot = match.match_number === 1 ? "player1_name" : "player2_name";
      await supabase.from("pingpong_finals").update({ [fifthSlot]: winner }).eq("round", "5TH").eq("match_number", 1);
      const seventhSlot = match.match_number === 1 ? "player1_name" : "player2_name";
      await supabase.from("pingpong_finals").update({ [seventhSlot]: loser }).eq("round", "7TH").eq("match_number", 1);
    }

    toast.success(`${winner} wins!`);
    refetchFinals();
  };

  const getMatch = (round: string, num: number) =>
    finalsMatches.find(m => m.round === round && m.match_number === num);

  const roundOrder = ["QF", "SF", "5SF", "F", "3RD", "5TH", "7TH"];
  const roundLabels: Record<string, string> = {
    QF: "Quarter Finals", SF: "Semi Finals", "5SF": "5th Place Semi",
    F: "🏆 FINAL", "3RD": "🥉 3rd Place", "5TH": "5th Place", "7TH": "7th Place",
  };

  return (
    <div className="min-h-screen bg-black text-white">
      <Helmet><title>Ping Pong Finals | Bitcoin Games</title></Helmet>

      <div className="max-w-5xl mx-auto px-4 py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <button onClick={() => navigate("/pingpong")} className="text-gray-400 hover:text-white flex items-center gap-2">
            <ArrowLeft className="w-5 h-5" /> Back
          </button>
          <h1 className="text-3xl font-bold text-center flex items-center gap-3">
            <Trophy className="w-8 h-8 text-yellow-400" />
            PING PONG FINALS
          </h1>
          <div className="flex gap-2">
            {finalsMatches.length > 0 && (
              <Button onClick={restartTournament} variant="outline" size="sm" className="border-red-800 text-red-400 hover:bg-red-950">
                Restart
              </Button>
            )}
          </div>
        </div>

        {/* Initialize button */}
        {finalsMatches.length === 0 && (
          <div className="text-center mb-8">
            <p className="text-gray-400 mb-4">Qualified players (min 5 opponents faced) — click to exclude:</p>
            <div className="flex flex-wrap justify-center gap-2 mb-6">
              {rankings.filter(p => p.opponentsFaced >= 5).map((p, i) => {
                const isExcluded = excludedPlayers.has(p.name);
                const eligibleIndex = eligiblePlayers.findIndex(e => e.name === p.name);
                return (
                  <button
                    key={p.name}
                    onClick={() => toggleExclude(p.name)}
                    className={`px-3 py-1 rounded text-sm transition-all ${
                      isExcluded
                        ? "bg-red-900/50 text-red-400 line-through opacity-60"
                        : eligibleIndex >= 0
                          ? "bg-gray-800 text-white hover:bg-gray-700"
                          : "bg-gray-900 text-gray-500"
                    }`}
                  >
                    {eligibleIndex >= 0 ? `#${eligibleIndex + 1} ` : ""}{p.name}
                    {isExcluded && " ✕"}
                  </button>
                );
              })}
            </div>
            {eligiblePlayers.length < 8 && (
              <p className="text-red-400 text-sm mb-4">Need at least 8 eligible players (currently {eligiblePlayers.length})</p>
            )}
            <Button onClick={initializeBracket} disabled={eligiblePlayers.length < 8} className="bg-yellow-500 hover:bg-yellow-600 text-black font-bold px-8 py-3 disabled:opacity-40">
              Initialize Bracket
            </Button>
          </div>
        )}

        {/* Bracket visualization */}
        {finalsMatches.length > 0 && (
          <div className="space-y-8">
            {roundOrder.map(round => {
              const roundMatches = finalsMatches.filter(m => m.round === round);
              if (roundMatches.length === 0) return null;
              return (
                <div key={round}>
                  <h2 className="text-xl font-bold text-yellow-400 mb-4 text-center">{roundLabels[round]}</h2>
                  <div className={`grid gap-4 ${round === "QF" ? "grid-cols-1 md:grid-cols-2" : "grid-cols-1 max-w-lg mx-auto"}`}>
                    {roundMatches.map(match => (
                      <MatchCard key={match.id} match={match} onSubmit={submitResult} eloMap={eloMap} />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

const MatchCard = ({ match, onSubmit, eloMap }: { match: FinalsMatch; onSubmit: (m: FinalsMatch, p1: number, p2: number) => void; eloMap: Record<string, number> }) => {
  const [p1Sets, setP1Sets] = useState(match.player1_sets.toString());
  const [p2Sets, setP2Sets] = useState(match.player2_sets.toString());
  const [editing, setEditing] = useState(false);
  const isComplete = !!match.winner_name;
  const canPlay = !!match.player1_name && !!match.player2_name;

  const handleSubmit = () => {
    const s1 = parseInt(p1Sets);
    const s2 = parseInt(p2Sets);
    if (s1 === s2) { toast.error("Can't be a tie"); return; }
    onSubmit(match, s1, s2);
  };

  return (
    <div className={`border rounded-lg p-4 ${isComplete && !editing ? "border-green-700 bg-green-950/30" : canPlay ? "border-yellow-700 bg-gray-900" : "border-gray-700 bg-gray-900/50 opacity-60"}`}>
      <div className="flex items-center justify-between mb-3">
        <span className="text-xs text-gray-500">{match.round} Match {match.match_number}</span>
        <div className="flex items-center gap-2">
          {isComplete && !editing && <span className="text-xs text-green-400 font-bold">✓ Complete</span>}
          {isComplete && (
            <button onClick={() => { setEditing(!editing); setP1Sets(match.player1_sets.toString()); setP2Sets(match.player2_sets.toString()); }} className="text-[10px] text-gray-500 hover:text-yellow-400 underline">
              {editing ? "Cancel" : "Edit"}
            </button>
          )}
        </div>
      </div>

      {/* Player 1 */}
      <div className={`flex items-center justify-between py-2 px-3 rounded mb-1 ${match.winner_name === match.player1_name && !editing ? "bg-green-900/40 border border-green-600" : "bg-gray-800"}`}>
        <div className="flex items-center gap-2">
          {match.seed1 && <span className="text-xs text-gray-500">#{match.seed1}</span>}
          <span className={`font-bold ${!match.player1_name ? "text-gray-600 italic" : ""}`}>
            {match.player1_name || "TBD"}
          </span>
          {match.player1_name && eloMap[match.player1_name] && (
            <span className="text-[10px] text-gray-500">{Math.round(eloMap[match.player1_name])}</span>
          )}
        </div>
        {isComplete && !editing ? (
          <span className="text-xl font-bold">{match.player1_sets}</span>
        ) : canPlay ? (
          <Select value={p1Sets} onValueChange={setP1Sets}>
            <SelectTrigger className="w-16 h-8 bg-gray-700 border-gray-600 text-center"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[0, 1, 2, 3].map(v => <SelectItem key={v} value={v.toString()}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        ) : (
          <span className="text-gray-600">-</span>
        )}
      </div>

      {/* Player 2 */}
      <div className={`flex items-center justify-between py-2 px-3 rounded ${match.winner_name === match.player2_name && !editing ? "bg-green-900/40 border border-green-600" : "bg-gray-800"}`}>
        <div className="flex items-center gap-2">
          {match.seed2 && <span className="text-xs text-gray-500">#{match.seed2}</span>}
          <span className={`font-bold ${!match.player2_name ? "text-gray-600 italic" : ""}`}>
            {match.player2_name || "TBD"}
          </span>
          {match.player2_name && eloMap[match.player2_name] && (
            <span className="text-[10px] text-gray-500">{Math.round(eloMap[match.player2_name])}</span>
          )}
        </div>
        {isComplete && !editing ? (
          <span className="text-xl font-bold">{match.player2_sets}</span>
        ) : canPlay ? (
          <Select value={p2Sets} onValueChange={setP2Sets}>
            <SelectTrigger className="w-16 h-8 bg-gray-700 border-gray-600 text-center"><SelectValue /></SelectTrigger>
            <SelectContent>
              {[0, 1, 2, 3].map(v => <SelectItem key={v} value={v.toString()}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        ) : (
          <span className="text-gray-600">-</span>
        )}
      </div>

      {/* Submit */}
      {canPlay && (!isComplete || editing) && (
        <Button onClick={() => { handleSubmit(); setEditing(false); }} className="w-full mt-3 bg-yellow-500 hover:bg-yellow-600 text-black font-bold" size="sm">
          {editing ? "Update Result" : "Submit Result"}
        </Button>
      )}
    </div>
  );
};

export default PingPongFinals;

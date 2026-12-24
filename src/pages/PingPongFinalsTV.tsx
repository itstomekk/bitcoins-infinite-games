import { useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/db";
import { calculateRankings, type Match } from "@/lib/pingpong-rankings";
import { Trophy } from "lucide-react";

// Prevent screensaver
if (typeof window !== "undefined") {
  setInterval(() => {
    document.dispatchEvent(new MouseEvent("mousemove"));
    window.scrollBy(0, 1);
    window.scrollBy(0, -1);
  }, 25000);
}

// The score page on whatever host serves this TV screen (pages.dev now, the real domain after cutover).
const FINALS_URL = `${typeof window !== "undefined" ? window.location.origin : "https://games.thebitcoindistrict.com"}/pingpong/finals`;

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

const PingPongFinalsTV = () => {
  const { data: matches = [] } = useQuery({
    queryKey: ["pingpong-matches-tv"],
    queryFn: async () => {
      const { data } = await supabase
        .from("pingpong_matches")
        .select("*")
        .eq("accepted", true)
        .eq("is_test", false);
      return (data || []) as Match[];
    },
    refetchInterval: 10000,
  });

  const eloMap = useMemo(() => {
    const rankings = calculateRankings(matches);
    const map: Record<string, number> = {};
    rankings.forEach(r => { map[r.name] = r.batchedElo; });
    return map;
  }, [matches]);

  const { data: finalsMatches = [], refetch } = useQuery({
    queryKey: ["pingpong-finals-tv"],
    queryFn: async () => {
      const { data } = await supabase
        .from("pingpong_finals")
        .select("*")
        .order("round")
        .order("match_number");
      return (data || []) as FinalsMatch[];
    },
    refetchInterval: 5000,
  });

  // Realtime subscription
  useEffect(() => {
    const channel = supabase
      .channel("finals-tv")
      .on("postgres_changes", { event: "*", schema: "public", table: "pingpong_finals" }, () => refetch())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [refetch]);

  const getMatch = (round: string, num: number) =>
    finalsMatches.find(m => m.round === round && m.match_number === num);

  const qf1 = getMatch("QF", 1);
  const qf2 = getMatch("QF", 2);
  const qf3 = getMatch("QF", 3);
  const qf4 = getMatch("QF", 4);
  const sf1 = getMatch("SF", 1);
  const sf2 = getMatch("SF", 2);
  const fsf1 = getMatch("5SF", 1);
  const fsf2 = getMatch("5SF", 2);
  const final = getMatch("F", 1);
  const third = getMatch("3RD", 1);
  const fifth = getMatch("5TH", 1);
  const seventh = getMatch("7TH", 1);

  return (
    <div className="min-h-screen bg-black text-white flex flex-col overflow-hidden" style={{ fontFamily: "'Inter', sans-serif" }}>
      {/* Header */}
      <div className="flex items-center justify-center py-3 gap-3">
        <Trophy className="w-8 h-8 text-yellow-400" />
        <h1 className="text-3xl font-black tracking-wider">PING PONG FINALS</h1>
        <Trophy className="w-8 h-8 text-yellow-400" />
      </div>

      {/* Main bracket */}
      <div className="flex-1 flex flex-col px-6">
        {/* Championship bracket */}
        <div className="flex items-center justify-between" style={{ flex: "3" }}>
          {/* Left QFs */}
          <div className="flex flex-col justify-center gap-10" style={{ width: "18%" }}>
            <TVMatchBox match={qf1} label="QF 1" eloMap={eloMap} />
            <TVMatchBox match={qf2} label="QF 2" eloMap={eloMap} />
          </div>

          {/* Left SF */}
          <div className="flex flex-col justify-center" style={{ width: "18%" }}>
            <TVMatchBox match={sf1} label="SEMI 1" eloMap={eloMap} />
          </div>

          {/* Center: Final + 3rd */}
          <div className="flex flex-col items-center justify-center gap-6" style={{ width: "20%" }}>
            <div>
              <div className="text-center text-yellow-400 font-black text-sm mb-1">🏆 FINAL</div>
              <TVMatchBox match={final} label="" highlight eloMap={eloMap} />
            </div>
            <div>
              <div className="text-center text-amber-600 font-bold text-xs mb-1">🥉 3RD PLACE</div>
              <TVMatchBox match={third} label="" eloMap={eloMap} />
            </div>
          </div>

          {/* Right SF */}
          <div className="flex flex-col justify-center" style={{ width: "18%" }}>
            <TVMatchBox match={sf2} label="SEMI 2" eloMap={eloMap} />
          </div>

          {/* Right QFs */}
          <div className="flex flex-col justify-center gap-10" style={{ width: "18%" }}>
            <TVMatchBox match={qf3} label="QF 3" eloMap={eloMap} />
            <TVMatchBox match={qf4} label="QF 4" eloMap={eloMap} />
          </div>
        </div>

        {/* Placement matches row */}
        <div className="border-t border-gray-800 pt-3 pb-2">
          <div className="flex items-center justify-center gap-6">
            <div style={{ width: "18%" }}>
              <div className="text-center text-gray-400 font-bold text-xs mb-1">5th Semi 1</div>
              <TVMatchBox match={fsf1} label="" eloMap={eloMap} />
            </div>
            <div style={{ width: "18%" }}>
              <div className="text-center text-gray-400 font-bold text-xs mb-1">5th Semi 2</div>
              <TVMatchBox match={fsf2} label="" eloMap={eloMap} />
            </div>
            <div style={{ width: "18%" }}>
              <div className="text-center text-blue-400 font-bold text-xs mb-1">5TH PLACE</div>
              <TVMatchBox match={fifth} label="" eloMap={eloMap} />
            </div>
            <div style={{ width: "18%" }}>
              <div className="text-center text-gray-500 font-bold text-xs mb-1">7TH PLACE</div>
              <TVMatchBox match={seventh} label="" eloMap={eloMap} />
            </div>
          </div>
        </div>
      </div>

      {/* Footer with QR */}
      <div className="flex items-center justify-center py-4 gap-8">
        <div className="flex items-center gap-3">
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=80x80&data=${encodeURIComponent(FINALS_URL)}&bgcolor=000000&color=ffffff`}
            alt="QR Submit"
            className="w-16 h-16 rounded"
          />
          <span className="text-gray-400 text-sm">Submit Score</span>
        </div>
        <div className="text-gray-600 text-sm">{FINALS_URL.replace(/^https?:\/\//, "")}</div>
      </div>
    </div>
  );
};

const TVMatchBox = ({ match, label, highlight, eloMap }: { match?: FinalsMatch; label: string; highlight?: boolean; eloMap: Record<string, number> }) => {
  if (!match) {
    return (
      <div className="border border-gray-800 rounded-lg p-3 bg-gray-900/30 opacity-40">
        {label && <div className="text-xs text-gray-600 mb-2">{label}</div>}
        <div className="text-gray-700 text-center py-2">—</div>
      </div>
    );
  }

  const isComplete = !!match.winner_name;

  return (
    <div className={`rounded-lg p-3 ${highlight ? "border-2 border-yellow-500 bg-gray-900 shadow-lg shadow-yellow-500/20" : isComplete ? "border border-green-700 bg-green-950/20" : "border border-gray-700 bg-gray-900"}`}>
      {label && <div className="text-[10px] text-gray-500 mb-2 uppercase tracking-wider">{label}</div>}

      {/* Player 1 */}
      <div className={`flex items-center justify-between py-1.5 px-2 rounded mb-1 ${match.winner_name === match.player1_name && isComplete ? "bg-green-900/50" : ""}`}>
        <div className="flex items-center gap-2">
          {match.seed1 && <span className="text-[10px] text-gray-500 w-4">#{match.seed1}</span>}
          <span className={`font-bold text-sm ${!match.player1_name ? "text-gray-600 italic" : match.winner_name === match.player1_name ? "text-green-300" : ""}`}>
            {match.player1_name || "TBD"}
          </span>
          {match.player1_name && eloMap[match.player1_name] && (
            <span className="text-[9px] text-gray-500">{Math.round(eloMap[match.player1_name])}</span>
          )}
        </div>
        <span className={`text-lg font-black ${match.winner_name === match.player1_name && isComplete ? "text-green-300" : ""}`}>
          {match.player1_sets > 0 || match.player2_sets > 0 ? match.player1_sets : ""}
        </span>
      </div>

      {/* Player 2 */}
      <div className={`flex items-center justify-between py-1.5 px-2 rounded ${match.winner_name === match.player2_name && isComplete ? "bg-green-900/50" : ""}`}>
        <div className="flex items-center gap-2">
          {match.seed2 && <span className="text-[10px] text-gray-500 w-4">#{match.seed2}</span>}
          <span className={`font-bold text-sm ${!match.player2_name ? "text-gray-600 italic" : match.winner_name === match.player2_name ? "text-green-300" : ""}`}>
            {match.player2_name || "TBD"}
          </span>
          {match.player2_name && eloMap[match.player2_name] && (
            <span className="text-[9px] text-gray-500">{Math.round(eloMap[match.player2_name])}</span>
          )}
        </div>
        <span className={`text-lg font-black ${match.winner_name === match.player2_name && isComplete ? "text-green-300" : ""}`}>
          {match.player1_sets > 0 || match.player2_sets > 0 ? match.player2_sets : ""}
        </span>
      </div>
    </div>
  );
};

export default PingPongFinalsTV;

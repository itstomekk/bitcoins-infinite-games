import { useEffect, useState, ReactNode } from "react";
import { Trophy, Medal, Spade, Car, Hand, Mail, Code, Mountain, Circle, Sailboat, Mic, ArrowUp, ArrowDown } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { supabase } from "@/lib/db";
import { SnakeIcon, PingPongIcon, ChessKnightIcon } from "@/components/icons";

interface LeaderboardEntry {
  rank: number;
  player: string;
  prize: number;
  scores: {
    signup: number;
    vibecoding: number;
    poker: number;
    blockheight: number;
    pingpong: number;
    speedway: number;
    dicemine: number;
    perfectcircle: number;
    chainduel: number;
    rps: number;
    sail: number;
    chess: number;
    openmic: number;
  };
  total: number;
}

function formatSats(sats: number): string {
  if (sats >= 1000000) return `${(sats / 1000000).toFixed(1)}M`;
  if (sats >= 1000) return `${Math.round(sats / 1000)}k`;
  return sats.toString();
}

const accentColors = [
  "#fdb327", "#fb8c27", "#fb4857", "#e84393", "#df2bcb",
  "#8b2ffd", "#6c5ce7", "#5b7bd5", "#3db88c", "#25a5a5", "#25878c", "#2d9e8f",
];

const competitions: { key: string; icon: ReactNode; name: string; color: string }[] = [
  { key: "poker", icon: <Spade className="w-4 h-4" />, name: "Poker", color: accentColors[0] },
  { key: "pingpong", icon: <PingPongIcon className="w-4 h-4" />, name: "Pong", color: accentColors[1] },
  { key: "speedway", icon: <Car className="w-4 h-4" />, name: "Speed", color: accentColors[2] },
  { key: "blockheight", icon: <Mountain className="w-4 h-4" />, name: "Run", color: accentColors[3] },
  { key: "vibecoding", icon: <Code className="w-4 h-4" />, name: "Vibe", color: accentColors[4] },
  { key: "perfectcircle", icon: <Circle className="w-4 h-4" />, name: "Circle", color: accentColors[5] },
  { key: "chainduel", icon: <SnakeIcon className="w-4 h-4" />, name: "Chain", color: accentColors[6] },
  { key: "rps", icon: <Hand className="w-4 h-4" />, name: "RPS", color: accentColors[7] },
  { key: "sail", icon: <Sailboat className="w-4 h-4" />, name: "Sail", color: accentColors[8] },
  { key: "chess", icon: <ChessKnightIcon className="w-4 h-4" />, name: "Chess", color: accentColors[9] },
  { key: "openmic", icon: <Mic className="w-4 h-4" />, name: "Open Mic", color: accentColors[10] },
];

const medalColors = ["#fdb327", "#c0c0c0", "#cd7f32"];

type SortKey = "total" | "signup" | "prize" | string;

const LeaderboardPage = () => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortKey, setSortKey] = useState<SortKey>("total");
  const [sortAsc, setSortAsc] = useState(false);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("get-leaderboard");
        if (error) throw error;
        setEntries(data || []);
      } catch (err) {
        console.error("Failed to fetch leaderboard:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLeaderboard();
  }, []);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc);
    } else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const sortedEntries = [...entries].sort((a, b) => {
    let aVal: number, bVal: number;
    if (sortKey === "total") {
      aVal = a.total; bVal = b.total;
    } else if (sortKey === "prize") {
      aVal = a.prize; bVal = b.prize;
    } else if (sortKey === "signup") {
      aVal = a.scores.signup; bVal = b.scores.signup;
    } else {
      aVal = a.scores[sortKey as keyof typeof a.scores] || 0;
      bVal = b.scores[sortKey as keyof typeof b.scores] || 0;
    }
    return sortAsc ? aVal - bVal : bVal - aVal;
  });

  const SortIndicator = ({ columnKey }: { columnKey: string }) => {
    if (sortKey !== columnKey) return null;
    return sortAsc ? <ArrowUp className="w-3 h-3 inline ml-0.5" /> : <ArrowDown className="w-3 h-3 inline ml-0.5" />;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3 p-8">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-[600px] w-full max-w-[1400px]" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-8 px-4">
      <div className="max-w-[1400px] mx-auto">
        <div className="flex flex-col items-center gap-1 mb-6">
          <div className="flex items-center gap-2">
            <Trophy className="w-6 h-6 text-primary" />
            <h1 className="font-display text-2xl font-bold text-foreground">CHAMPIONSLIST</h1>
          </div>
          <p className="text-xs text-muted-foreground">
            Total prize pool: <span className="text-primary font-semibold">21,000,000 sats</span> (0.21 ₿)
          </p>
          <p className="text-xs text-muted-foreground mt-1">Click any column header to sort</p>
        </div>

        <div className="relative w-full overflow-x-auto rounded-xl border border-border bg-card/50 backdrop-blur-sm">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="px-3 py-3 text-left text-muted-foreground font-semibold text-xs uppercase tracking-wider">#</th>
                <th className="px-3 py-3 text-left text-muted-foreground font-semibold text-xs uppercase tracking-wider">Player</th>
                <th
                  className="px-3 py-3 text-right text-muted-foreground font-semibold text-xs uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort("prize")}
                >
                  💰 Prize <SortIndicator columnKey="prize" />
                </th>
                <th
                  className="px-2 py-3 text-center bg-muted/30 cursor-pointer hover:text-foreground transition-colors"
                  title="Email Signup Bonus"
                  onClick={() => handleSort("signup")}
                >
                  <div className="flex flex-col items-center gap-0.5">
                    <Mail className="w-4 h-4 text-foreground" />
                    <span className="text-[9px] text-foreground font-medium leading-tight">Email <SortIndicator columnKey="signup" /></span>
                  </div>
                </th>
                {competitions.map((c) => (
                  <th
                    key={c.key}
                    className="px-2 py-3 text-center cursor-pointer hover:opacity-100 transition-opacity"
                    title={`Sort by ${c.name}`}
                    onClick={() => handleSort(c.key)}
                  >
                    <div className="flex flex-col items-center gap-0.5">
                      <span style={{ color: sortKey === c.key ? "#fff" : c.color }}>{c.icon}</span>
                      <span className={`text-[9px] font-medium leading-tight ${sortKey === c.key ? "text-foreground" : "text-muted-foreground"}`}>
                        {c.name} <SortIndicator columnKey={c.key} />
                      </span>
                    </div>
                  </th>
                ))}
                <th
                  className="px-3 py-3 text-center text-muted-foreground font-semibold text-xs uppercase tracking-wider cursor-pointer hover:text-foreground transition-colors"
                  onClick={() => handleSort("total")}
                >
                  Σ <SortIndicator columnKey="total" />
                </th>
              </tr>
            </thead>
            <tbody>
              {sortedEntries.map((entry, index) => {
                const isTop3 = entry.rank <= 3;
                return (
                  <tr
                    key={index}
                    className={`border-b border-border/50 transition-colors ${isTop3 ? "bg-primary/5" : "hover:bg-muted/30"}`}
                  >
                    <td className="px-3 py-2.5 font-display font-bold whitespace-nowrap">
                      {isTop3 ? (
                        <span className="inline-flex items-center gap-1">
                          <Medal className="w-4 h-4" style={{ color: medalColors[entry.rank - 1] }} />
                          <span style={{ color: medalColors[entry.rank - 1] }}>{entry.rank}</span>
                        </span>
                      ) : (
                        <span className="text-muted-foreground">{entry.rank}</span>
                      )}
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs whitespace-nowrap text-foreground font-semibold">
                      {entry.player}
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      {entry.prize > 0 && (
                        <span className="text-[10px] text-muted-foreground/50 font-normal tabular-nums">
                          {formatSats(entry.prize)} sat
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2.5 text-center text-foreground text-xs font-normal bg-muted/20">
                      {entry.scores.signup}
                    </td>
                    {competitions.map((c) => {
                      const points = entry.scores[c.key as keyof typeof entry.scores];
                      return (
                        <td
                          key={c.key}
                          className={`px-2 py-2.5 text-center text-xs ${sortKey === c.key ? "text-foreground font-semibold" : "text-muted-foreground/60"}`}
                        >
                          {points}
                        </td>
                      );
                    })}
                    <td className="px-3 py-2.5 text-center font-display font-bold text-foreground">
                      {entry.total}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-6 text-center space-y-2 max-w-2xl mx-auto">
          <p className="text-sm text-muted-foreground font-semibold">Points Breakdown</p>
          <p className="text-xs text-muted-foreground/70">
            1st → 100 pts · 2nd → 80 pts · 3rd → 65 pts · 4th → 55 pts · 5th → 45 pts · 6th → 35 pts · 7th → 28 pts · 8th → 25 pts · 9th+ → 21 pts (participation)
          </p>
          <p className="text-xs text-muted-foreground/50">
            Email signup bonus: 5 pts · Prize pool of 21,000,000 sats is distributed across 21 positions based on total score ranking.
          </p>
          <a href="/" className="inline-block mt-2 text-xs text-primary hover:underline">← Back to main page</a>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardPage;

import { useEffect, useState, ReactNode } from "react";
import { Trophy, Medal, Spade, Car, Hand, Mail, Code, Mountain, Circle, Sailboat, Mic } from "lucide-react";
import { Skeleton } from "./ui/skeleton";
import { supabase } from "@/lib/db";
import { SnakeIcon, PingPongIcon, ChessKnightIcon } from "./icons";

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
  "#fdb327", // poker
  "#fb8c27", // ping pong
  "#fb4857", // speedway
  "#e84393", // blockheight run
  "#df2bcb", // vibecoding
  "#8b2ffd", // dicemine
  "#6c5ce7", // perfect circle
  "#5b7bd5", // chainduel
  "#3db88c", // rps
  "#25a5a5", // proof of sail
  "#25878c", // chess
  "#2d9e8f", // final block
];

// Game end dates in Brazil timezone (UTC-3). After this date passes, scores become solid.
// Format: "YYYY-MM-DD" — the game is considered "finished" after this day ends in BRT.
const gameEndDates: Record<string, string> = {
  poker: "2026-03-07",
  pingpong: "2026-03-12",
  speedway: "2026-03-15",
  blockheight: "2026-03-09",
  vibecoding: "2026-03-11",
  perfectcircle: "2026-03-14",
  chainduel: "2026-03-15",
  rps: "2026-03-15",
  sail: "2026-03-15",
  chess: "2026-03-22",
  openmic: "2026-03-18",
};

function isGameFinished(gameKey: string): boolean {
  const endDate = gameEndDates[gameKey];
  if (!endDate) return true;
  // Get current time in Brazil timezone (UTC-3)
  const now = new Date();
  const brazilOffset = -3 * 60; // minutes
  const utcMs = now.getTime() + now.getTimezoneOffset() * 60000;
  const brazilMs = utcMs + brazilOffset * 60000;
  const brazilDate = new Date(brazilMs);
  
  const endMs = new Date(endDate + "T23:59:59").getTime();
  const endDateObj = new Date(endDate);
  // Check if Brazil date is past the end date
  const brazilDateStr = brazilDate.toISOString().split("T")[0];
  return brazilDateStr > endDate;
}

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

const Leaderboard = () => {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [finishedGames, setFinishedGames] = useState<Record<string, boolean>>({});

  useEffect(() => {
    // Calculate which games are finished
    const finished: Record<string, boolean> = {};
    for (const c of competitions) {
      finished[c.key] = isGameFinished(c.key);
    }
    setFinishedGames(finished);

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

  if (loading) {
    return (
      <div className="mt-12 flex flex-col items-center gap-3">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full max-w-3xl" />
      </div>
    );
  }

  if (entries.length === 0) return null;

  return (
    <div className="mt-14 w-[calc(100vw-3rem)] md:w-[calc(100vw-6rem)] max-w-[1400px] mx-auto -mx-6 md:mx-auto relative left-1/2 -translate-x-1/2">
      <div className="flex flex-col items-center gap-1 mb-6">
        <div className="flex items-center gap-2">
          <Trophy className="w-6 h-6 text-primary" />
          <h3 className="font-display text-xl font-bold text-foreground">CHAMPIONSLIST</h3>
        </div>
        <p className="text-xs text-muted-foreground">
          Total prize pool: <span className="text-primary font-semibold">21,000,000 sats</span> (0.21 ₿)
        </p>
      </div>

      <div className="relative w-full overflow-x-auto rounded-xl border border-border bg-card/50 backdrop-blur-sm">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border">
              <th className="px-3 py-3 text-left text-muted-foreground font-semibold text-xs uppercase tracking-wider">#</th>
              <th className="px-3 py-3 text-left text-muted-foreground font-semibold text-xs uppercase tracking-wider">Player</th>
              <th className="px-3 py-3 text-right text-muted-foreground font-semibold text-xs uppercase tracking-wider">💰 Prize</th>
              {/* Email signup column */}
              <th className="px-2 py-3 text-center bg-muted/30" title="Email Signup Bonus">
                <div className="flex flex-col items-center gap-0.5">
                  <Mail className="w-4 h-4 text-foreground" />
                  <span className="text-[9px] text-foreground font-medium leading-tight">Email</span>
                </div>
              </th>
              {competitions.map((c) => (
                <th key={c.key} className="px-2 py-3 text-center" title={c.name}>
                  <a href={`#${c.key}`} className="flex flex-col items-center gap-0.5 hover:opacity-80 transition-opacity">
                    <span style={{ color: c.color }}>{c.icon}</span>
                    <span className="text-[9px] text-muted-foreground font-medium leading-tight">{c.name}</span>
                  </a>
                </th>
              ))}
              <th className="px-3 py-3 text-center text-muted-foreground font-semibold text-xs uppercase tracking-wider">Σ</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((entry, index) => {
              const isTop3 = entry.rank <= 3;
              return (
                <tr
                  key={index}
                  className={`border-b border-border/50 transition-colors ${
                    isTop3 ? "bg-primary/5" : "hover:bg-muted/30"
                  }`}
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
                  {/* Email signup score */}
                  <td className="px-2 py-2.5 text-center text-foreground text-xs font-normal bg-muted/20">
                    {entry.scores.signup}
                  </td>
                  {competitions.map((c) => {
                    const points = entry.scores[c.key as keyof typeof entry.scores];
                    const finished = finishedGames[c.key];
                    return (
                      <td
                        key={c.key}
                        className={`px-2 py-2.5 text-center text-xs ${
                          finished ? "text-foreground" : "text-muted-foreground/60 italic"
                        }`}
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

      <div className="mt-4 text-center space-y-1">
        <p className="text-xs text-muted-foreground/70 italic">
          Each tourney awards 100 to 25 satpoints for places 1–8, and 21 satpoints to all remaining… for participation.
        </p>
        <div className="text-[10px] text-muted-foreground/50 leading-relaxed max-w-2xl mx-auto">
          <p className="font-semibold text-muted-foreground/70 mb-1">Full Points Breakdown</p>
          <p>1st → 100 pts · 2nd → 80 pts · 3rd → 65 pts · 4th → 55 pts · 5th → 45 pts · 6th → 35 pts · 7th → 28 pts · 8th → 25 pts · 9th+ → 21 pts (participation)</p>
          <p className="mt-1">Email signup bonus: 5 pts · Prize pool is distributed across 21 positions based on total score ranking.</p>
          <p className="mt-1">Scores in <span className="italic">italics</span> are from games still in progress. Final scores are in normal text.</p>
        </div>
        <a href="/leaderboard" className="inline-block mt-2 text-xs text-primary hover:underline">
          View full sortable leaderboard →
        </a>
      </div>
    </div>
  );
};

export default Leaderboard;

import { useEffect, useState } from "react";
import { supabase } from "@/lib/db";

interface LeaderboardEntry {
  rank: number;
  player: string;
  total: number;
}

const TickerBar = () => {
  const [topPlayers, setTopPlayers] = useState<LeaderboardEntry[]>([]);

  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("get-leaderboard");
        if (error) throw error;
        if (data) setTopPlayers(data.slice(0, 10));
      } catch (err) {
        console.error("Failed to fetch ticker data:", err);
      }
    };
    fetchLeaderboard();
  }, []);

  const medals = ["🥇", "🥈", "🥉"];

  const tickerContent = (
    <span className="inline-flex items-center gap-6 whitespace-nowrap">
      <span className="text-primary-foreground font-bold uppercase tracking-wider">CHAMPIONSLIST</span>
      {topPlayers.map((entry, i) => (
        <span key={i} className="inline-flex items-center gap-1.5">
          {i < 3 ? (
            <span className="text-base">{medals[i]} <span className="text-primary-foreground font-bold">{i + 1}.</span></span>
          ) : (
            <span className="text-primary-foreground/70">{i + 1}.</span>
          )}
          <span className={`text-primary-foreground ${i < 3 ? 'font-bold' : 'font-normal'}`}>{entry.player}</span>
          <span className="text-primary-foreground font-bold">{entry.total}</span>
        </span>
      ))}
      <span className="text-primary-foreground/50 mx-4">•</span>
      <span className="text-primary-foreground/90">
        Participate in games, collect satpoints, win bitcoin hardware and big BTC pools!
      </span>
    </span>
  );

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 bg-primary/95 backdrop-blur-md border-t border-border overflow-hidden">
      <div className="h-10 flex items-center animate-ticker">
        <div className="inline-flex items-center gap-16 px-4 text-sm ticker-track">
          {tickerContent}
          {tickerContent}
        </div>
      </div>
    </div>
  );
};

export default TickerBar;

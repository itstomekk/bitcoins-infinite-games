import { useEffect, useState } from "react";
import { supabase } from "@/lib/db";

interface MiniEntry {
  rank: number;
  player: string;
  total: number;
  prize: string;
}

const PRIZES: Record<number, string> = {
  1: "5M", 2: "3.3M", 3: "2.1M", 4: "1.5M", 5: "1.2M",
  6: "1M", 7: "900K", 8: "800K", 9: "700K", 10: "600K",
  11: "500K", 12: "450K", 13: "400K", 14: "350K", 15: "300K",
  16: "250K", 17: "200K", 18: "150K", 19: "100K", 20: "50K",
  21: "21K",
};

const HeroLeaderboard = () => {
  const [entries, setEntries] = useState<MiniEntry[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("get-leaderboard");
        if (error) throw error;
        const top21 = (data || []).slice(0, 21).map((e: any, i: number) => ({
          rank: i + 1,
          player: e.player,
          total: e.total,
          prize: PRIZES[i + 1] || "",
        }));
        setEntries(top21);
      } catch (err) {
        console.error("HeroLeaderboard fetch error:", err);
      }
    };
    fetchData();
  }, []);

  if (!entries.length) return null;

  return (
    <div className="absolute left-6 top-1/2 -translate-y-1/2 z-20 hidden lg:block">
      <h3 className="text-[10px] font-display font-bold tracking-widest text-foreground/40 mb-1.5 uppercase">
        Current Leaderboard
      </h3>
      <table className="text-[10px] text-foreground/50 border-collapse">
        <thead>
          <tr className="text-foreground/30">
            <th className="pr-1.5 text-right font-normal">#</th>
            <th className="pr-3 text-left font-normal">Name</th>
            <th className="pr-3 text-right font-normal">Pts</th>
            <th className="text-right font-normal">💰</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((e) => (
            <tr key={e.rank} className="leading-[18px]">
              <td className="pr-1.5 text-right text-foreground/25">{e.rank}</td>
              <td className="pr-3 text-left">{e.player}</td>
              <td className="pr-3 text-right tabular-nums">{e.total}</td>
              <td className="text-right tabular-nums text-foreground/35">{e.prize}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default HeroLeaderboard;

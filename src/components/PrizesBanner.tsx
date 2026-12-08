import { useEffect, useState } from "react";
import { Trophy, Cpu, Wallet, Award } from "lucide-react";
import { supabase } from "@/lib/db";
import prizesImage from "@/assets/prizes-hardware.png";

interface LeaderEntry {
  rank: number;
  player: string;
  total: number;
  prize: number;
}

const formatPrize = (sats: number) => {
  if (sats >= 1000000) return `${(sats / 1000000).toFixed(1)}M sats`;
  if (sats >= 1000) return `${Math.round(sats / 1000)}K sats`;
  return `${sats} sats`;
};

const PrizesBanner = () => {
  const [top5, setTop5] = useState<LeaderEntry[]>([]);

  useEffect(() => {
    const fetch = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("get-leaderboard");
        if (error) throw error;
        setTop5((data || []).slice(0, 5));
      } catch (err) {
        console.error("PrizesBanner fetch error:", err);
      }
    };
    fetch();
  }, []);

  return (
    <section className="bg-primary/95 py-3 relative z-20">
      <div className="container mx-auto px-6">
        <div className="grid grid-cols-1 md:grid-cols-3 items-center gap-4 md:gap-6">
          {/* Left: Leaderboard */}
          <div className="min-w-0">
            <h3 className="text-[10px] font-display font-bold tracking-widest text-primary-foreground/60 uppercase mb-1.5 flex items-center gap-1.5">
              <Trophy className="w-3 h-3" />
              Championslist
            </h3>
            {top5.length > 0 ? (
              <table className="w-full text-xs text-primary-foreground/90">
                <thead>
                  <tr className="text-primary-foreground/50 text-[10px]">
                    <th className="text-left pr-1 font-normal">#</th>
                    <th className="text-left pr-2 font-normal">Player</th>
                    <th className="text-right pr-2 font-normal">Pts</th>
                    <th className="text-right font-normal">💰</th>
                  </tr>
                </thead>
                <tbody>
                  {top5.map((e) => (
                    <tr key={e.rank} className="leading-5">
                      <td className="pr-1 text-primary-foreground/50 font-bold">{e.rank}</td>
                      <td className="pr-2 font-semibold truncate max-w-[100px]">{e.player}</td>
                      <td className="text-right pr-2 tabular-nums font-bold">{e.total}</td>
                      <td className="text-right tabular-nums text-primary-foreground/60">{formatPrize(e.prize)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="text-[10px] text-primary-foreground/50">Loading...</p>
            )}
          </div>

          {/* Center: Image */}
          <div className="hidden md:flex items-center justify-center">
            <img src={prizesImage} alt="Bitcoin hardware prizes" className="h-full max-h-36 w-auto object-contain" />
          </div>

          {/* Right: Prizes */}
          <div className="min-w-0">
            <h3 className="text-[10px] font-display font-bold tracking-widest text-primary-foreground/60 uppercase mb-1.5 flex items-center gap-1.5">
              <Award className="w-3 h-3" />
              Win Prizes
            </h3>
            <ul className="space-y-1.5 text-xs text-primary-foreground/90">
              <li className="flex items-center gap-2">
                <span className="text-primary-foreground font-bold text-sm">₿</span>
                <span className="font-semibold">Big Bitcoin pools</span>
              </li>
              <li className="flex items-center gap-2">
                <Cpu className="w-3.5 h-3.5 text-primary-foreground/70 shrink-0" />
                <span>Hardware miners (Bitaxe)</span>
              </li>
              <li className="flex items-center gap-2">
                <Wallet className="w-3.5 h-3.5 text-primary-foreground/70 shrink-0" />
                <span>Hardware wallets (Trezor, Seedsigner)</span>
              </li>
              <li className="flex items-center gap-2">
                <Trophy className="w-3.5 h-3.5 text-primary-foreground/70 shrink-0" />
                <span>Prestige & glory</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
};

export default PrizesBanner;

import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/lib/db";
import { calculateRankings, type Match } from "@/lib/pingpong-rankings";
import { doublesToMatches, pairName, type DoublesMatch, type DoublesRanking } from "@/components/PingPongDoubles";
import { Trophy, History } from "lucide-react";
import { PingPongIcon } from "@/components/icons";

const PLAYERS = [
  "Adolfo", "Bedie", "Brian OO", "Cesar Foto", "Daniel Thompson", "Edward", "Florian", "Gloria MM", "Ivan",
  "JJ Letnic", "John Dale", "Jose Campos", "Manu", "Max", "Mikhail", "Nelly P", "Nick",
  "Stew", "Steve", "Theo Wayan", "TJ", "Tomek K"
];

const SLIDE_LABELS = [
  { id: "leaderboard-top", label: "Singles Top 10" },
  { id: "leaderboard-bottom", label: "Singles #11+" },
  { id: "doubles", label: "Doubles" },
  { id: "results", label: "Recent Results" },
];





// Duration multipliers per slide index (1 = normal, 2 = double)
const SLIDE_DURATION_MULTIPLIERS = [2, 1, 1, 1]; // Top 10 gets 2x

// Prevent screensaver by simulating activity
if (typeof window !== 'undefined') {
  setInterval(() => {
    document.dispatchEvent(new MouseEvent('mousemove'));
    window.scrollBy(0, 1);
    window.scrollBy(0, -1);
  }, 25000);
}

const PingPongTV = () => {
  const [searchParams] = useSearchParams();
  const baseDuration = (parseInt(searchParams.get("seconds") || "15") || 15) * 1000;
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slideDirection, setSlideDirection] = useState<"in" | "out" | "idle">("idle");
  const [displaySlide, setDisplaySlide] = useState(0);
  const [progress, setProgress] = useState(0);
  
  const slideDuration = baseDuration * (SLIDE_DURATION_MULTIPLIERS[currentSlide] || 1);
  
  const totalSlides = SLIDE_LABELS.length;

  const { data: matches = [] } = useQuery({
    queryKey: ["pingpong-matches-prod"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pingpong_matches")
        .select("*")
        .eq("is_test", false)
        .eq("accepted", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as Match[];
    },
    refetchInterval: 30000,
  });


  const allRankings = useMemo(() => calculateRankings(matches, PLAYERS), [matches]);
  const leaderboard = useMemo(() => allRankings.filter(p => p.opponentsFaced > 0), [allRankings]);

  // Singles Elo lookup
  const singlesElo = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of allRankings) map[r.name] = r.batchedElo;
    return map;
  }, [allRankings]);

  // Doubles data
  const { data: doublesMatches = [] } = useQuery({
    queryKey: ["pingpong-doubles-prod-tv"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pingpong_doubles_matches")
        .select("*")
        .eq("is_test", false)
        .eq("accepted", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as DoublesMatch[];
    },
    refetchInterval: 30000,
  });

  const doublesAsMatches = useMemo(() => doublesToMatches(doublesMatches), [doublesMatches]);
  const doublesRankings = useMemo(() => {
    const rankings = calculateRankings(doublesAsMatches).filter(p => p.opponentsFaced > 0);
    return rankings.map(r => {
      const [p1, p2] = r.name.split(" & ");
      return {
        ...r,
        player1: p1,
        player2: p2,
        player1Elo: singlesElo[p1] ?? 1000,
        player2Elo: singlesElo[p2] ?? 1000,
        avgIndividualElo: Math.round(((singlesElo[p1] ?? 1000) + (singlesElo[p2] ?? 1000)) / 2),
      } as DoublesRanking;
    });
  }, [doublesAsMatches, singlesElo]);

  // Slide rotation
  useEffect(() => {
    const timer = setTimeout(() => {
      setSlideDirection("out");
      setTimeout(() => {
        setCurrentSlide((prev) => {
          const next = (prev + 1) % totalSlides;
          setDisplaySlide(next);
          return next;
        });
        setSlideDirection("in");
        setTimeout(() => setSlideDirection("idle"), 400);
      }, 400);
    }, slideDuration);
    return () => clearTimeout(timer);
  }, [currentSlide, totalSlides, slideDuration]);

  // Progress animation for ribbon
  useEffect(() => {
    setProgress(0);
    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const pct = Math.min(elapsed / slideDuration, 1);
      setProgress(pct);
      if (pct < 1) requestAnimationFrame(tick);
    };
    const raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [currentSlide, slideDuration]);

  // Set favicon
  useEffect(() => {
    const link = document.querySelector("link[rel='icon']") as HTMLLinkElement;
    const originalHref = link?.href;
    if (link) {
      link.href = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🏓</text></svg>";
    }
    return () => { if (link && originalHref) link.href = originalHref; };
  }, []);

  const getSlideTransformClass = () => {
    if (slideDirection === "out") return "translate-x-[-100%] opacity-0";
    if (slideDirection === "in") return "translate-x-0 opacity-100";
    return "translate-x-0 opacity-100";
  };

  const renderLeaderboardSlide = (startIdx: number, endIdx: number, title: string) => {
    const entries = leaderboard.slice(startIdx, endIdx);
    return (
      <div className="w-full h-full flex flex-col justify-center px-8 py-4">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="w-8 h-8 text-[#fdb327]" />
          <h2 className="text-3xl font-bold text-white tracking-wider" style={{ fontFamily: 'Poppins, sans-serif' }}>
            🏓 PRÓSPERA PING PONG LEAGUE — {title}
          </h2>
        </div>

        {/* Table header */}
        <div className="grid gap-x-1 text-[hsl(220,20%,55%)] text-sm font-semibold uppercase mb-1"
          style={{ gridTemplateColumns: '40px 1fr 90px 55px 55px 60px 60px 60px' }}>
          <div className="px-1">#</div>
          <div className="px-1">Player</div>
          <div className="text-center">Elo</div>
          <div className="text-center">S+</div>
          <div className="text-center">S−</div>
          <div className="text-center">WR%</div>
          <div className="text-center">OWR</div>
          <div className="text-center">DWR</div>
        </div>

        <div className="flex-1 flex flex-col">
          {entries.map((p, i) => {
            const rank = startIdx + i + 1;
            const isTop3 = rank <= 3;
            return (
              <div
                key={p.name}
                className={`grid gap-x-1 items-center py-2 border-b border-[hsl(220,40%,15%)] ${isTop3 ? 'bg-white/[0.04]' : ''}`}
                style={{ gridTemplateColumns: '40px 1fr 90px 55px 55px 60px 60px 60px' }}
              >
                <div className="px-1 text-lg font-bold flex items-center">
                  <span className={isTop3 ? 'text-[#fdb327]' : 'text-[hsl(220,20%,55%)]'}>{rank}</span>
                </div>
                <div className={`px-1 text-lg font-semibold truncate ${isTop3 ? 'text-white' : 'text-[hsl(220,20%,70%)]'}`}>
                  {p.name}
                </div>
                <div className="text-center text-lg font-bold text-[#f7931a]">{p.batchedElo}</div>
                <div className="text-center text-base text-green-400">{p.setsWon}</div>
                <div className="text-center text-base text-red-400">{p.setsLost}</div>
                <div className="text-center text-base text-white">{(p.winRate * 100).toFixed(0)}%</div>
                <div className="text-center text-base text-[hsl(220,20%,65%)]">{(p.opponentAvgWinRate * 100).toFixed(0)}%</div>
                <div className="text-center text-base text-[hsl(220,20%,65%)]">{(p.beatenOpponentAvgWinRate * 100).toFixed(0)}%</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };


  const renderResultsSlide = () => {
    const recent = matches.slice(0, 14);
    return (
      <div className="w-full h-full flex flex-col justify-center px-8 py-4">
        <div className="flex items-center gap-3 mb-4">
          <History className="w-8 h-8 text-[#f7931a]" />
          <h2 className="text-3xl font-bold text-white tracking-wider" style={{ fontFamily: 'Poppins, sans-serif' }}>
            RECENT RESULTS
          </h2>
        </div>
        <div className="flex flex-col gap-1">
          {recent.map((m) => {
            const p1Won = m.player1_sets > m.player2_sets;
            const dt = new Date(m.created_at);
            return (
              <div key={m.id} className="grid items-center py-1.5 border-b border-[hsl(220,40%,15%)]"
                style={{ gridTemplateColumns: '1fr 80px 1fr 120px' }}>
                <div className={`text-right text-base px-3 ${p1Won ? 'font-bold text-[#f7931a]' : 'text-[hsl(220,20%,65%)]'}`}>
                  {m.player1_name}
                </div>
                <div className="text-center font-mono font-bold text-lg text-white">
                  {m.player1_sets} – {m.player2_sets}
                </div>
                <div className={`text-base px-3 ${!p1Won ? 'font-bold text-[#f7931a]' : 'text-[hsl(220,20%,65%)]'}`}>
                  {m.player2_name}
                </div>
                <div className="text-right text-xs text-[hsl(220,20%,45%)]">
                  {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };




  const renderDoublesSlide = () => {
    return (
      <div className="w-full h-full flex flex-col justify-center px-8 py-4">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="w-8 h-8 text-[#fdb327]" />
          <h2 className="text-3xl font-bold text-white tracking-wider" style={{ fontFamily: 'Poppins, sans-serif' }}>
            🏓 DOUBLES LEADERBOARD
          </h2>
        </div>

        <div className="grid gap-x-1 text-[hsl(220,20%,55%)] text-sm font-semibold uppercase mb-1"
          style={{ gridTemplateColumns: '40px 120px 120px 80px 70px 70px 70px 55px 55px 60px' }}>
          <div className="px-1">#</div>
          <div className="px-1">Player 1</div>
          <div className="px-1">Player 2</div>
          <div className="text-center">Pair Elo</div>
          <div className="text-center">P1 Elo</div>
          <div className="text-center">P2 Elo</div>
          <div className="text-center">Avg Elo</div>
          <div className="text-center">S+</div>
          <div className="text-center">S−</div>
          <div className="text-center">WR%</div>
        </div>

        <div className="flex-1 flex flex-col">
          {doublesRankings.length === 0 ? (
            <div className="text-center text-[hsl(220,20%,55%)] py-8 text-lg">No doubles results yet</div>
          ) : doublesRankings.slice(0, 12).map((p, i) => {
            const rank = i + 1;
            const isTop3 = rank <= 3;
            return (
              <div
                key={p.name}
                className={`grid gap-x-1 items-center py-2 border-b border-[hsl(220,40%,15%)] ${isTop3 ? 'bg-white/[0.04]' : ''}`}
                style={{ gridTemplateColumns: '40px 120px 120px 80px 70px 70px 70px 55px 55px 60px' }}
              >
                <div className="px-1 text-lg font-bold">
                  <span className={isTop3 ? 'text-[#fdb327]' : 'text-[hsl(220,20%,55%)]'}>{rank}</span>
                </div>
                <div className={`px-1 text-base font-semibold truncate ${isTop3 ? 'text-white' : 'text-[hsl(220,20%,70%)]'}`}>
                  {p.player1}
                </div>
                <div className={`px-1 text-base font-semibold truncate ${isTop3 ? 'text-white' : 'text-[hsl(220,20%,70%)]'}`}>
                  {p.player2}
                </div>
                <div className="text-center text-lg font-bold text-[#f7931a]">{p.batchedElo}</div>
                <div className="text-center text-sm font-mono text-[hsl(220,20%,65%)]">{p.player1Elo}</div>
                <div className="text-center text-sm font-mono text-[hsl(220,20%,65%)]">{p.player2Elo}</div>
                <div className="text-center text-sm font-mono text-[hsl(220,20%,65%)]">{p.avgIndividualElo}</div>
                <div className="text-center text-base text-green-400">{p.setsWon}</div>
                <div className="text-center text-base text-red-400">{p.setsLost}</div>
                <div className="text-center text-base text-white">{(p.winRate * 100).toFixed(0)}%</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderSlideContent = () => {
    const slideId = SLIDE_LABELS[displaySlide]?.id;
    switch (slideId) {
      case "leaderboard-top": return renderLeaderboardSlide(0, 10, "SINGLES TOP 10");
      case "leaderboard-bottom": return renderLeaderboardSlide(10, leaderboard.length, "SINGLES #11+");
      case "doubles": return renderDoublesSlide();
      case "results": return renderResultsSlide();
      default: return null;
    }
  };

  // Ribbon progress
  const ribbonStyle = useMemo(() => {
    const remaining = 1 - progress;
    const w = 1920, h = 1080;
    const perim = 2 * (w + h);
    const traveled = remaining * perim;
    const topEnd = Math.min(traveled / w, 1);
    const rightEnd = Math.max(0, Math.min((traveled - w) / h, 1));
    const bottomEnd = Math.max(0, Math.min((traveled - w - h) / w, 1));
    const leftEnd = Math.max(0, Math.min((traveled - 2 * w - h) / h, 1));
    return { topEnd, rightEnd, bottomEnd, leftEnd };
  }, [progress]);

  const ribbonColor = "#ff2d78";

  return (
    <div className="w-screen h-screen bg-[hsl(220,60%,8%)] overflow-hidden flex flex-col relative" style={{ aspectRatio: '16/9' }}>
      {/* Ribbon timer - neon pink */}
      <div className="absolute top-0 left-0 h-[2px] z-30" style={{ width: `${ribbonStyle.topEnd * 100}%`, backgroundColor: ribbonColor, boxShadow: `0 0 8px ${ribbonColor}, 0 0 16px ${ribbonColor}80` }} />
      <div className="absolute top-0 right-0 w-[2px] z-30" style={{ height: `${ribbonStyle.rightEnd * 100}%`, backgroundColor: ribbonColor, boxShadow: `0 0 8px ${ribbonColor}, 0 0 16px ${ribbonColor}80` }} />
      <div className="absolute bottom-0 right-0 h-[2px] z-30" style={{ width: `${ribbonStyle.bottomEnd * 100}%`, backgroundColor: ribbonColor, boxShadow: `0 0 8px ${ribbonColor}, 0 0 16px ${ribbonColor}80` }} />
      <div className="absolute bottom-0 left-0 w-[2px] z-30" style={{ height: `${ribbonStyle.leftEnd * 100}%`, backgroundColor: ribbonColor, boxShadow: `0 0 8px ${ribbonColor}, 0 0 16px ${ribbonColor}80` }} />

      {/* Navigation bar */}
      <div className="flex items-center justify-between px-6 py-2 z-20 flex-shrink-0 border-b border-[hsl(220,40%,15%)]">
        <div className="flex items-center gap-2">
          <PingPongIcon className="w-6 h-6 text-[#f7931a]" />
          <span className="text-white font-bold text-xl tracking-wide" style={{ fontFamily: 'Poppins, sans-serif' }}>
            Próspera Ping Pong League
          </span>
        </div>
        <div className="flex items-center gap-2">
          {SLIDE_LABELS.map((s, i) => (
            <button
              key={s.id}
              onClick={() => {
                setSlideDirection("out");
                setTimeout(() => {
                  setCurrentSlide(i);
                  setDisplaySlide(i);
                  setSlideDirection("in");
                  setTimeout(() => setSlideDirection("idle"), 400);
                }, 400);
              }}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                displaySlide === i
                  ? "bg-[#f7931a] text-[hsl(220,60%,8%)]"
                  : "text-[hsl(220,20%,55%)] hover:text-white hover:bg-white/10"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main content: full-screen slides */}
      <div className="flex-1 relative overflow-hidden">
        <div
          className={`absolute inset-0 transition-all duration-400 ease-in-out ${getSlideTransformClass()}`}
          style={{ transitionDuration: '400ms' }}
        >
          {renderSlideContent()}
        </div>
      </div>

      {/* QR Footer - bigger */}
      <div className="flex items-center justify-between px-6 py-3 border-t border-[hsl(220,40%,15%)] flex-shrink-0 z-20">
        {/* Left: Submit score QR */}
        <div className="flex items-center gap-4">
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent("https://games.thebitcoindistrict.com/pingpong#submitresult")}&format=svg&color=f7931a&bgcolor=0d1526`}
            alt="QR"
            className="w-48 h-48 rounded"
          />
          <div>
            <span className="text-[#f7931a] font-bold text-2xl block">Submit your score →</span>
            <span className="text-[hsl(220,20%,55%)] text-lg">games.thebitcoindistrict.com/pingpong</span>
          </div>
        </div>

        {/* Right: Telegram QR */}
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[#29b6f6] font-bold text-2xl block">Join Telegram chat!</span>
            <span className="text-[hsl(220,20%,55%)] text-lg">t.me/+JCe8KvCwL78yNjBk</span>
          </div>
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent("https://t.me/+JCe8KvCwL78yNjBk")}&format=svg&color=29b6f6&bgcolor=0d1526`}
            alt="Telegram QR"
            className="w-48 h-48 rounded"
          />
        </div>
      </div>
    </div>
  );
};

export default PingPongTV;

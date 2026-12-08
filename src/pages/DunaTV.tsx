import { useState, useEffect, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/lib/db";
import { calculateRankings, normalizeName, type Match } from "@/lib/pingpong-rankings";
import { calculateSuggestions } from "@/lib/pingpong-suggestions";
import { Trophy, History, Users, ScrollText } from "lucide-react";

const DUNA_CUTOFF = "2026-04-01T00:00:00Z";

const EXCLUDED_PLAYERS = [
  "Diana", "Dusan", "Shea", "Stew", "John Dale", "TJ", "Nick", "Daniel Thompson",
];

const BASE_PLAYERS = [
  "Adolfo", "Bedie", "Brian OO", "Cesar Foto", "Edward", "Gloria MM", "Ivan",
  "JJ Letnic", "Jose Campos", "Manu", "Max", "Mikhail", "Nelly P",
  "Steve", "Theo Wayan", "Tomek K"
];

type GameType = "pingpong" | "mariokart" | "rps";

const GAME_LABELS: Record<GameType, string> = {
  pingpong: "🏓 PING PONG",
  mariokart: "🏎️ MARIO KART",
  rps: "✊ ROCK PAPER SCISSORS",
};

const ALL_GAMES: GameType[] = ["pingpong", "mariokart", "rps"];

type SlideType = "leaderboard-top" | "leaderboard-bottom" | "results-suggestions" | "rules";
type SlideInfo = { id: string; label: string; game?: GameType; type: SlideType; durationMultiplier: number };

function buildSlides(): SlideInfo[] {
  const slides: SlideInfo[] = [];
  for (const g of ALL_GAMES) {
    slides.push({ id: `${g}-top`, label: `${GAME_LABELS[g]} Top 10`, game: g, type: "leaderboard-top", durationMultiplier: 2 });
    slides.push({ id: `${g}-bottom`, label: `${GAME_LABELS[g]} #11+`, game: g, type: "leaderboard-bottom", durationMultiplier: 2 });
    slides.push({ id: `${g}-results`, label: `${GAME_LABELS[g]} Results`, game: g, type: "results-suggestions", durationMultiplier: 1 });
  }
  slides.push({ id: "rules", label: "League Rules", type: "rules", durationMultiplier: 1 });
  return slides;
}

const ALL_SLIDES = buildSlides();

if (typeof window !== 'undefined') {
  setInterval(() => {
    document.dispatchEvent(new MouseEvent('mousemove'));
    window.scrollBy(0, 1);
    window.scrollBy(0, -1);
  }, 25000);
}

const isExcluded = (name: string) =>
  EXCLUDED_PLAYERS.some(e => normalizeName(e) === normalizeName(name));

const DunaTV = () => {
  const [searchParams] = useSearchParams();
  const baseDuration = (parseInt(searchParams.get("seconds") || "12") || 12) * 1000;
  const [currentSlide, setCurrentSlide] = useState(0);
  const [slideDirection, setSlideDirection] = useState<"in" | "out" | "idle">("idle");
  const [displaySlide, setDisplaySlide] = useState(0);
  const [progress, setProgress] = useState(0);

  const { data: allMatches = [] } = useQuery({
    queryKey: ["duna-tv-matches-all"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pingpong_matches")
        .select("*")
        .eq("is_test", false)
        .eq("accepted", true)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as (Match & { game_type?: string })[];
    },
    refetchInterval: 30000,
  });

  const PLAYERS = useMemo(() => {
    const allNames = new Set(BASE_PLAYERS);
    for (const m of allMatches) {
      const n1 = normalizeName(m.player1_name);
      const n2 = normalizeName(m.player2_name);
      if (!isExcluded(n1)) allNames.add(n1);
      if (!isExcluded(n2)) allNames.add(n2);
    }
    return Array.from(allNames).filter(n => !isExcluded(n)).sort();
  }, [allMatches]);

  const allPingpongMatches = useMemo(
    () => allMatches.filter(m => ((m as any).game_type || "pingpong") === "pingpong"),
    [allMatches]
  );

  const getGameDunaMatches = (game: GameType) =>
    allMatches.filter(m => {
      const gt = (m as any).game_type || "pingpong";
      return gt === game && m.created_at >= DUNA_CUTOFF &&
        !isExcluded(m.player1_name) && !isExcluded(m.player2_name);
    });

  const computeLeaderboard = (game: GameType) => {
    const dunaGameMatches = getGameDunaMatches(game);
    if (game === "pingpong") {
      const allRankings = calculateRankings(allPingpongMatches, PLAYERS);
      const eloMap: Record<string, number> = {};
      for (const r of allRankings) eloMap[r.name] = r.batchedElo;
      const dunaRankings = calculateRankings(dunaGameMatches, PLAYERS);
      const withElo = dunaRankings
        .map(r => ({ ...r, batchedElo: eloMap[r.name] ?? 1000 }))
        .sort((a, b) => b.finalScore - a.finalScore || b.batchedElo - a.batchedElo);
      const active = withElo.filter(p => p.opponentsFaced > 0);
      const inactive = withElo.filter(p => p.opponentsFaced === 0).slice(0, 5);
      return [...active, ...inactive];
    } else {
      const all = calculateRankings(dunaGameMatches, PLAYERS)
        .sort((a, b) => b.finalScore - a.finalScore || b.batchedElo - a.batchedElo);
      const active = all.filter(p => p.opponentsFaced > 0);
      const inactive = all.filter(p => p.opponentsFaced === 0).slice(0, 5);
      return [...active, ...inactive];
    }
  };

  const activeSlides = useMemo(() => {
    return ALL_SLIDES.filter(s => {
      if (s.type === "rules") return true;
      if (s.type === "leaderboard-bottom") {
        const lb = computeLeaderboard(s.game!);
        if (lb.length <= 10) return false;
      }
      return true;
    });
  }, [allMatches]);

  const effectiveSlides = activeSlides.length > 0 ? activeSlides : ALL_SLIDES.filter(s => s.type === "rules");

  const currentSlideDuration = useMemo(() => {
    const slide = effectiveSlides[currentSlide];
    return slide ? baseDuration * slide.durationMultiplier : baseDuration;
  }, [currentSlide, effectiveSlides, baseDuration]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSlideDirection("out");
      setTimeout(() => {
        setCurrentSlide(prev => {
          const next = (prev + 1) % effectiveSlides.length;
          setDisplaySlide(next);
          return next;
        });
        setSlideDirection("in");
        setTimeout(() => setSlideDirection("idle"), 400);
      }, 400);
    }, currentSlideDuration);
    return () => clearTimeout(timer);
  }, [currentSlide, effectiveSlides.length, currentSlideDuration]);

  useEffect(() => {
    setProgress(0);
    const start = Date.now();
    const duration = currentSlideDuration;
    const tick = () => {
      const elapsed = Date.now() - start;
      const pct = Math.min(elapsed / duration, 1);
      setProgress(pct);
      if (pct < 1) requestAnimationFrame(tick);
    };
    const raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [currentSlide, currentSlideDuration]);

  useEffect(() => {
    const link = document.querySelector("link[rel='icon']") as HTMLLinkElement;
    const originalHref = link?.href;
    if (link) {
      link.href = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎮</text></svg>";
    }
    return () => { if (link && originalHref) link.href = originalHref; };
  }, []);

  const getSlideTransformClass = () => {
    if (slideDirection === "out") return "translate-x-[-100%] opacity-0";
    if (slideDirection === "in") return "translate-x-0 opacity-100";
    return "translate-x-0 opacity-100";
  };

  const goToSlide = (i: number) => {
    setSlideDirection("out");
    setTimeout(() => {
      setCurrentSlide(i);
      setDisplaySlide(i);
      setSlideDirection("in");
      setTimeout(() => setSlideDirection("idle"), 400);
    }, 400);
  };

  const renderLeaderboardSlide = (game: GameType, startIdx: number, endIdx: number, title: string) => {
    const leaderboard = computeLeaderboard(game);
    const entries = leaderboard.slice(startIdx, endIdx);
    if (entries.length === 0) {
      return (
        <div className="w-full h-full flex items-center justify-center">
          <p className="text-[hsl(220,20%,55%)] text-2xl">{GAME_LABELS[game]} — No results yet</p>
        </div>
      );
    }
    return (
      <div className="w-full h-full flex flex-col justify-center px-8 py-4">
        <div className="flex items-center gap-2 mb-3">
          <Trophy className="w-8 h-8 text-[#fdb327]" />
          <h2 className="text-3xl font-bold text-white tracking-wider" style={{ fontFamily: 'Poppins, sans-serif' }}>
            {GAME_LABELS[game]} — {title}
          </h2>
        </div>
        <div className="grid gap-x-1 text-[hsl(220,20%,55%)] text-sm font-semibold uppercase mb-1"
          style={{ gridTemplateColumns: '40px 1fr 75px 55px 55px 55px 60px 60px 60px 75px' }}>
          <div className="px-1">#</div>
          <div className="px-1">Player</div>
          <div className="text-center">Elo</div>
          <div className="text-center">OF</div>
          <div className="text-center">S+</div>
          <div className="text-center">S−</div>
          <div className="text-center">WR%</div>
          <div className="text-center">OWR</div>
          <div className="text-center">DWR</div>
          <div className="text-center">W-Score</div>
        </div>
        <div className="flex-1 flex flex-col justify-center">
          {entries.map((p, i) => {
            const rank = startIdx + i + 1;
            const isTop3 = rank <= 3;
            return (
              <div key={p.name} className={`grid gap-x-1 items-center py-2 border-b border-[hsl(220,40%,15%)] ${isTop3 ? 'bg-white/[0.04]' : ''}`}
                style={{ gridTemplateColumns: '40px 1fr 75px 55px 55px 55px 60px 60px 60px 75px' }}>
                <div className="px-1 text-lg font-bold"><span className={isTop3 ? 'text-[#fdb327]' : 'text-[hsl(220,20%,55%)]'}>{rank}</span></div>
                <div className={`px-1 text-lg font-semibold truncate ${isTop3 ? 'text-white' : 'text-[hsl(220,20%,70%)]'}`}>{p.name}</div>
                <div className="text-center text-lg font-bold text-[#f7931a]">{p.batchedElo}</div>
                <div className="text-center text-base text-[hsl(220,20%,65%)]">{p.opponentsFaced}</div>
                <div className="text-center text-base text-green-400">{p.setsWon}</div>
                <div className="text-center text-base text-red-400">{p.setsLost}</div>
                <div className="text-center text-base text-white">{(p.winRate * 100).toFixed(0)}%</div>
                <div className="text-center text-base text-[hsl(220,20%,65%)]">{(p.opponentAvgWinRate * 100).toFixed(0)}%</div>
                <div className="text-center text-base text-[hsl(220,20%,65%)]">{(p.beatenOpponentAvgWinRate * 100).toFixed(0)}%</div>
                <div className="text-center text-lg font-bold text-[#fdb327]">{p.finalScore.toFixed(1)}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderResultsSuggestionsSlide = (game: GameType) => {
    const dunaMatches = getGameDunaMatches(game);
    const recent = dunaMatches.slice(0, 10);
    const leaderboard = computeLeaderboard(game);
    const suggestions = calculateSuggestions(leaderboard, dunaMatches);

    return (
      <div className="w-full h-full flex items-center justify-center">
        <div className="flex gap-6 px-8 py-4 w-full max-w-[1800px]">
          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex items-center gap-3 mb-3">
              <History className="w-6 h-6 text-[#f7931a]" />
              <h2 className="text-2xl font-bold text-white tracking-wider" style={{ fontFamily: 'Poppins, sans-serif' }}>
                {GAME_LABELS[game]} — RECENT RESULTS
              </h2>
            </div>
            <div className="flex flex-col gap-0.5 flex-1">
              {recent.length === 0 ? (
                <div className="text-center text-[hsl(220,20%,55%)] py-8 text-lg">No results yet</div>
              ) : recent.map((m) => {
                const p1Won = m.player1_sets > m.player2_sets;
                const dt = new Date(m.created_at);
                return (
                  <div key={m.id} className="grid items-center py-1 border-b border-[hsl(220,40%,15%)]"
                    style={{ gridTemplateColumns: '1fr 70px 1fr 100px' }}>
                    <div className={`text-right text-sm px-2 ${p1Won ? 'font-bold text-[#f7931a]' : 'text-[hsl(220,20%,65%)]'}`}>{m.player1_name}</div>
                    <div className="text-center font-mono font-bold text-base text-white">{m.player1_sets} – {m.player2_sets}</div>
                    <div className={`text-sm px-2 ${!p1Won ? 'font-bold text-[#f7931a]' : 'text-[hsl(220,20%,65%)]'}`}>{m.player2_name}</div>
                    <div className="text-right text-xs text-[hsl(220,20%,45%)]">{dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="w-[380px] flex flex-col min-w-0">
            <div className="flex items-center gap-3 mb-3">
              <Users className="w-6 h-6 text-[#29b6f6]" />
              <h2 className="text-2xl font-bold text-white tracking-wider" style={{ fontFamily: 'Poppins, sans-serif' }}>
                SUGGESTED NEXT
              </h2>
            </div>
            <div className="flex flex-col gap-0.5 flex-1 overflow-hidden">
              {suggestions.filter(s => s.suggestions.length > 0).slice(0, 10).map(ps => (
                <div key={ps.player} className="py-1 border-b border-[hsl(220,40%,15%)]">
                  <span className="text-sm font-semibold text-white">{ps.player}</span>
                  <span className="text-xs text-[hsl(220,20%,55%)] ml-2">
                    → {ps.suggestions.map(s => s.opponent).join(", ")}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderRulesSlide = () => (
    <div className="w-full h-full flex items-center justify-center px-16">
      <div className="max-w-2xl">
        <div className="flex items-center gap-3 mb-6">
          <ScrollText className="w-10 h-10 text-[#fdb327]" />
          <h2 className="text-4xl font-bold text-white tracking-wider" style={{ fontFamily: 'Poppins, sans-serif' }}>
            LEAGUE RULES
          </h2>
        </div>
        <ul className="space-y-4 text-xl text-[hsl(220,20%,75%)]">
          <li className="flex items-start gap-3"><span className="text-[#f7931a] font-bold mt-0.5">•</span> Play anyone, anytime.</li>
          <li className="flex items-start gap-3"><span className="text-[#f7931a] font-bold mt-0.5">•</span> Report results at the league URL.</li>
          <li className="flex items-start gap-3"><span className="text-[#f7931a] font-bold mt-0.5">•</span> Try to play every opponent at least once.</li>
          <li className="flex items-start gap-3"><span className="text-[#f7931a] font-bold mt-0.5">•</span> Against the same opponent, only the first 4 matches per game count.</li>
          <li className="flex items-start gap-3"><span className="text-[#f7931a] font-bold mt-0.5">•</span> Rankings are based on <span className="text-white font-semibold">W-Score</span> = WR% + 25% × OWR + 50% × DWR.</li>
          <li className="flex items-start gap-3 text-base text-[hsl(220,20%,55%)] mt-2">
            <span className="text-[hsl(220,20%,40%)] font-bold mt-0.5">ℹ</span>
            WR% = your win rate · OWR = average win rate of opponents you faced · DWR = average win rate of opponents you defeated
          </li>
        </ul>
      </div>
    </div>
  );

  const renderSlideContent = () => {
    const slide = effectiveSlides[displaySlide];
    if (!slide) return null;
    switch (slide.type) {
      case "leaderboard-top": return renderLeaderboardSlide(slide.game!, 0, 10, "TOP 10");
      case "leaderboard-bottom": return renderLeaderboardSlide(slide.game!, 10, 999, "#11+");
      case "results-suggestions": return renderResultsSuggestionsSlide(slide.game!);
      case "rules": return renderRulesSlide();
      default: return null;
    }
  };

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
      {/* Ribbon border */}
      <div className="absolute top-0 left-0 h-[2px] z-30" style={{ width: `${ribbonStyle.topEnd * 100}%`, backgroundColor: ribbonColor, boxShadow: `0 0 8px ${ribbonColor}, 0 0 16px ${ribbonColor}80` }} />
      <div className="absolute top-0 right-0 w-[2px] z-30" style={{ height: `${ribbonStyle.rightEnd * 100}%`, backgroundColor: ribbonColor, boxShadow: `0 0 8px ${ribbonColor}, 0 0 16px ${ribbonColor}80` }} />
      <div className="absolute bottom-0 right-0 h-[2px] z-30" style={{ width: `${ribbonStyle.bottomEnd * 100}%`, backgroundColor: ribbonColor, boxShadow: `0 0 8px ${ribbonColor}, 0 0 16px ${ribbonColor}80` }} />
      <div className="absolute bottom-0 left-0 w-[2px] z-30" style={{ height: `${ribbonStyle.leftEnd * 100}%`, backgroundColor: ribbonColor, boxShadow: `0 0 8px ${ribbonColor}, 0 0 16px ${ribbonColor}80` }} />

      {/* Top bar with navigation */}
      <div className="flex items-center justify-between px-6 py-2 z-20 flex-shrink-0 border-b border-[hsl(220,40%,15%)]">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎮</span>
          <span className="text-white font-bold text-xl tracking-wide" style={{ fontFamily: 'Poppins, sans-serif' }}>Duna Games League</span>
        </div>
        <div className="flex items-center gap-2">
          {ALL_GAMES.map(g => {
            const currentGame = effectiveSlides[displaySlide]?.game;
            const isActive = currentGame === g;
            const firstIdx = effectiveSlides.findIndex(s => s.game === g);
            return (
              <button
                key={g}
                onClick={() => firstIdx >= 0 && goToSlide(firstIdx)}
                className={`px-3 py-1 rounded text-sm font-semibold transition-colors whitespace-nowrap ${
                  isActive
                    ? "bg-[#f7931a] text-[hsl(220,60%,8%)]"
                    : "bg-white/10 text-[hsl(220,20%,55%)] hover:bg-white/20 hover:text-white"
                }`}
              >
                {GAME_LABELS[g]}
              </button>
            );
          })}
          <button
            onClick={() => { const ri = effectiveSlides.findIndex(s => s.type === "rules"); if (ri >= 0) goToSlide(ri); }}
            className={`px-3 py-1 rounded text-sm font-semibold transition-colors whitespace-nowrap ${
              effectiveSlides[displaySlide]?.type === "rules"
                ? "bg-[#f7931a] text-[hsl(220,60%,8%)]"
                : "bg-white/10 text-[hsl(220,20%,55%)] hover:bg-white/20 hover:text-white"
            }`}
          >
            📜 RULES
          </button>
        </div>
      </div>

      {/* Slide content - centered vertically */}
      <div className="flex-1 relative overflow-hidden">
        <div className={`absolute inset-0 flex items-center justify-center transition-all duration-400 ease-in-out ${getSlideTransformClass()}`} style={{ transitionDuration: '400ms' }}>
          {renderSlideContent()}
        </div>
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between px-6 py-3 border-t border-[hsl(220,40%,15%)] flex-shrink-0 z-20">
        <div className="flex items-center gap-4">
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent("https://games.thebitcoindistrict.com/duna#submitresult")}&format=svg&color=f7931a&bgcolor=0d1526`}
            alt="QR"
            className="w-32 h-32 rounded"
          />
          <div>
            <span className="text-[#f7931a] font-bold text-2xl block">Submit your score →</span>
            <span className="text-[hsl(220,20%,55%)] text-lg">games.thebitcoindistrict.com/duna</span>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <span className="text-[#29b6f6] font-bold text-2xl block">Join Telegram chat!</span>
            <span className="text-[hsl(220,20%,55%)] text-lg">t.me/+JCe8KvCwL78yNjBk</span>
          </div>
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=${encodeURIComponent("https://t.me/+JCe8KvCwL78yNjBk")}&format=svg&color=29b6f6&bgcolor=0d1526`}
            alt="Telegram QR"
            className="w-32 h-32 rounded"
          />
        </div>
      </div>
    </div>
  );
};

export default DunaTV;

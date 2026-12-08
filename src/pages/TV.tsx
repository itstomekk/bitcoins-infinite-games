import { useState, useEffect, useRef, useMemo } from "react";
import { Spade, Car, Dice5, Hand, Code, Mountain, Circle, Sailboat, Mic, Trophy, Medal, Mail } from "lucide-react";
import { SnakeIcon, PingPongIcon, ChessKnightIcon } from "@/components/icons";
import BitcoinIcon from "@/components/BitcoinIcon";
import { supabase } from "@/lib/db";
import { games, accentColors } from "@/data/games";
import { calculateRankings, type Match } from "@/lib/pingpong-rankings";
import gamesBanner from "@/assets/games-banner.png";

// Prevent screensaver by simulating activity
if (typeof window !== 'undefined') {
  setInterval(() => {
    document.dispatchEvent(new MouseEvent('mousemove'));
    window.scrollBy(0, 1);
    window.scrollBy(0, -1);
  }, 25000);
}

const PLAYERS = [
  "Adolfo", "Bedie", "Brian OO", "Cesar Foto", "Daniel Thompson", "Edward", "Gloria MM", "Ivan",
  "JJ Letnic", "John Dale", "Jose Campos", "Manu", "Max", "Mikhail", "Nelly P", "Nick",
  "Stew", "Steve", "Theo Wayan", "TJ", "Tomek K"
];

const ICON_MAP_LARGE: Record<string, React.ReactNode> = {
  Spade: <Spade className="w-48 h-48" />,
  PingPong: <PingPongIcon className="w-48 h-48" />,
  Car: <Car className="w-48 h-48" />,
  Mountain: <Mountain className="w-48 h-48" />,
  Code: <Code className="w-48 h-48" />,
  Dice5: <Dice5 className="w-48 h-48" />,
  Circle: <Circle className="w-48 h-48" />,
  Snake: <SnakeIcon className="w-48 h-48" />,
  Hand: <Hand className="w-48 h-48" />,
  Sailboat: <Sailboat className="w-48 h-48" />,
  Mic: <Mic className="w-48 h-48" />,
  ChessKnight: <ChessKnightIcon className="w-48 h-48" />,
};

// Exclude poker and blockheight
const EXCLUDED_SLUGS = ["poker", "blockheight", "dicemine"];

const GAME_KEYS = [
  "poker", "pingpong", "speedway", "blockheight", "vibecoding",
  "dicemine", "perfectcircle", "chainduel", "rps", "sail", "chess", "openmic",
];

const GAME_ICONS_SMALL: Record<string, React.ReactNode> = {
  poker: <Spade className="w-3.5 h-3.5" />,
  pingpong: <PingPongIcon className="w-3.5 h-3.5" />,
  speedway: <Car className="w-3.5 h-3.5" />,
  blockheight: <Mountain className="w-3.5 h-3.5" />,
  vibecoding: <Code className="w-3.5 h-3.5" />,
  dicemine: <Dice5 className="w-3.5 h-3.5" />,
  perfectcircle: <Circle className="w-3.5 h-3.5" />,
  chainduel: <SnakeIcon className="w-3.5 h-3.5" />,
  rps: <Hand className="w-3.5 h-3.5" />,
  sail: <Sailboat className="w-3.5 h-3.5" />,
  chess: <ChessKnightIcon className="w-3.5 h-3.5" />,
  openmic: <Mic className="w-3.5 h-3.5" />,
};

const PRIZES = [
  5000000, 3295000, 2621000, 2083000, 1657000,
  1317000, 1046000, 830000, 658000, 520000,
];

interface LeaderboardEntry {
  rank: number;
  player: string;
  email: string;
  total: number;
  prize: number;
  scores: Record<string, number>;
}

type Slide =
  | { type: "welcome" }
  | { type: "banner" }
  | { type: "telegram" }
  | { type: "game"; index: number }
  | { type: "leaderboard" }
  | { type: "pingpong-leaderboard" }
  | { type: "video" };

const SLIDE_DURATION = 12000;
const VIDEO_SLIDE_DURATION = 30000; // 30s for video slide
const YOUTUBE_VIDEO_ID = "wyXOWG_VoNo";

function buildSlideSequence(): Slide[] {
  const slides: Slide[] = [];
  const technical: Slide[] = [
    { type: "welcome" },
    { type: "leaderboard" },
    { type: "banner" },
    { type: "telegram" },
  ];

  // Filter out excluded games
  const filteredGames = games
    .map((g, i) => ({ game: g, originalIndex: i }))
    .filter(({ game }) => !EXCLUDED_SLUGS.includes(game.slug));

  let techIdx = 0;
  for (let i = 0; i < filteredGames.length; i++) {
    if (i % 3 === 0 && techIdx < technical.length) {
      slides.push(technical[techIdx]);
      techIdx++;
    }
    slides.push({ type: "game", index: filteredGames[i].originalIndex });
    // Insert pingpong leaderboard after pingpong game slide
    if (filteredGames[i].game.slug === "pingpong") {
      slides.push({ type: "pingpong-leaderboard" });
    }
  }
  while (techIdx < technical.length) {
    slides.push(technical[techIdx]);
    techIdx++;
  }
  slides.push({ type: "video" });
  slides.push({ type: "leaderboard" });
  return slides;
}

const medalColors = ["#fdb327", "#c0c0c0", "#cd7f32"];

const TVPage = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [slideDirection, setSlideDirection] = useState<"in" | "out" | "idle">("idle");
  const [displaySlide, setDisplaySlide] = useState(0);
  const slidesRef = useRef<Slide[]>(buildSlideSequence());
  const slides = slidesRef.current;
  const totalSlides = slides.length;

  // Ping pong matches for leaderboard
  const [ppMatches, setPpMatches] = useState<Match[]>([]);
  const ppLeaderboard = useMemo(() => calculateRankings(ppMatches, PLAYERS), [ppMatches]);

  const formatSats = (n: number) => {
    if (n >= 1000000) return `${(n / 1000000).toFixed(1)}M`;
    if (n >= 1000) return `${Math.round(n / 1000)}k`;
    return String(n);
  };

  // Fetch champions leaderboard
  useEffect(() => {
    const fetchLeaderboard = async () => {
      try {
        const { data, error } = await supabase.functions.invoke("get-leaderboard");
        if (error) throw error;
        setLeaderboard(data || []);
      } catch (err) {
        console.error("Failed to fetch leaderboard:", err);
      }
    };
    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 60000);
    return () => clearInterval(interval);
  }, []);

  // Fetch ping pong matches
  useEffect(() => {
    const fetch = async () => {
      const { data } = await supabase
        .from("pingpong_matches")
        .select("*")
        .eq("is_test", false)
        .eq("accepted", true)
        .order("created_at", { ascending: false });
      if (data) setPpMatches(data as Match[]);
    };
    fetch();
    const interval = setInterval(fetch, 60000);
    return () => clearInterval(interval);
  }, []);

  // Slide rotation with variable duration
  useEffect(() => {
    const currentSlideData = slides[currentSlide];
    const duration = currentSlideData?.type === "video" ? VIDEO_SLIDE_DURATION : SLIDE_DURATION;
    
    const timer = setTimeout(() => {
      setSlideDirection("out");
      setTimeout(() => {
        setCurrentSlide((prev) => {
          const next = (prev + 1) % totalSlides;
          setDisplaySlide(next);
          return next;
        });
        setSlideDirection("in");
        setTimeout(() => {
          setSlideDirection("idle");
        }, 400);
      }, 400);
    }, duration);
    return () => clearTimeout(timer);
  }, [currentSlide, totalSlides, slides]);

  useEffect(() => {
    setDisplaySlide(0);
    setSlideDirection("idle");
  }, []);

  const slide = slides[displaySlide];
  const isBannerSlide = slide?.type === "banner";
  const isVideoSlide = slide?.type === "video";
  const hideHeader = isBannerSlide || isVideoSlide;

  const getSlideTransformClass = () => {
    if (slideDirection === "out") return "translate-x-[-100%] opacity-0";
    if (slideDirection === "in") return "translate-x-0 opacity-100";
    return "translate-x-0 opacity-100";
  };

  const renderPingPongLeaderboard = () => {
    const entries = ppLeaderboard.slice(0, 10);
    return (
      <div className="w-full h-full flex flex-col px-10 pt-4 pb-6">
        <div className="flex items-center justify-center gap-4 mb-4 mt-2">
          <PingPongIcon className="w-10 h-10 text-[#fb8c27]" />
          <h1 className="text-4xl font-bold text-white tracking-wider" style={{ fontFamily: 'Poppins, sans-serif' }}>
            🏓 PING PONG LEADERBOARD
          </h1>
          <PingPongIcon className="w-10 h-10 text-[#fb8c27]" />
        </div>

        <div className="flex-1 overflow-hidden">
          <div className="grid gap-x-1 text-[hsl(220,20%,55%)] text-[11px] font-semibold uppercase mb-1"
            style={{ gridTemplateColumns: '40px 1fr 60px 60px 60px 60px 80px' }}>
            <div className="px-1">#</div>
            <div className="px-1">Player</div>
            <div className="text-center">OF</div>
            <div className="text-center">WR%</div>
            <div className="text-center">OWR</div>
            <div className="text-center">Elo</div>
            <div className="text-right px-1">W-Score</div>
          </div>

          {entries.map((p, i) => {
            const rank = i + 1;
            const isTop3 = rank <= 3;
            return (
              <div
                key={p.name}
                className={`grid gap-x-1 items-center py-2 border-b border-[hsl(220,40%,15%)] ${isTop3 ? 'bg-white/[0.04]' : ''} ${rank === 8 ? 'border-b-2 border-b-[#f7931a]/40' : ''}`}
                style={{ gridTemplateColumns: '40px 1fr 60px 60px 60px 60px 80px' }}
              >
                <div className="px-1 text-base font-bold flex items-center">
                  {isTop3 ? (
                    <span className="flex items-center gap-1">
                      <Medal className="w-5 h-5" style={{ color: medalColors[rank - 1] }} />
                      <span style={{ color: medalColors[rank - 1] }}>{rank}</span>
                    </span>
                  ) : (
                    <span className="text-[hsl(220,20%,55%)]">{rank}</span>
                  )}
                </div>
                <div className={`px-1 text-base font-semibold truncate ${isTop3 ? 'text-white' : 'text-[hsl(220,20%,70%)]'}`}>
                  {p.name}
                </div>
                <div className="text-center text-sm text-[hsl(220,20%,65%)]">{p.opponentsFaced}</div>
                <div className="text-center text-sm text-white">{(p.winRate * 100).toFixed(0)}%</div>
                <div className="text-center text-sm text-[hsl(220,20%,65%)]">{(p.opponentAvgWinRate * 100).toFixed(0)}%</div>
                <div className="text-center text-sm font-mono text-[hsl(220,20%,65%)]">{p.batchedElo}</div>
                <div className="text-right px-1 text-base font-bold text-[#f7931a]">{p.finalScore}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderVideoSlide = () => (
    <div className="w-full h-full bg-black">
      <iframe
        src={`https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=1&mute=1&controls=0&showinfo=0&rel=0&loop=1&playlist=${YOUTUBE_VIDEO_ID}&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0&playsinline=1&enablejsapi=1&start=0`}
        className="w-full h-full border-0"
        allow="autoplay; encrypted-media"
        allowFullScreen={false}
        title="Bitcoin Games Video"
      />
    </div>
  );

  const renderSlideContent = () => {
    if (!slide) return null;

    switch (slide.type) {
      case "welcome":
        return (
          <div className="w-full h-full flex items-center justify-center relative">
            <div className="relative z-10 flex flex-col items-center text-center gap-8">
              <BitcoinIcon className="w-28 h-28 text-[#f7931a]" />
              <h1 className="text-7xl font-bold text-white tracking-tight" style={{ fontFamily: 'Poppins, sans-serif' }}>
                Bitcoins @ Infinite Games
              </h1>
              <p className="text-3xl text-[hsl(220,20%,75%)]">
                March 4–22 · Próspera, Roatán
              </p>
              <div className="flex items-center gap-3 mt-4">
                <span className="text-[#f7931a] font-bold text-2xl">Over 2.5 BTC in prizes</span>
              </div>
              <div className="flex items-center gap-6 mt-6">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=https://games.thebitcoindistrict.com&format=svg&color=f7931a&bgcolor=0d1526`}
                  alt="QR"
                  className="w-40 h-40 rounded-lg"
                />
                <span className="text-[hsl(220,20%,65%)] text-xl">games.thebitcoindistrict.com</span>
              </div>
            </div>
            <div
              className="absolute inset-0 opacity-15"
              style={{ background: 'radial-gradient(ellipse at center, #f7931a40 0%, transparent 70%)' }}
            />
          </div>
        );

      case "banner":
        return (
          <div className="w-full h-full flex items-center justify-center">
            <img src={gamesBanner} alt="Infinite Games" className="w-full h-full object-cover" />
          </div>
        );

      case "telegram":
        return (
          <div className="w-full h-full flex items-center justify-center relative">
            <div className="relative z-10 flex flex-col items-center text-center gap-8">
              <div className="w-32 h-32 rounded-full bg-[#0088cc] flex items-center justify-center">
                <svg viewBox="0 0 24 24" className="w-20 h-20 text-white fill-current">
                  <path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/>
                </svg>
              </div>
              <h1 className="text-6xl font-bold text-white" style={{ fontFamily: 'Poppins, sans-serif' }}>
                Join our Telegram
              </h1>
              <p className="text-2xl text-[hsl(220,20%,75%)] max-w-2xl">
                Sign-ups, updates, and all the action — join the Bitcoin Games group
              </p>
              <div className="flex items-center gap-8 mt-4">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=400x400&data=https://t.me/+JCe8KvCwL78yNjBk&format=svg&color=0088cc&bgcolor=0d1526`}
                  alt="Telegram QR"
                  className="w-48 h-48 rounded-xl"
                />
                <div className="flex flex-col items-start gap-2">
                  <span className="text-[#0088cc] font-bold text-xl">Scan to join</span>
                  <span className="text-[hsl(220,20%,55%)] text-lg">t.me/+JCe8KvCwL78yNjBk</span>
                </div>
              </div>
            </div>
            <div
              className="absolute inset-0 opacity-10"
              style={{ background: 'radial-gradient(ellipse at center, #0088cc40 0%, transparent 70%)' }}
            />
          </div>
        );

      case "game": {
        const game = games[slide.index];
        const color = accentColors[slide.index] || "#f7931a";
        const icon = ICON_MAP_LARGE[game.iconName];
        return (
          <div className="w-full h-full flex items-stretch relative">
            <div
              className="absolute inset-0 opacity-20"
              style={{ background: `radial-gradient(ellipse at 30% center, ${color}40 0%, transparent 70%)` }}
            />
            <div className="w-[40%] flex items-center justify-center relative z-10" style={{ color }}>
              {icon}
            </div>
            <div className="w-[60%] flex flex-col justify-center pr-16 relative z-10">
              <div
                className="px-6 py-2 rounded-full text-lg font-bold mb-6 border self-start"
                style={{ backgroundColor: `${color}15`, borderColor: `${color}40`, color }}
              >
                {game.month} {game.day}
              </div>
              <h1 className="text-6xl font-bold mb-4 tracking-tight" style={{ fontFamily: 'Poppins, sans-serif', color }}>
                {game.title}
              </h1>
              <p className="text-2xl text-[hsl(220,20%,75%)] leading-relaxed max-w-2xl mb-4">
                {game.description}
              </p>
              {game.details.format && (
                <span className="text-lg text-[hsl(220,20%,55%)]">{game.details.format}</span>
              )}
            </div>
          </div>
        );
      }

      case "pingpong-leaderboard":
        return renderPingPongLeaderboard();

      case "video":
        return renderVideoSlide();

      case "leaderboard":
        return (
          <div className="w-full h-full flex flex-col px-10 pt-4 pb-6">
            <div className="flex items-center justify-center gap-4 mb-4 mt-2">
              <Trophy className="w-10 h-10 text-[#fdb327]" />
              <h1 className="text-4xl font-bold text-white tracking-wider" style={{ fontFamily: 'Poppins, sans-serif' }}>
                BITCOIN CHAMPIONSLIST
              </h1>
              <Trophy className="w-10 h-10 text-[#fdb327]" />
            </div>

            <div className="flex-1 overflow-hidden">
              <div className="grid gap-x-1 text-[hsl(220,20%,55%)] text-[11px] font-semibold uppercase mb-1"
                style={{ gridTemplateColumns: '40px 1fr 70px 28px repeat(12, 28px) 60px' }}>
                <div className="px-1">#</div>
                <div className="px-1">Player</div>
                <div className="px-1 text-right">💰 Prize</div>
                <div className="flex items-center justify-center" title="signup">
                  <Mail className="w-3.5 h-3.5" />
                </div>
                {GAME_KEYS.map(k => (
                  <div key={k} className="flex items-center justify-center" title={k}>
                    {GAME_ICONS_SMALL[k]}
                  </div>
                ))}
                <div className="px-1 text-right">Total</div>
              </div>

              {leaderboard.slice(0, 10).map((entry) => (
                <div
                  key={entry.rank}
                  className={`grid gap-x-1 items-center py-1.5 border-b border-[hsl(220,40%,15%)] ${entry.rank <= 3 ? 'bg-white/[0.03]' : ''}`}
                  style={{ gridTemplateColumns: '40px 1fr 70px 28px repeat(12, 28px) 60px' }}
                >
                  <div className="px-1 text-base font-bold flex items-center">
                    {entry.rank <= 3 ? (
                      <span className="flex items-center gap-1">
                        <Medal className="w-4 h-4" style={{ color: medalColors[entry.rank - 1] }} />
                        <span style={{ color: medalColors[entry.rank - 1] }}>{entry.rank}</span>
                      </span>
                    ) : (
                      <span className="text-[hsl(220,20%,55%)]">{entry.rank}</span>
                    )}
                  </div>
                  <div className={`px-1 text-sm font-semibold truncate ${entry.rank <= 3 ? 'text-white' : 'text-[hsl(220,20%,65%)]'}`}>
                    {entry.player}
                  </div>
                  <div className="px-1 text-sm text-[#f7931a] font-bold text-right">
                    {formatSats(entry.prize)}
                  </div>
                  <div className="text-center text-xs text-white">
                    {entry.scores?.signup || 5}
                  </div>
                  {GAME_KEYS.map(k => {
                    const val = entry.scores?.[k] || 0;
                    return (
                      <div key={k} className={`text-center text-xs ${val > 0 ? 'text-white' : 'text-[hsl(220,20%,25%)]'}`}>
                        {val || '·'}
                      </div>
                    );
                  })}
                  <div className="px-1 text-base font-bold text-right text-white">
                    {entry.total}
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
    }
  };

  // Preload YouTube video iframe (hidden)
  const isVideoUpcoming = useMemo(() => {
    const nextSlide = (currentSlide + 1) % totalSlides;
    const nextNext = (currentSlide + 2) % totalSlides;
    return slides[nextSlide]?.type === "video" || slides[nextNext]?.type === "video";
  }, [currentSlide, totalSlides, slides]);

  return (
    <div className="w-screen h-screen bg-[hsl(220,60%,8%)] overflow-hidden flex flex-col relative" style={{ aspectRatio: '16/9' }}>
      {/* Preload video iframe (hidden, 2 slides before) */}
      {isVideoUpcoming && !isVideoSlide && (
        <iframe
          src={`https://www.youtube.com/embed/${YOUTUBE_VIDEO_ID}?autoplay=0&mute=1&controls=0&showinfo=0&rel=0&modestbranding=1&iv_load_policy=3&playsinline=1&enablejsapi=1`}
          className="absolute w-0 h-0 opacity-0 pointer-events-none"
          allow="autoplay; encrypted-media"
          title="Preload video"
        />
      )}

      {/* Persistent Header — hidden on banner and video slides */}
      {!hideHeader && (
        <div className="flex items-center justify-between px-10 py-4 z-20 flex-shrink-0">
          <div className="flex items-center gap-4">
            <BitcoinIcon className="w-9 h-9 text-[#f7931a]" />
            <div className="flex flex-col">
              <span className="text-white font-bold text-3xl tracking-wide" style={{ fontFamily: 'Poppins, sans-serif' }}>
                Bitcoins @ Infinite Games
              </span>
              <span className="text-[hsl(220,20%,65%)] text-base">
                join, have fun, win prizes!
              </span>
            </div>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex flex-col items-end">
              <span className="text-[#f7931a] font-bold text-lg">Over 2.5 BTC in prizes</span>
              <span className="text-[hsl(220,20%,55%)] text-sm">Leave your email to sign up</span>
            </div>
            <img
              src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=https://games.thebitcoindistrict.com&format=svg&color=f7931a&bgcolor=0d1526`}
              alt="QR"
              className="w-36 h-36 rounded"
            />
          </div>
        </div>
      )}

      {/* Slide content area */}
      <div className="flex-1 overflow-hidden relative">
        <div
          className={`absolute inset-0 transition-all duration-400 ease-in-out ${getSlideTransformClass()}`}
          style={{ transitionDuration: '400ms' }}
        >
          {renderSlideContent()}
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1 bg-[hsl(220,40%,15%)] flex-shrink-0">
        <div
          className="h-full bg-[#f7931a]"
          style={{ animation: `progress ${slide?.type === "video" ? VIDEO_SLIDE_DURATION : SLIDE_DURATION}ms linear` }}
          key={currentSlide}
        />
      </div>

      {/* Slide indicator dots */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1">
        {slides.map((_, i) => (
          <div
            key={i}
            className={`w-1.5 h-1.5 rounded-full transition-all ${i === currentSlide ? 'bg-white scale-125' : 'bg-white/15'}`}
          />
        ))}
      </div>

      <style>{`
        @keyframes progress {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </div>
  );
};

export default TVPage;

import { useNavigate, useLocation } from "react-router-dom";
import { useEffect, useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Helmet } from "react-helmet-async";
import { Gamepad2, Calendar, Clock, MapPin, ExternalLink, Trophy, Medal } from "lucide-react";
import { getGameBySlug, accentColors, games } from "@/data/games";
import GameIcon from "@/components/GameIcon";
import { supabase } from "@/lib/db";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";

const SECTION_IDS = [
  { id: "info", label: "Info" },
  { id: "leaderboard", label: "Leaderboard" },
];

const medalColors = ["#fdb327", "#c0c0c0", "#cd7f32"];

interface LeaderboardEntry {
  rank: number;
  player: string;
  email: string;
  prize: number;
  scores: Record<string, number>;
  total: number;
}

const GameLeaderboardPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const slug = location.pathname.replace("/", "");
  const [activeSection, setActiveSection] = useState("info");

  const game = slug ? getGameBySlug(slug) : undefined;
  const gameIndex = games.findIndex((g) => g.slug === slug);
  const accentColor = accentColors[gameIndex] || accentColors[0];

  const { data: leaderboard = [], isLoading } = useQuery({
    queryKey: ["game-leaderboard", slug],
    queryFn: async () => {
      const { data, error } = await supabase.functions.invoke("get-leaderboard");
      if (error) throw error;
      return (data || []) as LeaderboardEntry[];
    },
    enabled: !!slug,
  });

  // Filter and sort by this game's points
  const gameLeaderboard = useMemo(() => {
    if (!slug) return [];
    return leaderboard
      .filter((e) => (e.scores[slug] || 0) > 0)
      .sort((a, b) => (b.scores[slug] || 0) - (a.scores[slug] || 0))
      .map((e, i) => ({ ...e, gameRank: i + 1, gamePoints: e.scores[slug] || 0 }));
  }, [leaderboard, slug]);

  // Stats
  const stats = useMemo(() => {
    if (gameLeaderboard.length === 0) return null;
    const points = gameLeaderboard.map((e) => e.gamePoints);
    const totalParticipants = gameLeaderboard.length;
    const topScore = points[0] || 0;
    const avgScore = Math.round(points.reduce((a, b) => a + b, 0) / totalParticipants);
    const placedPlayers = gameLeaderboard.filter((e) => e.gamePoints > 21).length;
    return { totalParticipants, topScore, avgScore, placedPlayers };
  }, [gameLeaderboard]);

  useEffect(() => {
    const handleScroll = () => {
      for (const s of [...SECTION_IDS].reverse()) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= 80) {
          setActiveSection(s.id);
          break;
        }
      }
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  if (!game) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h1 className="font-display text-3xl font-bold text-foreground mb-4">Game not found</h1>
          <button onClick={() => navigate("/")} className="text-primary hover:underline">
            ← Back to games
          </button>
        </div>
      </div>
    );
  }

  const fd = game.fullDetails;
  const externalUrl = game.practiceLink || game.backLink || fd.website;

  return (
    <>
      <Helmet>
        <title>{game.title} — Bitcoin Games Próspera 2026</title>
        <meta name="description" content={`${game.title} leaderboard, results and info for Bitcoin Games Próspera 2026.`} />
      </Helmet>

      {/* Fixed top nav */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 h-12 flex items-center">
          <button
            onClick={() => navigate("/")}
            className="mr-3 p-1.5 rounded-md hover:bg-muted transition-colors text-primary shrink-0"
            title="Back to games"
          >
            <Gamepad2 className="h-5 w-5" />
          </button>
          <div className="h-5 w-px bg-border mr-2 shrink-0" />
          <div className="flex flex-1 gap-1">
            {SECTION_IDS.map((s) => (
              <button
                key={s.id}
                onClick={() => scrollTo(s.id)}
                className={`px-4 py-1 rounded-md text-xs font-medium transition-colors ${
                  activeSection === s.id
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="min-h-screen bg-background text-foreground pt-14">
        <div className="max-w-4xl mx-auto px-4 py-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div
              className="w-16 h-16 rounded-xl flex items-center justify-center mx-auto mb-3"
              style={{
                background: `linear-gradient(135deg, ${accentColor}25, ${accentColor}08)`,
                color: accentColor,
              }}
            >
              <GameIcon name={game.iconName} />
            </div>
            <h1 className="text-3xl md:text-4xl font-bold font-display text-foreground mb-1">
              {game.title}
            </h1>
            <div className="flex flex-wrap justify-center items-center gap-4 mt-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4" />
                {game.month} {game.day}, 2026
              </span>
              {fd.time && (
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-4 h-4" />
                  {fd.time}
                </span>
              )}
              {fd.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  {fd.location}
                </span>
              )}
            </div>
          </div>

          {/* Info Section */}
          <section id="info" className="mb-10 scroll-mt-16">
            <p className="text-base text-muted-foreground leading-relaxed mb-6 text-center max-w-2xl mx-auto">
              {game.description}
            </p>

            {/* Details grid */}
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-6">
              <div className="rounded-xl bg-card border border-border p-4">
                <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Format</div>
                <div className="text-foreground font-medium text-sm">{game.details.format}</div>
              </div>
              {game.details.players && (
                <div className="rounded-xl bg-card border border-border p-4">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Players</div>
                  <div className="text-foreground font-medium text-sm">{game.details.players}</div>
                </div>
              )}
              {game.details.prizes && (
                <div className="rounded-xl bg-card border border-border p-4">
                  <div className="text-xs text-muted-foreground uppercase tracking-wider mb-1">Prizes</div>
                  <div className="font-semibold text-sm" style={{ color: accentColor }}>
                    {game.details.prizes}
                  </div>
                </div>
              )}
            </div>

            {/* Sections from game data */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {fd.sections.map((section, i) => (
                <div key={i} className="rounded-xl border border-border bg-card/50 p-5">
                  <h3 className="text-sm font-bold mb-2" style={{ color: accentColor }}>
                    {section.heading}
                  </h3>
                  <p className="text-xs text-muted-foreground whitespace-pre-line leading-relaxed">
                    {section.content}
                  </p>
                </div>
              ))}
              {fd.bring && fd.bring.length > 0 && (
                <div className="rounded-xl border border-border bg-card/50 p-5">
                  <h3 className="text-sm font-bold mb-2" style={{ color: accentColor }}>
                    Bring
                  </h3>
                  <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5">
                    {fd.bring.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* External links */}
            {externalUrl && (
              <div className="mt-4 text-center">
                <a
                  href={externalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-sm font-semibold transition-opacity hover:opacity-80"
                  style={{ color: accentColor }}
                >
                  {game.practiceLink ? "Practice here" : "Learn more"}
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            )}

            {/* Notes */}
            {fd.notes && fd.notes.length > 0 && (
              <div className="mt-4 text-center text-xs text-muted-foreground">
                {fd.notes.map((note, i) => (
                  <p key={i}>
                    {note.includes("https://") ? (
                      <>
                        {note.split("https://")[0]}
                        <a
                          href={`https://${note.split("https://")[1]}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline"
                        >
                          https://{note.split("https://")[1]}
                        </a>
                      </>
                    ) : (
                      note
                    )}
                  </p>
                ))}
              </div>
            )}
          </section>

          {/* Stats */}
          {stats && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
              <div className="rounded-xl border border-border bg-card/50 p-4 text-center">
                <div className="text-2xl font-bold font-display text-foreground">{stats.totalParticipants}</div>
                <div className="text-xs text-muted-foreground">Participants</div>
              </div>
              <div className="rounded-xl border border-border bg-card/50 p-4 text-center">
                <div className="text-2xl font-bold font-display" style={{ color: accentColor }}>{stats.topScore}</div>
                <div className="text-xs text-muted-foreground">Top Score</div>
              </div>
              <div className="rounded-xl border border-border bg-card/50 p-4 text-center">
                <div className="text-2xl font-bold font-display text-foreground">{stats.avgScore}</div>
                <div className="text-xs text-muted-foreground">Avg Score</div>
              </div>
              <div className="rounded-xl border border-border bg-card/50 p-4 text-center">
                <div className="text-2xl font-bold font-display text-foreground">{stats.placedPlayers}</div>
                <div className="text-xs text-muted-foreground">Placed (Top 8)</div>
              </div>
            </div>
          )}

          {/* Leaderboard */}
          <section id="leaderboard" className="mb-10 scroll-mt-16">
            <h2 className="text-2xl font-bold font-display text-foreground mb-4 flex items-center gap-2">
              <Trophy className="h-5 w-5" style={{ color: accentColor }} />
              Leaderboard
            </h2>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border">
                    <TableHead className="text-muted-foreground text-xs px-3">#</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-3">Player</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-3 text-center">Points</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-3 text-right">Overall Rank</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">Loading...</TableCell>
                    </TableRow>
                  ) : gameLeaderboard.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">No results yet</TableCell>
                    </TableRow>
                  ) : (
                    gameLeaderboard.map((entry) => {
                      const isTop3 = entry.gameRank <= 3;
                      return (
                        <TableRow key={entry.player + entry.email} className="border-border">
                          <TableCell className="px-3 py-2 font-display font-bold whitespace-nowrap">
                            {isTop3 ? (
                              <span className="inline-flex items-center gap-1">
                                <Medal className="w-4 h-4" style={{ color: medalColors[entry.gameRank - 1] }} />
                                <span style={{ color: medalColors[entry.gameRank - 1] }}>{entry.gameRank}</span>
                              </span>
                            ) : (
                              <span className="text-muted-foreground">{entry.gameRank}</span>
                            )}
                          </TableCell>
                          <TableCell className="px-3 py-2 font-semibold text-sm whitespace-nowrap text-foreground">
                            {entry.player}
                          </TableCell>
                          <TableCell className="px-3 py-2 text-center text-sm font-bold" style={{ color: accentColor }}>
                            {entry.gamePoints}
                          </TableCell>
                          <TableCell className="px-3 py-2 text-right text-sm text-muted-foreground">
                            #{entry.rank}
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            <p className="mt-3 text-center text-xs text-muted-foreground/70 italic">
              100 pts for 1st, 80 for 2nd, 65 for 3rd, 55–25 for 4th–8th, 21 for participation.
            </p>
          </section>
        </div>
      </div>
    </>
  );
};

export default GameLeaderboardPage;

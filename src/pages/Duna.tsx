import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/db";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { calculateRankings, normalizeName, type Match, type PlayerRanking } from "@/lib/pingpong-rankings";

import { ArrowUp, ArrowDown, ArrowUpDown, Gamepad2, Calendar, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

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
  pingpong: "🏓 Ping Pong",
  mariokart: "🏎️ Mario Kart",
  rps: "✊ Rock Paper Scissors",
};

const GAME_EMOJIS: Record<GameType, string> = {
  pingpong: "🏓",
  mariokart: "🏎️",
  rps: "✊",
};

const GAME_SCORE_LABEL: Record<GameType, string> = {
  pingpong: "Sets won",
  mariokart: "Races won",
  rps: "Battles won",
};

const GAME_MAX_SCORE: Record<GameType, number> = {
  pingpong: 21,
  mariokart: 4,
  rps: 10,
};

const ALL_GAMES: GameType[] = ["pingpong", "mariokart", "rps"];

type SortKey = keyof PlayerRanking;
type SortDir = "asc" | "desc";

const COLUMN_TOOLTIPS: Record<string, string> = {
  opponentsFaced: "Opponents Faced — number of unique players this player has played against",
  setsWon: "Sets Won — total sets won across all matches",
  setsLost: "Sets Lost — total sets lost across all matches",
  winRate: "Set Win Rate — percentage of sets won (Sets Won ÷ Total Sets)",
  opponentAvgWinRate: "Opponent Win Rate — average set win rate of all opponents this player has faced",
  beatenOpponentAvgWinRate: "Defeated Win Rate — average set win rate of opponents this player has beaten",
  batchedElo: "Elo rating (ping pong Elo carries over, other games start fresh)",
  finalScore: "W-Score = WR% + 25% × OWR + 50% × DWR — primary ranking metric",
  name: "Player name",
};

const COLUMNS: { key: SortKey; label: string; format?: (v: PlayerRanking) => string }[] = [
  { key: "batchedElo", label: "Elo" },
  { key: "opponentsFaced", label: "OF" },
  { key: "setsWon", label: "S+" },
  { key: "setsLost", label: "S−" },
  { key: "winRate", label: "WR%", format: p => `${(p.winRate * 100).toFixed(0)}%` },
  { key: "opponentAvgWinRate", label: "OWR", format: p => `${(p.opponentAvgWinRate * 100).toFixed(0)}%` },
  { key: "beatenOpponentAvgWinRate", label: "DWR", format: p => `${(p.beatenOpponentAvgWinRate * 100).toFixed(0)}%` },
  { key: "finalScore", label: "W-Score", format: p => p.finalScore.toFixed(1) },
];

const SECTION_IDS = [
  { id: "submitresult", label: "Submit" },
  { id: "leaderboards", label: "Leaderboards" },
  { id: "info", label: "Info" },
];

const Duna = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [p1Name, setP1Name] = useState("");
  const [p2Name, setP2Name] = useState("");
  const [p1Sets, setP1Sets] = useState("");
  const [p2Sets, setP2Sets] = useState("");
  const [p1IsNew, setP1IsNew] = useState(false);
  const [p2IsNew, setP2IsNew] = useState(false);
  const [p1NewName, setP1NewName] = useState("");
  const [p2NewName, setP2NewName] = useState("");
  const [submitGameType, setSubmitGameType] = useState<GameType>("pingpong");
  const [sortKeys, setSortKeys] = useState<Record<GameType, SortKey>>({ pingpong: "finalScore", mariokart: "finalScore", rps: "finalScore" });
  const [sortDirs, setSortDirs] = useState<Record<GameType, SortDir>>({ pingpong: "desc", mariokart: "desc", rps: "desc" });
  const [activeSection, setActiveSection] = useState("info");

  // RPS cross-promotion popup
  const [showRpsPopup, setShowRpsPopup] = useState(false);
  const [rpsP1, setRpsP1] = useState("");
  const [rpsP2, setRpsP2] = useState("");
  const [rpsP1Score, setRpsP1Score] = useState("");
  const [rpsP2Score, setRpsP2Score] = useState("");

  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 500);
    }
  }, []);

  useEffect(() => {
    const link = document.querySelector("link[rel='icon']") as HTMLLinkElement;
    const originalHref = link?.href;
    if (link) {
      link.href = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🎮</text></svg>";
    }
    return () => {
      if (link && originalHref) link.href = originalHref;
    };
  }, []);

  const { data: allMatches = [] } = useQuery({
    queryKey: ["duna-matches-all"],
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
  });

  const isExcluded = (name: string) =>
    EXCLUDED_PLAYERS.some(e => normalizeName(e) === normalizeName(name));

  const getGameMatches = (game: GameType) => {
    return allMatches.filter(m => {
      const gt = (m as any).game_type || "pingpong";
      return gt === game && m.created_at >= DUNA_CUTOFF &&
        !isExcluded(m.player1_name) && !isExcluded(m.player2_name);
    });
  };

  const allPingpongMatches = useMemo(
    () => allMatches.filter(m => ((m as any).game_type || "pingpong") === "pingpong"),
    [allMatches]
  );

  const PLAYERS = useMemo(() => {
    const allNames = new Set(BASE_PLAYERS);
    for (const m of allMatches) {
      const n1 = normalizeName(m.player1_name);
      const n2 = normalizeName(m.player2_name);
      if (!isExcluded(n1)) allNames.add(n1);
      if (!isExcluded(n2)) allNames.add(n2);
    }
    return Array.from(allNames).filter(n => !isExcluded(n)).sort((a, b) => a.localeCompare(b));
  }, [allMatches]);

  const rpsSubmitMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("pingpong_matches").insert({
        player1_name: rpsP1,
        player2_name: rpsP2,
        player1_sets: parseInt(rpsP1Score),
        player2_sets: parseInt(rpsP2Score),
        is_test: false,
        accepted: true,
        game_type: "rps",
      } as any);
      if (error) throw error;
      try { await supabase.functions.invoke("get-leaderboard"); } catch (_) {}
    },
    onSuccess: () => {
      toast.success("RPS result submitted!");
      setShowRpsPopup(false);
      setRpsP1(""); setRpsP2(""); setRpsP1Score(""); setRpsP2Score("");
      queryClient.invalidateQueries({ queryKey: ["duna-matches-all"] });
    },
    onError: () => toast.error("Failed to submit RPS result."),
  });

  const submitMutation = useMutation({
    mutationFn: async () => {
      const name1 = p1IsNew ? p1NewName.trim() : p1Name.trim();
      const name2 = p2IsNew ? p2NewName.trim() : p2Name.trim();
      const sets1 = parseInt(p1Sets);
      const sets2 = parseInt(p2Sets);

      const { error } = await supabase.from("pingpong_matches").insert({
        player1_name: name1,
        player2_name: name2,
        player1_sets: sets1,
        player2_sets: sets2,
        is_test: false,
        accepted: true,
        game_type: submitGameType,
      } as any);
      if (error) throw error;

      try {
        await supabase.functions.invoke("get-leaderboard");
      } catch (_) {}

      return { name1, name2, gameType: submitGameType };
    },
    onSuccess: (result) => {
      toast.success("Result submitted!");
      const prevP1 = p1IsNew ? p1NewName.trim() : p1Name.trim();
      const prevP2 = p2IsNew ? p2NewName.trim() : p2Name.trim();
      setP1Name(""); setP2Name(""); setP1Sets(""); setP2Sets("");
      setP1IsNew(false); setP2IsNew(false); setP1NewName(""); setP2NewName("");
      queryClient.invalidateQueries({ queryKey: ["duna-matches-all"] });

      // Show RPS cross-promotion if submitted Ping Pong or Mario Kart
      if (result && (result.gameType === "pingpong" || result.gameType === "mariokart")) {
        setRpsP1(result.name1);
        setRpsP2(result.name2);
        setRpsP1Score("");
        setRpsP2Score("");
        setShowRpsPopup(true);
      }
    },
    onError: () => toast.error("Failed to submit result."),
  });

  // Compute rankings per game
  const computeGameRankings = (game: GameType) => {
    const dunaGameMatches = getGameMatches(game);
    if (game === "pingpong") {
      const allRankings = calculateRankings(allPingpongMatches, PLAYERS);
      const eloMap: Record<string, number> = {};
      for (const r of allRankings) eloMap[r.name] = r.batchedElo;
      const dunaRankings = calculateRankings(dunaGameMatches, PLAYERS);
      return dunaRankings.map(r => ({
        ...r,
        batchedElo: eloMap[r.name] ?? 1000,
      }));
    } else {
      return calculateRankings(dunaGameMatches, PLAYERS);
    }
  };

  const allGameRankings = useMemo(() => {
    const result: Record<GameType, PlayerRanking[]> = {} as any;
    for (const g of ALL_GAMES) {
      result[g] = computeGameRankings(g);
    }
    return result;
  }, [allMatches, allPingpongMatches, PLAYERS]);

  const toggleSort = (game: GameType, key: SortKey) => {
    setSortKeys(prev => {
      if (prev[game] === key) {
        setSortDirs(d => ({ ...d, [game]: d[game] === "desc" ? "asc" : "desc" }));
        return prev;
      }
      setSortDirs(d => ({ ...d, [game]: "desc" }));
      return { ...prev, [game]: key };
    });
  };

  const getSortedLeaderboard = (game: GameType) => {
    const rankings = allGameRankings[game] || [];
    const lb = rankings.filter(p => p.opponentsFaced > 0);
    const sk = sortKeys[game];
    const sd = sortDirs[game];
    return [...lb].sort((a, b) => {
      const aVal = a[sk];
      const bVal = b[sk];
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sd === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sd === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });
  };

  const SortIcon = ({ col, game }: { col: SortKey; game: GameType }) => {
    if (sortKeys[game] !== col) return <ArrowUpDown className="inline ml-0.5 h-2.5 w-2.5 opacity-40" />;
    return sortDirs[game] === "desc"
      ? <ArrowDown className="inline ml-0.5 h-2.5 w-2.5 text-primary" />
      : <ArrowUp className="inline ml-0.5 h-2.5 w-2.5 text-primary" />;
  };

  const sortedColClass = (key: SortKey, game: GameType) => sortKeys[game] === key ? "bg-primary/10" : "";

  const resolvedP1 = p1IsNew ? p1NewName.trim() : p1Name.trim();
  const resolvedP2 = p2IsNew ? p2NewName.trim() : p2Name.trim();
  const canSubmit =
    resolvedP1 && resolvedP2 && resolvedP1 !== resolvedP2 &&
    p1Sets !== "" && p2Sets !== "" &&
    (!p1IsNew || p1NewName.trim()) &&
    (!p2IsNew || p2NewName.trim());

  const scoreOptions = useMemo(() => {
    const max = GAME_MAX_SCORE[submitGameType];
    return Array.from({ length: max + 1 }, (_, i) => i);
  }, [submitGameType]);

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

  const rpsScoreOptions = Array.from({ length: GAME_MAX_SCORE.rps + 1 }, (_, i) => i);
  const canSubmitRps = rpsP1 && rpsP2 && rpsP1Score !== "" && rpsP2Score !== "";

  return (
    <>
      <Helmet>
        <title>Duna Games League — April 2026</title>
        <meta name="description" content="Duna Games League — April 2026 edition. Ping Pong, Mario Kart, Rock Paper Scissors. Live rankings and match results." />
      </Helmet>

      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/90 backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 h-12 flex items-center">
          <button onClick={() => navigate("/")} className="mr-3 p-1.5 rounded-md hover:bg-muted transition-colors text-primary shrink-0" title="Back to games">
            <Gamepad2 className="h-5 w-5" />
          </button>
          <div className="h-5 w-px bg-border mr-2 shrink-0" />
          <div className="flex flex-1 justify-between">
            {SECTION_IDS.map(s => (
              <button
                key={s.id}
                onClick={() => scrollTo(s.id)}
                className={`px-4 py-1 rounded-md text-xs font-medium transition-colors ${
                  activeSection === s.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </nav>

      <div className="min-h-screen bg-background text-foreground pt-14">
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold font-display text-primary mb-2">🎮 Duna Games League</h1>
            <p className="text-muted-foreground">April 2026 Edition — Ping Pong, Mario Kart & RPS</p>
          </div>

          {/* Submit Result */}
          <section id="submitresult" className="mb-10 scroll-mt-16">
            <h2 className="text-2xl font-bold font-display text-foreground mb-4">Submit Result</h2>
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="mb-4">
                <div className="grid grid-cols-3 gap-2">
                  {ALL_GAMES.map(g => (
                    <button
                      key={g}
                      onClick={() => { setSubmitGameType(g); setP1Sets(""); setP2Sets(""); }}
                      className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors border ${
                        submitGameType === g
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-background border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                      }`}
                    >
                      {GAME_EMOJIS[g]} {g === "pingpong" ? "Ping Pong" : g === "mariokart" ? "Mario Kart" : "RPS"}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-4">
                <div className="space-y-2">
                  <Select value={p1IsNew ? "__new__" : p1Name} onValueChange={(v) => {
                    if (v === "__new__") { setP1IsNew(true); setP1Name(""); }
                    else { setP1IsNew(false); setP1Name(v); }
                  }}>
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Player 1" />
                    </SelectTrigger>
                    <SelectContent>
                      {PLAYERS.filter(p => p !== p2Name).map(p => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                      <SelectItem value="__new__">➕ New player</SelectItem>
                    </SelectContent>
                  </Select>
                  {p1IsNew && (
                    <Input placeholder="Name" value={p1NewName} onChange={e => setP1NewName(e.target.value)} className="bg-background border-border" />
                  )}
                </div>
                <div className="space-y-2">
                  <Select value={p2IsNew ? "__new__" : p2Name} onValueChange={(v) => {
                    if (v === "__new__") { setP2IsNew(true); setP2Name(""); }
                    else { setP2IsNew(false); setP2Name(v); }
                  }}>
                    <SelectTrigger className="bg-background border-border">
                      <SelectValue placeholder="Player 2" />
                    </SelectTrigger>
                    <SelectContent>
                      {PLAYERS.filter(p => p !== p1Name).map(p => (
                        <SelectItem key={p} value={p}>{p}</SelectItem>
                      ))}
                      <SelectItem value="__new__">➕ New player</SelectItem>
                    </SelectContent>
                  </Select>
                  {p2IsNew && (
                    <Input placeholder="Name" value={p2NewName} onChange={e => setP2NewName(e.target.value)} className="bg-background border-border" />
                  )}
                </div>
                <Select value={p1Sets} onValueChange={setP1Sets}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder={`P1 ${GAME_SCORE_LABEL[submitGameType]}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {scoreOptions.map(n => (
                      <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={p2Sets} onValueChange={setP2Sets}>
                  <SelectTrigger className="bg-background border-border">
                    <SelectValue placeholder={`P2 ${GAME_SCORE_LABEL[submitGameType]}`} />
                  </SelectTrigger>
                  <SelectContent>
                    {scoreOptions.map(n => (
                      <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Button
                onClick={() => submitMutation.mutate()}
                disabled={!canSubmit || submitMutation.isPending}
                className="w-full"
              >
                {submitMutation.isPending ? "Submitting..." : `Submit ${GAME_LABELS[submitGameType]} Result`}
              </Button>
            </div>
          </section>

          {/* Per-game Leaderboards with Results History */}
          <section id="leaderboards" className="mb-10 scroll-mt-16">
            {ALL_GAMES.map(game => {
              const sortedLb = getSortedLeaderboard(game);
              const gameMatches = getGameMatches(game);
              return (
                <div key={game} className="mb-10">
                  <h2 className="text-2xl font-bold font-display text-foreground mb-4">{GAME_LABELS[game]} Leaderboard</h2>
                  <div className="rounded-xl border border-border bg-card overflow-x-auto mb-4">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border">
                          <TableHead className={`text-muted-foreground cursor-pointer select-none px-2 text-xs ${sortedColClass("name", game)}`} onClick={() => toggleSort(game, "name")}>#</TableHead>
                          <TableHead className={`text-muted-foreground cursor-pointer select-none px-2 text-xs ${sortedColClass("name", game)}`} onClick={() => toggleSort(game, "name")}>
                            <Tooltip><TooltipTrigger asChild><span>Player <SortIcon col="name" game={game} /></span></TooltipTrigger>
                              <TooltipContent side="bottom" className="max-w-xs text-xs">{COLUMN_TOOLTIPS.name}</TooltipContent>
                            </Tooltip>
                          </TableHead>
                          {COLUMNS.map(col => (
                            <TableHead key={col.key} className={`text-muted-foreground text-center cursor-pointer select-none whitespace-nowrap px-2 text-xs ${sortedColClass(col.key, game)}`} onClick={() => toggleSort(game, col.key)}>
                              <Tooltip><TooltipTrigger asChild><span>{col.label} <SortIcon col={col.key} game={game} /></span></TooltipTrigger>
                                <TooltipContent side="bottom" className="max-w-xs text-xs">{COLUMN_TOOLTIPS[col.key] || col.label}</TooltipContent>
                              </Tooltip>
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {sortedLb.length === 0 ? (
                          <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">No {GAME_LABELS[game]} results yet</TableCell></TableRow>
                        ) : (
                          sortedLb.map((p, i) => {
                            let rank = i + 1;
                            if (i > 0) {
                              const prev = sortedLb[i - 1];
                              if (p.finalScore === prev.finalScore && p.batchedElo === prev.batchedElo && p.wins === prev.wins) {
                                let j = i - 1;
                                while (j > 0) {
                                  const pp = sortedLb[j - 1];
                                  if (sortedLb[j].finalScore === pp.finalScore && sortedLb[j].batchedElo === pp.batchedElo && sortedLb[j].wins === pp.wins) j--;
                                  else break;
                                }
                                rank = j + 1;
                              }
                            }
                            return (
                              <TableRow key={p.name} className="border-border">
                                <TableCell className={`font-bold text-primary px-2 py-1.5 text-sm ${sortedColClass("name", game)}`}>{rank}</TableCell>
                                <TableCell className={`font-semibold whitespace-nowrap px-2 py-1.5 text-sm ${sortedColClass("name", game)}`}>{p.name}</TableCell>
                                {COLUMNS.map(col => {
                                  const val = col.format ? col.format(p) : String(p[col.key]);
                                  const highlight =
                                    col.key === "finalScore" ? "font-bold text-primary" :
                                    col.key === "setsWon" ? "text-green-400" :
                                    col.key === "setsLost" ? "text-red-400" :
                                    col.key === "batchedElo" ? "font-mono" : "";
                                  return (
                                    <TableCell key={col.key} className={`text-center px-2 py-1.5 text-sm ${highlight} ${sortedColClass(col.key, game)}`}>{val}</TableCell>
                                  );
                                })}
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Results History for this game */}
                  <h3 className="text-lg font-semibold text-foreground mb-2">{GAME_LABELS[game]} — Results History</h3>
                  <div className="rounded-xl border border-border bg-card overflow-hidden">
                    <Table>
                      <TableHeader>
                        <TableRow className="border-border">
                          <TableHead className="text-muted-foreground text-xs px-2">Date & Time</TableHead>
                          <TableHead className="text-muted-foreground text-xs px-2">Player 1</TableHead>
                          <TableHead className="text-muted-foreground text-center text-xs px-2">Score</TableHead>
                          <TableHead className="text-muted-foreground text-xs px-2">Player 2</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {gameMatches.length === 0 ? (
                          <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">No results yet</TableCell></TableRow>
                        ) : (
                          gameMatches.map((m) => {
                            const p1Won = m.player1_sets > m.player2_sets;
                            const p2Won = m.player2_sets > m.player1_sets;
                            const dt = new Date(m.created_at);
                            return (
                              <TableRow key={m.id} className="border-border">
                                <TableCell className="text-muted-foreground text-sm whitespace-nowrap px-2 py-1.5">
                                  {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                </TableCell>
                                <TableCell className={`px-2 py-1.5 text-sm ${p1Won ? "font-bold text-primary" : ""}`}>{m.player1_name}</TableCell>
                                <TableCell className="text-center font-mono font-bold px-2 py-1.5 text-sm">{m.player1_sets} – {m.player2_sets}</TableCell>
                                <TableCell className={`px-2 py-1.5 text-sm ${p2Won ? "font-bold text-primary" : ""}`}>{m.player2_name}</TableCell>
                              </TableRow>
                            );
                          })
                        )}
                      </TableBody>
                    </Table>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Info */}
          <section id="info" className="mb-10 scroll-mt-16">
            <div className="max-w-md">
              <h2 className="text-2xl font-bold font-display text-foreground mb-4 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" /> How It Works
              </h2>
              <div className="rounded-xl border border-border bg-card/50 p-5 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-foreground mb-1">Duna Games League</p>
                  <p className="text-xs text-muted-foreground">Three games, one leaderboard per game. Ping Pong Elo carries over from the Próspera league; Mario Kart and RPS start fresh.</p>
                </div>
                <div className="border-t border-border pt-3">
                  <p className="text-xs font-semibold text-foreground mb-1">Games</p>
                  <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5">
                    <li>🏓 Ping Pong — one game is up to 21 points, max 4 games per opponent</li>
                    <li>🏎️ Mario Kart — race results, max 4 games per opponent</li>
                    <li>✊ Rock Paper Scissors — one game is up to 10 points, max 4 games per opponent</li>
                  </ul>
                </div>
                <div className="border-t border-border pt-3">
                  <h4 className="text-xs font-semibold text-foreground mb-1 flex items-center gap-1">
                    <Trophy className="h-3 w-3 text-primary" /> Ranking
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Rankings are based on <span className="font-semibold text-primary">W-Score</span> = WR% + 25% × OWR + 50% × DWR.
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* RPS Cross-Promotion Popup */}
      <Dialog open={showRpsPopup} onOpenChange={setShowRpsPopup}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>✊ Hey, play some Rock-Paper-Scissors!</DialogTitle>
            <DialogDescription>
              You just finished a game — why not also play some RPS? Max 4 games against each opponent, each game up to 10 points!
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 pt-2">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="font-semibold text-foreground">{rpsP1}</div>
              <div className="font-semibold text-foreground">{rpsP2}</div>
              <Select value={rpsP1Score} onValueChange={setRpsP1Score}>
                <SelectTrigger className="bg-background border-border">
                  <SelectValue placeholder="P1 Battles won" />
                </SelectTrigger>
                <SelectContent>
                  {rpsScoreOptions.map(n => (
                    <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={rpsP2Score} onValueChange={setRpsP2Score}>
                <SelectTrigger className="bg-background border-border">
                  <SelectValue placeholder="P2 Battles won" />
                </SelectTrigger>
                <SelectContent>
                  {rpsScoreOptions.map(n => (
                    <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex gap-2">
              <Button
                onClick={() => rpsSubmitMutation.mutate()}
                disabled={!canSubmitRps || rpsSubmitMutation.isPending}
                className="flex-1"
              >
                {rpsSubmitMutation.isPending ? "Submitting..." : "Submit RPS Result"}
              </Button>
              <Button variant="outline" onClick={() => setShowRpsPopup(false)} className="flex-1">
                Skip
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Duna;

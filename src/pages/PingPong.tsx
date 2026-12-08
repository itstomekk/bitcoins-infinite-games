import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/db";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { calculateRankings, normalizeName, type Match, type PlayerRanking } from "@/lib/pingpong-rankings";
import PingPongDoubles from "@/components/PingPongDoubles";

import { ArrowUp, ArrowDown, ArrowUpDown, Shuffle, Gamepad2, Calendar, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

const BASE_PLAYERS = [
  "Adolfo", "Bedie", "Brian OO", "Cesar Foto", "Daniel Thompson", "Edward", "Gloria MM", "Ivan",
  "JJ Letnic", "John Dale", "Jose Campos", "Manu", "Max", "Mikhail", "Nelly P", "Nick",
  "Stew", "Steve", "Theo Wayan", "TJ", "Tomek K"
];

type SortKey = keyof PlayerRanking;
type SortDir = "asc" | "desc";

const COLUMN_TOOLTIPS: Record<string, string> = {
  opponentsFaced: "Opponents Faced — number of unique players this player has played against",
  setsWon: "Sets Won — total sets won across all matches",
  setsLost: "Sets Lost — total sets lost across all matches",
  winRate: "Set Win Rate — percentage of sets won (Sets Won ÷ Total Sets)",
  opponentAvgWinRate: "Opponent Win Rate — average set win rate of all opponents this player has faced",
  beatenOpponentAvgWinRate: "Defeated Win Rate — average set win rate of opponents this player has beaten",
  batchedElo: "Batched Elo — order-independent Elo rating recalculated from all results, centered at 1000",
  bradleyTerryScore: "Bradley-Terry — latent strength estimate from a paired-comparison model, centered at 1000",
  finalScore: "W-Score — composite: 100 × (WR + 0.25 × OWR + 0.5 × DWR). Primary ranking metric",
  rScore: "R-Score — WR × (OWR + DWR). Additive opponent-strength weighting",
  gScore: "G-Score — WR × (OWR × DWR). Multiplicative opponent-strength weighting",
  name: "Player name",
};

const BASE_COLUMNS: { key: SortKey; label: string; format?: (v: PlayerRanking) => string; testOnly?: boolean }[] = [
  { key: "batchedElo", label: "Elo" },
  { key: "setsWon", label: "S+" },
  { key: "setsLost", label: "S−" },
  { key: "winRate", label: "WR%", format: p => `${(p.winRate * 100).toFixed(0)}%` },
  { key: "opponentAvgWinRate", label: "OWR", format: p => `${(p.opponentAvgWinRate * 100).toFixed(0)}%` },
  { key: "beatenOpponentAvgWinRate", label: "DWR", format: p => `${(p.beatenOpponentAvgWinRate * 100).toFixed(0)}%` },
  { key: "finalScore", label: "W-Score", testOnly: true },
  { key: "rScore", label: "R-Score", testOnly: true },
  { key: "gScore", label: "G-Score", testOnly: true },
];

const SECTION_IDS = [
  { id: "submitresult", label: "Submit" },
  { id: "leaderboard", label: "Singles" },
  { id: "doubles", label: "Doubles" },
  { id: "results", label: "Results" },
  { id: "info", label: "Info" },
];

interface PingPongProps {
  testMode?: boolean;
}

const PingPong = ({ testMode = false }: PingPongProps) => {
  const COLUMNS = useMemo(() => BASE_COLUMNS.filter(c => testMode || !c.testOnly), [testMode]);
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
  const [p1NewEmail, setP1NewEmail] = useState("");
  const [p2NewEmail, setP2NewEmail] = useState("");
  const [gameType, setGameType] = useState<"singles" | "doubles">("singles");
  // Doubles-specific state
  const [dt1p1, setDt1p1] = useState("");
  const [dt1p2, setDt1p2] = useState("");
  const [dt2p1, setDt2p1] = useState("");
  const [dt2p2, setDt2p2] = useState("");
  const [dt1Sets, setDt1Sets] = useState("");
  const [dt2Sets, setDt2Sets] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("batchedElo");
  const [sortDir, setSortDir] = useState<SortDir>("desc");
  const [activeSection, setActiveSection] = useState("info");

  // Scroll to hash anchor on load
  useEffect(() => {
    const hash = window.location.hash.replace("#", "");
    if (hash) {
      setTimeout(() => {
        document.getElementById(hash)?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 500);
    }
  }, []);

  // Set ping pong emoji as favicon for this page
  useEffect(() => {
    const link = document.querySelector("link[rel='icon']") as HTMLLinkElement;
    const originalHref = link?.href;
    if (link) {
      link.href = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>🏓</text></svg>";
    }
    return () => {
      if (link && originalHref) link.href = originalHref;
    };
  }, []);

  const queryKey = testMode ? "pingpong-matches-test" : "pingpong-matches-prod";

  const { data: matches = [], isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: async () => {
      let query = supabase
        .from("pingpong_matches")
        .select("*")
        .order("created_at", { ascending: false });

      if (testMode) {
        query = query.eq("is_test", true);
      } else {
        query = query.eq("is_test", false).eq("accepted", true);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data as Match[];
    },
  });

  const submitMutation = useMutation({
    mutationFn: async (payload?: { p1: string; p2: string; s1: number; s2: number }) => {
      const name1 = payload?.p1 || (p1IsNew ? p1NewName.trim() : p1Name.trim());
      const name2 = payload?.p2 || (p2IsNew ? p2NewName.trim() : p2Name.trim());
      const sets1 = payload?.s1 ?? parseInt(p1Sets);
      const sets2 = payload?.s2 ?? parseInt(p2Sets);

      // If new players, create email_signups entries first
      // New player email signup is handled by the leaderboard sync

      const { error } = await supabase.from("pingpong_matches").insert({
        player1_name: name1,
        player2_name: name2,
        player1_sets: sets1,
        player2_sets: sets2,
        is_test: testMode,
        accepted: true,
      });
      if (error) throw error;

      // Trigger leaderboard sync to update main championslist
      try {
        await supabase.functions.invoke("get-leaderboard");
      } catch (_) {
        // Non-critical: leaderboard will sync on next load
      }
    },
    onSuccess: () => {
      toast.success("Result submitted!");
      setP1Name("");
      setP2Name("");
      setP1Sets("");
      setP2Sets("");
      setP1IsNew(false);
      setP2IsNew(false);
      setP1NewName("");
      setP2NewName("");
      setP1NewEmail("");
      setP2NewEmail("");
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
    onError: () => toast.error("Failed to submit result."),
  });

  const doublesSubmitMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("pingpong_doubles_matches").insert({
        team1_player1: dt1p1,
        team1_player2: dt1p2,
        team2_player1: dt2p1,
        team2_player2: dt2p2,
        team1_sets: parseInt(dt1Sets),
        team2_sets: parseInt(dt2Sets),
        is_test: testMode,
        accepted: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Doubles result submitted!");
      setDt1p1(""); setDt1p2(""); setDt2p1(""); setDt2p2(""); setDt1Sets(""); setDt2Sets("");
      queryClient.invalidateQueries({ queryKey: [testMode ? "pingpong-doubles-test" : "pingpong-doubles-prod"] });
    },
    onError: () => toast.error("Failed to submit doubles result."),
  });

  const doublesSelectedPlayers = [dt1p1, dt1p2, dt2p1, dt2p2].filter(Boolean);
  const canSubmitDoubles =
    dt1p1 && dt1p2 && dt2p1 && dt2p2 &&
    dt1p1 !== dt1p2 && dt2p1 !== dt2p2 &&
    new Set([dt1p1, dt1p2, dt2p1, dt2p2]).size === 4 &&
    dt1Sets !== "" && dt2Sets !== "";

  const simulateMatch = () => {
    const shuffled = [...PLAYERS].sort(() => Math.random() - 0.5);
    const p1 = shuffled[0];
    const p2 = shuffled[1];
    const maxSets = 3;
    let s1 = Math.floor(Math.random() * (maxSets + 1));
    let s2 = Math.floor(Math.random() * (maxSets + 1));
    while (s1 === s2) {
      s1 = Math.floor(Math.random() * (maxSets + 1));
      s2 = Math.floor(Math.random() * (maxSets + 1));
    }
    submitMutation.mutate({ p1, p2, s1, s2 });
  };

  // Derive PLAYERS dynamically: base list + any new players from matches
  const PLAYERS = useMemo(() => {
    const allNames = new Set(BASE_PLAYERS);
    for (const m of matches) {
      allNames.add(normalizeName(m.player1_name));
      allNames.add(normalizeName(m.player2_name));
    }
    return Array.from(allNames).sort((a, b) => a.localeCompare(b));
  }, [matches]);

  const allRankings = useMemo(() => calculateRankings(matches, PLAYERS), [matches, PLAYERS]);
  const leaderboard = useMemo(() => allRankings.filter(p => p.opponentsFaced > 0), [allRankings]);

  // Build singles Elo lookup for doubles component
  const singlesElo = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of allRankings) map[r.name] = r.batchedElo;
    return map;
  }, [allRankings]);

  const sortedLeaderboard = useMemo(() => {
    return [...leaderboard].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (typeof aVal === "string" && typeof bVal === "string") {
        return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      }
      return sortDir === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });
  }, [leaderboard, sortKey, sortDir]);

  

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir(d => d === "desc" ? "asc" : "desc");
    } else {
      setSortKey(key);
      setSortDir("desc");
    }
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="inline ml-0.5 h-2.5 w-2.5 opacity-40" />;
    return sortDir === "desc"
      ? <ArrowDown className="inline ml-0.5 h-2.5 w-2.5 text-primary" />
      : <ArrowUp className="inline ml-0.5 h-2.5 w-2.5 text-primary" />;
  };

  const sortedColClass = (key: SortKey) =>
    sortKey === key ? "bg-primary/10" : "";

  const resolvedP1 = p1IsNew ? p1NewName.trim() : p1Name.trim();
  const resolvedP2 = p2IsNew ? p2NewName.trim() : p2Name.trim();
  const canSubmit =
    resolvedP1 && resolvedP2 && resolvedP1 !== resolvedP2 &&
    p1Sets !== "" && p2Sets !== "" &&
    (!p1IsNew || p1NewName.trim()) &&
    (!p2IsNew || p2NewName.trim());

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

  return (
    <>
      <Helmet>
        <title>Próspera Ping Pong League{testMode ? " (Test)" : ""}</title>
        <meta name="description" content="Próspera Ping Pong League — live Elo rankings and match results." />
        <meta property="og:title" content={`Próspera Ping Pong League${testMode ? " (Test)" : ""}`} />
        <meta property="og:description" content="Próspera Ping Pong League — live Elo rankings and match results." />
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
          <div className="flex flex-1 justify-between">
            {SECTION_IDS.map(s => (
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
        <div className="max-w-7xl mx-auto px-4 py-8">
          <div className="text-center mb-8">
            <h1 className="text-4xl font-bold font-display text-primary mb-2">🏓 Próspera Ping Pong League</h1>
            <p className="text-muted-foreground">{testMode ? "Test Mode" : "Play whoever you want. Update your ranking."}</p>
          </div>

          {/* Info Section removed — rules moved below */}

          {/* Submit Result — unified singles/doubles */}
          <section id="submitresult" className="mb-10 scroll-mt-16">
            <h2 className="text-2xl font-bold font-display text-foreground mb-4">Submit Result</h2>
            <div className="rounded-xl border border-border bg-card p-6">
              {/* Game type toggle */}
              <div className="flex gap-2 mb-4">
                <Button
                  variant={gameType === "singles" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setGameType("singles")}
                  className="flex-1"
                >
                  🏓 Singles
                </Button>
                <Button
                  variant={gameType === "doubles" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setGameType("doubles")}
                  className="flex-1"
                >
                  👥 Doubles
                </Button>
              </div>

              {gameType === "singles" ? (
                <>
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
                        <SelectValue placeholder="P1 Sets won" />
                      </SelectTrigger>
                      <SelectContent>
                        {[0, 1, 2, 3].map(n => (
                          <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={p2Sets} onValueChange={setP2Sets}>
                      <SelectTrigger className="bg-background border-border">
                        <SelectValue placeholder="P2 Sets won" />
                      </SelectTrigger>
                      <SelectContent>
                        {[0, 1, 2, 3].map(n => (
                          <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="flex gap-3">
                    <Button
                      onClick={() => submitMutation.mutate(undefined)}
                      disabled={!canSubmit || submitMutation.isPending}
                      className="flex-1"
                    >
                      {submitMutation.isPending ? "Submitting..." : "Submit Singles Result"}
                    </Button>
                    {testMode && (
                      <Button variant="outline" onClick={simulateMatch} disabled={submitMutation.isPending}>
                        <Shuffle className="h-4 w-4 mr-2" /> Simulate
                      </Button>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-2 gap-4 mb-4">
                    <div className="space-y-2">
                      <label className="text-xs text-muted-foreground font-medium">Team 1</label>
                      <Select value={dt1p1} onValueChange={setDt1p1}>
                        <SelectTrigger className="bg-background border-border">
                          <SelectValue placeholder="Team 1 — Player A" />
                        </SelectTrigger>
                        <SelectContent>
                          {PLAYERS.filter(p => !doublesSelectedPlayers.includes(p) || p === dt1p1).map(p => (
                            <SelectItem key={p} value={p}>{p}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={dt1p2} onValueChange={setDt1p2}>
                        <SelectTrigger className="bg-background border-border">
                          <SelectValue placeholder="Team 1 — Player B" />
                        </SelectTrigger>
                        <SelectContent>
                          {PLAYERS.filter(p => !doublesSelectedPlayers.includes(p) || p === dt1p2).map(p => (
                            <SelectItem key={p} value={p}>{p}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs text-muted-foreground font-medium">Team 2</label>
                      <Select value={dt2p1} onValueChange={setDt2p1}>
                        <SelectTrigger className="bg-background border-border">
                          <SelectValue placeholder="Team 2 — Player A" />
                        </SelectTrigger>
                        <SelectContent>
                          {PLAYERS.filter(p => !doublesSelectedPlayers.includes(p) || p === dt2p1).map(p => (
                            <SelectItem key={p} value={p}>{p}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Select value={dt2p2} onValueChange={setDt2p2}>
                        <SelectTrigger className="bg-background border-border">
                          <SelectValue placeholder="Team 2 — Player B" />
                        </SelectTrigger>
                        <SelectContent>
                          {PLAYERS.filter(p => !doublesSelectedPlayers.includes(p) || p === dt2p2).map(p => (
                            <SelectItem key={p} value={p}>{p}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <Select value={dt1Sets} onValueChange={setDt1Sets}>
                      <SelectTrigger className="bg-background border-border">
                        <SelectValue placeholder="Team 1 Sets" />
                      </SelectTrigger>
                      <SelectContent>
                        {[0, 1, 2, 3].map(n => (
                          <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Select value={dt2Sets} onValueChange={setDt2Sets}>
                      <SelectTrigger className="bg-background border-border">
                        <SelectValue placeholder="Team 2 Sets" />
                      </SelectTrigger>
                      <SelectContent>
                        {[0, 1, 2, 3].map(n => (
                          <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    onClick={() => doublesSubmitMutation.mutate()}
                    disabled={!canSubmitDoubles || doublesSubmitMutation.isPending}
                    className="w-full"
                  >
                    {doublesSubmitMutation.isPending ? "Submitting..." : "Submit Doubles Result"}
                  </Button>
                </>
              )}
            </div>
          </section>



          {/* Singles Leaderboard */}
          <section id="leaderboard" className="mb-6 scroll-mt-16">
            <h2 className="text-2xl font-bold font-display text-foreground mb-4">Singles Leaderboard</h2>
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border">
                    <TableHead className={`text-muted-foreground cursor-pointer select-none px-2 text-xs ${sortedColClass("name")}`} onClick={() => toggleSort("name")}>
                      #
                    </TableHead>
                    <TableHead className={`text-muted-foreground cursor-pointer select-none px-2 text-xs ${sortedColClass("name")}`} onClick={() => toggleSort("name")}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <span>Player <SortIcon col="name" /></span>
                        </TooltipTrigger>
                        <TooltipContent side="bottom" className="max-w-xs text-xs">{COLUMN_TOOLTIPS.name}</TooltipContent>
                      </Tooltip>
                    </TableHead>
                    {COLUMNS.map(col => (
                      <TableHead
                        key={col.key}
                        className={`text-muted-foreground text-center cursor-pointer select-none whitespace-nowrap px-2 text-xs ${sortedColClass(col.key)}`}
                        onClick={() => toggleSort(col.key)}
                      >
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span>{col.label} <SortIcon col={col.key} /></span>
                          </TooltipTrigger>
                          <TooltipContent side="bottom" className="max-w-xs text-xs">{COLUMN_TOOLTIPS[col.key] || col.label}</TooltipContent>
                        </Tooltip>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center text-muted-foreground py-8">Loading...</TableCell>
                    </TableRow>
                  ) : sortedLeaderboard.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={12} className="text-center text-muted-foreground py-8">No results yet</TableCell>
                    </TableRow>
                  ) : (
                    sortedLeaderboard.map((p, i) => {
                      // Ex aequo: shared position when same finalScore, batchedElo and wins
                      let rank = i + 1;
                      if (i > 0) {
                        const prev = sortedLeaderboard[i - 1];
                        if (p.finalScore === prev.finalScore && p.batchedElo === prev.batchedElo && p.wins === prev.wins) {
                          // Find the first player in this tied group
                          let j = i - 1;
                          while (j > 0) {
                            const pp = sortedLeaderboard[j - 1];
                            if (sortedLeaderboard[j].finalScore === pp.finalScore && sortedLeaderboard[j].batchedElo === pp.batchedElo && sortedLeaderboard[j].wins === pp.wins) {
                              j--;
                            } else break;
                          }
                          rank = j + 1;
                        }
                      }
                      const isQualificationLine = false;
                      return (
                      <TableRow key={p.name} className={`border-border ${isQualificationLine ? "border-b-2 border-b-primary/40" : ""}`}>
                        <TableCell className={`font-bold text-primary px-2 py-1.5 text-sm ${sortedColClass("name")}`}>{rank}</TableCell>
                        <TableCell className={`font-semibold whitespace-nowrap px-2 py-1.5 text-sm ${sortedColClass("name")}`}>
                          {p.name}
                        </TableCell>
                        {COLUMNS.map(col => {
                          const val = col.format ? col.format(p) : String(p[col.key]);
                          const highlight =
                            col.key === "setsWon" ? "text-green-400" :
                            col.key === "setsLost" ? "text-red-400" :
                            col.key === "finalScore" ? "font-semibold text-primary" :
                            col.key === "batchedElo" || col.key === "bradleyTerryScore" ? "font-mono" :
                            col.key === "wins" ? "font-semibold" : "";
                          return (
                            <TableCell key={col.key} className={`text-center px-2 py-1.5 text-sm ${highlight} ${sortedColClass(col.key)}`}>
                              {val}
                            </TableCell>
                          );
                        })}
                      </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

          {/* Doubles Section */}
          <section id="doubles" className="mb-10 scroll-mt-16">
            <PingPongDoubles players={PLAYERS} singlesElo={singlesElo} testMode={testMode} />
          </section>

          {/* Schedule + Rules */}
          <section id="info" className="mb-10 scroll-mt-16">
            <div className="max-w-md">
              <h2 className="text-2xl font-bold font-display text-foreground mb-4 flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" /> How It Works
              </h2>
              <div className="rounded-xl border border-border bg-card/50 p-5 space-y-4">
                <div>
                  <p className="text-xs font-semibold text-foreground mb-1">Open League</p>
                  <p className="text-xs text-muted-foreground">Play whoever you want, whenever you want. Submit your score and your Elo rating updates automatically.</p>
                </div>
                <div className="border-t border-border pt-3">
                  <p className="text-xs font-semibold text-foreground mb-1">Rules</p>
                  <ul className="text-xs text-muted-foreground list-disc list-inside space-y-0.5 mb-2">
                    <li>Every match consists of 3 sets, played to 21 points.</li>
                    <li>You can play the same person multiple times.</li>
                  </ul>
                  <p className="text-xs text-muted-foreground italic">
                    Example match score: 0-3, 1-2, 2-1, 3-0
                  </p>
                </div>
                <div className="border-t border-border pt-3">
                  <h4 className="text-xs font-semibold text-foreground mb-1 flex items-center gap-1">
                    <Trophy className="h-3 w-3 text-primary" /> Ranking
                  </h4>
                  <p className="text-xs text-muted-foreground">
                    Players are ranked by <span className="font-semibold text-primary">Elo rating</span>, recalculated from all results.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Results History */}
          <section id="results" className="mb-10 scroll-mt-16">
            <h2 className="text-2xl font-bold font-display text-foreground mb-4">Results History</h2>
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
                  {matches.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={4} className="text-center text-muted-foreground py-8">No results yet</TableCell>
                    </TableRow>
                  ) : (
                    matches.map((m) => {
                      const p1Won = m.player1_sets > m.player2_sets;
                      const p2Won = m.player2_sets > m.player1_sets;
                      const dt = new Date(m.created_at);
                      return (
                        <TableRow key={m.id} className="border-border">
                          <TableCell className="text-muted-foreground text-sm whitespace-nowrap px-2 py-1.5">
                            {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </TableCell>
                          <TableCell className={`px-2 py-1.5 text-sm ${p1Won ? "font-bold text-primary" : ""}`}>{m.player1_name}</TableCell>
                          <TableCell className="text-center font-mono font-bold px-2 py-1.5 text-sm">
                            {m.player1_sets} – {m.player2_sets}
                          </TableCell>
                          <TableCell className={`px-2 py-1.5 text-sm ${p2Won ? "font-bold text-primary" : ""}`}>{m.player2_name}</TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </section>

        </div>
      </div>
    </>
  );
};

export default PingPong;

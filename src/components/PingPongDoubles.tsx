import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/db";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { calculateRankings, normalizeName, type Match, type PlayerRanking } from "@/lib/pingpong-rankings";
import { ArrowUp, ArrowDown, ArrowUpDown } from "lucide-react";

export type DoublesMatch = {
  id: string;
  team1_player1: string;
  team1_player2: string;
  team2_player1: string;
  team2_player2: string;
  team1_sets: number;
  team2_sets: number;
  created_at: string;
};

/** Canonical pair name: sorted alphabetically, joined with " & " */
export function pairName(a: string, b: string): string {
  return [normalizeName(a), normalizeName(b)].sort().join(" & ");
}

/** Convert doubles matches to Match[] for reuse of singles ranking engine */
export function doublesToMatches(doubles: DoublesMatch[]): Match[] {
  return doubles.map(d => ({
    id: d.id,
    player1_name: pairName(d.team1_player1, d.team1_player2),
    player2_name: pairName(d.team2_player1, d.team2_player2),
    player1_sets: d.team1_sets,
    player2_sets: d.team2_sets,
    created_at: d.created_at,
  }));
}

export type DoublesRanking = PlayerRanking & {
  player1: string;
  player2: string;
  player1Elo: number;
  player2Elo: number;
  avgIndividualElo: number;
};

type SortKey = keyof DoublesRanking;
type SortDir = "asc" | "desc";

const COLUMN_TOOLTIPS: Record<string, string> = {
  batchedElo: "Pair Elo — combined rating of the pair",
  avgIndividualElo: "Average of both players' individual (singles) Elo",
  setsWon: "Sets Won",
  setsLost: "Sets Lost",
  winRate: "Set Win Rate",
  name: "Pair",
};

interface PingPongDoublesProps {
  players: string[];
  singlesElo: Record<string, number>;
  testMode?: boolean;
}

const PingPongDoubles = ({ players, singlesElo, testMode = false }: PingPongDoublesProps) => {
  const queryClient = useQueryClient();
  const [t1p1, setT1p1] = useState("");
  const [t1p2, setT1p2] = useState("");
  const [t2p1, setT2p1] = useState("");
  const [t2p2, setT2p2] = useState("");
  const [t1Sets, setT1Sets] = useState("");
  const [t2Sets, setT2Sets] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("batchedElo");
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const queryKey = testMode ? "pingpong-doubles-test" : "pingpong-doubles-prod";

  const { data: doublesMatches = [], isLoading } = useQuery({
    queryKey: [queryKey],
    queryFn: async () => {
      let query = supabase
        .from("pingpong_doubles_matches")
        .select("*")
        .order("created_at", { ascending: false });
      if (testMode) query = query.eq("is_test", true);
      else query = query.eq("is_test", false).eq("accepted", true);
      const { data, error } = await query;
      if (error) throw error;
      return data as DoublesMatch[];
    },
  });

  const asMatches = useMemo(() => doublesToMatches(doublesMatches), [doublesMatches]);
  const pairRankings = useMemo(() => calculateRankings(asMatches).filter(p => p.opponentsFaced > 0), [asMatches]);

  const doublesLeaderboard: DoublesRanking[] = useMemo(() => {
    return pairRankings.map(r => {
      const [p1, p2] = r.name.split(" & ");
      return {
        ...r,
        player1: p1,
        player2: p2,
        player1Elo: singlesElo[p1] ?? 1000,
        player2Elo: singlesElo[p2] ?? 1000,
        avgIndividualElo: Math.round(((singlesElo[p1] ?? 1000) + (singlesElo[p2] ?? 1000)) / 2),
      };
    });
  }, [pairRankings, singlesElo]);

  const sorted = useMemo(() => {
    return [...doublesLeaderboard].sort((a, b) => {
      const aVal = a[sortKey];
      const bVal = b[sortKey];
      if (typeof aVal === "string" && typeof bVal === "string")
        return sortDir === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
      return sortDir === "asc" ? (aVal as number) - (bVal as number) : (bVal as number) - (aVal as number);
    });
  }, [doublesLeaderboard, sortKey, sortDir]);

  const submitMutation = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("pingpong_doubles_matches").insert({
        team1_player1: t1p1,
        team1_player2: t1p2,
        team2_player1: t2p1,
        team2_player2: t2p2,
        team1_sets: parseInt(t1Sets),
        team2_sets: parseInt(t2Sets),
        is_test: testMode,
        accepted: true,
      });
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Doubles result submitted!");
      setT1p1(""); setT1p2(""); setT2p1(""); setT2p2(""); setT1Sets(""); setT2Sets("");
      queryClient.invalidateQueries({ queryKey: [queryKey] });
    },
    onError: () => toast.error("Failed to submit doubles result."),
  });

  const selectedPlayers = [t1p1, t1p2, t2p1, t2p2].filter(Boolean);
  const canSubmit =
    t1p1 && t1p2 && t2p1 && t2p2 &&
    t1p1 !== t1p2 && t2p1 !== t2p2 &&
    new Set([t1p1, t1p2, t2p1, t2p2]).size === 4 &&
    t1Sets !== "" && t2Sets !== "";

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir(d => d === "desc" ? "asc" : "desc");
    else { setSortKey(key); setSortDir("desc"); }
  };

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <ArrowUpDown className="inline ml-0.5 h-2.5 w-2.5 opacity-40" />;
    return sortDir === "desc"
      ? <ArrowDown className="inline ml-0.5 h-2.5 w-2.5 text-primary" />
      : <ArrowUp className="inline ml-0.5 h-2.5 w-2.5 text-primary" />;
  };

  const sortedColClass = (key: SortKey) => sortKey === key ? "bg-primary/10" : "";

  const availableFor = (exclude: string[]) => players.filter(p => !exclude.includes(p));

  return (
    <div className="space-y-10">
      {/* Submit Doubles Result */}
      <div>
        <h2 className="text-2xl font-bold font-display text-foreground mb-4">Submit Doubles Result</h2>
        <div className="rounded-xl border border-border bg-card p-6">
          <div className="grid grid-cols-2 gap-6 mb-4">
            {/* Team 1 */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Team 1</p>
              <Select value={t1p1} onValueChange={setT1p1}>
                <SelectTrigger className="bg-background border-border"><SelectValue placeholder="Player 1" /></SelectTrigger>
                <SelectContent>
                  {availableFor([t1p2, t2p1, t2p2]).map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={t1p2} onValueChange={setT1p2}>
                <SelectTrigger className="bg-background border-border"><SelectValue placeholder="Player 2" /></SelectTrigger>
                <SelectContent>
                  {availableFor([t1p1, t2p1, t2p2]).map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {/* Team 2 */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Team 2</p>
              <Select value={t2p1} onValueChange={setT2p1}>
                <SelectTrigger className="bg-background border-border"><SelectValue placeholder="Player 1" /></SelectTrigger>
                <SelectContent>
                  {availableFor([t1p1, t1p2, t2p2]).map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={t2p2} onValueChange={setT2p2}>
                <SelectTrigger className="bg-background border-border"><SelectValue placeholder="Player 2" /></SelectTrigger>
                <SelectContent>
                  {availableFor([t1p1, t1p2, t2p1]).map(p => <SelectItem key={p} value={p}>{p}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>

            {/* Sets */}
            <Select value={t1Sets} onValueChange={setT1Sets}>
              <SelectTrigger className="bg-background border-border"><SelectValue placeholder="Team 1 Sets" /></SelectTrigger>
              <SelectContent>
                {[0,1,2,3].map(n => <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>)}
              </SelectContent>
            </Select>
            <Select value={t2Sets} onValueChange={setT2Sets}>
              <SelectTrigger className="bg-background border-border"><SelectValue placeholder="Team 2 Sets" /></SelectTrigger>
              <SelectContent>
                {[0,1,2,3].map(n => <SelectItem key={n} value={String(n)}>{String(n)}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <Button onClick={() => submitMutation.mutate()} disabled={!canSubmit || submitMutation.isPending} className="w-full">
            {submitMutation.isPending ? "Submitting..." : "Submit Doubles Result"}
          </Button>
        </div>
      </div>

      {/* Doubles Leaderboard */}
      <div>
        <h2 className="text-2xl font-bold font-display text-foreground mb-4">Doubles Leaderboard</h2>
        <div className="rounded-xl border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead className="text-muted-foreground px-2 text-xs">#</TableHead>
                <TableHead className={`text-muted-foreground cursor-pointer select-none px-2 text-xs ${sortedColClass("name")}`} onClick={() => toggleSort("name")}>
                  <Tooltip><TooltipTrigger asChild><span>Player 1 <SortIcon col="name" /></span></TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs text-xs">Pair name</TooltipContent></Tooltip>
                </TableHead>
                <TableHead className="text-muted-foreground px-2 text-xs">Player 2</TableHead>
                <TableHead className={`text-muted-foreground text-center cursor-pointer select-none px-2 text-xs ${sortedColClass("batchedElo" as SortKey)}`} onClick={() => toggleSort("batchedElo" as SortKey)}>
                  <Tooltip><TooltipTrigger asChild><span>Pair Elo <SortIcon col={"batchedElo" as SortKey} /></span></TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs text-xs">Pair Elo rating from doubles matches</TooltipContent></Tooltip>
                </TableHead>
                <TableHead className="text-muted-foreground text-center px-2 text-xs">
                  <Tooltip><TooltipTrigger asChild><span>P1 Elo</span></TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs text-xs">Player 1 singles Elo</TooltipContent></Tooltip>
                </TableHead>
                <TableHead className="text-muted-foreground text-center px-2 text-xs">
                  <Tooltip><TooltipTrigger asChild><span>P2 Elo</span></TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs text-xs">Player 2 singles Elo</TooltipContent></Tooltip>
                </TableHead>
                <TableHead className={`text-muted-foreground text-center cursor-pointer select-none px-2 text-xs ${sortedColClass("avgIndividualElo" as SortKey)}`} onClick={() => toggleSort("avgIndividualElo" as SortKey)}>
                  <Tooltip><TooltipTrigger asChild><span>Avg Elo <SortIcon col={"avgIndividualElo" as SortKey} /></span></TooltipTrigger>
                  <TooltipContent side="bottom" className="max-w-xs text-xs">Average of both players' singles Elo</TooltipContent></Tooltip>
                </TableHead>
                <TableHead className={`text-muted-foreground text-center cursor-pointer select-none px-2 text-xs ${sortedColClass("setsWon" as SortKey)}`} onClick={() => toggleSort("setsWon" as SortKey)}>
                  S+ <SortIcon col={"setsWon" as SortKey} />
                </TableHead>
                <TableHead className={`text-muted-foreground text-center cursor-pointer select-none px-2 text-xs ${sortedColClass("setsLost" as SortKey)}`} onClick={() => toggleSort("setsLost" as SortKey)}>
                  S− <SortIcon col={"setsLost" as SortKey} />
                </TableHead>
                <TableHead className={`text-muted-foreground text-center cursor-pointer select-none px-2 text-xs ${sortedColClass("winRate" as SortKey)}`} onClick={() => toggleSort("winRate" as SortKey)}>
                  WR% <SortIcon col={"winRate" as SortKey} />
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">Loading...</TableCell></TableRow>
              ) : sorted.length === 0 ? (
                <TableRow><TableCell colSpan={10} className="text-center text-muted-foreground py-8">No doubles results yet</TableCell></TableRow>
              ) : (
                sorted.map((p, i) => (
                  <TableRow key={p.name} className="border-border">
                    <TableCell className="font-bold text-primary px-2 py-1.5 text-sm">{i + 1}</TableCell>
                    <TableCell className="font-semibold whitespace-nowrap px-2 py-1.5 text-sm">{p.player1}</TableCell>
                    <TableCell className="font-semibold whitespace-nowrap px-2 py-1.5 text-sm">{p.player2}</TableCell>
                    <TableCell className={`text-center px-2 py-1.5 text-sm font-bold text-primary font-mono ${sortedColClass("batchedElo" as SortKey)}`}>{p.batchedElo}</TableCell>
                    <TableCell className="text-center px-2 py-1.5 text-sm font-mono text-muted-foreground">{p.player1Elo}</TableCell>
                    <TableCell className="text-center px-2 py-1.5 text-sm font-mono text-muted-foreground">{p.player2Elo}</TableCell>
                    <TableCell className={`text-center px-2 py-1.5 text-sm font-mono text-muted-foreground ${sortedColClass("avgIndividualElo" as SortKey)}`}>{p.avgIndividualElo}</TableCell>
                    <TableCell className={`text-center px-2 py-1.5 text-sm text-green-400 ${sortedColClass("setsWon" as SortKey)}`}>{p.setsWon}</TableCell>
                    <TableCell className={`text-center px-2 py-1.5 text-sm text-red-400 ${sortedColClass("setsLost" as SortKey)}`}>{p.setsLost}</TableCell>
                    <TableCell className={`text-center px-2 py-1.5 text-sm ${sortedColClass("winRate" as SortKey)}`}>{(p.winRate * 100).toFixed(0)}%</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Doubles Results History */}
      <div>
        <h2 className="text-2xl font-bold font-display text-foreground mb-4">Doubles Results History</h2>
        <div className="rounded-xl border border-border bg-card overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="border-border">
                <TableHead className="text-muted-foreground text-xs px-2">Date & Time</TableHead>
                <TableHead className="text-muted-foreground text-xs px-2">Team 1</TableHead>
                <TableHead className="text-muted-foreground text-center text-xs px-2">Score</TableHead>
                <TableHead className="text-muted-foreground text-xs px-2">Team 2</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {doublesMatches.length === 0 ? (
                <TableRow><TableCell colSpan={4} className="text-center text-muted-foreground py-8">No doubles results yet</TableCell></TableRow>
              ) : (
                doublesMatches.map(m => {
                  const t1Won = m.team1_sets > m.team2_sets;
                  const t2Won = m.team2_sets > m.team1_sets;
                  const dt = new Date(m.created_at);
                  return (
                    <TableRow key={m.id} className="border-border">
                      <TableCell className="text-muted-foreground text-sm whitespace-nowrap px-2 py-1.5">
                        {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </TableCell>
                      <TableCell className={`px-2 py-1.5 text-sm ${t1Won ? "font-bold text-primary" : ""}`}>
                        {pairName(m.team1_player1, m.team1_player2)}
                      </TableCell>
                      <TableCell className="text-center font-mono font-bold px-2 py-1.5 text-sm">
                        {m.team1_sets} – {m.team2_sets}
                      </TableCell>
                      <TableCell className={`px-2 py-1.5 text-sm ${t2Won ? "font-bold text-primary" : ""}`}>
                        {pairName(m.team2_player1, m.team2_player2)}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
};

export default PingPongDoubles;

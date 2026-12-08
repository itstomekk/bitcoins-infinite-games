import { useState, useEffect, useCallback, useMemo } from "react";
import { supabase } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Play, Monitor, ArrowRight, Crown, Medal, Award, ChevronUp, ChevronDown, Users, Terminal } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import BitcoinIcon from "@/components/BitcoinIcon";

const PUBLISHED_URL = "https://games.thebitcoindistrict.com";

function qrUrl(url: string, size = 300) {
  return `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encodeURIComponent(url)}&bgcolor=0d0a14&color=ff6b35&format=png`;
}

type Project = {
  id: string;
  name: string;
  team_name: string;
  description: string;
  voting_locked: boolean;
};

type Screen = "welcome" | "input" | "presenting" | "results";
type SortField = "total" | "avgCreativity" | "avgUtility";

type ResultEntry = Project & {
  avgCreativity: number;
  avgUtility: number;
  total: number;
  voteCount: number;
};

export default function VibeCoding() {
  const [screen, setScreen] = useState<Screen>("welcome");
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [presenterName, setPresenterName] = useState("");
  const [appName, setAppName] = useState("");
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<ResultEntry[]>([]);
  const [sortField, setSortField] = useState<SortField>("total");
  const [sortAsc, setSortAsc] = useState(false);
  const [revealedCount, setRevealedCount] = useState(0);
  const [voteCount, setVoteCount] = useState(0);
  const { toast } = useToast();

  const fetchProjects = useCallback(async () => {
    const { data } = await supabase.from("hackathon_projects").select("*").order("created_at", { ascending: true });
    if (data) setProjects(data);
  }, []);

  useEffect(() => { fetchProjects(); }, [fetchProjects]);

  const currentProject = projects.find(p => p.id === currentProjectId);

  useEffect(() => {
    if (screen !== "presenting" || !currentProjectId) return;
    const fetchCount = async () => {
      const { count } = await supabase
        .from("hackathon_votes")
        .select("*", { count: "exact", head: true })
        .eq("project_id", currentProjectId);
      setVoteCount(count || 0);
    };
    fetchCount();
    const channel = supabase
      .channel("vote-count-" + currentProjectId)
      .on("postgres_changes", { event: "*", schema: "public", table: "hackathon_votes" }, () => fetchCount())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [screen, currentProjectId]);

  const handleStartPresentation = async () => {
    if (!presenterName.trim() || !appName.trim()) return;
    setLoading(true);
    const { data, error } = await supabase.from("hackathon_projects").insert({
      name: appName.trim(),
      team_name: presenterName.trim(),
      track: "demo",
      voting_locked: false,
    }).select().single();
    setLoading(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
      return;
    }
    if (data) {
      setCurrentProjectId(data.id);
      setVoteCount(0);
      await fetchProjects();
      setScreen("presenting");
      setPresenterName("");
      setAppName("");
    }
  };

  const handleCalculateResults = async () => {
    setLoading(true);
    setRevealedCount(0);
    const { data: votes } = await supabase.from("hackathon_votes").select("*");
    if (!votes) { setLoading(false); return; }
    const projectResults: ResultEntry[] = projects.map(p => {
      const pVotes = votes.filter(v => v.project_id === p.id);
      const count = pVotes.length;
      const avgCreativity = count > 0 ? pVotes.reduce((s, v) => s + (Number(v.creativity_score) || 0), 0) / count : 0;
      const avgUtility = count > 0 ? pVotes.reduce((s, v) => s + (Number(v.utility_score) || 0), 0) / count : 0;
      return { ...p, avgCreativity, avgUtility, total: avgCreativity + avgUtility, voteCount: count };
    });
    projectResults.sort((a, b) => b.total - a.total);
    setResults(projectResults);
    setSortField("total");
    setSortAsc(false);
    setScreen("results");
    setLoading(false);
    // Reveal from last to first, one by one, slower
    const total = projectResults.length;
    for (let i = 1; i <= total; i++) {
      setTimeout(() => setRevealedCount(i), i * 1500);
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) setSortAsc(!sortAsc);
    else { setSortField(field); setSortAsc(false); }
  };

  const sortedResults = useMemo(() =>
    [...results].sort((a, b) => sortAsc ? a[sortField] - b[sortField] : b[sortField] - a[sortField]),
    [results, sortField, sortAsc]
  );

  const votePageUrl = `${PUBLISHED_URL}/vibecoding/vote`;

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null;
    return sortAsc ? <ChevronUp className="w-3 h-3 inline ml-1" /> : <ChevronDown className="w-3 h-3 inline ml-1" />;
  };

  // Welcome
  if (screen === "welcome") {
    return (
      <Shell>
        <div className="flex-1 flex items-center justify-center p-6 relative z-10">
          <div className="text-center max-w-xl space-y-8">
            <div className="inline-flex items-center gap-3 border border-matrix-green/20 rounded px-6 py-3 bg-matrix-bg/80 backdrop-blur">
              <Terminal className="w-8 h-8 text-matrix-green" />
              <span className="font-mono text-2xl font-bold text-matrix-green">VibeCoding</span>
            </div>
            <h1
              className="font-mono text-5xl md:text-6xl font-black leading-tight glitch-text"
              style={{
                background: "linear-gradient(135deg, #ff6b35, #ff3c8e)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 40px rgba(255,107,53,0.4))",
              }}
            >
              Demo Day Voting
            </h1>
            <p className="text-matrix-dim font-mono text-lg max-w-md mx-auto">
              <span className="text-matrix-green">$</span> Welcome to the demo session.<br/>
              Each presenter will introduce their app, and the audience will rate it<span className="cursor-blink"></span>
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                size="lg"
                onClick={() => setScreen("input")}
                className="text-lg px-10 font-mono matrix-btn-glow border-0"
                style={{ background: "linear-gradient(135deg, #ff6b35, #ff3c8e)", color: "#0d0a14" }}
              >
                <Play className="w-5 h-5 mr-2" /> ./start
              </Button>
              {projects.length > 0 && (
                <Button
                  size="lg"
                  variant="outline"
                  onClick={handleCalculateResults}
                  className="border-matrix-green/40 text-matrix-green hover:bg-matrix-green/10 font-mono"
                >
                  <Trophy className="w-5 h-5 mr-2" /> ./results
                </Button>
              )}
            </div>
            {projects.length > 0 && (
              <p className="text-xs text-matrix-dim font-mono opacity-60">
                [{projects.length}] presentation(s) in memory
              </p>
            )}
          </div>
        </div>
        <VoteFooter url={votePageUrl} />
      </Shell>
    );
  }

  // Input
  if (screen === "input") {
    return (
      <Shell>
        <div className="flex-1 flex items-center justify-center p-6 relative z-10">
          <div className="w-full max-w-lg border border-matrix-green/20 bg-matrix-purple/90 backdrop-blur rounded-lg overflow-hidden">
            {/* Terminal title bar */}
            <div className="flex items-center gap-2 px-4 py-2 border-b border-matrix-green/15" style={{ background: "rgba(255,107,53,0.08)" }}>
              <div className="w-3 h-3 rounded-full" style={{ background: "#ff6b35" }} />
              <div className="w-3 h-3 rounded-full" style={{ background: "#ff3c8e" }} />
              <div className="w-3 h-3 rounded-full" style={{ background: "#6b4c8a" }} />
              <span className="ml-2 text-xs font-mono text-matrix-dim">new_presentation.sh</span>
            </div>
            <div className="p-8 space-y-6">
              <div className="space-y-3">
                <label className="text-base font-mono text-matrix-dim">
                  <span className="text-matrix-green">const</span> presenter_name =
                </label>
                <Input
                  placeholder="Alice & Bob"
                  value={presenterName}
                  onChange={e => setPresenterName(e.target.value)}
                  className="bg-matrix-bg border-matrix-green/25 text-matrix-green font-mono text-2xl h-14 placeholder:text-matrix-dim/30 focus:border-matrix-green focus:ring-matrix-green/20"
                />
              </div>
              <div className="space-y-3">
                <label className="text-base font-mono text-matrix-dim">
                  <span className="text-matrix-green">const</span> app_name =
                </label>
                <Input
                  placeholder="Lightning Wallet"
                  value={appName}
                  onChange={e => setAppName(e.target.value)}
                  className="bg-matrix-bg border-matrix-green/25 text-matrix-green font-mono text-2xl h-14 placeholder:text-matrix-dim/30 focus:border-matrix-green focus:ring-matrix-green/20"
                />
              </div>
              <Button
                className="w-full font-mono border-0 text-lg h-14"
                size="lg"
                onClick={handleStartPresentation}
                disabled={loading || !presenterName.trim() || !appName.trim()}
                style={{ background: "linear-gradient(135deg, #ff6b35, #ff3c8e)", color: "#0d0a14" }}
              >
                <Monitor className="w-5 h-5 mr-2" /> execute()
              </Button>
              <div className="flex gap-2 pt-1">
                <Button
                  variant="ghost"
                  className="flex-1 text-matrix-dim hover:text-matrix-green hover:bg-matrix-green/5 font-mono text-xs"
                  onClick={() => setScreen("welcome")}
                >
                  ← back
                </Button>
                {projects.length > 0 && (
                  <Button
                    variant="ghost"
                    className="flex-1 text-matrix-dim hover:text-matrix-green hover:bg-matrix-green/5 font-mono text-xs"
                    onClick={handleCalculateResults}
                  >
                    <Trophy className="w-3 h-3 mr-1" /> results
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
        <VoteFooter url={votePageUrl} />
      </Shell>
    );
  }

  // Presenting
  if (screen === "presenting" && currentProject) {
    const projectVoteUrl = `${PUBLISHED_URL}/vibecoding/vote#project-${currentProject.id}`;
    return (
      <Shell>
        <div className="flex-1 flex items-center justify-center p-6 relative z-10">
          <div className="text-center space-y-8 max-w-2xl">
            <div className="space-y-3">
              <p className="text-matrix-dim text-sm uppercase tracking-[0.4em] font-mono">
                {'// NOW PRESENTING'}
              </p>
              <h1
                className="font-mono text-6xl md:text-8xl font-black glitch-text"
                style={{
                  background: "linear-gradient(135deg, #ff6b35, #ff3c8e)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  filter: "drop-shadow(0 0 60px rgba(255,107,53,0.5))",
                }}
              >
                {currentProject.name}
              </h1>
              <p className="text-matrix-bright text-2xl font-mono">
                by {currentProject.team_name}
              </p>
            </div>

            {/* Vote count */}
            <div className="inline-flex items-center gap-3 border border-matrix-green/25 rounded px-6 py-3 bg-matrix-bg/80">
              <Users className="w-5 h-5 text-matrix-green" />
              <span
                className="font-mono text-2xl font-bold text-matrix-green"
                style={{ textShadow: "0 0 15px rgba(255,107,53,0.5)" }}
              >
                {voteCount}
              </span>
              <span className="text-matrix-dim font-mono text-sm">
                vote{voteCount !== 1 ? "s" : ""} received
              </span>
            </div>

            <div className="border border-matrix-green/20 rounded-lg p-8 inline-block bg-matrix-bg/70 backdrop-blur">
              <p className="text-matrix-dim mb-4 font-mono text-sm">
                <span className="text-matrix-green">$</span> scan to vote<span className="cursor-blink"></span>
              </p>
              <img
                src={qrUrl(projectVoteUrl, 400)}
                alt="Vote QR code"
                className="w-96 h-96 mx-auto rounded"
                style={{ filter: "drop-shadow(0 0 20px rgba(255,107,53,0.3))" }}
              />
              <p className="text-[10px] text-matrix-dim/60 font-mono mt-3 break-all max-w-[280px] mx-auto">
                {projectVoteUrl}
              </p>
            </div>

            <div className="flex gap-4 justify-center">
              <Button
                size="lg"
                onClick={() => setScreen("input")}
                className="font-mono border-0"
                style={{ background: "linear-gradient(135deg, #ff6b35, #ff3c8e)", color: "#0d0a14" }}
              >
                <ArrowRight className="w-5 h-5 mr-2" /> ./next
              </Button>
              <Button
                size="lg"
                variant="outline"
                onClick={handleCalculateResults}
                className="border-matrix-green/40 text-matrix-green hover:bg-matrix-green/10 font-mono"
              >
                <Trophy className="w-5 h-5 mr-2" /> ./results
              </Button>
            </div>
          </div>
        </div>
        <VoteFooter url={votePageUrl} />
      </Shell>
    );
  }

  // Results — reveal from LAST to FIRST
  if (screen === "results") {
    const podium = results.slice(0, 3);
    const podiumOrder = [1, 0, 2];
    const podiumColors = ["#ff6b35", "#ff3c8e", "#6b4c8a"];
    const podiumStyles = [
      { icon: <Crown className="w-12 h-12" style={{ color: "#ff6b35" }} />, size: "text-5xl", height: "h-56", color: "#ff6b35" },
      { icon: <Medal className="w-9 h-9" style={{ color: "#ff3c8e" }} />, size: "text-4xl", height: "h-44", color: "#ff3c8e" },
      { icon: <Award className="w-7 h-7" style={{ color: "#6b4c8a" }} />, size: "text-3xl", height: "h-36", color: "#6b4c8a" },
    ];

    const totalItems = sortedResults.length;
    // Show podium only after all table rows revealed
    const showPodium = revealedCount >= totalItems;

    return (
      <Shell>
        <div className="flex-1 p-6 max-w-5xl mx-auto w-full relative z-10">
          <div className="text-center mb-10 pt-8">
            <h1
              className="font-mono text-5xl md:text-6xl font-black mb-2 glitch-text"
              style={{
                background: "linear-gradient(135deg, #ff6b35, #ff3c8e)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
                filter: "drop-shadow(0 0 30px rgba(255,107,53,0.5))",
              }}
            >
              🏆 Results
            </h1>
            <p className="text-matrix-dim font-mono text-sm">VibeCoding Demo Day // Final Scores</p>
          </div>

          {/* Podium — shown after all rows are revealed */}
          {podium.length >= 1 && (
            <div className={`flex items-end justify-center gap-6 mb-14 transition-all duration-1000 ease-out ${
              showPodium ? "opacity-100 translate-y-0" : "opacity-0 translate-y-20"
            }`}>
              {podiumOrder.map((idx, i) => {
                const p = podium[idx];
                if (!p) return <div key={idx} className="w-52" />;
                const s = podiumStyles[idx];
                return (
                  <div
                    key={p.id}
                    className="flex flex-col items-center transition-all duration-700 ease-out"
                    style={{
                      transitionDelay: showPodium ? `${(i + 1) * 500}ms` : "0ms",
                      opacity: showPodium ? 1 : 0,
                      transform: showPodium ? "translateY(0)" : "translateY(40px)",
                    }}
                  >
                    {s.icon}
                    <p
                      className={`font-mono font-black mt-2 ${s.size}`}
                      style={{ color: s.color, textShadow: `0 0 20px ${s.color}66` }}
                    >
                      {p.name}
                    </p>
                    <p className="text-matrix-dim font-mono text-sm mb-3">by {p.team_name}</p>
                    <div
                      className={`w-52 ${s.height} rounded-t-lg flex items-center justify-center border`}
                      style={{
                        borderColor: `${s.color}33`,
                        background: `linear-gradient(180deg, ${s.color}15 0%, ${s.color}05 100%)`,
                      }}
                    >
                      <span className="font-mono text-3xl font-black" style={{ color: s.color }}>{p.total.toFixed(1)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Leaderboard — reveal from LAST to FIRST */}
          <div className="border border-matrix-green/20 bg-matrix-purple/60 backdrop-blur rounded-lg overflow-hidden">
            <table className="w-full font-mono text-sm">
              <thead>
                <tr className="border-b border-matrix-green/15">
                  <th className="text-left p-4 text-matrix-dim text-xs uppercase tracking-wider">#</th>
                  <th className="text-left p-4 text-matrix-dim text-xs uppercase tracking-wider">app</th>
                  <th className="text-left p-4 text-matrix-dim text-xs uppercase tracking-wider">presenter</th>
                  <th className="text-right p-4 text-matrix-dim text-xs uppercase tracking-wider cursor-pointer hover:text-matrix-green select-none" onClick={() => handleSort("avgCreativity")}>
                    🎨 creativity<SortIcon field="avgCreativity" />
                  </th>
                  <th className="text-right p-4 text-matrix-dim text-xs uppercase tracking-wider cursor-pointer hover:text-matrix-green select-none" onClick={() => handleSort("avgUtility")}>
                    ⚡ utility<SortIcon field="avgUtility" />
                  </th>
                  <th className="text-right p-4 text-matrix-dim text-xs uppercase tracking-wider cursor-pointer hover:text-matrix-green select-none" onClick={() => handleSort("total")}>
                    total<SortIcon field="total" />
                  </th>
                  <th className="text-right p-4 text-matrix-dim text-xs uppercase tracking-wider">votes</th>
                </tr>
              </thead>
              <tbody>
                {sortedResults.map((r, i) => {
                  // Reveal from last (index totalItems-1) to first (index 0)
                  const revealOrder = totalItems - i; // last item = 1, first item = totalItems
                  const isRevealed = revealedCount >= revealOrder;
                  const isTop3 = i < 3;
                  const rowColor = isTop3
                    ? podiumColors[i]
                    : i % 2 === 0 ? "#ff6b35" : "#ff3c8e";

                  return (
                    <tr
                      key={r.id}
                      className="border-b border-matrix-dim/10 transition-all duration-700 ease-out"
                      style={{
                        opacity: isRevealed ? 1 : 0,
                        transform: isRevealed ? "translateY(0)" : "translateY(20px)",
                        background: isRevealed && isTop3 ? `${rowColor}0d` : undefined,
                      }}
                    >
                      <td className="p-4 font-bold" style={{ color: rowColor }}>{i + 1}</td>
                      <td className="p-4 font-semibold" style={{ color: rowColor }}>{r.name}</td>
                      <td className="p-4 text-matrix-dim">{r.team_name}</td>
                      <td className="p-4 text-right text-matrix-bright">{r.avgCreativity.toFixed(1)}</td>
                      <td className="p-4 text-right text-matrix-bright">{r.avgUtility.toFixed(1)}</td>
                      <td className="p-4 text-right font-bold" style={{ color: rowColor, textShadow: `0 0 8px ${rowColor}44` }}>
                        {r.total.toFixed(1)}
                      </td>
                      <td className="p-4 text-right text-matrix-dim">{r.voteCount}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex gap-4 justify-center mt-8">
            <Button
              variant="outline"
              onClick={() => setScreen("welcome")}
              className="border-matrix-green/30 text-matrix-green hover:bg-matrix-green/10 font-mono"
            >
              ← home
            </Button>
            <Button
              onClick={() => setScreen("input")}
              className="font-mono border-0"
              style={{ background: "linear-gradient(135deg, #ff6b35, #ff3c8e)", color: "#0d0a14" }}
            >
              <Play className="w-4 h-4 mr-1" /> ./add_more
            </Button>
          </div>
        </div>
        <VoteFooter url={votePageUrl} />
      </Shell>
    );
  }

  return (
    <Shell>
      <div className="flex-1 flex items-center justify-center">
        <Button onClick={() => setScreen("welcome")} className="font-mono" style={{ background: "linear-gradient(135deg, #ff6b35, #ff3c8e)", color: "#0d0a14" }}>./init</Button>
      </div>
    </Shell>
  );
}

/* ═══ Shared layout components ═══ */

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-matrix-bg flex flex-col relative overflow-hidden matrix-scanlines matrix-crt">
      <CyberRain />
      <PageHeader />
      {children}
    </div>
  );
}

function CyberRain() {
  const columns = useMemo(() =>
    Array.from({ length: 24 }).map((_, i) => ({
      left: `${(i / 24) * 100}%`,
      duration: `${6 + Math.random() * 14}s`,
      delay: `${Math.random() * -20}s`,
      color: i % 2 === 0 ? "#ff6b35" : "#ff3c8e",
      chars: Array.from({ length: 40 }).map(() =>
        String.fromCharCode(0x30A0 + Math.random() * 96)
      ).join("\n"),
    })),
    []
  );

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-[0.05]">
      {columns.map((col, i) => (
        <div
          key={i}
          className="absolute top-0 font-mono text-[10px] leading-tight whitespace-pre"
          style={{
            left: col.left,
            color: col.color,
            animation: `matrix-fall ${col.duration} linear infinite`,
            animationDelay: col.delay,
          }}
        >
          {col.chars}
        </div>
      ))}
    </div>
  );
}

function PageHeader() {
  return (
    <div className="border-b border-matrix-green/15 bg-matrix-bg/95 backdrop-blur px-6 py-3 flex items-center gap-3 relative z-10">
      <BitcoinIcon className="w-7 h-7 text-matrix-green" />
      <span className="font-mono text-base font-bold text-matrix-green">Bitcoin Games</span>
      <span className="text-matrix-dim/40 font-mono">/</span>
      <Terminal className="w-4 h-4 text-matrix-bright" />
      <span className="font-mono text-sm text-matrix-bright">vibecoding</span>
    </div>
  );
}

function VoteFooter({ url }: { url: string }) {
  return (
    <div className="border-t border-matrix-green/15 bg-matrix-bg/95 backdrop-blur p-6 relative z-10">
      <div className="max-w-5xl mx-auto flex items-center justify-between">
        <a href={url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-5 group">
          <img
            src={qrUrl(url, 240)}
            alt="Vote"
            className="w-36 h-36 rounded"
            style={{ filter: "drop-shadow(0 0 12px rgba(255,107,53,0.2))" }}
          />
          <div>
            <p className="text-lg font-mono font-bold text-matrix-green group-hover:text-matrix-bright transition-colors">
              {'>'} audience_voting →
            </p>
            <p className="text-sm text-matrix-dim font-mono mt-1">Scan or click to vote</p>
          </div>
        </a>
        <a href="https://t.me/+JCe8KvCwL78yNjBk" target="_blank" rel="noopener noreferrer" className="flex items-center gap-5 group">
          <div className="text-right">
            <p className="text-lg font-mono font-bold text-matrix-green group-hover:text-matrix-bright transition-colors">
              join_telegram →
            </p>
            <p className="text-sm text-matrix-dim font-mono mt-1">Chat with us</p>
          </div>
          <img
            src={qrUrl("https://t.me/+JCe8KvCwL78yNjBk", 240)}
            alt="Telegram"
            className="w-36 h-36 rounded"
            style={{ filter: "drop-shadow(0 0 12px rgba(255,60,142,0.2))" }}
          />
        </a>
      </div>
    </div>
  );
}

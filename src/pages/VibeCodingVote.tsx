import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { CheckCircle, Send, Terminal } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import BitcoinIcon from "@/components/BitcoinIcon";

function getDeviceId() {
  let id = localStorage.getItem("vibecoding_device_id");
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem("vibecoding_device_id", id);
  }
  return id;
}

type Project = {
  id: string;
  name: string;
  team_name: string;
  track: string;
};

type VoteState = {
  creativity: number;
  utility: number;
  submitted: boolean;
};

// Alternating cyberpunk color pairs
const CARD_COLORS = [
  { accent: "#ff6b35", glow: "rgba(255,107,53,0.2)", bg: "rgba(255,107,53,0.06)", border: "rgba(255,107,53,0.3)" },
  { accent: "#ff3c8e", glow: "rgba(255,60,142,0.2)", bg: "rgba(255,60,142,0.06)", border: "rgba(255,60,142,0.3)" },
  { accent: "#00e5ff", glow: "rgba(0,229,255,0.2)", bg: "rgba(0,229,255,0.06)", border: "rgba(0,229,255,0.3)" },
  { accent: "#ffb347", glow: "rgba(255,179,71,0.2)", bg: "rgba(255,179,71,0.06)", border: "rgba(255,179,71,0.3)" },
  { accent: "#7b61ff", glow: "rgba(123,97,255,0.2)", bg: "rgba(123,97,255,0.06)", border: "rgba(123,97,255,0.3)" },
  { accent: "#ff5e7a", glow: "rgba(255,94,122,0.2)", bg: "rgba(255,94,122,0.06)", border: "rgba(255,94,122,0.3)" },
];

function getCardColor(index: number) {
  return CARD_COLORS[index % CARD_COLORS.length];
}

export default function VibeCodingVote() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [votes, setVotes] = useState<Record<string, VoteState>>({});
  const deviceId = getDeviceId();
  const { toast } = useToast();

  const fetchData = useCallback(async () => {
    const [{ data: projs }, { data: existingVotes }] = await Promise.all([
      supabase.from("hackathon_projects").select("*").order("created_at", { ascending: true }),
      supabase.from("hackathon_votes").select("*").eq("device_id", deviceId),
    ]);
    if (projs) setProjects(projs);
    const restored: Record<string, VoteState> = {};
    if (existingVotes) {
      for (const v of existingVotes) {
        restored[v.project_id] = {
          creativity: Number((v as any).creativity_score) || 5,
          utility: Number((v as any).utility_score) || 5,
          submitted: true,
        };
      }
    }
    setVotes(prev => ({ ...restored, ...prev }));
  }, [deviceId]);

  useEffect(() => { fetchData(); }, [fetchData]);

  useEffect(() => {
    if (window.location.hash) {
      const el = document.getElementById(window.location.hash.slice(1));
      if (el) setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 300);
    }
  }, [projects]);

  useEffect(() => {
    const channel = supabase
      .channel("vibecoding-projects")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "hackathon_projects" }, () => fetchData())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [fetchData]);

  const getVote = (projectId: string): VoteState =>
    votes[projectId] || { creativity: 5, utility: 5, submitted: false };

  const setVoteField = (projectId: string, field: "creativity" | "utility", value: number) => {
    setVotes(prev => ({
      ...prev,
      [projectId]: { ...getVote(projectId), [field]: value, submitted: false },
    }));
  };

  const submitVote = async (projectId: string) => {
    const vote = getVote(projectId);
    const { data: existing } = await supabase
      .from("hackathon_votes")
      .select("id")
      .eq("project_id", projectId)
      .eq("device_id", deviceId)
      .maybeSingle();

    if (existing) {
      await supabase.from("hackathon_votes").update({
        score: Math.round((vote.creativity + vote.utility) / 2),
        creativity_score: vote.creativity,
        utility_score: vote.utility,
      } as any).eq("id", existing.id).eq("device_id", deviceId);
    } else {
      await supabase.from("hackathon_votes").insert({
        project_id: projectId,
        device_id: deviceId,
        score: Math.round((vote.creativity + vote.utility) / 2),
        creativity_score: vote.creativity,
        utility_score: vote.utility,
      } as any);
    }

    setVotes(prev => ({ ...prev, [projectId]: { ...vote, submitted: true } }));
    toast({ title: "✓ Vote saved", description: "You can update it anytime." });
  };

  return (
    <div className="min-h-screen bg-matrix-bg matrix-scanlines">
      {/* Header */}
      <div className="sticky top-0 z-10 bg-matrix-bg/95 backdrop-blur border-b border-matrix-green/15 p-4">
        <div className="max-w-lg mx-auto flex items-center gap-3">
          <BitcoinIcon className="w-6 h-6 text-matrix-green" />
          <span className="font-mono text-sm font-bold text-matrix-green">Bitcoin Games</span>
          <span className="text-matrix-dim/40 font-mono">/</span>
          <Terminal className="w-4 h-4 text-matrix-bright" />
          <h1 className="font-mono text-base font-bold text-matrix-bright">vote</h1>
        </div>
      </div>

      <div className="max-w-lg mx-auto p-4 space-y-5 pb-20">
        {projects.length === 0 && (
          <div className="text-center py-20 text-matrix-dim font-mono">
            <p className="text-lg">
              <span className="text-matrix-green">$</span> awaiting presentations<span className="cursor-blink"></span>
            </p>
            <p className="text-xs mt-2 opacity-60">They'll appear here automatically when started.</p>
          </div>
        )}

        {projects.map((project, idx) => {
          const vote = getVote(project.id);
          const colors = getCardColor(idx);
          return (
            <Card
              key={project.id}
              id={`project-${project.id}`}
              className="scroll-mt-20 hacker-card rounded-lg overflow-hidden"
              style={{
                background: colors.bg,
                borderColor: colors.border,
                borderWidth: "1px",
                boxShadow: `0 0 20px ${colors.glow}`,
              }}
            >
              <CardContent className="p-5 space-y-5">
                {/* Project header with index badge */}
                <div className="flex items-start gap-3">
                  <div
                    className="w-8 h-8 rounded flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5"
                    style={{ background: colors.accent, color: "#0d0a14" }}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </div>
                  <div>
                    <h2
                      className="font-mono text-xl font-bold"
                      style={{ color: colors.accent }}
                    >
                      {project.name}
                    </h2>
                    <p className="text-xs text-matrix-dim font-mono">by {project.team_name}</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm font-mono">
                      <span style={{ color: `${colors.accent}cc` }} className="font-medium">🎨 creativity</span>
                      <span
                        className="font-bold text-lg -mt-1"
                        style={{ color: colors.accent }}
                      >
                        {vote.creativity.toFixed(1)}
                      </span>
                    </div>
                    <Slider
                      min={0} max={10} step={0.5}
                      value={[vote.creativity]}
                      onValueChange={([v]) => setVoteField(project.id, "creativity", v)}
                      className="matrix-slider"
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between text-sm font-mono">
                      <span style={{ color: `${colors.accent}cc` }} className="font-medium">⚡ utility</span>
                      <span
                        className="font-bold text-lg -mt-1"
                        style={{ color: colors.accent }}
                      >
                        {vote.utility.toFixed(1)}
                      </span>
                    </div>
                    <Slider
                      min={0} max={10} step={0.5}
                      value={[vote.utility]}
                      onValueChange={([v]) => setVoteField(project.id, "utility", v)}
                      className="matrix-slider-alt"
                    />
                  </div>
                </div>

                <Button
                  className="w-full font-mono text-sm border"
                  onClick={() => submitVote(project.id)}
                  style={
                    vote.submitted
                      ? { background: "transparent", borderColor: colors.border, color: colors.accent }
                      : { background: colors.accent, borderColor: colors.accent, color: "#0d0a14" }
                  }
                >
                  {vote.submitted ? (
                    <><CheckCircle className="w-4 h-4 mr-2" /> update_vote()</>
                  ) : (
                    <><Send className="w-4 h-4 mr-2" /> submit_vote()</>
                  )}
                </Button>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

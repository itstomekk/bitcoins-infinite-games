import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/db";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Trash2, Save, ArrowLeft, Check, X, Pencil } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";

interface MatchRow {
  id: string;
  player1_name: string;
  player2_name: string;
  player1_sets: number;
  player2_sets: number;
  accepted: boolean;
  is_test: boolean;
  created_at: string;
  game_type: string;
}

type GameFilter = "all" | "pingpong" | "mariokart" | "rps";

const GAME_LABELS: Record<string, string> = {
  all: "All Games",
  pingpong: "🏓 Ping Pong",
  mariokart: "🏎️ Mario Kart",
  rps: "✊ RPS",
};

const DunaAdmin = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<MatchRow>>({});
  const [gameFilter, setGameFilter] = useState<GameFilter>("all");

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ["duna-admin-matches"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("pingpong_matches")
        .select("*")
        .eq("is_test", false)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data as MatchRow[];
    },
  });

  const filteredMatches = useMemo(() => {
    if (gameFilter === "all") return matches;
    return matches.filter(m => (m.game_type || "pingpong") === gameFilter);
  }, [matches, gameFilter]);

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pingpong_matches").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Match deleted");
      queryClient.invalidateQueries({ queryKey: ["duna-admin-matches"] });
    },
    onError: () => toast.error("Failed to delete match"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: Partial<MatchRow> }) => {
      const { error } = await supabase.from("pingpong_matches").update(updates).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Match updated");
      setEditingId(null);
      setEditData({});
      queryClient.invalidateQueries({ queryKey: ["duna-admin-matches"] });
    },
    onError: () => toast.error("Failed to update match"),
  });

  const startEdit = (m: MatchRow) => {
    setEditingId(m.id);
    setEditData({
      player1_name: m.player1_name,
      player2_name: m.player2_name,
      player1_sets: m.player1_sets,
      player2_sets: m.player2_sets,
      accepted: m.accepted,
      game_type: m.game_type || "pingpong",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditData({});
  };

  const saveEdit = () => {
    if (!editingId) return;
    updateMutation.mutate({ id: editingId, updates: editData });
  };

  return (
    <>
      <Helmet>
        <title>Duna Admin — Match Management</title>
      </Helmet>
      <div className="min-h-screen bg-background text-foreground p-4">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center gap-4 mb-6">
            <Button variant="ghost" size="icon" onClick={() => navigate("/duna")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <h1 className="text-2xl font-bold text-primary">🎮 Duna League Admin</h1>
          </div>

          <div className="flex items-center gap-3 mb-4">
            <span className="text-sm text-muted-foreground">Filter:</span>
            {(["all", "pingpong", "mariokart", "rps"] as GameFilter[]).map(g => (
              <button
                key={g}
                onClick={() => setGameFilter(g)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${
                  gameFilter === g
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                {GAME_LABELS[g]}
              </button>
            ))}
            <span className="text-sm text-muted-foreground ml-auto">{filteredMatches.length} matches</span>
          </div>

          {isLoading ? (
            <p className="text-muted-foreground">Loading...</p>
          ) : (
            <div className="rounded-xl border border-border bg-card overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="border-border">
                    <TableHead className="text-muted-foreground text-xs px-2">Date</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-2">Game</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-2">Player 1</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-2 text-center">P1</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-2 text-center">P2</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-2">Player 2</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-2 text-center">Accepted</TableHead>
                    <TableHead className="text-muted-foreground text-xs px-2 text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredMatches.map((m) => {
                    const isEditing = editingId === m.id;
                    const dt = new Date(m.created_at);
                    const gt = m.game_type || "pingpong";
                    return (
                      <TableRow key={m.id} className="border-border">
                        <TableCell className="text-muted-foreground text-xs px-2 py-1.5 whitespace-nowrap">
                          {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-xs">
                          {isEditing ? (
                            <Select value={editData.game_type || gt} onValueChange={v => setEditData(d => ({ ...d, game_type: v }))}>
                              <SelectTrigger className="h-7 text-xs w-24"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="pingpong">Ping Pong</SelectItem>
                                <SelectItem value="mariokart">Mario Kart</SelectItem>
                                <SelectItem value="rps">RPS</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            <span className="text-xs">{GAME_LABELS[gt] || gt}</span>
                          )}
                        </TableCell>
                        <TableCell className="px-2 py-1.5">
                          {isEditing ? (
                            <Input className="h-7 text-xs w-28" value={editData.player1_name || ""} onChange={e => setEditData(d => ({ ...d, player1_name: e.target.value }))} />
                          ) : (
                            <span className="text-sm font-medium">{m.player1_name}</span>
                          )}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-center">
                          {isEditing ? (
                            <Input className="h-7 text-xs w-12 text-center" type="number" min={0} value={editData.player1_sets ?? 0} onChange={e => setEditData(d => ({ ...d, player1_sets: parseInt(e.target.value) || 0 }))} />
                          ) : (
                            <span className={`text-sm font-mono font-bold ${m.player1_sets > m.player2_sets ? 'text-primary' : ''}`}>{m.player1_sets}</span>
                          )}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-center">
                          {isEditing ? (
                            <Input className="h-7 text-xs w-12 text-center" type="number" min={0} value={editData.player2_sets ?? 0} onChange={e => setEditData(d => ({ ...d, player2_sets: parseInt(e.target.value) || 0 }))} />
                          ) : (
                            <span className={`text-sm font-mono font-bold ${m.player2_sets > m.player1_sets ? 'text-primary' : ''}`}>{m.player2_sets}</span>
                          )}
                        </TableCell>
                        <TableCell className="px-2 py-1.5">
                          {isEditing ? (
                            <Input className="h-7 text-xs w-28" value={editData.player2_name || ""} onChange={e => setEditData(d => ({ ...d, player2_name: e.target.value }))} />
                          ) : (
                            <span className="text-sm font-medium">{m.player2_name}</span>
                          )}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-center">
                          {isEditing ? (
                            <button onClick={() => setEditData(d => ({ ...d, accepted: !d.accepted }))} className={`px-2 py-0.5 rounded text-xs font-medium ${editData.accepted ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                              {editData.accepted ? "Yes" : "No"}
                            </button>
                          ) : (
                            <span className={`text-xs ${m.accepted ? 'text-green-400' : 'text-red-400'}`}>{m.accepted ? "✓" : "✗"}</span>
                          )}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-center">
                          {isEditing ? (
                            <div className="flex gap-1 justify-center">
                              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={saveEdit} disabled={updateMutation.isPending}>
                                <Check className="h-3.5 w-3.5 text-green-400" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={cancelEdit}>
                                <X className="h-3.5 w-3.5 text-red-400" />
                              </Button>
                            </div>
                          ) : (
                            <div className="flex gap-1 justify-center">
                              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => startEdit(m)}>
                                <Pencil className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => {
                                if (confirm("Delete this match?")) deleteMutation.mutate(m.id);
                              }}>
                                <Trash2 className="h-3.5 w-3.5 text-red-400" />
                              </Button>
                            </div>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default DunaAdmin;

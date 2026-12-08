import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/lib/db";
import { Table, TableHeader, TableBody, TableHead, TableRow, TableCell } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Trash2, Save, ArrowLeft, Check, X } from "lucide-react";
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
}

const PingPongAdmin = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<MatchRow>>({});

  const { data: matches = [], isLoading } = useQuery({
    queryKey: ["pingpong-admin-matches"],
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

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("pingpong_matches").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Match deleted");
      queryClient.invalidateQueries({ queryKey: ["pingpong-admin-matches"] });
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
      queryClient.invalidateQueries({ queryKey: ["pingpong-admin-matches"] });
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
        <title>Ping Pong Admin — Bitcoin Games</title>
      </Helmet>
      <div className="min-h-screen bg-background text-foreground">
        <div className="max-w-5xl mx-auto px-4 py-8">
          <div className="flex items-center gap-3 mb-6">
            <Button variant="ghost" size="sm" onClick={() => navigate("/pingpong")}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
            <h1 className="text-2xl font-bold font-display text-primary">🏓 Ping Pong Admin</h1>
          </div>

          <p className="text-sm text-muted-foreground mb-4">
            {matches.length} production matches. Click a row to edit, or delete.
          </p>

          <div className="rounded-xl border border-border bg-card overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="border-border">
                  <TableHead className="text-muted-foreground text-xs px-2">Date</TableHead>
                  <TableHead className="text-muted-foreground text-xs px-2">Player 1</TableHead>
                  <TableHead className="text-muted-foreground text-xs px-2 text-center">P1 Sets</TableHead>
                  <TableHead className="text-muted-foreground text-xs px-2 text-center">P2 Sets</TableHead>
                  <TableHead className="text-muted-foreground text-xs px-2">Player 2</TableHead>
                  <TableHead className="text-muted-foreground text-xs px-2 text-center">Accepted</TableHead>
                  <TableHead className="text-muted-foreground text-xs px-2 text-center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">Loading...</TableCell>
                  </TableRow>
                ) : matches.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-muted-foreground py-8">No matches</TableCell>
                  </TableRow>
                ) : (
                  matches.map((m) => {
                    const isEditing = editingId === m.id;
                    const dt = new Date(m.created_at);
                    return (
                      <TableRow
                        key={m.id}
                        className={`border-border cursor-pointer ${isEditing ? "bg-primary/5" : "hover:bg-muted/50"}`}
                        onClick={() => !isEditing && startEdit(m)}
                      >
                        <TableCell className="text-muted-foreground text-xs px-2 py-1.5 whitespace-nowrap">
                          {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-sm">
                          {isEditing ? (
                            <Input
                              value={editData.player1_name || ""}
                              onChange={(e) => setEditData({ ...editData, player1_name: e.target.value })}
                              className="h-7 text-sm"
                              onClick={(e) => e.stopPropagation()}
                            />
                          ) : (
                            m.player1_name
                          )}
                        </TableCell>
                        <TableCell className="text-center px-2 py-1.5 text-sm">
                          {isEditing ? (
                            <Input
                              type="number"
                              value={editData.player1_sets ?? 0}
                              onChange={(e) => setEditData({ ...editData, player1_sets: parseInt(e.target.value) || 0 })}
                              className="h-7 text-sm w-16 mx-auto text-center"
                              onClick={(e) => e.stopPropagation()}
                            />
                          ) : (
                            m.player1_sets
                          )}
                        </TableCell>
                        <TableCell className="text-center px-2 py-1.5 text-sm">
                          {isEditing ? (
                            <Input
                              type="number"
                              value={editData.player2_sets ?? 0}
                              onChange={(e) => setEditData({ ...editData, player2_sets: parseInt(e.target.value) || 0 })}
                              className="h-7 text-sm w-16 mx-auto text-center"
                              onClick={(e) => e.stopPropagation()}
                            />
                          ) : (
                            m.player2_sets
                          )}
                        </TableCell>
                        <TableCell className="px-2 py-1.5 text-sm">
                          {isEditing ? (
                            <Input
                              value={editData.player2_name || ""}
                              onChange={(e) => setEditData({ ...editData, player2_name: e.target.value })}
                              className="h-7 text-sm"
                              onClick={(e) => e.stopPropagation()}
                            />
                          ) : (
                            m.player2_name
                          )}
                        </TableCell>
                        <TableCell className="text-center px-2 py-1.5 text-sm">
                          {isEditing ? (
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-7"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditData({ ...editData, accepted: !editData.accepted });
                              }}
                            >
                              {editData.accepted ? (
                                <Check className="h-4 w-4 text-green-400" />
                              ) : (
                                <X className="h-4 w-4 text-red-400" />
                              )}
                            </Button>
                          ) : m.accepted ? (
                            <Check className="h-4 w-4 text-green-400 mx-auto" />
                          ) : (
                            <X className="h-4 w-4 text-red-400 mx-auto" />
                          )}
                        </TableCell>
                        <TableCell className="text-center px-2 py-1.5">
                          {isEditing ? (
                            <div className="flex gap-1 justify-center" onClick={(e) => e.stopPropagation()}>
                              <Button size="sm" variant="default" className="h-7 px-2" onClick={saveEdit} disabled={updateMutation.isPending}>
                                <Save className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="sm" variant="ghost" className="h-7 px-2" onClick={cancelEdit}>
                                <X className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          ) : (
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-destructive hover:text-destructive"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (confirm(`Delete ${m.player1_name} vs ${m.player2_name}?`)) {
                                  deleteMutation.mutate(m.id);
                                }
                              }}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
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
    </>
  );
};

export default PingPongAdmin;

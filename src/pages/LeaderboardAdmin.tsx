import { useEffect, useState } from "react";
import { supabase } from "@/lib/db";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/hooks/use-toast";
import { Save, Loader2, Plus, SaveAll } from "lucide-react";

const GAME_KEYS = [
  "poker", "pingpong", "speedway", "blockheight", "vibecoding",
  "dicemine", "perfectcircle", "chainduel", "rps", "sail", "chess", "openmic",
];

const GAME_LABELS: Record<string, string> = {
  poker: "Poker",
  pingpong: "Pong",
  speedway: "Speed",
  blockheight: "Run",
  vibecoding: "Vibe",
  dicemine: "Dice",
  perfectcircle: "Circle",
  chainduel: "Chain",
  rps: "RPS",
  sail: "Sail",
  chess: "Chess",
  openmic: "Mic",
};

interface PlayerRow {
  id: string;
  email: string;
  name: string | null;
  source: string | null;
  [key: string]: any;
}

const LeaderboardAdmin = () => {
  const [players, setPlayers] = useState<PlayerRow[]>([]);
  const [edited, setEdited] = useState<Record<string, Record<string, any>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [savingAll, setSavingAll] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetchPlayers();
  }, []);

  const fetchPlayers = async () => {
    try {
      const { data, error } = await supabase.functions.invoke("leaderboard-admin");
      if (error) throw error;
      setPlayers(data || []);
      setEdited({});
    } catch (err: any) {
      toast({ title: "Error loading players", description: err.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (playerId: string, col: string, value: string) => {
    if (col === "name") {
      setEdited((prev) => ({
        ...prev,
        [playerId]: { ...prev[playerId], name: value },
      }));
      return;
    }
    const num = value === "" ? 0 : parseInt(value, 10);
    if (isNaN(num)) return;
    setEdited((prev) => ({
      ...prev,
      [playerId]: { ...prev[playerId], [col]: num },
    }));
  };

  const getValue = (player: PlayerRow, col: string): any => {
    if (edited[player.id]?.[col] !== undefined) return edited[player.id][col];
    return player[col] || (col === "name" ? "" : 0);
  };

  const getTotal = (player: PlayerRow): number => {
    let sum = player.source === "system" ? 0 : 5;
    for (const key of GAME_KEYS) {
      const col = `points_${key}`;
      sum += Number(getValue(player, col)) || 0;
    }
    return sum;
  };

  const isEdited = (playerId: string): boolean => {
    return !!edited[playerId] && Object.keys(edited[playerId]).length > 0;
  };

  const savePlayer = async (playerId: string) => {
    if (!edited[playerId]) return;
    setSaving(playerId);
    try {
      const { error } = await supabase.functions.invoke("leaderboard-admin", {
        body: { action: "update", id: playerId, updates: edited[playerId] },
      });
      if (error) throw error;
      setPlayers((prev) =>
        prev.map((p) => {
          if (p.id !== playerId) return p;
          const updated = { ...p };
          for (const [col, val] of Object.entries(edited[playerId])) {
            updated[col] = val;
          }
          return updated;
        })
      );
      setEdited((prev) => {
        const next = { ...prev };
        delete next[playerId];
        return next;
      });
      toast({ title: "Saved!" });
    } catch (err: any) {
      toast({ title: "Save failed", description: err.message, variant: "destructive" });
    } finally {
      setSaving(null);
    }
  };

  const saveAll = async () => {
    const editedIds = Object.keys(edited).filter((id) => Object.keys(edited[id]).length > 0);
    if (editedIds.length === 0) return;
    setSavingAll(true);
    let failed = 0;
    for (const id of editedIds) {
      try {
        const { error } = await supabase.functions.invoke("leaderboard-admin", {
          body: { action: "update", id, updates: edited[id] },
        });
        if (error) throw error;
        setPlayers((prev) =>
          prev.map((p) => {
            if (p.id !== id) return p;
            const updated = { ...p };
            for (const [col, val] of Object.entries(edited[id])) {
              updated[col] = val;
            }
            return updated;
          })
        );
        setEdited((prev) => {
          const next = { ...prev };
          delete next[id];
          return next;
        });
      } catch {
        failed++;
      }
    }
    setSavingAll(false);
    if (failed > 0) {
      toast({ title: `Saved with ${failed} error(s)`, variant: "destructive" });
    } else {
      toast({ title: `Saved ${editedIds.length} player(s)!` });
    }
  };

  const addPlayer = async () => {
    if (!newName.trim()) return;
    setAdding(true);
    try {
      const email = newEmail.trim() || `${newName.trim().toLowerCase().replace(/\s+/g, ".")}@noemail.local`;
      const { error } = await supabase.functions.invoke("leaderboard-admin", {
        body: { action: "add", name: newName.trim(), email },
      });
      if (error) throw error;
      toast({ title: "Player added!" });
      setNewName("");
      setNewEmail("");
      setShowAddForm(false);
      setLoading(true);
      fetchPlayers();
    } catch (err: any) {
      toast({ title: "Add failed", description: err.message, variant: "destructive" });
    } finally {
      setAdding(false);
    }
  };

  const editedCount = Object.keys(edited).filter((id) => Object.keys(edited[id]).length > 0).length;
  const sorted = [...players].sort((a, b) => getTotal(b) - getTotal(a));

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-6 px-2">
      <div className="max-w-[1600px] mx-auto">
        <div className="flex items-center justify-between mb-4 gap-2 flex-wrap">
          <h1 className="font-display text-xl font-bold text-foreground">Leaderboard Admin</h1>
          <div className="flex items-center gap-2">
            <Button size="sm" variant="outline" onClick={() => setShowAddForm(!showAddForm)}>
              <Plus className="w-4 h-4 mr-1" /> Add Player
            </Button>
            <Button
              size="sm"
              variant={editedCount > 0 ? "default" : "ghost"}
              disabled={editedCount === 0 || savingAll}
              onClick={saveAll}
            >
              {savingAll ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <SaveAll className="w-4 h-4 mr-1" />}
              Save All {editedCount > 0 && `(${editedCount})`}
            </Button>
            <a href="/leaderboard" className="text-xs text-primary hover:underline">← Back</a>
          </div>
        </div>

        {showAddForm && (
          <div className="flex items-center gap-2 mb-4 p-3 rounded-lg border border-border bg-card/50">
            <Input
              placeholder="Player name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              className="max-w-[200px] h-8 text-sm"
            />
            <Input
              placeholder="Email (optional)"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              className="max-w-[200px] h-8 text-sm"
            />
            <Button size="sm" onClick={addPlayer} disabled={adding || !newName.trim()}>
              {adding ? <Loader2 className="w-3 h-3 animate-spin" /> : "Add"}
            </Button>
          </div>
        )}

        <div className="relative w-full overflow-x-auto rounded-xl border border-border bg-card/50">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="px-2 py-2 text-left text-muted-foreground font-semibold sticky left-0 bg-muted/30 z-10">#</th>
                <th className="px-2 py-2 text-left text-muted-foreground font-semibold sticky left-8 bg-muted/30 z-10 min-w-[140px]">Player</th>
                {GAME_KEYS.map((key) => (
                  <th key={key} className="px-1 py-2 text-center text-muted-foreground font-semibold min-w-[52px]">
                    {GAME_LABELS[key]}
                  </th>
                ))}
                <th className="px-2 py-2 text-center text-muted-foreground font-semibold">Σ</th>
                <th className="px-2 py-2 text-center text-muted-foreground font-semibold">Save</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((player, idx) => (
                <tr key={player.id} className="border-b border-border/30 hover:bg-muted/20">
                  <td className="px-2 py-1.5 text-muted-foreground sticky left-0 bg-background z-10">{idx + 1}</td>
                  <td className="px-1 py-0.5 sticky left-8 bg-background z-10">
                    <Input
                      value={getValue(player, "name")}
                      onChange={(e) => handleChange(player.id, "name", e.target.value)}
                      className={`h-7 text-xs px-1 min-w-[120px] ${edited[player.id]?.name !== undefined ? "border-primary bg-primary/10" : "border-border/50"}`}
                    />
                  </td>
                  {GAME_KEYS.map((key) => {
                    const col = `points_${key}`;
                    const val = getValue(player, col);
                    const wasEdited = edited[player.id]?.[col] !== undefined;
                    return (
                      <td key={key} className="px-0.5 py-0.5 text-center">
                        <Input
                          type="number"
                          min={0}
                          value={val}
                          onChange={(e) => handleChange(player.id, col, e.target.value)}
                          className={`w-12 h-7 text-center text-xs px-1 ${wasEdited ? "border-primary bg-primary/10" : "border-border/50"}`}
                        />
                      </td>
                    );
                  })}
                  <td className="px-2 py-1.5 text-center font-bold text-foreground">{getTotal(player)}</td>
                  <td className="px-2 py-1.5 text-center">
                    <Button
                      size="sm"
                      variant={isEdited(player.id) ? "default" : "ghost"}
                      disabled={!isEdited(player.id) || saving === player.id}
                      onClick={() => savePlayer(player.id)}
                      className="h-7 w-7 p-0"
                    >
                      {saving === player.id ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : (
                        <Save className="w-3 h-3" />
                      )}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default LeaderboardAdmin;

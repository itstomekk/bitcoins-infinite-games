import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/lib/db";
import BitcoinIcon from "@/components/BitcoinIcon";

const Unsubscribe = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const [status, setStatus] = useState<"loading" | "valid" | "already" | "error" | "done">("loading");

  useEffect(() => {
    if (!token) { setStatus("error"); return; }
    fetch(`/api/email-unsubscribe?token=${encodeURIComponent(token)}`)
      .then(r => r.json())
      .then(data => {
        if (data.valid === false && data.reason === "already_unsubscribed") setStatus("already");
        else if (data.valid) setStatus("valid");
        else setStatus("error");
      })
      .catch(() => setStatus("error"));
  }, [token]);

  const handleConfirm = async () => {
    if (!token) return;
    try {
      const { data, error } = await supabase.functions.invoke("handle-email-unsubscribe", { body: { token } });
      if (error) throw error;
      if (data?.success) setStatus("done");
      else if (data?.reason === "already_unsubscribed") setStatus("already");
      else setStatus("error");
    } catch { setStatus("error"); }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-6">
      <div className="max-w-md w-full text-center space-y-6">
        <BitcoinIcon className="w-10 h-10 text-primary mx-auto" />
        <h1 className="font-display text-2xl font-bold text-foreground">Email Preferences</h1>
        {status === "loading" && <p className="text-muted-foreground">Verifying...</p>}
        {status === "valid" && (
          <div className="space-y-4">
            <p className="text-muted-foreground">Click below to unsubscribe from Bitcoin Games emails.</p>
            <button onClick={handleConfirm} className="px-6 py-3 rounded-lg bg-destructive text-destructive-foreground font-semibold hover:opacity-90 transition-opacity">
              Confirm Unsubscribe
            </button>
          </div>
        )}
        {status === "done" && <p className="text-muted-foreground">You've been unsubscribed. You won't receive any more emails from us.</p>}
        {status === "already" && <p className="text-muted-foreground">You're already unsubscribed.</p>}
        {status === "error" && <p className="text-muted-foreground">Invalid or expired link. Please contact us if you need help.</p>}
      </div>
    </main>
  );
};

export default Unsubscribe;

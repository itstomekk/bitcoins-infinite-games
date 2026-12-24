import { useState, type FormEvent, type ReactNode } from "react";
import { Helmet } from "react-helmet-async";
import { getAdminToken, setAdminToken } from "@/lib/db";

// Password gate for the admin pages (ADMIN_PASSWORD Pages secret). The Lovable version had no login.
// The signed token lives in sessionStorage and is sent as x-admin-token by src/lib/db.ts.
const AdminGate = ({ children }: { children: ReactNode }) => {
  const [authed, setAuthed] = useState(() => !!getAdminToken());
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (authed) return <>{children}</>;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/admin", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "verify", password }),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.token) {
        setAdminToken(data.token);
        setAuthed(true);
      } else {
        if (res.status === 429) {
          const mins = Math.max(1, Math.ceil(Number(res.headers.get("retry-after") || 900) / 60));
          setError(`Too many wrong passwords. Try again in ${mins} min.`);
        } else {
          setError(res.status === 401 ? "Wrong password" : "Login unavailable");
        }
      }
    } catch {
      setError("Network error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen bg-background flex items-center justify-center px-6">
      <Helmet>
        <title>Admin login — Bitcoin Games</title>
        <meta name="robots" content="noindex" />
      </Helmet>
      <form onSubmit={submit} className="w-full max-w-xs space-y-4">
        <h1 className="font-display text-xl font-bold text-foreground text-center">Admin login</h1>
        <input
          type="password"
          autoFocus
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Password"
          className="w-full rounded-md border border-border bg-card px-3 py-2 text-foreground"
        />
        {error && <p className="text-sm text-destructive text-center">{error}</p>}
        <button
          type="submit"
          disabled={busy || !password}
          className="w-full rounded-md bg-primary px-3 py-2 font-semibold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "Checking..." : "Log in"}
        </button>
      </form>
    </main>
  );
};

export default AdminGate;

// Browser client for the site's Pages Functions. It replaces the Supabase client with the same call
// chain the pages already use (from().select().eq().order(), insert, update, delete, functions.invoke,
// channel), so the pages only changed their import line. Every request goes to /api/* on the same origin;
// the server (functions/api/db/[table].ts) decides which tables and operations are allowed.

type Filter = [string, "eq" | "neq" | "is", unknown];
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;
export interface ApiError {
  message: string;
  status?: number;
}
export interface Result<T = Any> {
  data: T;
  error: ApiError | null;
  count?: number | null;
  status?: number;
}

const ADMIN_KEY = "bg_admin_token";

export function getAdminToken(): string | null {
  try {
    const t = sessionStorage.getItem(ADMIN_KEY);
    if (!t) return null;
    const exp = Number(t.split(".")[0]);
    if (!exp || exp < Date.now()) {
      sessionStorage.removeItem(ADMIN_KEY);
      return null;
    }
    return t;
  } catch {
    return null;
  }
}

export function setAdminToken(token: string | null) {
  try {
    if (token) sessionStorage.setItem(ADMIN_KEY, token);
    else sessionStorage.removeItem(ADMIN_KEY);
  } catch {
    /* storage blocked */
  }
}

function headers(): Record<string, string> {
  const h: Record<string, string> = { "content-type": "application/json" };
  const t = getAdminToken();
  if (t) h["x-admin-token"] = t;
  return h;
}

async function request(method: string, path: string, body?: unknown): Promise<{ status: number; json: Any }> {
  const res = await fetch(path, { method, headers: headers(), body: body === undefined ? undefined : JSON.stringify(body) });
  let json: Any = null;
  try {
    json = await res.json();
  } catch {
    /* empty body */
  }
  return { status: res.status, json };
}

class Query implements PromiseLike<Result> {
  private action: "select" | "insert" | "update" | "delete" = "select";
  private columns = "*";
  private filters: Filter[] = [];
  private orders: [string, boolean][] = [];
  private lim?: number;
  private countMode?: "exact";
  private head = false;
  private singleMode?: "single" | "maybe";
  private values?: unknown;
  private returning = false;

  constructor(private table: string) {}

  select(columns = "*", opts?: { count?: "exact"; head?: boolean }) {
    if (this.action === "select") {
      this.columns = columns;
      if (opts?.count) this.countMode = opts.count;
      if (opts?.head) this.head = true;
    } else {
      this.returning = true;
    }
    return this;
  }
  insert(values: unknown) {
    this.action = "insert";
    this.values = values;
    return this;
  }
  update(values: unknown) {
    this.action = "update";
    this.values = values;
    return this;
  }
  delete() {
    this.action = "delete";
    return this;
  }
  eq(col: string, val: unknown) {
    this.filters.push([col, "eq", val]);
    return this;
  }
  neq(col: string, val: unknown) {
    this.filters.push([col, "neq", val]);
    return this;
  }
  is(col: string, val: null) {
    this.filters.push([col, "is", val]);
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }) {
    this.orders.push([col, opts?.ascending !== false]);
    return this;
  }
  limit(n: number) {
    this.lim = n;
    return this;
  }
  maybeSingle() {
    this.singleMode = "maybe";
    if (this.action !== "select") this.returning = true;
    return this;
  }
  single() {
    this.singleMode = "single";
    if (this.action !== "select") this.returning = true;
    return this;
  }

  private async run(): Promise<Result> {
    try {
      const { status, json } = await request("POST", `/api/db/${this.table}`, {
        action: this.action,
        columns: this.columns,
        filters: this.filters.length ? this.filters : undefined,
        order: this.orders.length ? this.orders : undefined,
        limit: this.lim,
        count: this.countMode,
        head: this.head || undefined,
        values: this.values,
        returning: this.returning || undefined,
      });
      if (status >= 400 || !json) {
        return { data: null, error: { message: json?.error?.message || `HTTP ${status}`, status }, count: null, status };
      }
      let data = json.data ?? null;
      if (this.singleMode) {
        const rows = Array.isArray(data) ? data : data ? [data] : [];
        if (rows.length > 1) return { data: null, error: { message: "more than one row", status: 406 }, status: 406 };
        if (!rows.length && this.singleMode === "single") return { data: null, error: { message: "no rows", status: 406 }, status: 406 };
        data = rows[0] ?? null;
      }
      return { data, error: null, count: json.count ?? null, status };
    } catch (e) {
      return { data: null, error: { message: String((e as Error)?.message || e) }, count: null };
    }
  }

  then<A = Result, B = never>(onfulfilled?: ((v: Result) => A | PromiseLike<A>) | null, onrejected?: ((r: unknown) => B | PromiseLike<B>) | null) {
    return this.run().then(onfulfilled, onrejected);
  }
}

// Old Supabase edge function names -> new Pages Functions.
const FUNCTIONS: Record<string, { method: string; path: string }> = {
  "get-leaderboard": { method: "GET", path: "/api/leaderboard" },
  "leaderboard-admin": { method: "POST", path: "/api/leaderboard-admin" },
  "handle-email-unsubscribe": { method: "POST", path: "/api/email-unsubscribe" },
};

async function invoke(name: string, opts?: { body?: unknown }): Promise<Result> {
  const fn = FUNCTIONS[name];
  if (!fn) return { data: null, error: { message: `unknown function ${name}` } };
  try {
    const { status, json } = await request(fn.method, fn.path, fn.method === "GET" ? undefined : opts?.body ?? {});
    if (status >= 400) return { data: null, error: { message: json?.error?.message || json?.error || `HTTP ${status}`, status } };
    return { data: json, error: null };
  } catch (e) {
    return { data: null, error: { message: String((e as Error)?.message || e) } };
  }
}

// Supabase realtime replacement: poll. Each subscribed callback runs every 5 seconds.
interface Channel {
  on: (...args: Any[]) => Channel;
  subscribe: () => Channel;
  _timer?: ReturnType<typeof setInterval>;
  _cbs: (() => void)[];
}
function channel(_name: string): Channel {
  const ch: Channel = {
    _cbs: [],
    on(...args: Any[]) {
      const cb = args[args.length - 1];
      if (typeof cb === "function") ch._cbs.push(cb);
      return ch;
    },
    subscribe() {
      if (!ch._timer) ch._timer = setInterval(() => ch._cbs.forEach((cb) => cb()), 5000);
      return ch;
    },
  };
  return ch;
}
function removeChannel(ch: Channel) {
  if (ch?._timer) clearInterval(ch._timer);
}

export const supabase = {
  from: (table: string) => new Query(table),
  functions: { invoke },
  channel,
  removeChannel,
};

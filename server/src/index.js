/* Serwer synchronizacji: przechowuje wyłącznie zaszyfrowane na urządzeniu paczki.
   Nie zna kodu połączenia ani klucza, więc nie potrafi niczego odczytać. */
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS vault(id TEXT PRIMARY KEY, auth TEXT NOT NULL, seq INTEGER NOT NULL DEFAULT 0, t INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS item(v TEXT NOT NULL, k TEXT NOT NULL, seq INTEGER NOT NULL, d TEXT, PRIMARY KEY(v,k))",
  "CREATE INDEX IF NOT EXISTS item_seq ON item(v,seq)"
];
const CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS",
  "Access-Control-Allow-Headers": "Authorization,Content-Type", "Access-Control-Max-Age": "86400"};
const out = (o, status = 200) => new Response(JSON.stringify(o), {status, headers: {...CORS, "Content-Type": "application/json", "Cache-Control": "no-store"}});
const MAX_ITEM = 1500000, MAX_PUT = 20, MAX_BODY = 4000000, MAX_VAULT = 40000000, PAGE = 100, PAGE_BYTES = 3000000;
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
let ready = null;

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, {headers: CORS});
    const url = new URL(req.url), m = url.pathname.match(/^\/v1\/([0-9a-f]{32})(\/items)?$/);
    if (!m) return out({error: "path"}, url.pathname === "/" ? 200 : 404);
    const id = m[1], token = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
    if (!/^[0-9a-f]{64}$/.test(token)) return out({error: "auth"}, 401);
    const db = env.DB;
    try {
      if (!ready) ready = db.batch(SCHEMA.map(s => db.prepare(s))).catch(e => { ready = null; throw e; });
      await ready;
      const auth = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
      const v = await db.prepare("SELECT auth, seq FROM vault WHERE id=?").bind(id).first();
      if (!m[2] && req.method === "POST") {
        if (v) return v.auth === auth ? out({ok: true}) : out({error: "auth"}, 403);
        // limit połączeń: adres serwera jest jawny, więc nikt obcy nie może go zapełnić
        const n = await db.prepare("SELECT COUNT(*) AS n FROM vault").first("n");
        if (n >= Number(env.MAX_VAULTS || 25)) return out({error: "full"}, 507);
        await db.prepare("INSERT OR IGNORE INTO vault(id,auth,t) VALUES(?,?,?)").bind(id, auth, Date.now()).run();
        return out({ok: true}, 201);
      }
      if (!v) return out({error: "gone"}, 404);
      if (v.auth !== auth) return out({error: "auth"}, 403);
      if (!m[2] && req.method === "DELETE") {
        await db.batch([db.prepare("DELETE FROM item WHERE v=?").bind(id), db.prepare("DELETE FROM vault WHERE id=?").bind(id)]);
        return out({ok: true});
      }
      if (m[2] && req.method === "GET") {
        const since = Math.max(0, Number(url.searchParams.get("since")) || 0);
        const {results} = await db.prepare("SELECT k, seq, d FROM item WHERE v=? AND seq>? ORDER BY seq LIMIT ?").bind(id, since, PAGE).all();
        const items = [];
        let size = 0;
        for (const r of results) { if (items.length && size + (r.d || "").length > PAGE_BYTES) break; size += (r.d || "").length; items.push(r); }
        return out({items, more: items.length < results.length || results.length === PAGE});
      }
      if (m[2] && req.method === "PUT") {
        const text = await req.text();
        if (text.length > MAX_BODY) return out({error: "big"}, 413);
        const items = JSON.parse(text).items;
        if (!Array.isArray(items) || items.length > MAX_PUT || !items.every(x => /^[0-9a-f]{32}$/.test(x.k) && Number.isInteger(x.base) && (x.d === null || typeof x.d === "string" && x.d.length <= MAX_ITEM))) return out({error: "bad"}, 400);
        const used = await db.prepare("SELECT COALESCE(SUM(LENGTH(d)),0) AS n FROM item WHERE v=?").bind(id).first("n");
        if (used + text.length > MAX_VAULT) return out({error: "full"}, 507);
        // zapis przechodzi tylko wtedy, gdy urządzenie widziało poprzednią wersję (base); inaczej najpierw pobiera i scala
        const seq = "(SELECT seq FROM vault WHERE id=?1)", stmts = [];
        for (const x of items) {
          stmts.push(db.prepare("UPDATE vault SET seq=seq+1 WHERE id=?").bind(id));
          stmts.push(x.base === 0
            ? db.prepare(`INSERT INTO item(v,k,seq,d) VALUES(?1,?2,${seq},?3) ON CONFLICT(v,k) DO NOTHING RETURNING seq`).bind(id, x.k, x.d)
            : db.prepare(`UPDATE item SET seq=${seq}, d=?3 WHERE v=?1 AND k=?2 AND seq=?4 RETURNING seq`).bind(id, x.k, x.d, x.base));
        }
        const res = items.length ? await db.batch(stmts) : [], ok = [], conflict = [];
        items.forEach((x, i) => { const r = res[2 * i + 1].results[0]; r ? ok.push({k: x.k, seq: r.seq}) : conflict.push(x.k); });
        return out({ok, conflict});
      }
      return out({error: "method"}, 405);
    } catch (e) {
      return out({error: "server"}, 500);
    }
  }
};

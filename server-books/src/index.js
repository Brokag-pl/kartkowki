/* Zadania z podręczników: jedna zaszyfrowana paczka, wydawana tylko temu, kto zna hasło do bazy.
   data.json tworzy tools/books.py i nie trafia do repozytorium. Usunięcie Workera usuwa paczkę. */
import data from "./data.json";

const CORS = {"Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "GET,OPTIONS",
  "Access-Control-Allow-Headers": "Authorization", "Access-Control-Max-Age": "86400", "Cache-Control": "no-store"};
const out = (body, status = 200) => new Response(body, {status, headers: {...CORS, "Content-Type": "application/json"}});

export default {
  async fetch(req) {
    if (req.method === "OPTIONS") return new Response(null, {headers: CORS});
    if (req.method !== "GET" || new URL(req.url).pathname !== "/v1/books") return out("{}", 404);
    const token = (req.headers.get("Authorization") || "").replace(/^Bearer /, "");
    const hash = [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)))].map(x => x.toString(16).padStart(2, "0")).join("");
    if (hash !== data.auth) return out("{}", 403);
    return out(JSON.stringify({iv: data.iv, ct: data.ct}));
  }
};

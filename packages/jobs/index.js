// Uniq jobs: a small client for Uniq's public jobs API (https://uniq.team/developers).
// Open roles in Israel, the companies hiring and the hiring numbers. No sign-in, no key, no dependencies.
// Each role links to its page on uniq.team, where the person signs in to read it in full and apply.

export const DEFAULT_BASE_URL = "https://uniq.team";
const API = "/jobs/api/v1";

export const FAMILIES = ["product-marketing", "marketing", "growth", "product", "sales", "partnerships", "customer-success", "finance", "accounting", "operations", "people", "data", "design", "engineering", "legal"];
export const CITIES = ["tel-aviv", "herzliya", "ramat-gan", "petah-tikva", "raanana", "jerusalem", "haifa", "netanya", "rehovot", "beer-sheva", "hod-hasharon", "kfar-saba", "rosh-haayin", "yokneam", "bnei-brak", "holon", "rishon-lezion", "remote"];
export const LEVELS = ["junior", "mid", "senior", "director", "executive"];

/** An error answer from the API (application/problem+json): status, code, hint, and retryAfter (seconds) on a 429. */
export class UniqApiError extends Error {
  constructor(status, problem = {}, retryAfter = null) {
    super(problem.detail || problem.title || `Uniq API answered ${status}`);
    this.name = "UniqApiError";
    this.status = status;
    this.code = problem.code || null;
    this.hint = problem.hint || null;
    this.retryAfter = retryAfter;
    this.problem = problem;
  }
}

/**
 * A client. Options: baseUrl (default https://uniq.team), fetch (default globalThis.fetch), userAgent.
 * Every method returns the API's JSON as it is; see https://uniq.team/jobs/openapi.json for the fields.
 */
export function createClient({ baseUrl = DEFAULT_BASE_URL, fetch: f = globalThis.fetch, userAgent = "uniq-jobs-js" } = {}) {
  if (typeof f !== "function") throw new TypeError("No fetch: use Node 18 or later, or pass { fetch }.");
  const base = String(baseUrl).replace(/\/+$/, "");
  async function call(path, params = {}, init = {}) {
    const u = new URL(base + path);
    for (const [k, v] of Object.entries(params)) if (v != null && v !== "") u.searchParams.set(k, String(v));
    const headers = { Accept: "application/json", ...(init.body ? { "Content-Type": "application/json" } : {}) };
    if (userAgent && typeof process !== "undefined") headers["User-Agent"] = userAgent;
    const r = await f(u, { ...init, headers: { ...headers, ...(init.headers || {}) } });
    const text = await r.text();
    let body = null;
    try { body = text ? JSON.parse(text) : null; } catch { body = { detail: text.slice(0, 300) }; }
    if (!r.ok) {
      const ra = Number(r.headers.get("retry-after"));
      throw new UniqApiError(r.status, body || {}, Number.isFinite(ra) && ra > 0 ? ra : null);
    }
    return body;
  }
  return {
    /** Open roles, newest first. { family, city, level, company, q, limit (1-50), cursor } → { data, total, nextCursor, updatedAt } */
    searchJobs: (filters = {}) => call(`${API}/openings`, pick(filters, ["family", "city", "level", "company", "q", "limit", "cursor"])),
    /** One open role by id. */
    getJob: (id) => call(`${API}/openings/${encodeURIComponent(String(id))}`),
    /** Every open role matching the filters, page by page (an async iterator). Stops after max roles (default 200). */
    async *allJobs(filters = {}, { max = 200 } = {}) {
      let cursor, n = 0;
      do {
        const page = await call(`${API}/openings`, { ...pick(filters, ["family", "city", "level", "company", "q"]), limit: 50, cursor });
        for (const job of page.data || []) { if (n++ >= max) return; yield job; }
        cursor = page.nextCursor;
      } while (cursor);
    },
    /** Companies hiring in Israel, most open roles first. { family, city, q, limit, cursor } */
    getCompanies: (filters = {}) => call(`${API}/companies`, pick(filters, ["family", "city", "q", "limit", "cursor"])),
    /** Hiring numbers in Israel. { family, city } or { family, level } → { totals, segments, weeks, updatedAt } */
    getMarket: (filters = {}) => call(`${API}/market`, pick(filters, ["family", "city", "level"])),
    /** A question in plain words (NLWeb): "senior backend jobs in Tel Aviv" → { results: JobPosting[] } */
    ask: (text) => call("/ask", {}, { method: "POST", body: JSON.stringify({ query: { text: String(text) } }) }),
  };
}
const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] != null && o[k] !== "").map((k) => [k, o[k]]));

const shared = createClient();
export const searchJobs = shared.searchJobs, getJob = shared.getJob, allJobs = shared.allJobs, getCompanies = shared.getCompanies, getMarket = shared.getMarket, ask = shared.ask;

/** Uniq's MCP server, for connecting a person's own AI assistant to their Uniq account (OAuth 2.1). */
export const MCP_SERVER = { name: "uniq", type: "streamable-http", url: "https://uniq.team/mcp" };

// Offline checks with a fake fetch; `--live` also asks uniq.team.
import assert from "node:assert/strict";
import { createClient, UniqApiError, FAMILIES, MCP_SERVER } from "./index.js";

const calls = [];
const fake = (status, body, headers = {}) => async (url, init) => {
  calls.push({ url: String(url), init });
  return new Response(typeof body === "string" ? body : JSON.stringify(body), { status, headers });
};
let c = createClient({ fetch: fake(200, { data: [{ id: "a" }], total: 1, nextCursor: null }) });
const page = await c.searchJobs({ family: "engineering", city: "", q: null, limit: 5 });
assert.equal(page.total, 1);
assert.equal(calls.at(-1).url, "https://uniq.team/jobs/api/v1/openings?family=engineering&limit=5", "empty filters are left out");
await c.getJob("x/y");
assert.equal(calls.at(-1).url, "https://uniq.team/jobs/api/v1/openings/x%2Fy", "ids are encoded");
await c.ask("backend in Haifa");
assert.equal(calls.at(-1).init.method, "POST");
assert.deepEqual(JSON.parse(calls.at(-1).init.body), { query: { text: "backend in Haifa" } });

c = createClient({ fetch: fake(429, { code: "RATE_LIMITED", hint: "wait", title: "Too many" }, { "Retry-After": "12" }) });
await assert.rejects(c.getMarket(), (e) => e instanceof UniqApiError && e.status === 429 && e.code === "RATE_LIMITED" && e.retryAfter === 12);

let n = 0;
c = createClient({ fetch: async (url) => { n++; const cur = new URL(url).searchParams.get("cursor"); return new Response(JSON.stringify({ data: [{ id: cur || "0" }, { id: "b" }], nextCursor: cur ? null : "next" })); } });
const ids = []; for await (const j of c.allJobs({}, { max: 3 })) ids.push(j.id);
assert.deepEqual(ids, ["0", "b", "next"], "allJobs pages and stops at max");
assert.ok(FAMILIES.includes("engineering") && MCP_SERVER.url === "https://uniq.team/mcp");
console.log("offline: ok");

if (process.argv.includes("--live")) {
  const live = createClient();
  const p = await live.searchJobs({ family: "engineering", limit: 2 });
  assert.ok(p.total > 0 && p.data.every((j) => j.url.startsWith("https://uniq.team/")), "live roles link to uniq.team");
  const m = await live.getMarket();
  assert.ok(m.totals.openRoles > 0);
  const co = await live.getCompanies({ limit: 1 });
  assert.ok(co.data.length === 1);
  const one = await live.getJob(p.data[0].id);
  assert.equal(one.id ?? one.data?.id, p.data[0].id);
  const a = await live.ask("senior backend jobs in Tel Aviv");
  assert.ok(Array.isArray(a.results) || a.error);
  await assert.rejects(live.searchJobs({ limit: 999 }), (e) => e instanceof UniqApiError && e.status === 400);
  console.log("live: ok", p.total, "roles,", m.totals.openRoles, "open");
}

// Offline checks with a fake fetch; `--live` also asks uniq.team.
import assert from "node:assert/strict";
import fs from "node:fs";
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
// ── The command (bin/cli.js) ──
import { spawnSync } from "node:child_process";
import { main } from "./cli.js";
const sh = (...args) => spawnSync(process.execPath, ["bin/cli.js", ...args], { encoding: "utf8", input: "", timeout: 30000 });
let r = sh("--help");
assert.equal(r.status, 0); assert.match(r.stdout, /Usage: uniq-jobs <command>/); assert.equal(r.stderr, "");
r = sh("--version"); assert.equal(r.status, 0); assert.equal(r.stdout.trim(), JSON.parse(fs.readFileSync("package.json", "utf8")).version);
for (const cmd of ["search", "job", "companies", "market", "ask", "mcp"]) { r = sh(cmd, "--help"); assert.equal(r.status, 0, cmd); assert.match(r.stdout, new RegExp(`Usage: uniq-jobs ${cmd}`)); }
for (const bad of [["nope"], ["search", "--family", "cooking"], ["search", "--limit", "99"], ["search", "--bogus"], ["market", "--city", "haifa", "--level", "senior"], ["job"], ["companies", "--level", "senior"]]) {
  r = sh(...bad); assert.equal(r.status, 2, bad.join(" ")); assert.equal(r.stdout, "", "usage errors print nothing on stdout"); assert.match(r.stderr, /^uniq-jobs: /);
}
r = sh("mcp", "--json"); assert.equal(r.status, 0); assert.deepEqual(JSON.parse(r.stdout), { mcpServers: { uniq: { type: "streamable-http", url: "https://uniq.team/mcp" } } });
// --json prints only JSON on stdout; an API error exits 1 with the message on stderr.
const capture = async (argv, client) => {
  const o = [], e = []; const ow = process.stdout.write, ew = process.stderr.write;
  process.stdout.write = (x) => (o.push(String(x)), true); process.stderr.write = (x) => (e.push(String(x)), true);
  try { return { code: await main(argv, client), out: o.join(""), err: e.join("") }; } finally { process.stdout.write = ow; process.stderr.write = ew; }
};
const fakePage = { data: [{ id: "a", title: "Dev", company: "Co", url: "https://uniq.team/role/a" }], total: 1, nextCursor: null };
let c1 = await capture(["search", "--json", "--family", "engineering"], createClient({ fetch: fake(200, fakePage) }));
assert.equal(c1.code, 0); assert.deepEqual(JSON.parse(c1.out), fakePage); assert.equal(c1.err, "");
c1 = await capture(["search"], createClient({ fetch: fake(200, fakePage) }));
assert.equal(c1.code, 0); assert.match(c1.out, /Dev  ·  Co\n  https:\/\/uniq\.team\/role\/a/); assert.match(c1.err, /1 of 1/);
c1 = await capture(["market", "--json"], createClient({ fetch: fake(429, { code: "RATE_LIMITED", hint: "Wait.", title: "Too many requests" }, { "Retry-After": "5" }) }));
assert.equal(c1.code, 1); assert.equal(c1.out, ""); assert.match(c1.err, /429 RATE_LIMITED[\s\S]*Try again in 5 seconds/);
// Control and bidi characters from the API never reach the terminal (CWE-150), in plain or --json output.
const evil = { data: [{ id: "e", title: "Dev\u001b[2J\u001b]0;pwned\u0007", company: "Co\u202eoC\u009b31m", url: "https://uniq.team/role/e\r\nFAKE" }], total: 1, nextCursor: "n\u001b[A" };
const BAD = /[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/;
c1 = await capture(["search"], createClient({ fetch: fake(200, evil) }));
assert.equal(c1.code, 0); assert.ok(!BAD.test(c1.out) && !BAD.test(c1.err), JSON.stringify(c1.out + c1.err)); assert.ok(!c1.out.includes("\nFAKE"), "no injected line");
c1 = await capture(["search", "--json"], createClient({ fetch: fake(200, evil) }));
assert.ok(!BAD.test(c1.out), "json output escapes them"); assert.deepEqual(JSON.parse(c1.out), evil, "and stays the same data");
c1 = await capture(["market"], createClient({ fetch: fake(400, { code: "X\u001b[31m", hint: "h\u0007", title: "bad\u001b]8;;x" }) }));
assert.equal(c1.code, 1); assert.ok(!BAD.test(c1.err), JSON.stringify(c1.err));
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
  const cli = spawnSync(process.execPath, ["bin/cli.js", "search", "--family", "engineering", "--limit", "3", "--json"], { encoding: "utf8", input: "", timeout: 30000 });
  assert.equal(cli.status, 0); const cj = JSON.parse(cli.stdout); assert.ok(cj.data.length === 3 && cj.data.every((j) => j.url.startsWith("https://uniq.team/")), "live CLI --json");
  for (const args of [["market", "--json"], ["companies", "--limit", "1", "--json"], ["ask", "product manager jobs in Tel Aviv", "--json"], ["job", cj.data[0].id, "--json"]]) {
    const x = spawnSync(process.execPath, ["bin/cli.js", ...args], { encoding: "utf8", input: "", timeout: 30000 }); assert.equal(x.status, 0, args.join(" ")); JSON.parse(x.stdout);
  }
  console.log("live: ok", p.total, "roles,", m.totals.openRoles, "open");
}

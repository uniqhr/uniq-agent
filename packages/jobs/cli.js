// uniq-jobs: the Uniq jobs command. Open jobs in Israel, the companies hiring and the hiring numbers, from Uniq's
// public jobs API (https://uniq.team/developers). Read-only: no key, nothing is sent, saved or paid.
// Results go to stdout, messages to stderr. Exit 0 on success, 1 when the API answers an error, 2 on a usage error.
import { createRequire } from "node:module";
import { parseArgs } from "node:util";
import { createClient, UniqApiError, FAMILIES, CITIES, LEVELS, MCP_SERVER } from "./index.js";

const { version } = createRequire(import.meta.url)("./package.json");
const out = (s) => process.stdout.write(s + "\n");
const err = (s) => process.stderr.write(s + "\n");
// Text from the API (titles and company names come from employers' career pages) is printed with its control and
// bidi characters taken out, so it can't move the cursor, rewrite the screen or reorder a line (CWE-150).
const UNSAFE = /[\u0000-\u001f\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g;
const clean = (v) => String(v ?? "").replace(UNSAFE, " ");
// --json: JSON.stringify already escapes U+0000 to U+001F; U+007F to U+009F and the bidi marks are escaped too.
const safeJson = (data) => JSON.stringify(data, null, 2).replace(/[\u007f-\u009f\u2028\u2029\u202a-\u202e\u2066-\u2069]/g, (c) => "\\u" + c.charCodeAt(0).toString(16).padStart(4, "0"));

const HELP = {
  main: `uniq-jobs ${version}: open jobs in Israel from Uniq (https://uniq.team)

Usage: uniq-jobs <command> [options]

Commands:
  search      Open roles, newest first
  job <id>    One open role
  companies   Companies hiring in Israel, most open roles first
  market      Hiring numbers in Israel by role family
  ask <text>  A question in plain words, e.g. "senior backend jobs in Tel Aviv"
  mcp         The Uniq MCP server, to connect your own AI assistant to your Uniq account

Options for every command:
  --json      Machine output: the API's JSON on stdout, nothing else
  --help, -h  Help for a command (uniq-jobs search --help)
  --version   The version

Each role links to its page on uniq.team, where you sign in to read it in full and apply.
Docs: https://uniq.team/developers`,
  search: `Usage: uniq-jobs search [options]

Open roles in Israel, newest first.

  --family <f>    Role family: ${FAMILIES.join(", ")}
  --city <c>      City: ${CITIES.join(", ")}
  --level <l>     Seniority: ${LEVELS.join(", ")}
  --company <c>   A company's name or slug
  --q <words>     Words in the title, company or place
  --limit <n>     How many, 1 to 50 (default 20)
  --cursor <c>    The next page (nextCursor from the previous answer)
  --json          The API's JSON

Example: uniq-jobs search --family engineering --city tel-aviv --level senior`,
  job: `Usage: uniq-jobs job <id> [--json]

One open role by its id (from search).`,
  companies: `Usage: uniq-jobs companies [options]

Companies with open roles in Israel, most open roles first.

  --family <f>    Role family: ${FAMILIES.join(", ")}
  --city <c>      City: ${CITIES.join(", ")}
  --q <words>     Words in the company's name
  --limit <n>     How many, 1 to 50 (default 20)
  --cursor <c>    The next page
  --json          The API's JSON`,
  market: `Usage: uniq-jobs market [options]

Open roles per role family in Israel, new in the last 7 days, and the weekly totals.

  --family <f>    Role family: ${FAMILIES.join(", ")}
  --city <c>      One city (not with --level)
  --level <l>     One seniority (not with --city)
  --json          The API's JSON`,
  ask: `Usage: uniq-jobs ask <text> [--json]

A question in plain words, answered with up to 10 open roles.
Example: uniq-jobs ask "data analyst jobs in Haifa"`,
  mcp: `Usage: uniq-jobs mcp [--json]

The Uniq MCP server. Your AI assistant connects to it as you, after you sign in to Uniq and approve.
Claude Code: claude mcp add --transport http uniq ${MCP_SERVER.url}`,
};

const OPTIONS = {
  json: { type: "boolean" }, help: { type: "boolean", short: "h" }, version: { type: "boolean" },
  family: { type: "string" }, city: { type: "string" }, level: { type: "string" }, company: { type: "string" },
  q: { type: "string" }, limit: { type: "string" }, cursor: { type: "string" },
};
const ALLOWED = { search: ["family", "city", "level", "company", "q", "limit", "cursor"], job: [], companies: ["family", "city", "q", "limit", "cursor"], market: ["family", "city", "level"], ask: [], mcp: [] };

class UsageError extends Error {}

function parse(argv) {
  let parsed;
  try { parsed = parseArgs({ args: argv, options: OPTIONS, allowPositionals: true, strict: true }); }
  catch (e) { throw new UsageError(e.message); }
  const { values, positionals } = parsed;
  const [command, ...rest] = positionals;
  return { command, rest, values };
}

function filters(command, values) {
  const f = {};
  for (const k of Object.keys(values)) {
    if (["json", "help", "version"].includes(k)) continue;
    if (!ALLOWED[command].includes(k)) throw new UsageError(`--${k} is not an option of "${command}". See: uniq-jobs ${command} --help`);
    f[k] = values[k];
  }
  const check = (k, list) => { if (f[k] != null && !list.includes(f[k])) throw new UsageError(`--${k} must be one of: ${list.join(", ")}`); };
  check("family", FAMILIES); check("city", CITIES); check("level", LEVELS);
  if (f.limit != null) {
    const n = Number(f.limit);
    if (!Number.isInteger(n) || n < 1 || n > 50) throw new UsageError("--limit must be a whole number from 1 to 50");
    f.limit = n;
  }
  if (command === "market" && f.city && f.level) throw new UsageError("market takes --city or --level, not both");
  return f;
}

const job = (j) => `${clean(j.title)}  ·  ${clean(j.company)}${j.cityLabel ? `  ·  ${clean(j.cityLabel)}` : ""}${j.level ? `  ·  ${clean(j.level)}` : ""}${j.postedAt ? `  ·  ${clean(j.postedAt)}` : ""}\n  ${clean(j.url)}`;

async function run(argv, client) {
  const { command, rest, values } = parse(argv);
  if (values.version) { out(version); return 0; }
  if (!command || command === "help") { out(HELP.main); return 0; }
  if (!Object.hasOwn(ALLOWED, command)) throw new UsageError(`Unknown command "${command}". See: uniq-jobs --help`);
  if (values.help) { out(HELP[command]); return 0; }
  const f = filters(command, values);
  const json = Boolean(values.json);
  const print = (data, human) => { if (json) out(safeJson(data)); else human(data); };

  if (command === "search" || command === "companies") {
    if (rest.length) throw new UsageError(`"${command}" takes no words; use --q "${rest.join(" ")}"`);
    const page = command === "search" ? await client.searchJobs(f) : await client.getCompanies(f);
    print(page, (p) => {
      if (!p.data?.length) { err("Nothing matches. Try fewer filters."); return; }
      out(p.data.map(command === "search" ? job : (c) => `${clean(c.name)}  ·  ${clean(c.openRoles)} open roles\n  ${clean(c.url)}`).join("\n"));
      err(`\n${p.data.length} of ${clean(p.total)}${p.nextCursor ? `. Next page: --cursor ${clean(p.nextCursor)}` : ""}`);
    });
    return 0;
  }
  if (command === "job") {
    if (rest.length !== 1) throw new UsageError("Usage: uniq-jobs job <id>");
    const j = await client.getJob(rest[0]);
    print(j, (x) => out(job(x.data || x)));
    return 0;
  }
  if (command === "market") {
    if (rest.length) throw new UsageError('"market" takes no words. See: uniq-jobs market --help');
    const m = await client.getMarket(f);
    print(m, (x) => {
      out(`${clean(x.totals?.openRoles ?? "?")} open roles, ${clean(x.totals?.newLast7Days ?? "?")} new in the last 7 days (${clean(x.scope || "Israel")}, as of ${clean(x.updatedAt)})`);
      for (const s of x.segments || []) out(`  ${clean(s.familyLabel || s.family).padEnd(24)} ${clean(s.openRoles).padStart(6)}  (+${clean(s.newLast7Days ?? 0)} this week)`);
    });
    return 0;
  }
  if (command === "ask") {
    const text = rest.join(" ").trim();
    if (!text) throw new UsageError('Usage: uniq-jobs ask "senior backend jobs in Tel Aviv"');
    const a = await client.ask(text);
    print(a, (x) => {
      if (!x.results?.length) { err(clean(x.error?.message || "No open roles match.")); return; }
      out(x.results.map((r) => `${clean(r.title || r.name)}  ·  ${clean(r.hiringOrganization?.name || "")}\n  ${clean(r.url)}`).join("\n"));
    });
    return 0;
  }
  if (command === "mcp") {
    if (rest.length) throw new UsageError("Usage: uniq-jobs mcp [--json]");
    print({ mcpServers: { [MCP_SERVER.name]: { type: MCP_SERVER.type, url: MCP_SERVER.url } } }, () => out(HELP.mcp.split("\n").slice(2).join("\n") + `\nDocs: https://uniq.team/developers/mcp`));
    return 0;
  }
  return 0;
}

export async function main(argv = process.argv.slice(2), client = createClient({ userAgent: `uniq-jobs-cli/${version}` })) {
  try { return await run(argv, client); }
  catch (e) {
    if (e instanceof UsageError) { err(`uniq-jobs: ${e.message}`); return 2; }
    if (e instanceof UniqApiError) { err(`uniq-jobs: ${clean(e.message)} (${clean(e.status)}${e.code ? ` ${clean(e.code)}` : ""})${e.hint ? `\n${clean(e.hint)}` : ""}${e.retryAfter ? `\nTry again in ${clean(e.retryAfter)} seconds.` : ""}`); return 1; }
    err(`uniq-jobs: ${clean(e?.message || e)}`); return 1;
  }
}


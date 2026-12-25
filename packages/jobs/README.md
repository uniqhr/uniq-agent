# uniq-jobs

The Uniq jobs API client and command line. Open jobs in Israel from [Uniq](https://uniq.team)'s public jobs API: open roles, the companies hiring and the hiring
numbers. No sign-in, no key, no dependencies. Node 18 or later, Deno, Bun and browsers.

```bash
npm install uniq-jobs
```

```js
import { searchJobs, getMarket, ask } from "uniq-jobs";

const { data, total } = await searchJobs({ family: "engineering", city: "tel-aviv", level: "senior", limit: 10 });
for (const job of data) console.log(job.title, "at", job.company, job.url);

const market = await getMarket({ family: "product" });
console.log(market.totals.openRoles, "open roles, as of", market.updatedAt);

const answer = await ask("data analyst jobs in Haifa");
```

Each role's `url` is its page on uniq.team. The person opens it and signs in to read the role in full, save it, see
how well it fits them and apply.

## Command line

```bash
npx uniq-jobs search --family engineering --city tel-aviv --level senior
npx uniq-jobs market --family product
npx uniq-jobs companies --city haifa --limit 10
npx uniq-jobs ask "data analyst jobs in Haifa"
npx uniq-jobs job <id>
npx uniq-jobs mcp
```

Add `--json` to any command for machine output: the API's JSON on stdout and nothing else. `--help` works on every
command, and `--version` prints the version. Results go to stdout and messages to stderr. The exit code is 0 on
success, 1 when the API answers an error and 2 for a wrong command or option. It never reads stdin, needs no key, and
only reads: nothing is sent, saved or paid.

## Methods

| Method | What it returns |
|---|---|
| `searchJobs({ family, city, level, company, q, limit, cursor })` | A page of open roles, newest first: `{ data, total, nextCursor, updatedAt }` |
| `getJob(id)` | One open role |
| `allJobs(filters, { max })` | Every matching role, page by page (`for await`), up to `max` (default 200) |
| `getCompanies({ family, city, q, limit, cursor })` | Companies hiring in Israel, most open roles first |
| `getMarket({ family, city })` or `getMarket({ family, level })` | Open roles per role family, the weekly totals |
| `ask(text)` | A question in plain words (NLWeb), results as schema.org JobPosting |
| `createClient({ baseUrl, fetch, userAgent })` | A client of your own, with the same methods |

`FAMILIES`, `CITIES` and `LEVELS` hold the filter values. Types are included.

Errors throw `UniqApiError` with `status`, `code`, `hint` and, after a 429, `retryAfter` in seconds. The API allows 60
requests a minute per address.

## Your own Uniq account in your AI assistant

To let a person's AI assistant see their own matches, saved roles and applications, connect it to Uniq's MCP server,
`https://uniq.team/mcp` (OAuth 2.1; the person signs in and approves). `MCP_SERVER` exports the entry. For Claude Code:

```bash
claude mcp add --transport http uniq https://uniq.team/mcp
```

## Links

- API description: https://uniq.team/jobs/openapi.json
- Developer docs: https://uniq.team/developers
- Agent rules, plugin and skills: https://github.com/uniqhr/uniq-agent
- Versioning policy: https://uniq.team/jobs/api/deprecation
- Contact: hello@uniq.team

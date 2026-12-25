# Uniq agent

Uniq (https://uniq.team) is a personal AI career agent for job seekers in Israel. This repository connects AI
assistants and coding agents to Uniq. It holds no code from the Uniq service itself.

## What is here

| Path | What it is |
|---|---|
| `AGENTS.md` | Rules for AI agents that use Uniq |
| `plugin.json`, `mcp.json` | An [Agent Plugins](https://agent-plugins.org/specification) manifest: the Uniq MCP server and the skills below |
| `.claude-plugin/plugin.json`, `.mcp.json` | The same plugin for Claude Code |
| `skills/` | Agent skills for finding jobs and hiring numbers in Israel with Uniq's public jobs API |
| `packages/jobs` | [`uniq-jobs`](https://www.npmjs.com/package/uniq-jobs) on npm: a small client for the public jobs API |

## Connect your AI assistant to your Uniq account

The Uniq MCP server is at `https://uniq.team/mcp` (Streamable HTTP). You sign in to Uniq and approve the connection
(OAuth 2.1), and you can disconnect it any time in your account menu. Your assistant then sees what you see on Uniq:
your matches and why each one fits, the roles you saved or applied to, and interview preparation.

- Claude Code: `claude mcp add --transport http uniq https://uniq.team/mcp`, or install this repository as a plugin.
- Claude, ChatGPT and other assistants: see https://uniq.team/ai

Your assistant never applies to a job, messages an employer or a recruiter, shares your details with a company, or
pays for anything. Those happen only on Uniq's own pages, when you choose them.

## Public jobs data, no sign-in

- Jobs API: `https://uniq.team/jobs/api/v1` (OpenAPI: https://uniq.team/jobs/openapi.json)
- Ask in plain words (NLWeb): `POST https://uniq.team/ask` with `{"query": {"text": "senior backend jobs in Tel Aviv"}}`
- Agent skills index: https://uniq.team/.well-known/agent-skills/index.json
- Developer docs: https://uniq.team/developers
- For language models: https://uniq.team/llms.txt

## Contact

hello@uniq.team. Privacy: https://uniq.team/privacy. Terms: https://uniq.team/terms

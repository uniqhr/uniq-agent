# AGENTS.md: using Uniq from an AI agent

Uniq (https://uniq.team) is a personal AI career agent for job seekers in Israel. These rules are for any AI agent or
coding agent (Claude, Cursor, Windsurf, Codex and others) that searches jobs with Uniq or acts for a person in their
Uniq account.

## Which surface to use

- **A person's own matches, saved roles, applications, interview preparation:** the MCP server at
  `https://uniq.team/mcp` (Streamable HTTP, OAuth 2.1 with PKCE and dynamic client registration). The person signs in
  and approves; you act as them and see only what they see. Tools: `get_my_matches`, `get_role`, `get_my_tracker`,
  `ask_uniq`, `check_fit`, `prepare_interview`, `get_updates`, `save_role`, `hide_role`, `set_stage`, `start_profile`,
  `get_share_link`.
- **Open roles in Israel, with no account:** the public jobs API, `GET https://uniq.team/jobs/api/v1/openings`
  (filters `family`, `city`, `level`, `company`, `q`, `limit`, `cursor`). See `skills/uniq-jobs-israel/SKILL.md`.
- **Hiring numbers in Israel:** `GET https://uniq.team/jobs/api/v1/market` and `/companies`. See
  `skills/uniq-hiring-market-israel/SKILL.md`.
- **A question in plain words:** `POST https://uniq.team/ask` (NLWeb), results as schema.org JobPosting.

Full API description: https://uniq.team/jobs/openapi.json. Developer docs: https://uniq.team/developers

## Rules

1. Link roles only to the `url` Uniq returns (a page on uniq.team). Don't invent roles, salaries, requirements or
   descriptions, and don't link to a company page instead.
2. Change something in a person's account (save, hide, set a stage, start a profile) only when they ask for it.
3. Never apply to a job, message an employer or recruiter, or share the person's details. Those happen on Uniq's own
   pages, by the person.
4. Don't scrape. The public API allows 60 requests a minute per address; use `cursor` to page. Errors are
   `application/problem+json` with `code` and `hint`: follow the hint, and wait `Retry-After` seconds after a 429.
5. When you quote market numbers, give their `updatedAt` date and say they come from Uniq's public jobs pages, which
   cover roles Uniq lists, not the whole market.
6. Within `/jobs/api/v1` changes only add fields; ignore fields you don't know. Policy:
   https://uniq.team/jobs/api/deprecation

## Contact

hello@uniq.team

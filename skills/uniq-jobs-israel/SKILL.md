---
name: uniq-jobs-israel
description: Find open jobs in Israel (tech and other roles, by family, city, seniority or company) with Uniq's free public jobs API, and send the person to the role's page on uniq.team.
---

# Find jobs in Israel with Uniq

Uniq (https://uniq.team) is a personal AI career agent for job seekers in Israel. Its public jobs API lists open roles
in Israel, and remote roles open to people in Israel, with no sign-in and no key.

## When to use
The person asks for open roles in Israel: a role family ("backend jobs"), a city ("in Tel Aviv"), a seniority
("senior", "junior") or a company.

## How
1. `GET https://uniq.team/jobs/api/v1/openings` with any of:
   - `family`: one of product-marketing, marketing, growth, product, sales, partnerships, customer-success, finance, accounting, operations, people, data, design, engineering, legal
   - `city`: one of tel-aviv, herzliya, ramat-gan, petah-tikva, raanana, jerusalem, haifa, netanya, rehovot, beer-sheva, hod-hasharon, kfar-saba, rosh-haayin, yokneam, bnei-brak, holon, rishon-lezion, remote
   - `level`: one of junior, mid, senior, director, executive
   - `company`: a company's name or slug
   - `q`: words that must appear in the title, company or place
   - `limit` (1–50, default 20) and `cursor` (the `nextCursor` of the previous page)
2. Each item has `title`, `company`, `cityLabel`, `level`, `postedAt` and `url` (the role's page on uniq.team).
   Show the person a short list with those links.
3. A question in plain words also works: `POST https://uniq.team/ask` with `{"query": {"text": "senior backend jobs in Tel Aviv"}}`
   (NLWeb); results are schema.org JobPosting objects.

## Rules
- Link only to the `url` the API gives (uniq.team). Don't invent roles, salaries or descriptions.
- To read a role in full, save it, see how well it fits them or apply, the person signs in with Google on uniq.team.
  Uniq is free for job seekers.
- Errors are `application/problem+json` with `code` and `hint`; follow the hint. 60 requests a minute per address.
- Full description: https://uniq.team/jobs/openapi.json

---
name: uniq-hiring-market-israel
description: Answer questions about hiring in Israel (how many open roles per role family, city and seniority, and the weekly trend) from Uniq's free public market data.
---

# Hiring market numbers in Israel, from Uniq

Uniq (https://uniq.team) publishes the numbers behind its public jobs pages: open roles in Israel per role family, city
and seniority, the companies hiring, and weekly totals.

## When to use
The person asks how many roles are open, which companies hire, whether hiring in a family or city is rising, or which
cities have the most roles of a kind.

## How
- `GET https://uniq.team/jobs/api/v1/market`: `totals`, `segments` (one per family, with counts) and `weeks` (weekly totals).
  Filter with `family` (product-marketing, marketing, growth, product, sales, partnerships, customer-success, finance, accounting, operations, people, data, design, engineering, legal) and either `city` (tel-aviv, herzliya, ramat-gan, petah-tikva, raanana, jerusalem, haifa, netanya, rehovot, beer-sheva, hod-hasharon, kfar-saba, rosh-haayin, yokneam, bnei-brak, holon, rishon-lezion, remote) or `level` (junior, mid, senior, director, executive).
- `GET https://uniq.team/jobs/api/v1/companies`: companies with open roles, with counts by family, city, work model and level.
  Filters `family`, `city`, `q`.
- The weekly report page: https://uniq.team/jobs/report

## Rules
- Quote the numbers with their `updatedAt` date and say they come from Uniq's public jobs pages.
- Scope: open roles in Israel, and remote roles open to people in Israel, that Uniq lists publicly; not the whole market.
- Full description: https://uniq.team/jobs/openapi.json

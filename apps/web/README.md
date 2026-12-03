# ClubOS Web App (`apps/web`)

Next.js App Router frontend for ClubOS, backed by PostgreSQL (`DATABASE_URL`), `@clubos/core`, and all six `@clubos/sport-*` packages.

## Pages
- `/` — Executive club overview (squad valuation, wage bill, season ROI, availability, workload indicators, top tactical-fit targets, recent decisions, model runs)
- `/recruitment` — Tactical-fit recommendations with 80% valuation ranges and searchable league player directory
- `/squad` — Squad depth analysis (`analyseSquad`), contracts, availability status, and workload indicators
- `/finance` — Budget vs actual, financial forecasts, player performance ROI, and recruitment budget scenarios (`evaluateScenario`)
- `/leagues` — Competition rules and standings (`v_league_table`)
- `/api/health` — Database connectivity check

## Deploy on Vercel
1. Set **Root Directory** to `apps/web`.
2. Leave **Framework Preset** as **Next.js**.
3. Add `DATABASE_URL` in **Project Settings → Environment Variables** pointing to your migrated & seeded PostgreSQL database.
4. Deploy.

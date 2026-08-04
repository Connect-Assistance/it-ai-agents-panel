# Soda Intelligence — Agent Control Panel

Observability and management dashboard for Soda's AI agent stack. Shows real-time metrics, costs, and performance for all deployed agents.

**Last updated:** 2026-07-03

## Stack

- **Framework:** Next.js 15 App Router
- **Data:** Supabase (PostgreSQL) via `@supabase/ssr` — `cx_calls`, `agent_runs`, `agents`, `tools`, `skills`, `platforms` tables
- **Auth:** Supabase magic link — no passwords
- **Hosting:** Vercel (auto-deploy on push to `main`)

## Running locally

```bash
npm install
npm run dev
# Open http://localhost:3000
```

Requires `.env.local` with:
```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
```

## Adding a team member

1. Add their email to the Supabase `panel_users` table
2. They visit the URL, enter their email, get a magic link

## Adding a new agent

1. INSERT a row into the Supabase `agents` table with the correct `metrics_table` value:
   - `'cx_calls'` → appears in CX team view
   - `'agent_runs'` → appears in SEO team view
2. The dashboard picks it up automatically — zero code changes

## Architecture

See [`ARCHITECTURE.md`](./ARCHITECTURE.md) for full system design, schema, and design decisions.

## Roadmap

See [`CONTROL-PLANE-ROADMAP.md`](../../CONTROL-PLANE-ROADMAP.md) for the full build plan and pending milestones.

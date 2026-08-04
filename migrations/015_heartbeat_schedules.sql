-- ══════════════════════════════════════════════════════════════════════
-- Migration 015: Heartbeat + Agent Schedules
-- Date: 2026-07-29
-- Run in: Supabase SQL Editor (producción y staging)
-- ══════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────────
-- 1. Heartbeat fields on agents
-- ─────────────────────────────────────────────────────────────────────

-- The heartbeat document: markdown checklist the agent runs on each tick.
-- References tools and skills by name. Always loaded alongside system_prompt.
ALTER TABLE agents ADD COLUMN IF NOT EXISTS heartbeat TEXT;

-- Config stored as JSONB for flexibility:
-- { enabled, every, cron, model, isolatedSession, lightContext, ackToken, channel }
ALTER TABLE agents ADD COLUMN IF NOT EXISTS heartbeat_config JSONB DEFAULT '{}'::jsonb;

-- ─────────────────────────────────────────────────────────────────────
-- 2. Agent schedules (other coordinated spawns)
-- ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS agent_schedules (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id        text        NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  name            text        NOT NULL,
  description     text,
  cron_expression text        NOT NULL,          -- standard 5-field cron
  prompt          text        NOT NULL,           -- injected as the spawn input
  channel         text,                           -- telegram | slack | webhook | null
  channel_config  jsonb       DEFAULT '{}'::jsonb, -- channel-specific settings
  enabled         boolean     NOT NULL DEFAULT true,
  last_run_at     timestamptz,
  next_run_at     timestamptz,
  last_status     text,                           -- ok | alert | error
  run_count       integer     NOT NULL DEFAULT 0,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);

-- ─────────────────────────────────────────────────────────────────────
-- 3. Run history (heartbeat + schedules share this table)
-- ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS agent_run_logs (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id    text        NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  schedule_id uuid        REFERENCES agent_schedules(id) ON DELETE SET NULL,
  run_type    text        NOT NULL DEFAULT 'heartbeat', -- heartbeat | schedule | manual
  run_at      timestamptz NOT NULL DEFAULT now(),
  status      text        NOT NULL,               -- ok | alert | error
  output      text,                               -- suppressed if HEARTBEAT_OK
  model       text,
  tokens_used integer,
  duration_ms integer
);

-- ─────────────────────────────────────────────────────────────────────
-- 4. RLS
-- ─────────────────────────────────────────────────────────────────────

ALTER TABLE agent_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_run_logs  ENABLE ROW LEVEL SECURITY;

-- Read: anyone authenticated
CREATE POLICY "auth_read_agent_schedules"
  ON agent_schedules FOR SELECT TO authenticated USING (true);
CREATE POLICY "auth_read_agent_run_logs"
  ON agent_run_logs  FOR SELECT TO authenticated USING (true);

-- Write: authenticated users
CREATE POLICY "auth_insert_agent_schedules"
  ON agent_schedules FOR INSERT TO authenticated WITH CHECK (true);
CREATE POLICY "auth_update_agent_schedules"
  ON agent_schedules FOR UPDATE TO authenticated USING (true) WITH CHECK (true);
CREATE POLICY "auth_delete_agent_schedules"
  ON agent_schedules FOR DELETE TO authenticated USING (true);

CREATE POLICY "auth_insert_agent_run_logs"
  ON agent_run_logs FOR INSERT TO authenticated WITH CHECK (true);

-- ══════════════════════════════════════════════════════════════════════
-- Verificación
-- ══════════════════════════════════════════════════════════════════════
-- SELECT column_name FROM information_schema.columns WHERE table_name = 'agents' AND column_name LIKE 'heartbeat%';
-- SELECT table_name FROM information_schema.tables WHERE table_name IN ('agent_schedules','agent_run_logs');

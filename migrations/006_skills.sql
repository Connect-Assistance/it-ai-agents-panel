-- ══════════════════════════════════════════════════════════════
-- Migration 006: Skills catalog + agent_skills junction
-- Skills = capacidades funcionales que ejecuta un agente
-- (ElevenLabs native tools, Modal functions, integraciones, etc.)
-- Run in Supabase SQL editor
-- ══════════════════════════════════════════════════════════════

-- ── 1. Skills catalog ─────────────────────────────────────────

CREATE TABLE IF NOT EXISTS skills (
  id          text primary key,
  name        text not null,
  description text,
  category    text not null,  -- voice | data | content | integration | utility
  provider    text not null,  -- elevenlabs | modal | anthropic | twilio | dataforseo | google | asana | custom
  skill_type  text not null,  -- native | custom | integration
  --   native      = built into the platform (ej. ElevenLabs "Transfer Call")
  --   custom      = webhook o función propia desplegada (ej. customer_lookup)
  --   integration = llamada a API externa (ej. DataForSEO, GSC, Asana)
  created_at  timestamptz not null default now()
);

-- ── 2. Agent ↔ Skill junction ─────────────────────────────────

CREATE TABLE IF NOT EXISTS agent_skills (
  agent_id  text    not null references agents(id) on delete cascade,
  skill_id  text    not null references skills(id) on delete cascade,
  enabled   boolean not null default true,
  config    jsonb,   -- parámetros específicos del agente (ej. número de transferencia, webhook URL)
  notes     text,
  primary key (agent_id, skill_id)
);

-- ── 3. Row-Level Security ──────────────────────────────────────

ALTER TABLE skills       ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_read_skills"
  ON skills FOR SELECT USING (true);

CREATE POLICY "anon_read_agent_skills"
  ON agent_skills FOR SELECT USING (true);

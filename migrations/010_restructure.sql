-- ══════════════════════════════════════════════════════════════
-- Migration 010: Catalog Restructure
--   - Create platforms table (infrastructure)
--   - Move action tools from skills → tools
--   - Move integration tools from skills → tools
--   - Remove infrastructure items from tools
--   - Migrate agent_skills → agent_tools
--   - Reshape skills table for markdown docs
-- Run in: Supabase SQL Editor (soda-agents project)
-- ══════════════════════════════════════════════════════════════


-- ── 1. Create platforms table ─────────────────────────────────

CREATE TABLE IF NOT EXISTS platforms (
  id            text        PRIMARY KEY,
  name          text        NOT NULL,
  description   text,
  platform_type text        NOT NULL DEFAULT 'plataforma',  -- 'plataforma' | 'base_de_datos'
  provider      text,
  status        text        NOT NULL DEFAULT 'active',       -- 'active' | 'planned' | 'inactive'
  docs_url      text,
  config        jsonb,
  notes         text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE platforms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_read_platforms"
  ON platforms FOR SELECT USING (true);


-- ── 2. Seed platforms ─────────────────────────────────────────

INSERT INTO platforms (id, name, platform_type, provider, description, docs_url) VALUES

  ('platform-elevenlabs',
   'ElevenLabs',
   'plataforma',
   'elevenlabs',
   'Plataforma de agentes de voz en tiempo real. Runtime principal del CX Agent y SDR Agent. Gestiona síntesis de voz, turn-taking, y el ciclo completo de cada conversación.',
   'https://elevenlabs.io/docs'),

  ('platform-modal',
   'Modal',
   'plataforma',
   'modal',
   'Infraestructura de cómputo serverless para funciones Python. Corre todos los agentes SEO (Research, Technical, Content, Analytics). Billed per execution.',
   'https://modal.com/docs'),

  ('platform-render',
   'Render',
   'plataforma',
   'render',
   'Hosting del backend customer-facing. Recibe webhooks post-llamada de ElevenLabs y persiste a Supabase. Free tier con cold start ~30s.',
   'https://render.com/docs'),

  ('platform-supabase',
   'Supabase',
   'base_de_datos',
   'supabase',
   'Base de datos principal del proyecto soda-agents. Almacena agentes, llamadas, tools, skills, y toda la metadata operacional. Anon key (read-only vía RLS) para el panel.',
   'https://supabase.com/docs'),

  ('platform-twilio',
   'Twilio',
   'plataforma',
   'twilio',
   'Proveedor de telefonía. Gestiona los números de teléfono y la capa de llamadas de voz integrada con ElevenLabs. Número activo: +1 (787) 415-0611.',
   'https://www.twilio.com/docs/voice')

ON CONFLICT (id) DO NOTHING;


-- ── 3. Remove infrastructure items from tools ─────────────────
--    (supabase-cx, twilio-voice, elevenlabs-voice,
--     webhook-cx-render, modal-runner → now in platforms)

DELETE FROM agent_tools
  WHERE tool_id IN ('supabase-cx','twilio-voice','elevenlabs-voice','webhook-cx-render','modal-runner');

DELETE FROM tools
  WHERE id IN ('supabase-cx','twilio-voice','elevenlabs-voice','webhook-cx-render','modal-runner');


-- ── 4. Update tool_type for remaining integrations ───────────

ALTER TABLE tools ADD COLUMN IF NOT EXISTS tool_type text;
ALTER TABLE tools ADD COLUMN IF NOT EXISTS docs     text;
ALTER TABLE agent_skills ADD COLUMN IF NOT EXISTS config jsonb;
ALTER TABLE agent_skills ADD COLUMN IF NOT EXISTS notes  text;

UPDATE tools SET tool_type = 'integración'
  WHERE id IN ('claude-llm', 'pagespeed-api', 'hubspot-crm');


-- ── 5. Insert action tools (from old skills table) ───────────
--    tool_type = 'acción'

INSERT INTO tools (id, name, description, limitations, category, provider, scopes_available, auth_method, lives_on, tool_type) VALUES

  -- ElevenLabs native tools
  ('el-transfer-call',
   'Transfer Call',
   'Transfiere la llamada activa a un número de destino. Cierra la sesión del agente y conecta al cliente con el destino.',
   'No confirma que el destino contestó.',
   'voice', 'elevenlabs', ARRAY['execute'], 'native', 'elevenlabs', 'acción'),

  ('el-end-call',
   'End Call',
   'Finaliza la llamada activa de forma controlada. Se ejecuta cuando la consulta está resuelta.',
   NULL,
   'voice', 'elevenlabs', ARRAY['execute'], 'native', 'elevenlabs', 'acción'),

  ('el-language-detection',
   'Language Detection',
   'Detecta el idioma del caller y adapta automáticamente la respuesta del agente.',
   NULL,
   'voice', 'elevenlabs', ARRAY['execute'], 'native', 'elevenlabs', 'acción'),

  ('el-sms',
   'Send SMS',
   'Envía un SMS al número del caller durante o después de la llamada vía integración Twilio.',
   'Requiere número Twilio saliente configurado.',
   'voice', 'elevenlabs', ARRAY['send'], 'native', 'elevenlabs', 'acción'),

  -- Custom webhooks
  ('custom-customer-lookup',
   'Customer Lookup',
   'Consulta datos del cliente en Meraki/Soda por número de teléfono. Retorna nombre, productos activos, y estado de cuenta.',
   'El número debe estar registrado en Meraki.',
   'crm', 'custom', ARRAY['read_customer'], 'webhook_secret', 'render', 'acción'),

  ('custom-appointment',
   'Schedule Appointment',
   'Crea una cita en el sistema de scheduling. Retorna confirmación con fecha, hora, y número de caso.',
   'Sistema de scheduling pendiente de definir.',
   'crm', 'custom', ARRAY['create_appointment','read_slots'], 'webhook_secret', 'render', 'acción'),

  ('custom-lead-capture',
   'Lead Capture',
   'Guarda los datos del prospecto calificado en HubSpot al finalizar una llamada SDR exitosa.',
   'Webhook HubSpot pendiente de activar.',
   'crm', 'custom', ARRAY['create_lead'], 'webhook_secret', 'render', 'acción'),

  -- Modal action
  ('modal-screenshot',
   'Page Screenshot',
   'Captura screenshot de una URL con Playwright para auditoría visual y verificación de cambios en producción.',
   NULL,
   'utility', 'modal', ARRAY['capture','save'], 'api_key', 'modal', 'acción')

ON CONFLICT (id) DO UPDATE SET
  name             = EXCLUDED.name,
  description      = EXCLUDED.description,
  limitations      = EXCLUDED.limitations,
  category         = EXCLUDED.category,
  provider         = EXCLUDED.provider,
  scopes_available = EXCLUDED.scopes_available,
  auth_method      = EXCLUDED.auth_method,
  lives_on         = EXCLUDED.lives_on,
  tool_type        = EXCLUDED.tool_type;


-- ── 6. Insert integration tools (from old skills table) ──────
--    tool_type = 'integración'

INSERT INTO tools (id, name, description, limitations, category, provider, scopes_available, auth_method, lives_on, tool_type) VALUES

  ('modal-dataforseo',
   'DataForSEO Search',
   'Búsquedas de keywords, volumen, dificultad, y análisis de SERPs vía DataForSEO API.',
   'Rate limit: 2,000 requests/día en el plan actual.',
   'analytics', 'dataforseo', ARRAY['keyword_search','serp_analysis','competitor_keywords'], 'api_key', 'modal', 'integración'),

  ('modal-gsc',
   'Google Search Console Pull',
   'Descarga impresiones, clics, CTR, y posición promedio por query y URL desde GSC.',
   'Datos con delay de ~48 horas. Solo lectura.',
   'analytics', 'google', ARRAY['read_performance','read_queries','read_pages'], 'service_account', 'modal', 'integración'),

  ('modal-content-gen',
   'Content Generation',
   'Genera o reescribe contenido SEO-optimizado usando Claude API. Incluye meta tags, headings, y body copy.',
   'Sin acceso a internet directo. Contexto máximo 200K tokens.',
   'content', 'anthropic', ARRAY['generate','rewrite','meta_tags'], 'api_key', 'modal', 'integración'),

  ('modal-asana-task',
   'Asana Task Create',
   'Crea tareas de seguimiento en Asana con título, descripción, assignee, y due date.',
   'No puede eliminar tareas.',
   'productivity', 'asana', ARRAY['create_task','update_task','read_tasks'], 'oauth', 'modal', 'integración'),

  ('modal-langfuse-trace',
   'Langfuse Trace',
   'Registra el trace del run en Langfuse con input, output, latencia, y costo. Requerido en todos los runs de Modal.',
   NULL,
   'observability', 'langfuse', ARRAY['write_trace','read_trace'], 'api_key', 'modal', 'integración'),

  ('modal-gsc-sitemap',
   'GSC Sitemap Submit',
   'Envía o re-envía un sitemap a Google Search Console para forzar re-indexación.',
   NULL,
   'analytics', 'google', ARRAY['submit_sitemap','check_status'], 'service_account', 'modal', 'integración')

ON CONFLICT (id) DO UPDATE SET
  name             = EXCLUDED.name,
  description      = EXCLUDED.description,
  limitations      = EXCLUDED.limitations,
  category         = EXCLUDED.category,
  provider         = EXCLUDED.provider,
  scopes_available = EXCLUDED.scopes_available,
  auth_method      = EXCLUDED.auth_method,
  lives_on         = EXCLUDED.lives_on,
  tool_type        = EXCLUDED.tool_type;


-- ── 7. Migrate agent_skills → agent_tools ────────────────────
--    Preserve all assignments before we clear skills

INSERT INTO agent_tools (agent_id, tool_id, scopes_granted, config_override, is_active, notes)
SELECT
  agent_id,
  skill_id,
  ARRAY[]::text[],
  config,
  enabled,
  notes
FROM agent_skills
ON CONFLICT (agent_id, tool_id) DO NOTHING;


-- ── 8. Reshape skills table for markdown docs ────────────────

ALTER TABLE skills DROP COLUMN IF EXISTS provider;
ALTER TABLE skills DROP COLUMN IF EXISTS skill_type;
ALTER TABLE skills DROP COLUMN IF EXISTS category;

ALTER TABLE skills ADD COLUMN IF NOT EXISTS skill_category text;
  -- 'conversacional' | 'operacional' | 'analítico' | 'marca'
ALTER TABLE skills ADD COLUMN IF NOT EXISTS version text NOT NULL DEFAULT '1.0';
ALTER TABLE skills ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();


-- ── 9. Clear old skills data ─────────────────────────────────
--    (content was action tools, not real instruction docs)

DELETE FROM agent_skills;
DELETE FROM skills;


-- ── Verification ─────────────────────────────────────────────
-- SELECT id, tool_type, provider FROM tools ORDER BY tool_type, provider, id;
-- SELECT id, name, platform_type FROM platforms ORDER BY platform_type, id;
-- SELECT id, name, skill_category, version FROM skills ORDER BY id;
-- SELECT count(*) FROM agent_tools;

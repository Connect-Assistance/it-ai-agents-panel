-- ══════════════════════════════════════════════════════════════════════
-- 000_staging_baseline.sql
-- Schema completo para un proyecto Supabase NUEVO (staging).
-- Consolida migraciones 001-010 en un solo archivo limpio.
--
-- USO:
--   Staging (proyecto nuevo): corre este archivo primero, luego 011+
--   Producción (ya tiene datos): NO correr — correr solo 011+ en producción
--
-- Run in: Supabase SQL Editor → soda-agents-staging project
-- ══════════════════════════════════════════════════════════════════════


-- ─────────────────────────────────────────────────────────────────────
-- SECTION 1: Observability tables (migration 001)
-- ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS agent_runs (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id         TEXT        NOT NULL DEFAULT 'consoda',
  agent_id          TEXT        NOT NULL,
  run_at            TIMESTAMPTZ DEFAULT NOW(),
  status            TEXT,                     -- 'success' | 'error' | 'partial'
  duration_ms       INT,
  langfuse_trace_id TEXT,
  cost_usd          NUMERIC(10,6),
  cost_metadata     JSONB,
  output_summary    TEXT,
  error_message     TEXT
);

CREATE TABLE IF NOT EXISTS cx_calls (
  id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id         TEXT        NOT NULL DEFAULT 'consoda',
  call_sid          TEXT        UNIQUE,
  called_at         TIMESTAMPTZ DEFAULT NOW(),
  duration_secs     INT,
  caller_phone      TEXT,
  customer_found    BOOLEAN,
  intents_detected  TEXT[],
  resolved          BOOLEAN,
  escalation_reason TEXT,
  escalation_type   TEXT,                     -- 'warm_transfer' | 'voicemail' | 'loop_detect'
  hubspot_ticket_id TEXT,
  csat_score        SMALLINT,
  cost_usd          NUMERIC(10,6),
  elevenlabs_data   JSONB,
  langfuse_trace_id TEXT
);

CREATE TABLE IF NOT EXISTS cx_evaluations (
  id                 UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  call_id            UUID        REFERENCES cx_calls(id),
  evaluated_at       TIMESTAMPTZ DEFAULT NOW(),
  evaluator          TEXT,
  intent_correct     BOOLEAN,
  resolution_quality SMALLINT,
  notes              TEXT
);

ALTER TABLE agent_runs     ENABLE ROW LEVEL SECURITY;
ALTER TABLE cx_calls       ENABLE ROW LEVEL SECURITY;
ALTER TABLE cx_evaluations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_read_agent_runs"     ON agent_runs     FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_agent_runs"     ON agent_runs     FOR SELECT TO authenticated USING (true);
CREATE POLICY "anon_read_cx_calls"       ON cx_calls       FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_cx_calls"       ON cx_calls       FOR SELECT TO authenticated USING (true);
CREATE POLICY "anon_read_cx_evaluations" ON cx_evaluations FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_cx_evaluations" ON cx_evaluations FOR SELECT TO authenticated USING (true);


-- ─────────────────────────────────────────────────────────────────────
-- SECTION 2: Agent registry (migration 002 + 004 extensions)
-- ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS agents (
  id                 TEXT        PRIMARY KEY,
  client_id          TEXT        NOT NULL DEFAULT 'consoda',
  name               TEXT        NOT NULL,
  description        TEXT,
  channel            TEXT,                     -- 'voice' | 'internal' | 'email' | 'whatsapp'
  status             TEXT        NOT NULL DEFAULT 'planning',
  owner              TEXT,
  monthly_budget_usd NUMERIC(10,2),
  icon_label         TEXT,
  icon_class         TEXT,
  tech_stack         TEXT[]      DEFAULT '{}',
  metrics_table      TEXT,
  metrics_date_field TEXT,
  detail_hash        TEXT,
  system_prompt      TEXT,                     -- editable from control panel
  model              TEXT,
  created_at         TIMESTAMPTZ DEFAULT NOW(),
  updated_at         TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_deployments (
  id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id    TEXT        NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  client_id   TEXT        NOT NULL DEFAULT 'consoda',
  platform    TEXT        NOT NULL,
  environment TEXT        NOT NULL DEFAULT 'production',
  team        TEXT,
  goal        TEXT,
  schedule    TEXT,
  is_active   BOOLEAN     DEFAULT TRUE,
  version     TEXT,
  notes       TEXT,
  deployed_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_gateways (
  id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id   TEXT        NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  type       TEXT        NOT NULL,
  name       TEXT        NOT NULL,
  status     TEXT        NOT NULL DEFAULT 'active',
  provider   TEXT,
  config     JSONB       DEFAULT '{}',
  notes      TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE agents            ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_deployments ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_gateways    ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_read_agents"             ON agents            FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_agents"             ON agents            FOR SELECT TO authenticated USING (true);
CREATE POLICY "anon_read_agent_deployments"  ON agent_deployments FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_agent_deployments"  ON agent_deployments FOR SELECT TO authenticated USING (true);
CREATE POLICY "anon_read_agent_gateways"     ON agent_gateways    FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_agent_gateways"     ON agent_gateways    FOR SELECT TO authenticated USING (true);


-- ─────────────────────────────────────────────────────────────────────
-- SECTION 3: Tools catalog (migration 004 + 007 + 009)
-- ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS tools (
  id               TEXT        PRIMARY KEY,
  name             TEXT        NOT NULL,
  description      TEXT,
  limitations      TEXT,
  category         TEXT,
  provider         TEXT,
  scopes_available TEXT[]      DEFAULT '{}',
  auth_method      TEXT,
  lives_on         TEXT,
  docs_url         TEXT,
  config           JSONB,
  tool_type        TEXT,                       -- 'acción' | 'integración'
  docs             TEXT,                       -- markdown content
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS agent_tools (
  id              UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id        TEXT    NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  tool_id         TEXT    NOT NULL REFERENCES tools(id),
  scopes_granted  TEXT[]  DEFAULT '{}',
  config_override JSONB,
  is_active       BOOLEAN DEFAULT TRUE,
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (agent_id, tool_id)
);

ALTER TABLE tools       ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_tools ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_read_tools"        ON tools       FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_tools"        ON tools       FOR SELECT TO authenticated USING (true);
CREATE POLICY "anon_read_agent_tools"  ON agent_tools FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_agent_tools"  ON agent_tools FOR SELECT TO authenticated USING (true);


-- ─────────────────────────────────────────────────────────────────────
-- SECTION 4: Skills (migration 006 + 007 + 010 reshape)
-- ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS skills (
  id             TEXT        PRIMARY KEY,
  name           TEXT        NOT NULL,
  description    TEXT,
  skill_category TEXT,                       -- 'conversacional' | 'operacional' | 'analítico' | 'marca'
  version        TEXT        NOT NULL DEFAULT '1.0',
  docs           TEXT,                       -- markdown content (the actual skill doc)
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Legacy junction table (kept for FK compatibility; active junction is agent_tools)
CREATE TABLE IF NOT EXISTS agent_skills (
  agent_id TEXT    NOT NULL REFERENCES agents(id) ON DELETE CASCADE,
  skill_id TEXT    NOT NULL REFERENCES skills(id) ON DELETE CASCADE,
  enabled  BOOLEAN NOT NULL DEFAULT TRUE,
  config   JSONB,
  notes    TEXT,
  PRIMARY KEY (agent_id, skill_id)
);

ALTER TABLE skills       ENABLE ROW LEVEL SECURITY;
ALTER TABLE agent_skills ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_read_skills"        ON skills       FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_skills"        ON skills       FOR SELECT TO authenticated USING (true);
CREATE POLICY "anon_read_agent_skills"  ON agent_skills FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_agent_skills"  ON agent_skills FOR SELECT TO authenticated USING (true);


-- ─────────────────────────────────────────────────────────────────────
-- SECTION 5: Platforms (migration 010)
-- ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS platforms (
  id            TEXT        PRIMARY KEY,
  name          TEXT        NOT NULL,
  description   TEXT,
  platform_type TEXT        NOT NULL DEFAULT 'plataforma', -- 'plataforma' | 'base_de_datos'
  provider      TEXT,
  status        TEXT        NOT NULL DEFAULT 'active',
  docs_url      TEXT,
  config        JSONB,
  notes         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE platforms ENABLE ROW LEVEL SECURITY;

CREATE POLICY "anon_read_platforms"  ON platforms FOR SELECT TO anon        USING (true);
CREATE POLICY "auth_read_platforms"  ON platforms FOR SELECT TO authenticated USING (true);


-- ══════════════════════════════════════════════════════════════════════
-- SEED DATA
-- ══════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────────
-- Agents
-- ─────────────────────────────────────────────────────────────────────

INSERT INTO agents (id, name, description, channel, status, model, owner, monthly_budget_usd,
                    icon_label, icon_class, tech_stack, metrics_table, metrics_date_field, detail_hash)
VALUES
  ('cx-agent',
   'CX Agent',
   'Agente de voz inbound para servicio al cliente de Soda Seguros. Maneja información de cuenta, FAQs, y escalación a humanos. Habla como puertorriqueño: tuteo, sin jerga de seguros.',
   'voice', 'live', 'gpt-5.2', 'engineering', 100.00,
   'CX', 'cx', ARRAY['ElevenLabs', 'Twilio', 'Render'],
   'cx_calls', 'called_at', '#agent/cx'),

  ('sdr-agent',
   'SDR Agent',
   'Agente de voz para ventas inbound y calificación de leads. Calienta prospectos y hace warm transfer a agentes humanos.',
   'voice', 'coming_soon', 'gpt-5.2', 'engineering', 80.00,
   'SDR', 'sdr', ARRAY['ElevenLabs', 'HubSpot'],
   NULL, NULL, NULL),

  ('seo-research',
   'Research Agent',
   'Tracks keyword rankings, finds keyword opportunities via DataForSEO, and checks SERP features.',
   'internal', 'live', NULL, 'engineering', 30.00,
   'RES', 'seo', ARRAY['Modal', 'DataForSEO', 'Asana'],
   'agent_runs', 'run_at', '#agent/seo-research'),

  ('seo-technical',
   'Technical Agent',
   'Crawls consoda.com, checks Core Web Vitals via PageSpeed API, validates schema markup, and flags issues.',
   'internal', 'live', NULL, 'engineering', 20.00,
   'TEC', 'seo', ARRAY['Modal', 'PageSpeed API', 'Crawler', 'Asana'],
   'agent_runs', 'run_at', '#agent/seo-technical'),

  ('seo-content',
   'Content Agent',
   'Genera y publica cambios de contenido SEO aprobados usando Claude API y Webflow.',
   'internal', 'live', NULL, 'engineering', 25.00,
   'CON', 'seo', ARRAY['Modal', 'Claude', 'Webflow', 'Asana'],
   'agent_runs', 'run_at', '#agent/seo-content'),

  ('seo-analytics',
   'Analytics Agent',
   'Consolida métricas SEO desde GSC, DataForSEO, y PageSpeed. Genera el reporte semanal.',
   'internal', 'live', NULL, 'engineering', 15.00,
   'ANL', 'seo', ARRAY['Modal', 'GSC', 'DataForSEO', 'Langfuse'],
   'agent_runs', 'run_at', '#agent/seo-analytics')

ON CONFLICT (id) DO NOTHING;


-- ─────────────────────────────────────────────────────────────────────
-- Tools: acciones (ElevenLabs native tools)
-- ─────────────────────────────────────────────────────────────────────

INSERT INTO tools (id, name, description, limitations, category, provider, scopes_available, auth_method, lives_on, tool_type) VALUES
  ('el-transfer-call',
   'Transfer Call',
   'Transfiere la llamada activa a un número de destino. Cierra la sesión del agente y conecta al cliente con el destino.',
   'No confirma que el destino contestó.',
   'voice', 'elevenlabs', ARRAY['execute'], 'native', 'elevenlabs', 'acción'),

  ('el-end-call',
   'End Call',
   'Finaliza la llamada activa de forma controlada.',
   NULL,
   'voice', 'elevenlabs', ARRAY['execute'], 'native', 'elevenlabs', 'acción'),

  ('el-language-detection',
   'Language Detection',
   'Detecta el idioma del caller y adapta automáticamente la respuesta del agente.',
   NULL,
   'voice', 'elevenlabs', ARRAY['execute'], 'native', 'elevenlabs', 'acción'),

  ('el-voicemail-detection',
   'Voicemail Detection',
   'Detecta si la llamada fue contestada por un buzón de voz y finaliza la llamada automáticamente.',
   NULL,
   'voice', 'elevenlabs', ARRAY['execute'], 'native', 'elevenlabs', 'acción'),

  ('el-sms',
   'Send SMS',
   'Envía un SMS al número del caller (vía Twilio integrado en ElevenLabs).',
   'Máximo 1 SMS por llamada. Solo a números de EE.UU. y PR.',
   'communication', 'elevenlabs', ARRAY['send'], 'native', 'elevenlabs', 'acción')
ON CONFLICT (id) DO NOTHING;


-- ─────────────────────────────────────────────────────────────────────
-- Tools: integraciones (Modal + external APIs)
-- ─────────────────────────────────────────────────────────────────────

INSERT INTO tools (id, name, description, limitations, category, provider, scopes_available, auth_method, lives_on, tool_type) VALUES
  ('claude-llm',
   'Claude LLM (Anthropic)',
   'Language model calls via Anthropic API. Usado para razonamiento, resumen, y generación de contenido.',
   'No puede navegar internet. Context window limits apply.',
   'llm', 'anthropic', ARRAY['complete', 'stream', 'embed'], 'api_key', 'modal', 'integración'),

  ('pagespeed-api',
   'Google PageSpeed API',
   'Fetches Core Web Vitals y performance scores para cualquier URL.',
   'Rate-limited a 400 req/día en free tier. No histórico.',
   'analytics', 'google', ARRAY['fetch_scores', 'fetch_vitals'], 'api_key', 'modal', 'integración'),

  ('hubspot-crm',
   'HubSpot CRM',
   'Lee y escribe contactos, deals, y companies en HubSpot.',
   'No puede eliminar records. No acceso a otros portales.',
   'crm', 'hubspot', ARRAY['read_contact', 'create_contact', 'update_contact', 'create_deal', 'read_deal'],
   'oauth', 'render', 'integración'),

  ('modal-dataforseo',
   'DataForSEO Search',
   'Búsquedas de keywords, volumen, dificultad, y análisis de SERPs vía DataForSEO API.',
   'Rate limit: 2,000 requests/día en el plan actual.',
   'analytics', 'dataforseo', ARRAY['keyword_search', 'serp_analysis', 'competitor_keywords'],
   'api_key', 'modal', 'integración'),

  ('modal-gsc',
   'Google Search Console Pull',
   'Descarga impresiones, clics, CTR, y posición promedio por query y URL desde GSC.',
   'Datos con delay de ~48 horas. Solo lectura.',
   'analytics', 'google', ARRAY['read_performance', 'read_queries', 'read_pages'],
   'service_account', 'modal', 'integración'),

  ('modal-content-gen',
   'Content Generation',
   'Genera o reescribe contenido SEO-optimizado usando Claude API. Meta tags, headings, body copy.',
   'Sin acceso a internet directo. Contexto máximo 200K tokens.',
   'content', 'anthropic', ARRAY['generate', 'rewrite', 'meta_tags'],
   'api_key', 'modal', 'integración'),

  ('modal-asana-task',
   'Asana Task Create',
   'Crea tareas de seguimiento en Asana con título, descripción, assignee, y due date.',
   'No puede eliminar tareas.',
   'productivity', 'asana', ARRAY['create_task', 'update_task', 'read_tasks'],
   'oauth', 'modal', 'integración'),

  ('modal-langfuse-trace',
   'Langfuse Trace',
   'Registra el trace del run en Langfuse con input, output, latencia, y costo.',
   NULL,
   'observability', 'langfuse', ARRAY['write_trace', 'read_trace'],
   'api_key', 'modal', 'integración'),

  ('modal-gsc-sitemap',
   'GSC Sitemap Submit',
   'Envía o re-envía un sitemap a Google Search Console para forzar re-indexación.',
   NULL,
   'analytics', 'google', ARRAY['submit_sitemap', 'check_status'],
   'service_account', 'modal', 'integración')
ON CONFLICT (id) DO NOTHING;


-- ─────────────────────────────────────────────────────────────────────
-- Agent ↔ Tool assignments
-- ─────────────────────────────────────────────────────────────────────

INSERT INTO agent_tools (agent_id, tool_id, scopes_granted, is_active) VALUES
  -- CX Agent tools
  ('cx-agent', 'el-transfer-call',     ARRAY['execute'], true),
  ('cx-agent', 'el-end-call',          ARRAY['execute'], true),
  ('cx-agent', 'el-language-detection',ARRAY['execute'], true),
  ('cx-agent', 'el-voicemail-detection',ARRAY['execute'], true),
  ('cx-agent', 'el-sms',               ARRAY['send'],    true),
  ('cx-agent', 'hubspot-crm',          ARRAY['read_contact', 'create_deal'], true),

  -- SEO Research Agent tools
  ('seo-research', 'modal-dataforseo',    ARRAY['keyword_search', 'serp_analysis', 'competitor_keywords'], true),
  ('seo-research', 'modal-gsc',           ARRAY['read_performance', 'read_queries'], true),
  ('seo-research', 'modal-asana-task',    ARRAY['create_task'], true),
  ('seo-research', 'modal-langfuse-trace',ARRAY['write_trace'], true),

  -- SEO Technical Agent tools
  ('seo-technical', 'pagespeed-api',       ARRAY['fetch_scores', 'fetch_vitals'], true),
  ('seo-technical', 'modal-asana-task',    ARRAY['create_task'], true),
  ('seo-technical', 'modal-langfuse-trace',ARRAY['write_trace'], true),

  -- SEO Content Agent tools
  ('seo-content', 'modal-content-gen',    ARRAY['generate', 'rewrite', 'meta_tags'], true),
  ('seo-content', 'modal-gsc-sitemap',    ARRAY['submit_sitemap'], true),
  ('seo-content', 'modal-langfuse-trace', ARRAY['write_trace'], true),

  -- SEO Analytics Agent tools
  ('seo-analytics', 'modal-gsc',           ARRAY['read_performance', 'read_queries', 'read_pages'], true),
  ('seo-analytics', 'modal-dataforseo',    ARRAY['keyword_search', 'serp_analysis'], true),
  ('seo-analytics', 'modal-langfuse-trace',ARRAY['write_trace'], true)

ON CONFLICT (agent_id, tool_id) DO NOTHING;


-- ─────────────────────────────────────────────────────────────────────
-- Platforms
-- ─────────────────────────────────────────────────────────────────────

INSERT INTO platforms (id, name, platform_type, provider, description, docs_url) VALUES
  ('platform-elevenlabs',
   'ElevenLabs', 'plataforma', 'elevenlabs',
   'Plataforma de agentes de voz en tiempo real. Runtime principal del CX Agent y SDR Agent. Gestiona síntesis de voz, turn-taking, y el ciclo completo de cada conversación.',
   'https://elevenlabs.io/docs'),

  ('platform-modal',
   'Modal', 'plataforma', 'modal',
   'Infraestructura de cómputo serverless para funciones Python. Corre todos los agentes SEO (Research, Technical, Content, Analytics). Billed per execution.',
   'https://modal.com/docs'),

  ('platform-render',
   'Render', 'plataforma', 'render',
   'Hosting del backend customer-facing. Recibe webhooks post-llamada de ElevenLabs y persiste a Supabase. Free tier con cold start ~30s.',
   'https://render.com/docs'),

  ('platform-supabase',
   'Supabase', 'base_de_datos', 'supabase',
   'Base de datos principal del proyecto soda-agents. Almacena agentes, llamadas, tools, skills, y toda la metadata operacional.',
   'https://supabase.com/docs'),

  ('platform-twilio',
   'Twilio', 'plataforma', 'twilio',
   'Proveedor de telefonía. Gestiona los números de teléfono y la capa de llamadas de voz integrada con ElevenLabs. Número activo: +1 (787) 415-0611.',
   'https://www.twilio.com/docs/voice')

ON CONFLICT (id) DO NOTHING;


-- ─────────────────────────────────────────────────────────────────────
-- Skills (markdown instruction documents)
-- ─────────────────────────────────────────────────────────────────────

INSERT INTO skills (id, name, version, skill_category, description, docs) VALUES (
  'cx-transferencia-llamada',
  'Manejo de transferencia de llamada',
  '1.0',
  'conversacional',
  'Protocolo para ejecutar una transferencia de llamada: cuándo activarla, qué decirle al cliente, y cómo usar el tool Transfer Call.',
  $docs$
## Manejo de transferencia de llamada

**Versión:** 1.0 | **Categoría:** Conversacional | **Agente:** CX Agent

Cuándo y cómo ejecutar una transferencia. El objetivo es que el cliente sienta que está siendo atendido, no que lo están pasando de un lado a otro.

### Cuándo transferir

Transfiere cuando se cumpla **cualquiera** de estas condiciones:
- El cliente solicita explícitamente hablar con un humano
- El agente no puede resolver la consulta después de 2 intentos
- El cliente expresa frustración, enojo, o solicita escalación
- El tema involucra facturación, pagos, o disputas de cobro
- El cliente reporta una emergencia relacionada con su cobertura

### Qué decir antes de transferir

Avisar al cliente **antes** de ejecutar el tool:
> *"Perfecto, te voy a conectar con un agente de Soda ahora mismo. Un momento por favor."*

### Tool: `el-transfer-call`

```json
{ "transfer_number": "+17874150611", "destination": "Agente humano Soda" }
```

### Flujo

1. Detectar trigger
2. Avisar al cliente
3. Ejecutar `el-transfer-call`
4. La sesión AI termina automáticamente
$docs$
),
(
  'sdr-manejo-objeciones',
  'Manejo de objeciones',
  '1.0',
  'conversacional',
  'Estrategia para responder objeciones comunes en llamadas SDR: precio, tiempo, ya tengo seguro, necesito consultarlo.',
  $docs$
## Manejo de objeciones

**Versión:** 1.0 | **Categoría:** Conversacional | **Agente:** SDR Agent

### Principio: Acknowledge → Respond → Redirect

1. **Acknowledge** — validar la objeción sin contradecir
2. **Respond** — dar contexto que cambia la perspectiva
3. **Redirect** — llevar la conversación hacia la necesidad real

### Objeciones comunes

**"Es muy caro"** — Comparar costo con riesgo de no tener cobertura. No defender el precio.

**"Ya tengo seguro"** — Explorar brechas de cobertura. No competir directamente.

**"Ahora no es buen momento"** — Validar timing, crear urgencia ligera, ofrecer callback específico.

**"Necesito consultarlo"** — Validar, ofrecer llamada conjunta con la pareja/familia.

**"No me interesa"** — Explorar motivo brevemente. Nunca insistir más de 2 veces.

### Señales de cierre

- Pregunta por detalles específicos de precio o cobertura
- Dice "¿cómo empiezo?" o "¿qué necesito?"
- Comparte información personal voluntariamente
$docs$
),
(
  'seo-research-methodology',
  'Metodología de SEO Research',
  '1.0',
  'operacional',
  'Proceso estándar para ejecutar investigación de keywords: priorización, clasificación por intent, y output esperado.',
  $docs$
## Metodología de SEO Research

**Versión:** 1.0 | **Categoría:** Operacional | **Agente:** SEO Research Agent

### Proceso en 4 pasos

**1. Seed keywords** — Partir de 3-5 términos semilla (seguro auto PR, seguro llanta, etc.)

**2. Expansión semántica** — Con DataForSEO: variaciones long tail + keywords de competidores en top 10. Resultado: 200-500 candidatas.

**3. Clasificación por intent tier**

| Tier | Multiplicador |
|------|--------------|
| Convert ("cotizar", "precio", "comprar") | 4× |
| Evaluate ("mejor", "comparar", "vs") | 3× |
| Learn ("qué es", "cómo funciona") | 2× |
| Browse (informacional) | 1× |

**4. Scoring**
```
Opportunity Score = (Volumen / 10) × Intent Multiplier × (1 / KD)
```

### Output esperado

- Top 10 keywords con: keyword, volumen, KD, intent tier, score, URL objetivo
- Tareas en Asana por keyword del top 10
- Trace en Langfuse con costo del run

### Notas

- Siempre usar `location_name: "Puerto Rico"` y `language_name: "Spanish"` en DataForSEO
- Si keyword ya rankea top 5 en GSC, no incluir
$docs$
)

ON CONFLICT (id) DO UPDATE SET
  name           = EXCLUDED.name,
  version        = EXCLUDED.version,
  skill_category = EXCLUDED.skill_category,
  description    = EXCLUDED.description,
  docs           = EXCLUDED.docs,
  updated_at     = now();


-- ══════════════════════════════════════════════════════════════════════
-- Verificación final
-- ══════════════════════════════════════════════════════════════════════
-- SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
-- SELECT id, name, status FROM agents ORDER BY status;
-- SELECT id, tool_type FROM tools ORDER BY tool_type, id;
-- SELECT id, platform_type FROM platforms ORDER BY platform_type;
-- SELECT id, skill_category FROM skills ORDER BY skill_category;

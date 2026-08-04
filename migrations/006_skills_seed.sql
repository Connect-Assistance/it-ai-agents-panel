-- ══════════════════════════════════════════════════════════════
-- Seed 006: Skills catalog + agent assignments
-- Skills = capacidades funcionales reales de cada agente
-- Run AFTER migration 006_skills.sql
-- ══════════════════════════════════════════════════════════════

-- ── 1. Skills catalog ─────────────────────────────────────────

INSERT INTO skills (id, name, description, category, provider, skill_type) VALUES

  -- ── ElevenLabs native tools (built into the platform) ──────
  ('el-transfer-call',
   'Transfer Call',
   'Transfiere la llamada activa a un número telefónico. Cierra la llamada del agente y conecta al cliente con el destino.',
   'voice', 'elevenlabs', 'native'),

  ('el-end-call',
   'End Call',
   'Termina la llamada activa de forma controlada. Se ejecuta cuando el agente determina que la conversación está resuelta.',
   'voice', 'elevenlabs', 'native'),

  ('el-language-detection',
   'Language Detection',
   'Detecta automáticamente el idioma del caller y adapta la respuesta del agente.',
   'voice', 'elevenlabs', 'native'),

  ('el-sms',
   'Send SMS',
   'Envía un SMS al número del caller durante o después de la llamada (vía integración Twilio).',
   'voice', 'elevenlabs', 'native'),

  -- ── Custom webhooks (funciones propias en Render/Supabase) ──
  ('custom-customer-lookup',
   'Customer Lookup',
   'Consulta datos del cliente en Meraki/Soda por número de teléfono. Retorna nombre, productos activos, y estado de cuenta.',
   'integration', 'custom', 'custom'),

  ('custom-appointment',
   'Schedule Appointment',
   'Crea una cita en el sistema de scheduling. Retorna confirmación con fecha, hora, y número de caso.',
   'integration', 'custom', 'custom'),

  ('custom-lead-capture',
   'Lead Capture',
   'Guarda los datos del prospecto calificado (nombre, teléfono, interés, score BANT) en HubSpot vía webhook.',
   'integration', 'custom', 'custom'),

  -- ── Modal functions (Python functions deployadas en Modal) ──
  ('modal-dataforseo',
   'DataForSEO Search',
   'Ejecuta búsquedas de keywords, volumen, dificultad, y SERPs vía DataForSEO API. Principal fuente de datos SEO.',
   'data', 'dataforseo', 'integration'),

  ('modal-gsc',
   'Google Search Console Pull',
   'Descarga impresiones, clics, CTR, y posición promedio por query y URL desde GSC API.',
   'data', 'google', 'integration'),

  ('modal-content-gen',
   'Content Generation',
   'Genera o reescribe contenido SEO-optimizado usando Claude API. Incluye meta tags, headings, y body copy.',
   'content', 'anthropic', 'integration'),

  ('modal-asana-task',
   'Asana Task Create',
   'Crea tareas de seguimiento en Asana con título, descripción, assignee, y due date. Output estándar de acciones SEO.',
   'utility', 'asana', 'integration'),

  ('modal-langfuse-trace',
   'Langfuse Trace',
   'Registra el trace del run en Langfuse con input, output, latencia, y costo. Requerido en todos los runs de Modal.',
   'utility', 'modal', 'integration'),

  ('modal-gsc-sitemap',
   'GSC Sitemap Submit',
   'Envía o re-envía un sitemap a Google Search Console para forzar re-indexación.',
   'data', 'google', 'integration'),

  ('modal-screenshot',
   'Page Screenshot',
   'Captura screenshot de una URL con Playwright para auditoría visual y verificación de cambios en producción.',
   'utility', 'modal', 'custom')

ON CONFLICT (id) DO UPDATE SET
  name        = EXCLUDED.name,
  description = EXCLUDED.description,
  category    = EXCLUDED.category,
  provider    = EXCLUDED.provider,
  skill_type  = EXCLUDED.skill_type;


-- ── 2. Agent ↔ Skill assignments ──────────────────────────────

INSERT INTO agent_skills (agent_id, skill_id, enabled, config, notes) VALUES

  -- ── CX Agent (ElevenLabs voice) ────────────────────────────
  ('cx-agent', 'el-transfer-call',     true,
   '{"transfer_number": "+17874150611", "destination": "Agente humano Soda"}',
   'Transfiere a la línea de escalación de Soda'),

  ('cx-agent', 'el-end-call',          true,  NULL, NULL),
  ('cx-agent', 'el-language-detection',true,  NULL, 'Español PR prioritario'),
  ('cx-agent', 'el-sms',               false, NULL, 'Pendiente configurar número Twilio saliente'),
  ('cx-agent', 'custom-customer-lookup',true,
   '{"endpoint": "https://customer-facing-backend.onrender.com/api/customer-lookup"}',
   NULL),

  -- ── SDR Agent (ElevenLabs voice) ───────────────────────────
  ('sdr-agent', 'el-transfer-call',    true,
   '{"transfer_number": "+17874150611", "destination": "Ejecutivo de ventas"}',
   NULL),

  ('sdr-agent', 'el-end-call',         true,  NULL, NULL),
  ('sdr-agent', 'el-language-detection',true, NULL, NULL),
  ('sdr-agent', 'custom-lead-capture', false, NULL, 'Pendiente: webhook HubSpot no configurado'),
  ('sdr-agent', 'custom-appointment',  false, NULL, 'Pendiente: scheduling system por definir'),

  -- ── SEO Research (Modal) ────────────────────────────────────
  ('seo-research', 'modal-dataforseo',    true,  NULL, NULL),
  ('seo-research', 'modal-gsc',           true,  NULL, NULL),
  ('seo-research', 'modal-asana-task',    true,  NULL, NULL),
  ('seo-research', 'modal-langfuse-trace',true,  NULL, NULL),

  -- ── SEO Technical (Modal) ───────────────────────────────────
  ('seo-technical', 'modal-dataforseo',    true,  NULL, 'Para verificar impacto post-fix'),
  ('seo-technical', 'modal-gsc',           true,  NULL, NULL),
  ('seo-technical', 'modal-gsc-sitemap',   true,  NULL, NULL),
  ('seo-technical', 'modal-screenshot',    true,  NULL, NULL),
  ('seo-technical', 'modal-asana-task',    true,  NULL, NULL),
  ('seo-technical', 'modal-langfuse-trace',true,  NULL, NULL),

  -- ── SEO Content (Modal) ─────────────────────────────────────
  ('seo-content', 'modal-content-gen',    true,  NULL, NULL),
  ('seo-content', 'modal-dataforseo',     true,  NULL, 'Para validar keywords objetivo'),
  ('seo-content', 'modal-asana-task',     true,  NULL, NULL),
  ('seo-content', 'modal-langfuse-trace', true,  NULL, NULL),

  -- ── SEO Analytics (Modal) ───────────────────────────────────
  ('seo-analytics', 'modal-gsc',           true,  NULL, NULL),
  ('seo-analytics', 'modal-dataforseo',    true,  NULL, NULL),
  ('seo-analytics', 'modal-asana-task',    true,  NULL, NULL),
  ('seo-analytics', 'modal-langfuse-trace',true,  NULL, NULL)

ON CONFLICT (agent_id, skill_id) DO UPDATE SET
  enabled = EXCLUDED.enabled,
  config  = EXCLUDED.config,
  notes   = EXCLUDED.notes;

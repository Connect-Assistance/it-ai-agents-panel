-- ══════════════════════════════════════════════════════════════
-- Migration 009: Traducir description/limitations al español
--               + agregar campo tool_type al catálogo de tools
-- Run in Supabase SQL editor
-- ══════════════════════════════════════════════════════════════

-- ── 1. Nuevo campo tool_type ───────────────────────────────────
-- platform    = infraestructura donde corre el agente (ElevenLabs, Modal, Render)
-- database    = almacén de datos (Supabase)
-- integration = API de SaaS externo (HubSpot, DataForSEO, Google)
-- mcp         = servidor MCP — conexión vía Model Context Protocol (futuro)
-- webhook     = endpoint propio de Soda (Render backend)

ALTER TABLE tools ADD COLUMN IF NOT EXISTS tool_type text;

UPDATE tools SET tool_type = 'database'    WHERE id = 'supabase-cx';
UPDATE tools SET tool_type = 'platform'    WHERE id = 'twilio-voice';
UPDATE tools SET tool_type = 'platform'    WHERE id = 'elevenlabs-voice';
UPDATE tools SET tool_type = 'webhook'     WHERE id = 'webhook-cx-render';
UPDATE tools SET tool_type = 'platform'    WHERE id = 'modal-runner';
UPDATE tools SET tool_type = 'integration' WHERE id = 'claude-llm';
UPDATE tools SET tool_type = 'integration' WHERE id = 'pagespeed-api';
UPDATE tools SET tool_type = 'integration' WHERE id = 'hubspot-crm';


-- ── 2. Traducir description y limitations ─────────────────────

UPDATE tools SET
  description  = 'Consulta la base de datos del proyecto soda-agents en Supabase para datos de clientes: subscripciones, información de pólizas, estado de cuenta.',
  limitations  = 'Solo lectura por defecto. No puede modificar registros de clientes ni datos de facturación.'
WHERE id = 'supabase-cx';

UPDATE tools SET
  description  = 'Gestiona el enrutamiento de llamadas telefónicas, transferencias e integración IVR vía Twilio.',
  limitations  = 'No puede iniciar llamadas salientes sin permiso explícito. No puede leer registros de llamadas de otros agentes.'
WHERE id = 'twilio-voice';

UPDATE tools SET
  description  = 'Síntesis de voz, gestión de conversaciones y webhooks post-llamada vía ElevenLabs.',
  limitations  = 'No puede acceder a conversaciones de otros agentes o espacios de trabajo.'
WHERE id = 'elevenlabs-voice';

UPDATE tools SET
  description  = 'Endpoint POST en Render que recibe eventos post-llamada de ElevenLabs y los persiste en la tabla cx_calls de Supabase.',
  limitations  = 'Solo recepción. No puede iniciar solicitudes salientes.'
WHERE id = 'webhook-cx-render';

UPDATE tools SET
  description  = 'Ejecución de funciones Python en infraestructura serverless de Modal. Usado para tareas de cómputo intensivo de los agentes SEO (investigación, auditorías).',
  limitations  = 'Sin interacción directa con usuarios. Solo backend. El cómputo de GPU/CPU se factura por ejecución.'
WHERE id = 'modal-runner';

UPDATE tools SET
  description  = 'Llamadas al modelo de lenguaje Claude vía API de Anthropic para razonamiento, resumen y generación de contenido.',
  limitations  = 'No puede navegar por internet ni acceder a datos externos directamente. Aplican límites de ventana de contexto.'
WHERE id = 'claude-llm';

UPDATE tools SET
  description  = 'Obtiene métricas de Core Web Vitals y puntuaciones de rendimiento para cualquier URL vía Google PageSpeed Insights.',
  limitations  = 'Límite de 400 solicitudes/día en el plan gratuito. No proporciona datos históricos.'
WHERE id = 'pagespeed-api';

UPDATE tools SET
  description  = 'Lectura y escritura de contactos, deals y actividades en el CRM de Soda vía HubSpot.',
  limitations  = 'No puede eliminar registros. No puede acceder a otros portales.'
WHERE id = 'hubspot-crm';


-- ── Verificación ──────────────────────────────────────────────
-- SELECT id, tool_type, description FROM tools ORDER BY tool_type, id;

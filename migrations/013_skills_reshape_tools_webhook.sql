-- ══════════════════════════════════════════════════════════════════════
-- Migration 013: Skills reshape + tools webhook_url
-- Date: 2026-07-29
-- Run in: Supabase SQL Editor (producción y staging)
-- ══════════════════════════════════════════════════════════════════════

-- ─────────────────────────────────────────────────────────────────────
-- 1. Tools: add webhook_url
-- ─────────────────────────────────────────────────────────────────────

ALTER TABLE tools ADD COLUMN IF NOT EXISTS webhook_url TEXT;


-- ─────────────────────────────────────────────────────────────────────
-- 2. Skills: add structured fields from the Skill Design Framework
-- ─────────────────────────────────────────────────────────────────────

-- skill_type: the four categories from the handbook
-- 'proceso' | 'contexto' | 'comportamiento' | 'mixto'
ALTER TABLE skills ADD COLUMN IF NOT EXISTS skill_type TEXT;

-- when_to_activate: the most critical field — feeds the agent skill registry.
-- Describes the concrete trigger situation (client action/intent), NOT what the skill does.
ALTER TABLE skills ADD COLUMN IF NOT EXISTS when_to_activate TEXT;

-- when_not_to_activate: scope limits — prevents wrong activation, references correct skill.
ALTER TABLE skills ADD COLUMN IF NOT EXISTS when_not_to_activate TEXT;

-- tools_referenced: informational list of tool IDs this skill orchestrates.
-- Not a FK — just documentation. Order matters (roughly execution order).
ALTER TABLE skills ADD COLUMN IF NOT EXISTS tools_referenced TEXT[] DEFAULT '{}';

-- related_skills: informational list of skill IDs that are complementary.
ALTER TABLE skills ADD COLUMN IF NOT EXISTS related_skills TEXT[] DEFAULT '{}';


-- ─────────────────────────────────────────────────────────────────────
-- 3. Update existing seed skills with new structured fields
-- ─────────────────────────────────────────────────────────────────────

UPDATE skills SET
  skill_type          = 'proceso',
  when_to_activate    = 'Cuando el cliente solicita hablar con un humano, expresa frustración, o el agente no puede resolver la consulta después de 2 intentos.',
  when_not_to_activate= 'El cliente solo está haciendo una pregunta general — responder directo sin transferir.',
  tools_referenced    = ARRAY['el-transfer-call']
WHERE id = 'cx-transferencia-llamada';

UPDATE skills SET
  skill_type          = 'comportamiento',
  when_to_activate    = 'Cuando el prospecto rechaza una oferta, expresa dudas sobre el precio, dice que ya tiene seguro, o necesita consultarlo.',
  when_not_to_activate= 'El cliente está enojado o quiere cancelar — usar Manejo de Cliente Molesto o Proceso de Cancelación.',
  related_skills      = ARRAY['cx-transferencia-llamada']
WHERE id = 'sdr-manejo-objeciones';

UPDATE skills SET
  skill_type          = 'proceso',
  when_to_activate    = 'Al inicio de cada run del SEO Research Agent. Define el proceso completo de investigación de keywords desde semillas hasta scoring y output.',
  when_not_to_activate= 'El agente ya tiene un set de keywords y solo necesita analizar SERPs — ir directo a DataForSEO.',
  tools_referenced    = ARRAY['modal-dataforseo', 'modal-gsc', 'modal-asana-task', 'modal-langfuse-trace']
WHERE id = 'seo-research-methodology';


-- ══════════════════════════════════════════════════════════════════════
-- Verificación
-- ══════════════════════════════════════════════════════════════════════
-- SELECT column_name FROM information_schema.columns WHERE table_name = 'skills' ORDER BY column_name;
-- SELECT column_name FROM information_schema.columns WHERE table_name = 'tools'  ORDER BY column_name;
-- SELECT id, skill_type, when_to_activate FROM skills ORDER BY id;

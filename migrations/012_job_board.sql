-- Migration 012: Job Board
-- Tabla para posiciones abiertas (requisitions) y pipeline de contratación de agentes
-- Fecha: 2026-07-03

CREATE TABLE IF NOT EXISTS agent_requisitions (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_id           TEXT NOT NULL DEFAULT 'consoda',

  -- Campos del Requisition (llenados por quien pide)
  title               TEXT NOT NULL,
  what_it_does        TEXT NOT NULL,
  problem_solved      TEXT,           -- al menos uno de los dos es requerido
  opportunity         TEXT,           -- al menos uno de los dos es requerido

  team                TEXT,           -- 'marketing' | 'customer-facing' | 'operations'
  proposed_supervisor TEXT,
  priority            TEXT NOT NULL DEFAULT 'quarter', -- 'urgent' | 'quarter' | 'backlog'

  -- Flujo de aprobación
  status              TEXT NOT NULL DEFAULT 'draft',
  -- 'draft' | 'submitted' | 'approved' | 'declined' | 'converted'
  decline_reason      TEXT,
  submitted_by        TEXT,
  reviewed_by         TEXT,
  submitted_at        TIMESTAMPTZ,
  reviewed_at         TIMESTAMPTZ,

  -- JD progress (una vez aprobado)
  jd_status           TEXT DEFAULT 'pending',   -- 'pending' | 'in_progress' | 'approved'
  jd_sections_done    INT DEFAULT 0,             -- de 15 secciones
  jd_doc_url          TEXT,                      -- link al .docx si aplica

  -- Spec (una vez JD aprobado)
  spec_status         TEXT DEFAULT 'pending',    -- 'pending' | 'in_progress' | 'approved'
  spec_content        JSONB DEFAULT '{}',        -- contenido del spec por sección
  spec_doc_url        TEXT,

  -- Cuando pasa a Hired
  agent_id            TEXT REFERENCES agents(id), -- se llena al convertir
  hired_at            TIMESTAMPTZ,

  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

-- Index para queries frecuentes
CREATE INDEX IF NOT EXISTS idx_requisitions_status   ON agent_requisitions(status);
CREATE INDEX IF NOT EXISTS idx_requisitions_client   ON agent_requisitions(client_id);

-- RLS
ALTER TABLE agent_requisitions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "authenticated users can read requisitions"
  ON agent_requisitions FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "authenticated users can insert requisitions"
  ON agent_requisitions FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "authenticated users can update requisitions"
  ON agent_requisitions FOR UPDATE
  TO authenticated
  USING (true);

-- Seed: dos posiciones de ejemplo para ver el board poblado
INSERT INTO agent_requisitions (
  title, what_it_does, problem_solved, opportunity,
  team, proposed_supervisor, priority, status,
  submitted_by, reviewed_by, submitted_at, reviewed_at,
  jd_status, jd_sections_done
) VALUES
(
  'Claims Intelligence Agent',
  'Revisar cada reclamo que llega, clasificarlo por tipo y urgencia, y asignarlo al área correcta automáticamente.',
  'El equipo tarda 3 días en clasificar reclamos manualmente. En temporada alta se acumulan sin atender.',
  'Respuesta same-day, reducir carga de Ops ~40%, detectar patrones de reclamos antes de que escalen.',
  'operations', 'Andrés', 'quarter', 'approved',
  'alicia.ortiz@consoda.com', 'bermanmt@gmail.com',
  NOW() - INTERVAL '5 days', NOW() - INTERVAL '4 days',
  'in_progress', 8
),
(
  'Email Nurture Agent',
  'Enviar secuencias de emails automáticas post-venta para aumentar retención y detectar clientes en riesgo.',
  NULL,
  'Si lo automatizamos podríamos aumentar retención 15% y liberar al equipo de marketing de tareas repetitivas.',
  'marketing', 'Andrés', 'quarter', 'approved',
  'bermanmt@gmail.com', 'bermanmt@gmail.com',
  NOW() - INTERVAL '2 days', NOW() - INTERVAL '1 day',
  'pending', 0
);

-- ============================================================
-- Columnas JSONB para contenido del JD y Spec
-- Correr esto en Supabase si la tabla ya existe:
-- ============================================================
-- ALTER TABLE agent_requisitions ADD COLUMN IF NOT EXISTS jd_content   JSONB DEFAULT '{}';
-- ALTER TABLE agent_requisitions ADD COLUMN IF NOT EXISTS spec_content  JSONB DEFAULT '{}';
-- ============================================================

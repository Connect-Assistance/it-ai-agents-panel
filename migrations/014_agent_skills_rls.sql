-- ══════════════════════════════════════════════════════════════════════
-- Migration 014: RLS write policies for agent_skills
-- Date: 2026-07-29
-- Run in: Supabase SQL Editor (producción y staging)
-- ══════════════════════════════════════════════════════════════════════
-- Migration 006 only created a SELECT policy for agent_skills.
-- These add INSERT / UPDATE / DELETE for authenticated panel users.

CREATE POLICY "auth_insert_agent_skills"
  ON agent_skills FOR INSERT
  TO authenticated
  WITH CHECK (true);

CREATE POLICY "auth_update_agent_skills"
  ON agent_skills FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

CREATE POLICY "auth_delete_agent_skills"
  ON agent_skills FOR DELETE
  TO authenticated
  USING (true);

-- ── Verificación ──────────────────────────────────────────────────────
-- SELECT policyname, cmd FROM pg_policies WHERE tablename = 'agent_skills';

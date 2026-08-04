-- ══════════════════════════════════════════════════════════════════════
-- Migration 011: Panel Users + Auth + Write Policies
-- Corre en: STAGING (después de 000_baseline) Y PRODUCCIÓN
-- Date: 2026-06-29
--
-- Adds:
--   1. panel_users table (roles: admin | editor | viewer)
--   2. Write policies for authenticated users on catalog tables
--   3. Helper function to get current user role
-- ══════════════════════════════════════════════════════════════════════


-- ─────────────────────────────────────────────────────────────────────
-- 1. panel_users: maps Supabase auth.users → app role
-- ─────────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS panel_users (
  id         UUID        PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      TEXT        NOT NULL,
  role       TEXT        NOT NULL DEFAULT 'viewer' CHECK (role IN ('admin', 'editor', 'viewer')),
  full_name  TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE panel_users ENABLE ROW LEVEL SECURITY;

-- Users can read their own row; admins can read all
CREATE POLICY "users_read_own"
  ON panel_users FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "admins_read_all_users"
  ON panel_users FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM panel_users pu
      WHERE pu.id = auth.uid() AND pu.role = 'admin'
    )
  );

-- Only admins can insert/update/delete users
CREATE POLICY "admins_insert_users"
  ON panel_users FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM panel_users pu
      WHERE pu.id = auth.uid() AND pu.role = 'admin'
    )
  );

CREATE POLICY "admins_update_users"
  ON panel_users FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM panel_users pu
      WHERE pu.id = auth.uid() AND pu.role = 'admin'
    )
  );

CREATE POLICY "admins_delete_users"
  ON panel_users FOR DELETE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM panel_users pu
      WHERE pu.id = auth.uid() AND pu.role = 'admin'
    )
  );


-- ─────────────────────────────────────────────────────────────────────
-- 2. Helper: get role of current user (used in RLS policies below)
-- ─────────────────────────────────────────────────────────────────────

CREATE OR REPLACE FUNCTION get_my_role()
RETURNS TEXT
LANGUAGE SQL
STABLE
SECURITY DEFINER
AS $$
  SELECT role FROM panel_users WHERE id = auth.uid()
$$;


-- ─────────────────────────────────────────────────────────────────────
-- 3. Write policies: catalog tables (editor + admin can write)
--
-- Tables: agents, tools, skills, platforms, agent_tools
-- Pattern: role IN ('admin', 'editor') → can INSERT, UPDATE, DELETE
-- ─────────────────────────────────────────────────────────────────────

-- agents
CREATE POLICY "editors_write_agents"
  ON agents FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'editor'));

CREATE POLICY "editors_update_agents"
  ON agents FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'editor'));

-- tools
CREATE POLICY "editors_write_tools"
  ON tools FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'editor'));

CREATE POLICY "editors_update_tools"
  ON tools FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'editor'));

-- skills
CREATE POLICY "editors_write_skills"
  ON skills FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'editor'));

CREATE POLICY "editors_update_skills"
  ON skills FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'editor'));

CREATE POLICY "editors_delete_skills"
  ON skills FOR DELETE TO authenticated
  USING (get_my_role() = 'admin');

-- platforms
CREATE POLICY "editors_write_platforms"
  ON platforms FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'editor'));

CREATE POLICY "editors_update_platforms"
  ON platforms FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'editor'));

-- agent_tools
CREATE POLICY "editors_write_agent_tools"
  ON agent_tools FOR INSERT TO authenticated
  WITH CHECK (get_my_role() IN ('admin', 'editor'));

CREATE POLICY "editors_update_agent_tools"
  ON agent_tools FOR UPDATE TO authenticated
  USING (get_my_role() IN ('admin', 'editor'));

CREATE POLICY "editors_delete_agent_tools"
  ON agent_tools FOR DELETE TO authenticated
  USING (get_my_role() IN ('admin', 'editor'));


-- ─────────────────────────────────────────────────────────────────────
-- 4. Seed: create your first admin user
--
-- INSTRUCCIONES:
--   1. Primero invita al usuario en Supabase → Authentication → Users
--   2. El usuario tiene que hacer login una vez (para que exista en auth.users)
--   3. Copia su UUID de la columna User UID en la tabla de usuarios de Supabase
--   4. Reemplaza 'TU_USER_UUID_AQUI' y corre:
--
-- INSERT INTO panel_users (id, email, role, full_name)
-- VALUES (
--   'TU_USER_UUID_AQUI',
--   'tu@email.com',
--   'admin',
--   'Tu Nombre'
-- )
-- ON CONFLICT (id) DO UPDATE SET role = 'admin';
-- ─────────────────────────────────────────────────────────────────────


-- ══════════════════════════════════════════════════════════════════════
-- Verificación
-- ══════════════════════════════════════════════════════════════════════
-- SELECT id, email, role FROM panel_users;
-- SELECT get_my_role();   -- solo funciona conectado como un user autenticado

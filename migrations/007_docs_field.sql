-- ══════════════════════════════════════════════════════════════
-- Migration 007: Add docs (markdown) field to skills and tools
-- Run in Supabase SQL editor
-- ══════════════════════════════════════════════════════════════

ALTER TABLE skills ADD COLUMN IF NOT EXISTS docs text;
ALTER TABLE tools  ADD COLUMN IF NOT EXISTS docs text;

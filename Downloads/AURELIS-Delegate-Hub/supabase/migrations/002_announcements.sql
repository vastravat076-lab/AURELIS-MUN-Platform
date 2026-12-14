-- ============================================
-- Migration 002: Announcements Table
-- ============================================
-- Creates the announcements table referenced by
-- the secretariat dashboard and Android Updates screen.

CREATE TABLE IF NOT EXISTS public.announcements (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    title text NOT NULL,
    content text NOT NULL,
    category text NOT NULL DEFAULT 'General',
    created_at timestamptz NOT NULL DEFAULT now(),
    created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL
);

-- Add missing columns if table already exists (idempotent)
ALTER TABLE public.announcements
    ADD COLUMN IF NOT EXISTS title text,
    ADD COLUMN IF NOT EXISTS content text,
    ADD COLUMN IF NOT EXISTS category text DEFAULT 'General',
    ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now(),
    ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;

-- -------------------------------------------
-- Indexes
-- -------------------------------------------
CREATE INDEX IF NOT EXISTS idx_announcements_created_at ON public.announcements(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_category ON public.announcements(category);
CREATE INDEX IF NOT EXISTS idx_announcements_created_by ON public.announcements(created_by);
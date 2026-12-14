-- ============================================
-- Migration 001: Committees & Delegate Profiles
-- ============================================
-- Ensures the core tables exist with all columns
-- referenced by the application code. Uses IF NOT EXISTS
-- and ADD COLUMN IF NOT EXISTS to be idempotent.

-- Enable UUID extension if not already enabled
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- -------------------------------------------
-- Table: committees
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS public.committees (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    name text NOT NULL,
    category text NOT NULL DEFAULT 'General Assembly',
    chairperson text,
    capacity integer NOT NULL DEFAULT 30,
    description text,
    agenda text,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Add missing columns if table already exists (idempotent)
ALTER TABLE public.committees
    ADD COLUMN IF NOT EXISTS name text,
    ADD COLUMN IF NOT EXISTS category text DEFAULT 'General Assembly',
    ADD COLUMN IF NOT EXISTS chairperson text,
    ADD COLUMN IF NOT EXISTS capacity integer DEFAULT 30,
    ADD COLUMN IF NOT EXISTS description text,
    ADD COLUMN IF NOT EXISTS agenda text,
    ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true,
    ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now(),
    ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- -------------------------------------------
-- Table: delegate_profiles
-- -------------------------------------------
CREATE TABLE IF NOT EXISTS public.delegate_profiles (
    id uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id uuid UNIQUE NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    full_name text NOT NULL,
    email text NOT NULL,
    school text,
    committee text,
    portfolio text,
    registration_status text NOT NULL DEFAULT 'pending' CHECK (registration_status IN ('pending', 'confirmed', 'cancelled')),
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Add missing columns if table already exists (idempotent)
ALTER TABLE public.delegate_profiles
    ADD COLUMN IF NOT EXISTS user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    ADD COLUMN IF NOT EXISTS full_name text,
    ADD COLUMN IF NOT EXISTS email text,
    ADD COLUMN IF NOT EXISTS school text,
    ADD COLUMN IF NOT EXISTS committee text,
    ADD COLUMN IF NOT EXISTS portfolio text,
    ADD COLUMN IF NOT EXISTS registration_status text DEFAULT 'pending',
    ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now(),
    ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- -------------------------------------------
-- Indexes
-- -------------------------------------------
CREATE INDEX IF NOT EXISTS idx_committees_category ON public.committees(category);
CREATE INDEX IF NOT EXISTS idx_committees_is_active ON public.committees(is_active);
CREATE INDEX IF NOT EXISTS idx_delegate_profiles_user_id ON public.delegate_profiles(user_id);
CREATE INDEX IF NOT EXISTS idx_delegate_profiles_status ON public.delegate_profiles(registration_status);
CREATE INDEX IF NOT EXISTS idx_delegate_profiles_committee ON public.delegate_profiles(committee);
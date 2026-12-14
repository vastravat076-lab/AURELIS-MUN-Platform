-- =============================================
-- Migration 005: Registration status protection
-- =============================================
-- REVIEW AND APPLY ONLY AFTER AUTHORIZED SCHEMA CHECK.
-- This migration intentionally fails when live schema or policies
-- do not match the verified prerequisites.

DO $$
DECLARE
    v_user_id_type text;
    v_profile_user_id_type text;
    v_role_type text;
    v_status_type text;
    v_user_id_attnum smallint;
BEGIN
    IF to_regclass('public.user_roles') IS NULL THEN
        RAISE EXCEPTION 'public.user_roles is missing';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'user_roles'
          AND column_name = 'user_id'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'user_roles'
          AND column_name = 'role'
    ) OR NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'user_roles'
          AND column_name = 'created_at'
    ) THEN
        RAISE EXCEPTION 'public.user_roles is missing required columns';
    END IF;

    SELECT format_type(a.atttypid, a.atttypmod)
    INTO v_user_id_type
    FROM pg_attribute a
    WHERE a.attrelid = 'public.user_roles'::regclass
      AND a.attname = 'user_id'
      AND NOT a.attisdropped;

    IF v_user_id_type <> 'uuid' THEN
        RAISE EXCEPTION 'public.user_roles.user_id is %, expected uuid',
            v_user_id_type;
    END IF;

    SELECT attnum
    INTO v_user_id_attnum
    FROM pg_attribute
    WHERE attrelid = 'public.user_roles'::regclass
      AND attname = 'user_id'
      AND NOT attisdropped;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_index
        WHERE indrelid = 'public.user_roles'::regclass
          AND indisunique
          AND indisvalid
          AND indnkeyatts = 1
          AND indkey::text = v_user_id_attnum::text
    ) THEN
        RAISE EXCEPTION
            'public.user_roles.user_id must have a valid unique index';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'delegate_profiles'
          AND column_name = 'user_id'
    ) THEN
        RAISE EXCEPTION 'public.delegate_profiles.user_id is missing';
    END IF;

    SELECT format_type(a.atttypid, a.atttypmod)
    INTO v_profile_user_id_type
    FROM pg_attribute a
    WHERE a.attrelid = 'public.delegate_profiles'::regclass
      AND a.attname = 'user_id'
      AND NOT a.attisdropped;

    IF v_profile_user_id_type <> 'uuid' THEN
        RAISE EXCEPTION
            'public.delegate_profiles.user_id is %, expected uuid',
            v_profile_user_id_type;
    END IF;

    SELECT format_type(a.atttypid, a.atttypmod)
    INTO v_role_type
    FROM pg_attribute a
    WHERE a.attrelid = 'public.user_roles'::regclass
      AND a.attname = 'role'
      AND NOT a.attisdropped;

    IF v_role_type IS NULL THEN
        RAISE EXCEPTION 'public.user_roles.role type is unavailable';
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'delegate_profiles'
          AND column_name = 'registration_status'
    ) THEN
        RAISE EXCEPTION 'public.delegate_profiles.registration_status is missing';
    END IF;

    SELECT format_type(a.atttypid, a.atttypmod)
    INTO v_status_type
    FROM pg_attribute a
    WHERE a.attrelid = 'public.delegate_profiles'::regclass
      AND a.attname = 'registration_status'
      AND NOT a.attisdropped;

    IF v_status_type <> 'text' THEN
        RAISE EXCEPTION
            'public.delegate_profiles.registration_status is %, expected text',
            v_status_type;
    END IF;
END;
$$;

DO $$
DECLARE
    v_unknown text;
BEGIN
    SELECT string_agg(policyname, ', ')
    INTO v_unknown
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'delegate_profiles'
      AND policyname NOT IN (
          'Delegate profiles are viewable by owner',
          'Delegate profiles are insertable by owner',
          'Delegate profiles are updatable by owner',
          'Delegate profiles are viewable by authenticated users',
          'Delegate profiles are updatable by admins',
          'Delegate profiles are deletable by admins',
          'Delegate profiles are viewable by management',
          'Delegate profiles are updateable by management',
          'Delegate profiles are deletable by admins'
      );

    IF v_unknown IS NOT NULL THEN
        RAISE EXCEPTION
            'Unknown delegate_profiles policies: %. Inspect before applying.',
            v_unknown;
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_role text;
BEGIN
    SELECT role::text
    INTO v_role
    FROM public.user_roles
    WHERE user_id = auth.uid()
    ORDER BY created_at DESC
    LIMIT 1;

    RETURN CASE
        WHEN lower(coalesce(v_role, '')) IN ('admin', 'secretariat')
            THEN lower(v_role)
        ELSE 'delegate'
    END;
END;
$$;

REVOKE ALL ON FUNCTION public.current_user_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;

CREATE OR REPLACE FUNCTION public.guard_delegate_profile_registration_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
    v_role text;
BEGIN
    IF NEW.registration_status IS DISTINCT FROM OLD.registration_status THEN
        v_role := public.current_user_role();

        IF v_role NOT IN ('secretariat', 'admin') THEN
            RAISE EXCEPTION
                'Only secretariat or admin accounts can change registration_status';
        END IF;
    END IF;

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS
    guard_delegate_profile_registration_status
    ON public.delegate_profiles;

CREATE TRIGGER guard_delegate_profile_registration_status
BEFORE UPDATE OF registration_status
ON public.delegate_profiles
FOR EACH ROW
EXECUTE FUNCTION public.guard_delegate_profile_registration_status();

ALTER TABLE public.delegate_profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS
    "Delegate profiles are viewable by owner"
    ON public.delegate_profiles;
DROP POLICY IF EXISTS
    "Delegate profiles are insertable by owner"
    ON public.delegate_profiles;
DROP POLICY IF EXISTS
    "Delegate profiles are updatable by owner"
    ON public.delegate_profiles;
DROP POLICY IF EXISTS
    "Delegate profiles are viewable by authenticated users"
    ON public.delegate_profiles;
DROP POLICY IF EXISTS
    "Delegate profiles are updatable by admins"
    ON public.delegate_profiles;
DROP POLICY IF EXISTS
    "Delegate profiles are deletable by admins"
    ON public.delegate_profiles;
DROP POLICY IF EXISTS
    "Delegate profiles are viewable by management"
    ON public.delegate_profiles;
DROP POLICY IF EXISTS
    "Delegate profiles are updateable by management"
    ON public.delegate_profiles;

CREATE POLICY "Delegate profiles are viewable by owner"
    ON public.delegate_profiles FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Delegate profiles are insertable by owner"
    ON public.delegate_profiles FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Delegate profiles are updatable by owner"
    ON public.delegate_profiles FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Delegate profiles are viewable by management"
    ON public.delegate_profiles FOR SELECT
    USING (public.current_user_role() IN ('secretariat', 'admin'));

CREATE POLICY "Delegate profiles are updateable by management"
    ON public.delegate_profiles FOR UPDATE
    USING (public.current_user_role() IN ('secretariat', 'admin'))
    WITH CHECK (public.current_user_role() IN ('secretariat', 'admin'));

CREATE POLICY "Delegate profiles are deletable by admins"
    ON public.delegate_profiles FOR DELETE
    USING (public.current_user_role() = 'admin');

REVOKE ALL ON public.delegate_profiles FROM anon;
GRANT SELECT, INSERT, UPDATE, DELETE
    ON public.delegate_profiles TO authenticated;

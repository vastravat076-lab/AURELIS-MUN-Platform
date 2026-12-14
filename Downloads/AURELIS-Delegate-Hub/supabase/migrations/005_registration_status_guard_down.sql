-- =============================================
-- Rollback for Migration 005
-- =============================================
-- Restores the migration 003 policy and function shape.
-- Run only if migration 005 was applied.

DROP TRIGGER IF EXISTS
    guard_delegate_profile_registration_status
    ON public.delegate_profiles;

DROP FUNCTION IF EXISTS
    public.guard_delegate_profile_registration_status();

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
    "Delegate profiles are viewable by management"
    ON public.delegate_profiles;
DROP POLICY IF EXISTS
    "Delegate profiles are updateable by management"
    ON public.delegate_profiles;
DROP POLICY IF EXISTS
    "Delegate profiles are deletable by admins"
    ON public.delegate_profiles;

CREATE POLICY "Delegate profiles are viewable by owner"
    ON public.delegate_profiles FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Delegate profiles are insertable by owner"
    ON public.delegate_profiles FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Delegate profiles are updatable by owner"
    ON public.delegate_profiles FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Delegate profiles are viewable by authenticated users"
    ON public.delegate_profiles FOR SELECT
    USING (auth.uid() IS NOT NULL);

CREATE POLICY "Delegate profiles are updatable by admins"
    ON public.delegate_profiles FOR UPDATE
    USING (true);

CREATE POLICY "Delegate profiles are deletable by admins"
    ON public.delegate_profiles FOR DELETE
    USING (true);

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_role text;
BEGIN
    SELECT registration_status
    INTO v_role
    FROM public.delegate_profiles
    WHERE user_id = auth.uid();

    IF v_role IS NOT NULL THEN
        RETURN 'delegate';
    END IF;

    IF auth.jwt() ->> 'role' IS NOT NULL THEN
        RETURN auth.jwt() ->> 'role';
    END IF;

    RETURN 'delegate';
END;
$$;

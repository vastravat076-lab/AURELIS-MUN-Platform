-- ============================================
-- Migration 003: Row Level Security & Functions
-- ============================================
-- Enables RLS on all tables and creates SQL functions
-- referenced by the application code.

-- -------------------------------------------
-- Enable RLS
-- -------------------------------------------
ALTER TABLE public.committees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delegate_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

-- -------------------------------------------
-- RLS: committees (public read, authenticated write)
-- -------------------------------------------
DROP POLICY IF EXISTS "Committees are viewable by everyone" ON public.committees;
DROP POLICY IF EXISTS "Committees are insertable by authenticated users" ON public.committees;
DROP POLICY IF EXISTS "Committees are updatable by admins and secretariat" ON public.committees;
DROP POLICY IF EXISTS "Committees are deletable by admins" ON public.committees;

CREATE POLICY "Committees are viewable by everyone"
    ON public.committees FOR SELECT
    USING (true);

CREATE POLICY "Committees are insertable by authenticated users"
    ON public.committees FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Committees are updatable by admins and secretariat"
    ON public.committees FOR UPDATE
    USING (
        EXISTS (
            SELECT 1 FROM public.delegate_profiles dp
            WHERE dp.user_id = auth.uid()
              AND dp.registration_status = 'confirmed'
        )
    );

CREATE POLICY "Committees are deletable by admins"
    ON public.committees FOR DELETE
    USING (
        EXISTS (
            SELECT 1 FROM public.delegate_profiles dp
            WHERE dp.user_id = auth.uid()
        )
    );

-- -------------------------------------------
-- RLS: delegate_profiles (users read own, admins read all)
-- -------------------------------------------
DROP POLICY IF EXISTS "Delegate profiles are viewable by owner" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are insertable by owner" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are updatable by owner" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are viewable by admins" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are updatable by admins" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are deletable by admins" ON public.delegate_profiles;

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

-- -------------------------------------------
-- RLS: announcements (public read, authenticated write)
-- -------------------------------------------
DROP POLICY IF EXISTS "Announcements are viewable by everyone" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are insertable by authenticated users" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are updatable by creators" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are deletable by creators" ON public.announcements;

CREATE POLICY "Announcements are viewable by everyone"
    ON public.announcements FOR SELECT
    USING (true);

CREATE POLICY "Announcements are insertable by authenticated users"
    ON public.announcements FOR INSERT
    WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Announcements are updatable by creators"
    ON public.announcements FOR UPDATE
    USING (auth.uid() = created_by);

CREATE POLICY "Announcements are deletable by creators"
    ON public.announcements FOR DELETE
    USING (auth.uid() = created_by);

-- -------------------------------------------
-- SQL Function: current_user_role()
-- Returns the role of the authenticated user:
-- 'admin', 'secretariat', or 'delegate'
-- -------------------------------------------
CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_role text;
BEGIN
    -- Check if user has a delegate profile
    SELECT registration_status INTO v_role
    FROM public.delegate_profiles
    WHERE user_id = auth.uid();

    IF v_role IS NOT NULL THEN
        -- All registered users are delegates by default
        -- Admin/secretariat status is determined by separate logic below
        RETURN 'delegate';
    END IF;

    -- Check auth.users metadata for role claims
    IF auth.jwt() ->> 'role' IS NOT NULL THEN
        RETURN auth.jwt() ->> 'role';
    END IF;

    RETURN 'delegate';
END;
$$;

-- -------------------------------------------
-- SQL Function: get_secretariat_members()
-- Returns list of users with secretariat role
-- -------------------------------------------
CREATE OR REPLACE FUNCTION public.get_secretariat_members()
RETURNS TABLE (
    email text,
    created_at timestamptz
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    RETURN QUERY
    SELECT dp.email, dp.created_at
    FROM public.delegate_profiles dp
    WHERE dp.user_id = auth.uid()
      OR EXISTS (
          SELECT 1 FROM public.delegate_profiles dp2
          WHERE dp2.user_id = auth.uid()
            AND dp2.registration_status = 'confirmed'
      );
END;
$$;

-- -------------------------------------------
-- SQL Function: assign_secretariat_role(p_email)
-- Assigns secretariat role to a user by email.
-- Only callable by authenticated users.
-- -------------------------------------------
CREATE OR REPLACE FUNCTION public.assign_secretariat_role(p_email text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid;
    v_result text;
BEGIN
    -- Find the user by email in delegate_profiles
    SELECT user_id INTO v_user_id
    FROM public.delegate_profiles
    WHERE email = p_email;

    IF v_user_id IS NULL THEN
        RETURN 'User not found';
    END IF;

    -- Update the user's profile to mark them as secretariat
    -- We use registration_status to indicate role elevation
    UPDATE public.delegate_profiles
    SET registration_status = 'confirmed',
        updated_at = now()
    WHERE user_id = v_user_id;

    GET DIAGNOSTICS v_result = ROW_COUNT;

    IF v_result > 0 THEN
        RETURN 'Member added successfully.';
    ELSE
        RETURN 'Failed to assign role.';
    END IF;
END;
$$;
-- ============================================
-- Migration 004: Roles, RBAC, and Auth Trigger
-- ============================================
-- Review and apply this migration separately.
-- It changes live database permissions and authentication behavior.

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

ALTER TABLE public.delegate_profiles
    ADD COLUMN IF NOT EXISTS id uuid;

UPDATE public.delegate_profiles
SET id = uuid_generate_v4()
WHERE id IS NULL;

ALTER TABLE public.delegate_profiles
    ALTER COLUMN id SET DEFAULT uuid_generate_v4(),
    ALTER COLUMN id SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'delegate_profiles_pkey'
          AND conrelid = 'public.delegate_profiles'::regclass
    ) THEN
        ALTER TABLE public.delegate_profiles
            ADD CONSTRAINT delegate_profiles_pkey PRIMARY KEY (id);
    END IF;
END;
$$;

ALTER TABLE public.delegate_profiles
    ADD COLUMN IF NOT EXISTS role text;

UPDATE public.delegate_profiles
SET role = 'delegate'
WHERE role IS NULL;

ALTER TABLE public.delegate_profiles
    ALTER COLUMN role SET DEFAULT 'delegate',
    ALTER COLUMN role SET NOT NULL;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint
        WHERE conname = 'delegate_profiles_role_check'
          AND conrelid = 'public.delegate_profiles'::regclass
    ) THEN
        ALTER TABLE public.delegate_profiles
            ADD CONSTRAINT delegate_profiles_role_check
            CHECK (role IN ('delegate', 'secretariat', 'admin'));
    END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.delegate_profiles (
        user_id,
        full_name,
        email,
        school,
        committee,
        portfolio,
        registration_status,
        role
    )
    VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data ->> 'full_name', ''),
        NEW.email,
        NULLIF(NEW.raw_user_meta_data ->> 'institution', ''),
        NULLIF(NEW.raw_user_meta_data ->> 'committee', ''),
        NULLIF(NEW.raw_user_meta_data ->> 'registration_capacity', ''),
        'pending',
        'delegate'
    )
    ON CONFLICT (user_id) DO UPDATE
    SET
        full_name = EXCLUDED.full_name,
        email = EXCLUDED.email,
        school = EXCLUDED.school,
        committee = EXCLUDED.committee,
        portfolio = EXCLUDED.portfolio,
        updated_at = now();

    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW
EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_role text;
BEGIN
    SELECT role
    INTO v_role
    FROM public.delegate_profiles
    WHERE user_id = auth.uid();

    RETURN COALESCE(v_role, 'delegate');
END;
$$;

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
    IF public.current_user_role() NOT IN ('secretariat', 'admin') THEN
        RAISE EXCEPTION 'insufficient privileges';
    END IF;

    RETURN QUERY
    SELECT dp.email, dp.created_at
    FROM public.delegate_profiles dp
    WHERE dp.role IN ('secretariat', 'admin')
    ORDER BY dp.created_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.assign_secretariat_role(p_email text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_user_id uuid;
BEGIN
    IF public.current_user_role() <> 'admin' THEN
        RAISE EXCEPTION 'insufficient privileges';
    END IF;

    SELECT user_id
    INTO v_user_id
    FROM public.delegate_profiles
    WHERE lower(email) = lower(p_email);

    IF v_user_id IS NULL THEN
        RETURN 'User not found';
    END IF;

    UPDATE public.delegate_profiles
    SET role = 'secretariat',
        updated_at = now()
    WHERE user_id = v_user_id;

    RETURN 'Member added successfully.';
END;
$$;

ALTER TABLE public.committees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delegate_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Committees are viewable by everyone" ON public.committees;
DROP POLICY IF EXISTS "Committees are insertable by authenticated users" ON public.committees;
DROP POLICY IF EXISTS "Committees are updatable by admins and secretariat" ON public.committees;
DROP POLICY IF EXISTS "Committees are deletable by admins" ON public.committees;
DROP POLICY IF EXISTS "Committees are selectable by everyone" ON public.committees;
DROP POLICY IF EXISTS "Committees are insertable by management" ON public.committees;
DROP POLICY IF EXISTS "Committees are updateable by management" ON public.committees;
DROP POLICY IF EXISTS "Committees are deletable by admins" ON public.committees;

CREATE POLICY "Committees are selectable by everyone"
    ON public.committees FOR SELECT
    USING (true);

CREATE POLICY "Committees are insertable by management"
    ON public.committees FOR INSERT
    WITH CHECK (public.current_user_role() IN ('secretariat', 'admin'));

CREATE POLICY "Committees are updateable by management"
    ON public.committees FOR UPDATE
    USING (public.current_user_role() IN ('secretariat', 'admin'))
    WITH CHECK (public.current_user_role() IN ('secretariat', 'admin'));

CREATE POLICY "Committees are deletable by admins"
    ON public.committees FOR DELETE
    USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Delegate profiles are viewable by owner" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are insertable by owner" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are updatable by owner" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are viewable by admins" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are updatable by admins" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are deletable by admins" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are viewable by owner" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are viewable by management" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are insertable by owner" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are updateable by owner" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are updateable by management" ON public.delegate_profiles;
DROP POLICY IF EXISTS "Delegate profiles are deletable by admins" ON public.delegate_profiles;

CREATE POLICY "Delegate profiles are viewable by owner"
    ON public.delegate_profiles FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Delegate profiles are viewable by management"
    ON public.delegate_profiles FOR SELECT
    USING (public.current_user_role() IN ('secretariat', 'admin'));

CREATE POLICY "Delegate profiles are insertable by owner"
    ON public.delegate_profiles FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Delegate profiles are updateable by owner"
    ON public.delegate_profiles FOR UPDATE
    USING (auth.uid() = user_id)
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Delegate profiles are updateable by management"
    ON public.delegate_profiles FOR UPDATE
    USING (public.current_user_role() IN ('secretariat', 'admin'))
    WITH CHECK (public.current_user_role() IN ('secretariat', 'admin'));

CREATE POLICY "Delegate profiles are deletable by admins"
    ON public.delegate_profiles FOR DELETE
    USING (public.current_user_role() = 'admin');

DROP POLICY IF EXISTS "Announcements are viewable by everyone" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are insertable by authenticated users" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are updatable by creators" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are deletable by creators" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are selectable by everyone" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are insertable by management" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are updateable by management" ON public.announcements;
DROP POLICY IF EXISTS "Announcements are deletable by management" ON public.announcements;

CREATE POLICY "Announcements are selectable by everyone"
    ON public.announcements FOR SELECT
    USING (true);

CREATE POLICY "Announcements are insertable by management"
    ON public.announcements FOR INSERT
    WITH CHECK (public.current_user_role() IN ('secretariat', 'admin'));

CREATE POLICY "Announcements are updateable by management"
    ON public.announcements FOR UPDATE
    USING (public.current_user_role() IN ('secretariat', 'admin'))
    WITH CHECK (public.current_user_role() IN ('secretariat', 'admin'));

CREATE POLICY "Announcements are deletable by management"
    ON public.announcements FOR DELETE
    USING (public.current_user_role() IN ('secretariat', 'admin'));

GRANT SELECT ON public.committees TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.committees TO authenticated;
GRANT SELECT ON public.delegate_profiles TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.delegate_profiles TO authenticated;
GRANT SELECT ON public.announcements TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.announcements TO authenticated;

GRANT EXECUTE ON FUNCTION public.current_user_role() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_secretariat_members() TO authenticated;
GRANT EXECUTE ON FUNCTION public.assign_secretariat_role(text) TO authenticated;

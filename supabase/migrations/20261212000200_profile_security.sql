
BEGIN;

-- Remove previous profile policies
DO $$
DECLARE
    p record;
BEGIN
    FOR p IN
        SELECT policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'profiles'
    LOOP
        EXECUTE format(
            'DROP POLICY %I ON public.profiles',
            p.policyname
        );
    END LOOP;
END;
$$;

-- Enable Row Level Security
ALTER TABLE public.profiles
ENABLE ROW LEVEL SECURITY;

-- Remove excessive table permissions
REVOKE ALL PRIVILEGES ON TABLE public.profiles
FROM PUBLIC, anon, authenticated;

-- Remove excessive column permissions
DO $$
DECLARE
    col record;
BEGIN
    FOR col IN
        SELECT column_name
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = 'profiles'
    LOOP
        EXECUTE format(
            'REVOKE ALL PRIVILEGES (%I)
             ON public.profiles
             FROM PUBLIC, anon, authenticated',
            col.column_name
        );
    END LOOP;
END;
$$;

-- Grant limited permissions
GRANT SELECT ON public.profiles TO authenticated;

GRANT UPDATE (full_name, bio)
ON public.profiles TO authenticated;

-- Users can read their own profile
CREATE POLICY profiles_select_own
ON public.profiles
FOR SELECT
TO authenticated
USING (auth.uid() = id);

-- Users can update their own profile
CREATE POLICY profiles_update_own
ON public.profiles
FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

COMMIT;

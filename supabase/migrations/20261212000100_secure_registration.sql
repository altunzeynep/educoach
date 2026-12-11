
BEGIN;

ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_role_check;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_role_check
CHECK (
    role IN (
        'student',
        'parent',
        'teacher',
        'coach',
        'tutor',
        'tutor_seeker',
        'qa_student',
        'qa_coach',
        'admin'
    )
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    selected_role text;
BEGIN
    selected_role := NEW.raw_user_meta_data->>'role';

    IF selected_role IS NULL OR selected_role NOT IN (
        'student',
        'parent',
        'teacher',
        'coach',
        'tutor',
        'tutor_seeker',
        'qa_student',
        'qa_coach'
    ) THEN
        selected_role := 'student';
    END IF;

    INSERT INTO public.profiles (
        id,
        full_name,
        email,
        role,
        roles,
        coach_points,
        phone_verified,
        email_verified
    )
    VALUES (
        NEW.id,
        COALESCE(
            NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
            split_part(NEW.email, '@', 1),
            'Kullanıcı'
        ),
        NEW.email,
        selected_role,
        ARRAY[selected_role],
        0,
        false,
        NEW.email_confirmed_at IS NOT NULL
    )
    ON CONFLICT (id) DO NOTHING;

    RETURN NEW;
END;
$$;

COMMIT;


BEGIN;

-- =====================================
-- 1. RESTRICT RELATIONSHIP TABLE ACCESS
-- =====================================

DO $$
DECLARE
    t text;
    p record;
    c record;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'parent_student_links',
        'student_teachers',
        'classes',
        'teacher_classes',
        'class_members',
        'class_parents'
    ]
    LOOP
        FOR p IN
            SELECT policyname
            FROM pg_policies
            WHERE schemaname = 'public'
              AND tablename = t
        LOOP
            EXECUTE format(
                'DROP POLICY %I ON public.%I',
                p.policyname, t
            );
        END LOOP;

        EXECUTE format(
            'ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',
            t
        );

        EXECUTE format(
            'REVOKE ALL PRIVILEGES ON TABLE public.%I
             FROM PUBLIC, anon, authenticated',
            t
        );

        FOR c IN
            SELECT column_name
            FROM information_schema.columns
            WHERE table_schema = 'public'
              AND table_name = t
        LOOP
            EXECUTE format(
                'REVOKE ALL PRIVILEGES (%I) ON public.%I
                 FROM PUBLIC, anon, authenticated',
                c.column_name, t
            );
        END LOOP;
    END LOOP;
END;
$$;

GRANT SELECT ON TABLE
    public.parent_student_links,
    public.student_teachers,
    public.classes,
    public.teacher_classes,
    public.class_members,
    public.class_parents
TO authenticated;

-- =====================================
-- 2. RELATIONSHIP READ POLICIES
-- =====================================

CREATE POLICY parent_student_links_select_own
ON public.parent_student_links
FOR SELECT TO authenticated
USING (
    auth.uid() = parent_id
    OR auth.uid() = student_id
);

CREATE POLICY student_teachers_select_own
ON public.student_teachers
FOR SELECT TO authenticated
USING (
    auth.uid() = student_id
    OR auth.uid() = teacher_id
);

CREATE POLICY classes_select_owner
ON public.classes
FOR SELECT TO authenticated
USING (auth.uid() = teacher_id);

CREATE POLICY teacher_classes_select_owner
ON public.teacher_classes
FOR SELECT TO authenticated
USING (auth.uid() = teacher_id);

CREATE POLICY class_members_select_own
ON public.class_members
FOR SELECT TO authenticated
USING (auth.uid() = student_id);

CREATE POLICY class_parents_select_own
ON public.class_parents
FOR SELECT TO authenticated
USING (auth.uid() = parent_id);

-- =====================================
-- 3. SECURE PARENT APPROVAL
-- =====================================

CREATE OR REPLACE FUNCTION public.approve_parent_link(
    p_link_id bigint
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    UPDATE public.parent_student_links
    SET status = 'approved'
    WHERE id = p_link_id
      AND student_id = auth.uid()
      AND status = 'pending';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid or unauthorized request';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION
public.approve_parent_link(bigint)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.approve_parent_link(bigint)
TO authenticated;

-- =====================================
-- 4. SECURE PARENT LINK REQUEST
-- =====================================

CREATE OR REPLACE FUNCTION public.request_parent_link(
    p_invite_code text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_parent_id uuid := auth.uid();
    v_parent_name text;
    v_student_id uuid;
    v_student_name text;
BEGIN
    SELECT full_name
    INTO v_parent_name
    FROM public.profiles
    WHERE id = v_parent_id
      AND role = 'parent';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Parent account required';
    END IF;

    SELECT id, full_name
    INTO v_student_id, v_student_name
    FROM public.profiles
    WHERE parent_invite_code = trim(p_invite_code)
      AND role = 'student'
      AND id <> v_parent_id
      AND parent_invite_code <> '';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid invitation code';
    END IF;

    INSERT INTO public.parent_student_links (
        parent_id,
        student_id,
        parent_name,
        student_name,
        status
    )
    VALUES (
        v_parent_id,
        v_student_id,
        v_parent_name,
        v_student_name,
        'pending'
    )
    ON CONFLICT (parent_id, student_id)
    DO NOTHING;
END;
$$;

REVOKE ALL ON FUNCTION
public.request_parent_link(text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.request_parent_link(text)
TO authenticated;

-- =====================================
-- 5. SECURE INVITATION CODE
-- =====================================

CREATE OR REPLACE FUNCTION public.generate_parent_invite_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_code text;
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_user_id
          AND role = 'student'
    ) THEN
        RAISE EXCEPTION 'Student account required';
    END IF;

    v_code := upper(
        replace(gen_random_uuid()::text, '-', '')
    );

    UPDATE public.profiles
    SET parent_invite_code = v_code
    WHERE id = v_user_id;

    RETURN v_code;
END;
$$;

REVOKE ALL ON FUNCTION
public.generate_parent_invite_code()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.generate_parent_invite_code()
TO authenticated;

-- =====================================
-- 6. SECURE CLASS CREATION
-- =====================================

CREATE OR REPLACE FUNCTION public.create_teacher_class(
    p_class_name text,
    p_grade_level text,
    p_description text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_teacher_id uuid := auth.uid();
    v_class_id uuid;
    v_class_code text;
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_teacher_id
          AND role = 'teacher'
    ) THEN
        RAISE EXCEPTION 'Teacher account required';
    END IF;

    IF p_class_name IS NULL
       OR trim(p_class_name) = ''
       OR p_grade_level IS NULL
       OR trim(p_grade_level) = ''
    THEN
        RAISE EXCEPTION 'Class name and grade are required';
    END IF;

    v_class_code := upper(
        replace(gen_random_uuid()::text, '-', '')
    );

    INSERT INTO public.teacher_classes (
        teacher_id,
        class_name,
        grade_level,
        description,
        class_code
    )
    VALUES (
        v_teacher_id,
        trim(p_class_name),
        trim(p_grade_level),
        p_description,
        v_class_code
    )
    RETURNING id INTO v_class_id;

    RETURN v_class_id;
END;
$$;

REVOKE ALL ON FUNCTION
public.create_teacher_class(text, text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.create_teacher_class(text, text, text)
TO authenticated;

-- =====================================
-- 7. SECURE CLASS JOIN
-- =====================================

CREATE OR REPLACE FUNCTION public.join_teacher_class(
    p_class_code text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_student_id uuid := auth.uid();
    v_class_id uuid;
    v_teacher_id uuid;
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = v_student_id
          AND role = 'student'
    ) THEN
        RAISE EXCEPTION 'Student account required';
    END IF;

    SELECT id, teacher_id
    INTO v_class_id, v_teacher_id
    FROM public.teacher_classes
    WHERE class_code = upper(trim(p_class_code));

    IF NOT FOUND OR v_teacher_id IS NULL THEN
        RAISE EXCEPTION 'Invalid class code';
    END IF;

    IF v_teacher_id = v_student_id THEN
        RAISE EXCEPTION 'Invalid class membership';
    END IF;

    INSERT INTO public.class_members (
        class_id,
        student_id
    )
    VALUES (
        v_class_id,
        v_student_id
    )
    ON CONFLICT (class_id, student_id)
    DO NOTHING;

    INSERT INTO public.student_teachers (
        student_id,
        teacher_id
    )
    VALUES (
        v_student_id,
        v_teacher_id
    )
    ON CONFLICT (student_id, teacher_id)
    DO NOTHING;

    RETURN v_class_id;
END;
$$;

REVOKE ALL ON FUNCTION
public.join_teacher_class(text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
public.join_teacher_class(text)
TO authenticated;

-- =====================================
-- 8. TEACHER CLASS ACCESS POLICIES
-- =====================================

DROP POLICY IF EXISTS class_members_select_teacher
ON public.class_members;

DROP POLICY IF EXISTS class_parents_select_teacher
ON public.class_parents;

CREATE POLICY class_members_select_teacher
ON public.class_members
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.teacher_classes tc
        WHERE tc.id = class_members.class_id
          AND tc.teacher_id = auth.uid()
    )
);

CREATE POLICY class_parents_select_teacher
ON public.class_parents
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.teacher_classes tc
        WHERE tc.id = class_parents.class_id
          AND tc.teacher_id = auth.uid()
    )
);

COMMIT;

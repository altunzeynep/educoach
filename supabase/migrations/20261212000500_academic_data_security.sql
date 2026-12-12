
BEGIN;

-- =====================================
-- 1. STUDENT ACADEMIC DATA SECURITY
-- =====================================

DO $$
DECLARE
    t text;
    p record;
    c record;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'tasks',
        'study_sessions',
        'exam_results'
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

        EXECUTE format(
            'GRANT SELECT, INSERT, UPDATE, DELETE
             ON public.%I TO authenticated',
            t
        );

        EXECUTE format(
            'CREATE POLICY student_select_own
             ON public.%I
             FOR SELECT TO authenticated
             USING (auth.uid() = student_id)',
            t
        );

        EXECUTE format(
            'CREATE POLICY student_insert_own
             ON public.%I
             FOR INSERT TO authenticated
             WITH CHECK (
                 auth.uid() = student_id
                 AND EXISTS (
                     SELECT 1 FROM public.profiles
                     WHERE id = auth.uid()
                       AND role = ''student''
                 )
             )',
            t
        );

        EXECUTE format(
            'CREATE POLICY student_update_own
             ON public.%I
             FOR UPDATE TO authenticated
             USING (auth.uid() = student_id)
             WITH CHECK (auth.uid() = student_id)',
            t
        );

        EXECUTE format(
            'CREATE POLICY student_delete_own
             ON public.%I
             FOR DELETE TO authenticated
             USING (auth.uid() = student_id)',
            t
        );
    END LOOP;
END;
$$;

-- =====================================
-- 2. PARENT AND TEACHER READ ACCESS
-- =====================================

DO $$
DECLARE
    t text;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'tasks',
        'study_sessions',
        'exam_results'
    ]
    LOOP
        EXECUTE format(
            'DROP POLICY IF EXISTS parent_select_approved
             ON public.%I', t
        );

        EXECUTE format(
            'DROP POLICY IF EXISTS teacher_select_connected
             ON public.%I', t
        );

        EXECUTE format(
            'CREATE POLICY parent_select_approved
             ON public.%I
             FOR SELECT TO authenticated
             USING (
                 EXISTS (
                     SELECT 1
                     FROM public.parent_student_links p
                     WHERE p.parent_id = auth.uid()
                       AND p.student_id = %I.student_id
                       AND p.status = ''approved''
                 )
             )',
            t, t
        );

        EXECUTE format(
            'CREATE POLICY teacher_select_connected
             ON public.%I
             FOR SELECT TO authenticated
             USING (
                 EXISTS (
                     SELECT 1
                     FROM public.student_teachers st
                     WHERE st.teacher_id = auth.uid()
                       AND st.student_id = %I.student_id
                 )
             )',
            t, t
        );
    END LOOP;
END;
$$;

-- =====================================
-- 3. ACADEMIC SCHEMA UPDATES
-- =====================================

ALTER TABLE public.assignments
DROP CONSTRAINT IF EXISTS assignments_class_id_fkey;

ALTER TABLE public.assignments
ADD CONSTRAINT assignments_class_id_fkey
FOREIGN KEY (class_id)
REFERENCES public.teacher_classes(id)
ON DELETE SET NULL;

ALTER TABLE public.coach_notes
ADD COLUMN IF NOT EXISTS author_id uuid
REFERENCES public.profiles(id)
ON DELETE CASCADE;

-- =====================================
-- 4. RESTRICT ACADEMIC CONTENT ACCESS
-- =====================================

DO $$
DECLARE
    t text;
    p record;
    c record;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'assignments',
        'class_announcements',
        'coach_notes'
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

-- =====================================
-- 5. ASSIGNMENT SECURITY
-- =====================================

GRANT SELECT ON public.assignments
TO authenticated;

GRANT INSERT (
    teacher_id,
    class_id,
    student_id,
    title,
    description,
    due_date
)
ON public.assignments TO authenticated;

CREATE POLICY assignments_select_teacher
ON public.assignments
FOR SELECT TO authenticated
USING (teacher_id = auth.uid());

CREATE POLICY assignments_select_student
ON public.assignments
FOR SELECT TO authenticated
USING (
    student_id = auth.uid()
    OR (
        student_id IS NULL
        AND EXISTS (
            SELECT 1
            FROM public.class_members cm
            WHERE cm.class_id = assignments.class_id
              AND cm.student_id = auth.uid()
        )
    )
);

CREATE POLICY assignments_insert_teacher
ON public.assignments
FOR INSERT TO authenticated
WITH CHECK (
    teacher_id = auth.uid()
    AND EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'teacher'
    )
    AND class_id IS NOT NULL
    AND EXISTS (
        SELECT 1
        FROM public.teacher_classes tc
        WHERE tc.id = assignments.class_id
          AND tc.teacher_id = auth.uid()
    )
    AND (
        student_id IS NULL
        OR EXISTS (
            SELECT 1
            FROM public.class_members cm
            WHERE cm.class_id = assignments.class_id
              AND cm.student_id = assignments.student_id
        )
    )
);

-- =====================================
-- 6. CLASS ANNOUNCEMENT SECURITY
-- =====================================

GRANT SELECT ON public.class_announcements
TO authenticated;

GRANT INSERT (
    class_id,
    teacher_id,
    teacher_name,
    title,
    content
)
ON public.class_announcements TO authenticated;

CREATE POLICY announcements_select_teacher
ON public.class_announcements
FOR SELECT TO authenticated
USING (teacher_id = auth.uid());

CREATE POLICY announcements_select_student
ON public.class_announcements
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.class_members cm
        WHERE cm.class_id = class_announcements.class_id
          AND cm.student_id = auth.uid()
    )
);

CREATE POLICY announcements_insert_teacher
ON public.class_announcements
FOR INSERT TO authenticated
WITH CHECK (
    teacher_id = auth.uid()
    AND EXISTS (
        SELECT 1
        FROM public.teacher_classes tc
        WHERE tc.id = class_announcements.class_id
          AND tc.teacher_id = auth.uid()
    )
    AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role = 'teacher'
          AND p.full_name = class_announcements.teacher_name
    )
);

-- =====================================
-- 7. COACH NOTES SECURITY
-- =====================================

GRANT SELECT ON public.coach_notes
TO authenticated;

CREATE POLICY coach_notes_select_student
ON public.coach_notes
FOR SELECT TO authenticated
USING (student_id = auth.uid());

CREATE POLICY coach_notes_select_author
ON public.coach_notes
FOR SELECT TO authenticated
USING (author_id = auth.uid());

-- =====================================
-- 8. SEQUENCE SECURITY
-- =====================================

REVOKE ALL PRIVILEGES ON SEQUENCE
    public.tasks_id_seq,
    public.study_sessions_id_seq,
    public.exam_results_id_seq,
    public.coach_notes_id_seq
FROM PUBLIC, anon, authenticated;

GRANT USAGE ON SEQUENCE
    public.tasks_id_seq,
    public.study_sessions_id_seq,
    public.exam_results_id_seq
TO authenticated;

COMMIT;

BEGIN;

CREATE FUNCTION public.homework_report(p_student uuid)
RETURNS TABLE (
    id uuid,
    name text,
    title text,
    subject text,
    topic text,
    due_date text,
    completed_at text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_uid uuid := auth.uid();
    v_role text;
    v_allowed boolean;
BEGIN
    IF v_uid IS NULL THEN
        RAISE EXCEPTION 'Authentication required' USING ERRCODE = '42501';
    END IF;

    SELECT p.role INTO v_role
    FROM public.profiles p WHERE p.id = v_uid;

    IF v_role IS NULL OR v_role NOT IN ('parent', 'teacher') THEN
        RAISE EXCEPTION 'Access denied' USING ERRCODE = '42501';
    END IF;

    IF p_student IS NULL THEN
        RETURN QUERY
        SELECT DISTINCT
            s.id, s.full_name::text, NULL::text, NULL::text,
            NULL::text, NULL::text, NULL::text
        FROM public.profiles s
        WHERE (
            v_role = 'parent'
            AND EXISTS (
                SELECT 1 FROM public.parent_student_links l
                WHERE l.parent_id = v_uid
                  AND l.student_id = s.id
                  AND l.status = 'approved'
            )
        ) OR (
            v_role = 'teacher'
            AND EXISTS (
                SELECT 1 FROM public.class_members cm
                JOIN public.teacher_classes tc ON tc.id = cm.class_id
                WHERE tc.teacher_id = v_uid AND cm.student_id = s.id
            )
        );
        RETURN;
    END IF;

    SELECT CASE
        WHEN v_role = 'parent' THEN EXISTS (
            SELECT 1 FROM public.parent_student_links l
            WHERE l.parent_id = v_uid
              AND l.student_id = p_student
              AND l.status = 'approved'
        )
        WHEN v_role = 'teacher' THEN EXISTS (
            SELECT 1 FROM public.class_members cm
            JOIN public.teacher_classes tc ON tc.id = cm.class_id
            WHERE tc.teacher_id = v_uid AND cm.student_id = p_student
        )
        ELSE false
    END INTO v_allowed;

    IF NOT v_allowed THEN
        RAISE EXCEPTION 'Access denied' USING ERRCODE = '42501';
    END IF;

    RETURN QUERY
    SELECT a.id, NULL::text, a.title::text,
           to_jsonb(a)->>'subject', to_jsonb(a)->>'topic',
           a.due_date::text,
           (
               SELECT max(ac.completed_at)::text
               FROM public.assignment_completions ac
               WHERE ac.assignment_id = a.id AND ac.student_id = p_student
           )
    FROM public.assignments a
    WHERE (
        a.student_id = p_student
        OR (
            a.student_id IS NULL
            AND EXISTS (
                SELECT 1 FROM public.class_members cm
                WHERE cm.class_id = a.class_id AND cm.student_id = p_student
            )
        )
    )
    AND (
        v_role = 'parent'
        OR (
            v_role = 'teacher' AND a.teacher_id = v_uid
            AND EXISTS (
                SELECT 1 FROM public.teacher_classes tc
                JOIN public.class_members cm ON cm.class_id = tc.id
                WHERE tc.id = a.class_id AND tc.teacher_id = v_uid
                  AND cm.student_id = p_student
            )
        )
    )
    ORDER BY a.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.homework_report(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.homework_report(uuid)
TO authenticated;

COMMIT;

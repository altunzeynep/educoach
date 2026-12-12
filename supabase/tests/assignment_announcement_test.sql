
-- EduCoach Assignment and Announcement Test
-- Requires teacher, student and parent test accounts

BEGIN;

SELECT set_config(
    'educoach.test_teacher',
    (SELECT id::text FROM public.profiles
     WHERE role = 'teacher' LIMIT 1),
    true
);

SELECT set_config(
    'educoach.test_student',
    (SELECT id::text FROM public.profiles
     WHERE role = 'student' LIMIT 1),
    true
);

SELECT set_config(
    'educoach.test_parent',
    (SELECT id::text FROM public.profiles
     WHERE role = 'parent' LIMIT 1),
    true
);

SET LOCAL ROLE authenticated;

-- Teacher creates a class
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_teacher'),
    true
);

SELECT set_config(
    'educoach.test_class',
    public.create_teacher_class(
        'Temporary Content Test',
        '10',
        'Security test'
    )::text,
    true
);

SELECT set_config(
    'educoach.test_class_code',
    (SELECT class_code
     FROM public.teacher_classes
     WHERE id =
        current_setting('educoach.test_class')::uuid),
    true
);

-- Teacher creates an assignment
WITH new_assignment AS (
    INSERT INTO public.assignments (
        teacher_id,
        class_id,
        title,
        description
    )
    VALUES (
        auth.uid(),
        current_setting('educoach.test_class')::uuid,
        'Temporary Assignment',
        'Security test'
    )
    RETURNING id
)
SELECT set_config(
    'educoach.test_assignment', id::text, true
)
FROM new_assignment;

-- Teacher creates an announcement
WITH new_announcement AS (
    INSERT INTO public.class_announcements (
        class_id,
        teacher_id,
        teacher_name,
        title,
        content
    )
    VALUES (
        current_setting('educoach.test_class')::uuid,
        auth.uid(),
        (SELECT full_name FROM public.profiles
         WHERE id = auth.uid()),
        'Temporary Announcement',
        'Security test'
    )
    RETURNING id
)
SELECT set_config(
    'educoach.test_announcement', id::text, true
)
FROM new_announcement;

-- Student joins the class
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_student'),
    true
);

SELECT public.join_teacher_class(
    current_setting('educoach.test_class_code')
);

SELECT set_config(
    'educoach.test_assignment_visible',
    EXISTS (
        SELECT 1 FROM public.assignments
        WHERE id =
            current_setting('educoach.test_assignment')::uuid
    )::text,
    true
);

SELECT set_config(
    'educoach.test_announcement_visible',
    EXISTS (
        SELECT 1 FROM public.class_announcements
        WHERE id =
            current_setting('educoach.test_announcement')::uuid
    )::text,
    true
);

-- Unrelated parent
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_parent'),
    true
);

-- Final results
SELECT
    current_setting(
        'educoach.test_assignment_visible'
    )::boolean AS student_assignment_access,

    current_setting(
        'educoach.test_announcement_visible'
    )::boolean AS student_announcement_access,

    NOT EXISTS (
        SELECT 1 FROM public.assignments
        WHERE id =
            current_setting('educoach.test_assignment')::uuid
    ) AS unauthorized_assignment_blocked,

    NOT EXISTS (
        SELECT 1 FROM public.class_announcements
        WHERE id =
            current_setting('educoach.test_announcement')::uuid
    ) AS unauthorized_announcement_blocked;

ROLLBACK;

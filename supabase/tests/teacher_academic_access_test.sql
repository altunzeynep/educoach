
-- EduCoach Teacher Academic Access Test
-- Requires unlinked student and teacher test accounts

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

SET LOCAL ROLE authenticated;

-- Student creates a task
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_student'),
    true
);

WITH new_task AS (
    INSERT INTO public.tasks (
        student_id, title, subject
    )
    VALUES (
        auth.uid(),
        'Temporary Teacher Test',
        'Mathematics'
    )
    RETURNING id
)
SELECT set_config(
    'educoach.test_task', id::text, true
)
FROM new_task;

-- Teacher without a connection
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_teacher'),
    true
);

SELECT set_config(
    'educoach.test_unconnected_blocked',
    (NOT EXISTS (
        SELECT 1 FROM public.tasks
        WHERE id =
            current_setting('educoach.test_task')::bigint
    ))::text,
    true
);

-- Teacher creates a class
SELECT set_config(
    'educoach.test_class',
    public.create_teacher_class(
        'Temporary Academic Test',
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

-- Student joins the class
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_student'),
    true
);

SELECT public.join_teacher_class(
    current_setting('educoach.test_class_code')
);

-- Connected teacher reads student data
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_teacher'),
    true
);

SELECT set_config(
    'educoach.test_teacher_read',
    EXISTS (
        SELECT 1 FROM public.tasks
        WHERE id =
            current_setting('educoach.test_task')::bigint
    )::text,
    true
);

-- Teacher attempts unauthorized update
WITH modified AS (
    UPDATE public.tasks
    SET title = 'Unauthorized modification'
    WHERE id =
        current_setting('educoach.test_task')::bigint
    RETURNING id
)
SELECT set_config(
    'educoach.test_update_blocked',
    (COUNT(*) = 0)::text,
    true
)
FROM modified;

-- Teacher attempts unauthorized deletion
WITH deleted AS (
    DELETE FROM public.tasks
    WHERE id =
        current_setting('educoach.test_task')::bigint
    RETURNING id
)
SELECT set_config(
    'educoach.test_delete_blocked',
    (COUNT(*) = 0)::text,
    true
)
FROM deleted;

-- Final results
SELECT
    current_setting(
        'educoach.test_unconnected_blocked'
    )::boolean AS unconnected_teacher_blocked,

    current_setting(
        'educoach.test_teacher_read'
    )::boolean AS connected_teacher_access,

    current_setting(
        'educoach.test_update_blocked'
    )::boolean AS teacher_update_blocked,

    current_setting(
        'educoach.test_delete_blocked'
    )::boolean AS teacher_delete_blocked;

ROLLBACK;

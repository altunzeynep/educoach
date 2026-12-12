
-- EduCoach Academic Data Isolation Test
-- Requires unlinked student and parent test accounts

BEGIN;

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

-- Student creates a personal task
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_student'),
    true
);

WITH new_task AS (
    INSERT INTO public.tasks (
        student_id,
        title,
        subject
    )
    VALUES (
        auth.uid(),
        'Temporary Security Test',
        'Mathematics'
    )
    RETURNING id
)
SELECT set_config(
    'educoach.test_task',
    id::text,
    true
)
FROM new_task;

SELECT set_config(
    'educoach.test_student_read',
    EXISTS (
        SELECT 1 FROM public.tasks
        WHERE id = current_setting('educoach.test_task')::bigint
    )::text,
    true
);

SELECT set_config(
    'educoach.test_invite',
    public.generate_parent_invite_code(),
    true
);

-- Parent requests access
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_parent'),
    true
);

SELECT public.request_parent_link(
    current_setting('educoach.test_invite')
);

SELECT set_config(
    'educoach.test_link',
    (SELECT id::text
     FROM public.parent_student_links
     WHERE parent_id = auth.uid()
     AND student_id =
         current_setting('educoach.test_student')::uuid),
    true
);

SELECT set_config(
    'educoach.test_pending_blocked',
    (NOT EXISTS (
        SELECT 1 FROM public.tasks
        WHERE id = current_setting('educoach.test_task')::bigint
    ))::text,
    true
);

-- Student approves parent access
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_student'),
    true
);

SELECT public.approve_parent_link(
    current_setting('educoach.test_link')::bigint
);

-- Approved parent reads the task
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_parent'),
    true
);

SELECT set_config(
    'educoach.test_parent_read',
    EXISTS (
        SELECT 1 FROM public.tasks
        WHERE id = current_setting('educoach.test_task')::bigint
    )::text,
    true
);

-- Parent attempts to modify student data
WITH modified AS (
    UPDATE public.tasks
    SET title = 'Unauthorized modification'
    WHERE id = current_setting('educoach.test_task')::bigint
    RETURNING id
)
SELECT set_config(
    'educoach.test_update_blocked',
    (COUNT(*) = 0)::text,
    true
)
FROM modified;

-- Parent attempts to delete student data
WITH deleted AS (
    DELETE FROM public.tasks
    WHERE id = current_setting('educoach.test_task')::bigint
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
    current_setting('educoach.test_student_read')::boolean
        AS student_access_passed,

    current_setting('educoach.test_pending_blocked')::boolean
        AS pending_parent_blocked,

    current_setting('educoach.test_parent_read')::boolean
        AS approved_parent_access,

    current_setting('educoach.test_update_blocked')::boolean
        AS parent_update_blocked,

    current_setting('educoach.test_delete_blocked')::boolean
        AS parent_delete_blocked;

ROLLBACK;

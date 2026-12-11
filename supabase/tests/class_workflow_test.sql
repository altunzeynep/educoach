
-- EduCoach Class Workflow Test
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
        'Security Test Class',
        '10',
        'Temporary test'
    )::text,
    true
);

SELECT set_config(
    'educoach.test_class_code',
    (SELECT class_code
     FROM public.teacher_classes
     WHERE id = current_setting('educoach.test_class')::uuid),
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

SELECT set_config(
    'educoach.test_joined',
    EXISTS (
        SELECT 1
        FROM public.class_members
        WHERE class_id =
            current_setting('educoach.test_class')::uuid
        AND student_id = auth.uid()
    )::text,
    true
);

-- Teacher checks student membership
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_teacher'),
    true
);

SELECT set_config(
    'educoach.test_teacher_access',
    EXISTS (
        SELECT 1
        FROM public.class_members
        WHERE class_id =
            current_setting('educoach.test_class')::uuid
        AND student_id =
            current_setting('educoach.test_student')::uuid
    )::text,
    true
);

-- Unrelated parent must not see membership
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_parent'),
    true
);

SELECT
    length(current_setting('educoach.test_class_code')) = 32
        AS class_created,

    current_setting('educoach.test_joined')::boolean
        AS student_joined,

    current_setting('educoach.test_teacher_access')::boolean
        AS teacher_can_read,

    NOT EXISTS (
        SELECT 1
        FROM public.class_members
        WHERE class_id =
            current_setting('educoach.test_class')::uuid
    ) AS unauthorized_access_blocked;

ROLLBACK;

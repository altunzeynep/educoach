
-- EduCoach Parent Workflow Test
-- Requires existing student and parent test accounts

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

-- Student generates an invitation code
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_student'),
    true
);

SELECT set_config(
    'educoach.test_invite',
    public.generate_parent_invite_code(),
    true
);

-- Parent sends a connection request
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
    'educoach.test_pending',
    EXISTS (
        SELECT 1
        FROM public.parent_student_links
        WHERE id = current_setting('educoach.test_link')::bigint
          AND status = 'pending'
    )::text,
    true
);

-- Parent must not approve their own request
DO $$
BEGIN
    BEGIN
        PERFORM public.approve_parent_link(
            current_setting('educoach.test_link')::bigint
        );

        PERFORM set_config(
            'educoach.test_blocked', 'false', true
        );
    EXCEPTION
        WHEN raise_exception THEN
            IF SQLERRM <> 'Invalid or unauthorized request' THEN
                RAISE;
            END IF;

            PERFORM set_config(
                'educoach.test_blocked', 'true', true
            );
    END;
END;
$$;

-- Student approves the request
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('educoach.test_student'),
    true
);

SELECT public.approve_parent_link(
    current_setting('educoach.test_link')::bigint
);

-- Final test results
SELECT
    length(current_setting('educoach.test_invite')) = 32
        AS invite_generated,

    current_setting('educoach.test_pending')::boolean
        AS request_created,

    current_setting('educoach.test_blocked')::boolean
        AS unauthorized_approval_blocked,

    EXISTS (
        SELECT 1
        FROM public.parent_student_links
        WHERE id = current_setting('educoach.test_link')::bigint
          AND status = 'approved'
    ) AS student_approval_passed;

ROLLBACK;

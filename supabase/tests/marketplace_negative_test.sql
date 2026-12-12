BEGIN;

SELECT set_config(
    'test.student_id',
    (SELECT id::text FROM public.profiles
     WHERE role = 'student' LIMIT 1),
    true
);

SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.student_id'),
    true
);

SET LOCAL ROLE authenticated;

-- Öğrenci başvuru onaylayamamalı
DO $$
BEGIN
    PERFORM public.respond_tutoring_request(
        0::bigint, true
    );

    RAISE EXCEPTION 'TEST_FAILED';

EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'Eğitmen yetkisi gerekiyor.' THEN
        PERFORM set_config(
            'test.student_blocked', 'true', true
        );
    ELSE
        RAISE;
    END IF;
END $$;

SELECT
    current_setting('test.student_blocked', true)
        = 'true' AS student_approval_blocked,

    NOT has_any_column_privilege(
        'authenticated',
        'public.tutoring_requests',
        'UPDATE'
    ) AS direct_update_blocked,

    NOT has_table_privilege(
        'authenticated',
        'public.tutoring_requests',
        'DELETE'
    ) AS request_delete_blocked;

RESET ROLE;

ROLLBACK;
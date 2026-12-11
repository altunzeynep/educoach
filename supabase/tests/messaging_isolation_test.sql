
-- EduCoach Messaging Isolation Test
-- Requires at least three test user profiles

BEGIN;

SELECT set_config(
    'educoach.test_users',
    (SELECT json_agg(id ORDER BY id)::text
     FROM public.profiles),
    true
);

WITH test_message AS (
    INSERT INTO public.messages (
        sender_id,
        receiver_id,
        sender_name,
        content
    )
    VALUES (
        (current_setting('educoach.test_users')::json->>0)::uuid,
        (current_setting('educoach.test_users')::json->>1)::uuid,
        'Security Test',
        'Temporary security test'
    )
    RETURNING id
)
SELECT set_config(
    'educoach.test_message_id',
    id::text,
    true
)
FROM test_message;

SET LOCAL ROLE authenticated;

DO $$
DECLARE
    users json := current_setting('educoach.test_users')::json;
    message_id bigint := current_setting('educoach.test_message_id')::bigint;
    visible_count integer;
    i integer;
BEGIN
    FOR i IN 0..2 LOOP
        PERFORM set_config(
            'request.jwt.claim.sub',
            users->>i,
            true
        );

        SELECT COUNT(*) INTO visible_count
        FROM public.messages
        WHERE id = message_id;

        PERFORM set_config(
            'educoach.test_result_' || i,
            (visible_count = CASE WHEN i < 2 THEN 1 ELSE 0 END)::text,
            true
        );
    END LOOP;
END;
$$;

SELECT
    current_setting('educoach.test_result_0')::boolean AS sender_passed,
    current_setting('educoach.test_result_1')::boolean AS receiver_passed,
    current_setting('educoach.test_result_2')::boolean AS isolation_passed;

ROLLBACK;

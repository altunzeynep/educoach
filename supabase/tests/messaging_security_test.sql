
-- EduCoach Messaging Security Test
-- Verify database access permissions

SELECT
    has_table_privilege(
        'anon', 'public.messages', 'SELECT'
    ) AS anonymous_can_read,

    has_table_privilege(
        'authenticated', 'public.messages', 'SELECT'
    ) AS user_can_read,

    has_column_privilege(
        'authenticated', 'public.messages', 'content', 'INSERT'
    ) AS user_can_send,

    has_any_column_privilege(
        'authenticated', 'public.messages', 'UPDATE'
    ) AS user_can_edit,

    has_table_privilege(
        'authenticated', 'public.messages', 'DELETE'
    ) AS user_can_delete,

    has_table_privilege(
        'authenticated', 'public.messages', 'TRUNCATE'
    ) AS user_can_truncate;

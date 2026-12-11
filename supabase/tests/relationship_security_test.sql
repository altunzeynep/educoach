
-- EduCoach Relationship Security Test

-- 1. Verify table access permissions

SELECT
    t AS table_name,

    has_any_column_privilege(
        'anon', 'public.' || t, 'SELECT'
    ) AS anonymous_read,

    has_table_privilege(
        'authenticated', 'public.' || t, 'SELECT'
    ) AS authenticated_read,

    has_any_column_privilege(
        'authenticated', 'public.' || t, 'INSERT'
    ) AS direct_insert,

    has_any_column_privilege(
        'authenticated', 'public.' || t, 'UPDATE'
    ) AS direct_update,

    has_table_privilege(
        'authenticated', 'public.' || t, 'DELETE'
    ) AS direct_delete,

    has_table_privilege(
        'authenticated', 'public.' || t, 'TRUNCATE'
    ) AS direct_truncate

FROM unnest(ARRAY[
    'parent_student_links',
    'student_teachers',
    'classes',
    'teacher_classes',
    'class_members',
    'class_parents'
]) AS t;


-- 2. Verify RPC execution permissions

SELECT
    p.proname AS function_name,
    p.prosecdef AS security_definer,

    has_function_privilege(
        'anon', p.oid, 'EXECUTE'
    ) AS anonymous_can_execute,

    has_function_privilege(
        'authenticated', p.oid, 'EXECUTE'
    ) AS authenticated_can_execute

FROM pg_proc p
JOIN pg_namespace n
    ON n.oid = p.pronamespace

WHERE n.nspname = 'public'
AND p.proname IN (
    'approve_parent_link',
    'request_parent_link',
    'generate_parent_invite_code',
    'create_teacher_class',
    'join_teacher_class'
)

ORDER BY p.proname;

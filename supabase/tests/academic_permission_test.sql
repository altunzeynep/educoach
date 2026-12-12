
-- EduCoach Academic Permission Test
-- Verify table-level and column-level permissions

SELECT
    t AS table_name,

    has_any_column_privilege(
        'anon', 'public.' || t, 'SELECT'
    ) AS anonymous_read,

    has_table_privilege(
        'authenticated', 'public.' || t, 'SELECT'
    ) AS user_read,

    has_any_column_privilege(
        'authenticated', 'public.' || t, 'INSERT'
    ) AS user_insert,

    has_any_column_privilege(
        'authenticated', 'public.' || t, 'UPDATE'
    ) AS user_update,

    has_table_privilege(
        'authenticated', 'public.' || t, 'DELETE'
    ) AS user_delete,

    has_table_privilege(
        'authenticated', 'public.' || t, 'TRUNCATE'
    ) AS user_truncate

FROM unnest(ARRAY[
    'tasks',
    'study_sessions',
    'exam_results',
    'assignments',
    'coach_notes',
    'class_announcements'
]) AS t;

SELECT
    t.table_name,
    has_table_privilege(
        'authenticated',
        'public.' || t.table_name,
        'SELECT'
    ) AS read_allowed,

    has_any_column_privilege(
        'authenticated',
        'public.' || t.table_name,
        'INSERT'
    ) AS insert_allowed,

    NOT has_any_column_privilege(
        'authenticated',
        'public.' || t.table_name,
        'UPDATE'
    ) AS direct_update_blocked,

    NOT has_any_column_privilege(
        'anon',
        'public.' || t.table_name,
        'SELECT'
    ) AS anonymous_read_blocked,

    NOT has_any_column_privilege(
        'anon',
        'public.' || t.table_name,
        'INSERT'
    ) AS anonymous_insert_blocked

FROM (
    VALUES
        ('tutoring_listings'),
        ('tutoring_requests')
) AS t(table_name);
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

    has_any_column_privilege(
        'authenticated',
        'public.' || t.table_name,
        'UPDATE'
    ) AS update_allowed,

    has_table_privilege(
        'authenticated',
        'public.' || t.table_name,
        'DELETE'
    ) AS delete_allowed,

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
        ('notebooks'),
        ('notebook_pages')
) AS t(table_name);
SELECT
    has_table_privilege(
        'authenticated',
        'public.content_reports',
        'SELECT'
    ) AS read_allowed,

    has_any_column_privilege(
        'authenticated',
        'public.content_reports',
        'INSERT'
    ) AS insert_allowed,

    NOT has_any_column_privilege(
        'authenticated',
        'public.content_reports',
        'UPDATE'
    ) AS direct_update_blocked,

    NOT has_table_privilege(
        'authenticated',
        'public.content_reports',
        'DELETE'
    ) AS delete_blocked,

    NOT has_any_column_privilege(
        'anon',
        'public.content_reports',
        'SELECT'
    ) AS anonymous_read_blocked,

    NOT has_any_column_privilege(
        'anon',
        'public.content_reports',
        'INSERT'
    ) AS anonymous_insert_blocked,

    has_function_privilege(
        'authenticated',
        'public.resolve_content_report(bigint,text)',
        'EXECUTE'
    ) AS rpc_execute_allowed,

    NOT has_function_privilege(
        'anon',
        'public.resolve_content_report(bigint,text)',
        'EXECUTE'
    ) AS anonymous_rpc_blocked;
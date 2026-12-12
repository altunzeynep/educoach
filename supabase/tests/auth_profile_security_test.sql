SELECT
    NOT has_table_privilege(
        'anon', 'public.profiles', 'SELECT'
    ) AS anonymous_profile_read_blocked,

    NOT has_any_column_privilege(
        'authenticated', 'public.profiles', 'INSERT'
    ) AS direct_profile_creation_blocked,

    NOT has_column_privilege(
        'authenticated', 'public.profiles', 'role', 'UPDATE'
    ) AS role_change_blocked,

    NOT has_column_privilege(
        'authenticated', 'public.profiles', 'roles', 'UPDATE'
    ) AS multiple_role_change_blocked,

    NOT has_column_privilege(
        'authenticated', 'public.profiles', 'coach_points', 'UPDATE'
    ) AS manual_points_change_blocked,

    NOT has_column_privilege(
        'authenticated', 'public.profiles', 'phone_verified', 'UPDATE'
    ) AS fake_phone_verification_blocked,

    NOT has_column_privilege(
        'authenticated', 'public.profiles', 'email_verified', 'UPDATE'
    ) AS fake_email_verification_blocked,

    has_column_privilege(
        'authenticated', 'public.profiles', 'full_name', 'UPDATE'
    ) AS name_edit_allowed,

    has_column_privilege(
        'authenticated', 'public.profiles', 'bio', 'UPDATE'
    ) AS bio_edit_allowed,

    NOT has_table_privilege(
        'authenticated', 'public.profiles', 'DELETE'
    ) AS direct_profile_deletion_blocked;
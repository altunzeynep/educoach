
-- EduCoach Profile Security Test

SELECT
    has_table_privilege(
        'anon', 'public.profiles', 'SELECT'
    ) AS anonymous_can_read,

    has_column_privilege(
        'authenticated', 'public.profiles', 'full_name', 'UPDATE'
    ) AS can_edit_name,

    has_column_privilege(
        'authenticated', 'public.profiles', 'bio', 'UPDATE'
    ) AS can_edit_bio,

    has_column_privilege(
        'authenticated', 'public.profiles', 'role', 'UPDATE'
    ) AS can_change_role,

    has_column_privilege(
        'authenticated', 'public.profiles', 'roles', 'UPDATE'
    ) AS can_change_roles,

    has_column_privilege(
        'authenticated', 'public.profiles', 'coach_points', 'UPDATE'
    ) AS can_change_points,

    has_column_privilege(
        'authenticated', 'public.profiles', 'phone_verified', 'UPDATE'
    ) AS can_fake_verification,

    has_table_privilege(
        'authenticated', 'public.profiles', 'DELETE'
    ) AS can_delete_profile;

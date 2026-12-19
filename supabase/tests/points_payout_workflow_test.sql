BEGIN;

DO $$
BEGIN
    IF has_function_privilege(
        'authenticated',
        'public.request_demo_payout()',
        'EXECUTE'
    ) THEN
        RAISE EXCEPTION 'TEST FAILED: payout access';
    END IF;

    IF has_table_privilege(
        'authenticated',
        'public.demo_coach_earnings',
        'UPDATE'
    ) THEN
        RAISE EXCEPTION 'TEST FAILED: balance update access';
    END IF;

    IF has_table_privilege(
        'authenticated',
        'public.demo_coach_earnings',
        'INSERT'
    ) THEN
        RAISE EXCEPTION 'TEST FAILED: fake earning access';
    END IF;

    IF has_table_privilege(
        'anon',
        'public.demo_coach_earnings',
        'SELECT'
    ) THEN
        RAISE EXCEPTION 'TEST FAILED: anonymous access';
    END IF;

    RAISE NOTICE 'PASS: all four permission checks';
END;
$$;

ROLLBACK;

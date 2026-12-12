BEGIN;

SELECT set_config(
    'test.reporter_id',
    (SELECT id::text FROM public.profiles
     WHERE email = 'qa.student@example.com'),
    true
);

SELECT set_config(
    'test.admin_id',
    (SELECT id::text FROM public.profiles
     WHERE email = 'qa.coach@example.com'),
    true
);

SELECT set_config(
    'test.other_id',
    (SELECT id::text FROM public.profiles
     WHERE role = 'teacher' LIMIT 1),
    true
);

-- Geçici yönetici rolü
UPDATE public.profiles
SET role = 'admin', roles = ARRAY['admin']
WHERE id = current_setting('test.admin_id')::uuid;

-- Öğrenci olarak şikayet oluştur
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.reporter_id'),
    true
);

SET LOCAL ROLE authenticated;

WITH new_report AS (
    INSERT INTO public.content_reports (
        reporter_id,
        reported_user_id,
        target_id,
        target_type,
        reason
    )
    VALUES (
        auth.uid(),
        current_setting('test.other_id')::uuid,
        current_setting('test.other_id'),
        'user',
        'Moderasyon güvenlik testi'
    )
    RETURNING id
)
SELECT set_config(
    'test.report_id', id::text, true
)
FROM new_report;

-- Öğrenci kendi şikayetini okuyabiliyor mu?
SELECT set_config(
    'test.owner_read',
    (SELECT (COUNT(*) = 1)::text
     FROM public.content_reports
     WHERE id = current_setting('test.report_id')::bigint),
    true
);

-- Öğrenci şikayeti sonuçlandıramamalı
DO $$
BEGIN
    PERFORM public.resolve_content_report(
        current_setting('test.report_id')::bigint,
        'resolved'
    );

    RAISE EXCEPTION 'TEST_FAILED';

EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'Yönetici yetkisi gerekiyor.' THEN
        PERFORM set_config(
            'test.student_blocked', 'true', true
        );
    ELSE
        RAISE;
    END IF;
END $$;

RESET ROLE;

-- İlgisiz kullanıcıya geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.other_id'),
    true
);

SET LOCAL ROLE authenticated;

SELECT set_config(
    'test.isolation',
    (SELECT (COUNT(*) = 0)::text
     FROM public.content_reports
     WHERE id = current_setting('test.report_id')::bigint),
    true
);

RESET ROLE;

-- Yönetici hesabına geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.admin_id'),
    true
);

SET LOCAL ROLE authenticated;

SELECT public.resolve_content_report(
    current_setting('test.report_id')::bigint,
    'resolved'
);

-- Bütün test sonuçları tek tabloda
SELECT
    current_setting('test.owner_read') = 'true'
        AS owner_read_ok,

    current_setting('test.student_blocked') = 'true'
        AS unauthorized_resolution_blocked,

    current_setting('test.isolation') = 'true'
        AS report_isolation_ok,

    EXISTS (
        SELECT 1 FROM public.content_reports
        WHERE id = current_setting('test.report_id')::bigint
          AND status = 'resolved'
    ) AS admin_resolution_ok;

RESET ROLE;

ROLLBACK;
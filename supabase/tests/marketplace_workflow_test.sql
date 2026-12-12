BEGIN;

-- Test hesaplarını belirle
SELECT set_config(
    'test.teacher_id',
    (SELECT id::text FROM public.profiles
     WHERE role = 'teacher' LIMIT 1),
    true
);

SELECT set_config(
    'test.student_id',
    (SELECT id::text FROM public.profiles
     WHERE role = 'student' LIMIT 1),
    true
);

-- Öğretmen hesabına geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.teacher_id'),
    true
);

SET LOCAL ROLE authenticated;

-- Test ilanı oluştur
WITH new_listing AS (
    INSERT INTO public.tutoring_listings (
        teacher_id,
        teacher_name,
        subject,
        grade_level,
        hourly_rate,
        location_type,
        description
    )
    VALUES (
        auth.uid(),
        (SELECT full_name FROM public.profiles
         WHERE id = auth.uid()),
        'Matematik',
        '12',
        500,
        'Online',
        'Güvenlik testi ilanı'
    )
    RETURNING id
)
SELECT set_config(
    'test.listing_id', id::text, true
)
FROM new_listing;

RESET ROLE;

-- Öğrenci hesabına geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.student_id'),
    true
);

SET LOCAL ROLE authenticated;

-- İlana başvur
WITH new_request AS (
    INSERT INTO public.tutoring_requests (
        listing_id,
        student_id,
        student_name,
        teacher_id
    )
    SELECT
        id,
        auth.uid(),
        (SELECT full_name FROM public.profiles
         WHERE id = auth.uid()),
        teacher_id
    FROM public.tutoring_listings
    WHERE id::text = current_setting('test.listing_id')
    RETURNING id
)
SELECT set_config(
    'test.request_id', id::text, true
)
FROM new_request;

RESET ROLE;

-- Öğretmen hesabına dön
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.teacher_id'),
    true
);

SET LOCAL ROLE authenticated;

-- Başvuruyu kabul et
SELECT public.respond_tutoring_request(
    current_setting('test.request_id')::bigint,
    true
);

-- Sonuçları doğrula
SELECT
    status = 'Onaylandı' AS approval_ok,
    teacher_id = auth.uid() AS teacher_ok,
    student_id::text = current_setting('test.student_id')
        AS student_ok,
    listing_id::text = current_setting('test.listing_id')
        AS listing_ok
FROM public.tutoring_requests
WHERE id::text = current_setting('test.request_id');

RESET ROLE;

ROLLBACK;
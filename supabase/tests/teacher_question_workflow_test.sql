BEGIN;

SELECT set_config(
    'test.student_id',
    (SELECT id::text FROM public.profiles
     WHERE role = 'student' LIMIT 1),
    true
);

SELECT set_config(
    'test.teacher_id',
    (SELECT id::text FROM public.profiles
     WHERE role = 'teacher' LIMIT 1),
    true
);

-- Geçici öğrenci-öğretmen bağlantısı
INSERT INTO public.student_teachers (
    student_id, teacher_id
)
VALUES (
    current_setting('test.student_id')::uuid,
    current_setting('test.teacher_id')::uuid
)
ON CONFLICT DO NOTHING;

SELECT set_config(
    'test.student_name',
    (SELECT full_name FROM public.profiles
     WHERE id = current_setting('test.student_id')::uuid),
    true
);

SELECT set_config(
    'test.teacher_name',
    (SELECT full_name FROM public.profiles
     WHERE id = current_setting('test.teacher_id')::uuid),
    true
);

-- Öğrenci hesabına geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.student_id'),
    true
);

SET LOCAL ROLE authenticated;

WITH new_question AS (
    INSERT INTO public.questions_pool (
        student_id,
        student_name,
        recipient_id,
        recipient_name,
        subject,
        question_text
    )
    VALUES (
        auth.uid(),
        current_setting('test.student_name'),
        current_setting('test.teacher_id')::uuid,
        current_setting('test.teacher_name'),
        'Matematik',
        '8 + 8 kaçtır?'
    )
    RETURNING id
)
SELECT set_config(
    'test.question_id', id::text, true
)
FROM new_question;

-- Öğretmen hesabına geç
RESET ROLE;

SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.teacher_id'),
    true
);

SET LOCAL ROLE authenticated;

SELECT public.answer_teacher_question(
    current_setting('test.question_id')::bigint,
    'Cevap 16'
);

SELECT
    answer_text = 'Cevap 16' AS answer_ok,
    answered_by_id = auth.uid() AS teacher_ok,
    recipient_id = auth.uid() AS recipient_ok
FROM public.questions_pool
WHERE id = current_setting('test.question_id')::bigint;

RESET ROLE;

-- İlgisiz kullanıcı özel soruyu okuyamamalı
SELECT set_config(
    'request.jwt.claim.sub',
    (SELECT id::text FROM public.profiles
     WHERE email = 'qa.coach@example.com'),
    true
);

SET LOCAL ROLE authenticated;

SELECT
    COUNT(*) = 0 AS unauthorized_read_blocked
FROM public.questions_pool
WHERE id = current_setting('test.question_id')::bigint;

RESET ROLE;

ROLLBACK;
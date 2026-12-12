BEGIN;

-- Test hesaplarını belirle
SELECT set_config(
    'test.student_id',
    (SELECT id::text FROM public.profiles
     WHERE email = 'qa.student@example.com'),
    true
);

SELECT set_config(
    'test.coach_id',
    (SELECT id::text FROM public.profiles
     WHERE email = 'qa.coach@example.com'),
    true
);

-- Test öğrencisi olarak giriş yap
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.student_id'),
    true
);

SET LOCAL ROLE authenticated;

-- Öğrenci soru oluştursun
WITH new_question AS (
    INSERT INTO public.questions (
        user_id,
        student_name,
        subject,
        branch,
        grade_level,
        title,
        question
    )
    VALUES (
        auth.uid(),
        'Test Öğrenci',
        'Matematik',
        'Matematik',
        '12',
        'Güvenlik Testi',
        '2 + 2 kaçtır?'
    )
    RETURNING id
)
SELECT set_config(
    'test.question_id',
    id::text,
    true
)
FROM new_question;

-- Koç hesabına geç
RESET ROLE;

SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.coach_id'),
    true
);

SET LOCAL ROLE authenticated;

-- Koç soruyu çözsün
SELECT public.solve_question(
    current_setting('test.question_id')::uuid,
    'Cevap 4',
    NULL
);

-- Sonuçları doğrula
SELECT
    'Question solved successfully' AS test,
    status = 'Cevaplandı' AS status_ok,
    solver_id = auth.uid() AS solver_ok,
    answer = 'Cevap 4' AS answer_ok
FROM public.questions
WHERE id = current_setting('test.question_id')::uuid;

RESET ROLE;

ROLLBACK;
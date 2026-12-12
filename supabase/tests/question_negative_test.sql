BEGIN;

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

SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.student_id'),
    true
);

SET LOCAL ROLE authenticated;

WITH new_question AS (
    INSERT INTO public.questions (
        user_id, student_name, subject,
        branch, grade_level, title, question
    )
    VALUES (
        auth.uid(), 'Test Öğrenci', 'Matematik',
        'Matematik', '12', 'Yetki Testi', '5 + 5?'
    )
    RETURNING id
)
SELECT set_config('test.question_id', id::text, true)
FROM new_question;

DO $$
BEGIN
    PERFORM public.solve_question(
        current_setting('test.question_id')::uuid,
        '10', NULL
    );

    RAISE EXCEPTION 'TEST_FAILED';

EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'Çözüm gönderme yetkiniz yok.' THEN
        RAISE NOTICE 'PASS: Student cannot solve';
    ELSE
        RAISE;
    END IF;
END $$;

RESET ROLE;

SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.coach_id'),
    true
);

SET LOCAL ROLE authenticated;

SELECT public.solve_question(
    current_setting('test.question_id')::uuid,
    '10', NULL
);

DO $$
BEGIN
    PERFORM public.solve_question(
        current_setting('test.question_id')::uuid,
        'Yeni cevap', NULL
    );

    RAISE EXCEPTION 'TEST_FAILED';

EXCEPTION WHEN OTHERS THEN
    IF SQLERRM = 'Soru bulunamadı veya daha önce çözüldü.' THEN
        RAISE NOTICE 'PASS: Duplicate solution blocked';
    ELSE
        RAISE;
    END IF;
END $$;

SELECT
    answer = '10' AS original_answer_preserved,
    status = 'Cevaplandı' AS status_ok
FROM public.questions
WHERE id = current_setting('test.question_id')::uuid;

RESET ROLE;

ROLLBACK;
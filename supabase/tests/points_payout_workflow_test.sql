BEGIN;

-- Test hesaplarını belirle
SELECT set_config(
    'test.coach_id',
    (SELECT id::text FROM public.profiles
     WHERE email = 'qa.coach@example.com'),
    true
);

SELECT set_config(
    'test.student_id',
    (SELECT id::text FROM public.profiles
     WHERE email = 'qa.student@example.com'),
    true
);

-- Geçici başlangıç puanı
UPDATE public.profiles
SET coach_points = 190
WHERE id = current_setting('test.coach_id')::uuid;

-- Öğrenci hesabına geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.student_id'),
    true
);

SET LOCAL ROLE authenticated;

-- Test sorusu oluştur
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
        'Puan Testi',
        '10 + 10 kaçtır?'
    )
    RETURNING id
)
SELECT set_config(
    'test.question_id', id::text, true
)
FROM new_question;

RESET ROLE;

-- Koç hesabına geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.coach_id'),
    true
);

SET LOCAL ROLE authenticated;

-- Soruyu çöz ve 10 puan kazan
SELECT public.solve_question(
    current_setting('test.question_id')::uuid,
    '20',
    NULL
);

SELECT set_config(
    'test.points_earned',
    (SELECT (coach_points = 200)::text
     FROM public.profiles
     WHERE id = auth.uid()),
    true
);

-- Demo ödül talebi oluştur
SELECT set_config(
    'test.payout_id',
    public.request_demo_payout()::text,
    true
);

-- İkinci ödül talebi engellenmeli
DO $$
BEGIN
    PERFORM public.request_demo_payout();

    RAISE EXCEPTION 'TEST_FAILED';

EXCEPTION WHEN OTHERS THEN
    IF SQLERRM =
        'Yetersiz puan veya geçersiz kullanıcı rolü.'
    THEN
        PERFORM set_config(
            'test.double_spending_blocked',
            'true',
            true
        );
    ELSE
        RAISE;
    END IF;
END $$;

-- Toplu test sonuçları
SELECT
    current_setting('test.points_earned') = 'true'
        AS points_earned_ok,

    p.coach_points = 0
        AS balance_deducted_ok,

    r.points_used = 200
        AS points_used_ok,

    r.amount_tl = 100
        AS reward_amount_ok,

    r.iban = 'DEMO_ONLY'
        AS demo_mode_ok,

    current_setting(
        'test.double_spending_blocked', true
    ) = 'true'
        AS double_spending_blocked

FROM public.profiles p
JOIN public.payout_requests r
    ON r.coach_id = p.id
WHERE p.id = auth.uid()
AND r.id = current_setting('test.payout_id')::uuid;

RESET ROLE;

ROLLBACK;
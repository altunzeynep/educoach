BEGIN;

-- Eksik öğretmen kimliği ve adı
ALTER TABLE public.questions_pool
ADD COLUMN IF NOT EXISTS recipient_id uuid
REFERENCES public.profiles(id) ON DELETE SET NULL;

ALTER TABLE public.questions_pool
ADD COLUMN IF NOT EXISTS recipient_name text;

-- Cevaplayan kullanıcının gerçek kimliği
ALTER TABLE public.questions_pool
ADD COLUMN IF NOT EXISTS answered_by_id uuid
REFERENCES public.profiles(id) ON DELETE SET NULL;

-- RLS etkinleştirme
ALTER TABLE public.questions
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.questions_pool
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.question_threads
ENABLE ROW LEVEL SECURITY;

-- Eski güvensiz politikaları kaldır
DROP POLICY IF EXISTS questions_all
ON public.questions;

DROP POLICY IF EXISTS question_threads_all
ON public.question_threads;

DROP POLICY IF EXISTS "Anyone authenticated can read questions"
ON public.questions_pool;

DROP POLICY IF EXISTS "Authenticated can update questions"
ON public.questions_pool;

DROP POLICY IF EXISTS "Students can insert own questions"
ON public.questions_pool;

COMMIT;


BEGIN;

-- Eski tablo ve sütun yetkilerini temizle
DO $$
DECLARE
    t text;
    cols text;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'questions',
        'questions_pool',
        'question_threads'
    ]
    LOOP
        EXECUTE format(
            'REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated',
            t
        );

        SELECT string_agg(quote_ident(column_name), ', ')
        INTO cols
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = t;

        EXECUTE format(
            'REVOKE ALL (%s) ON public.%I FROM PUBLIC, anon, authenticated',
            cols, t
        );
    END LOOP;
END $$;

-- Okuma izinleri
GRANT SELECT ON
    public.questions,
    public.questions_pool,
    public.question_threads
TO authenticated;

-- Sadece gerekli sütunlara yazma izni
GRANT INSERT (
    user_id, student_name, subject,
    branch, grade_level, title,
    question, image_url
)
ON public.questions TO authenticated;

GRANT INSERT (
    student_id, student_name, recipient_id,
    recipient_name, subject,
    question_text, image_url
)
ON public.questions_pool TO authenticated;

GRANT INSERT (
    question_id, sender_id, sender_name,
    sender_role, message, image_url
)
ON public.question_threads TO authenticated;

-- Soru sahibi kendi sorusunu okuyabilir
CREATE POLICY qa_owner_read
ON public.questions
FOR SELECT TO authenticated
USING (user_id = auth.uid());

-- Koçlar bekleyen ve kendilerinin çözdüğü soruları okuyabilir
CREATE POLICY qa_coach_read
ON public.questions
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role = 'qa_coach'
    )
    AND (
        (status = 'Bekliyor' AND solver_id IS NULL)
        OR solver_id = auth.uid()
    )
);

-- Öğrenci yalnızca kendi adına soru oluşturabilir
CREATE POLICY qa_student_insert
ON public.questions
FOR INSERT TO authenticated
WITH CHECK (
    user_id = auth.uid()
    AND solver_id IS NULL
    AND answer IS NULL
    AND answer_image_url IS NULL
    AND status = 'Bekliyor'
    AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role IN ('student', 'qa_student')
          AND p.full_name = student_name
    )
);

-- Öğretmene gönderilen özel sorular
CREATE POLICY pool_participants_read
ON public.questions_pool
FOR SELECT TO authenticated
USING (
    student_id = auth.uid()
    OR recipient_id = auth.uid()
);

-- Öğrenci yalnızca bağlantılı öğretmenine soru gönderebilir
CREATE POLICY pool_student_insert
ON public.questions_pool
FOR INSERT TO authenticated
WITH CHECK (
    student_id = auth.uid()
    AND answered_by_id IS NULL
    AND answer_text IS NULL
    AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role = 'student'
          AND p.full_name = student_name
    )
    AND EXISTS (
        SELECT 1 FROM public.student_teachers st
        WHERE st.student_id = auth.uid()
          AND st.teacher_id = recipient_id
    )
);

-- Soru içi sohbeti yalnızca katılımcılar okuyabilir
CREATE POLICY thread_participants_read
ON public.question_threads
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.questions q
        WHERE q.id = question_id
          AND (
              q.user_id = auth.uid()
              OR q.solver_id = auth.uid()
          )
    )
);

-- Soru içi sohbet mesajı gönderme
CREATE POLICY thread_participants_insert
ON public.question_threads
FOR INSERT TO authenticated
WITH CHECK (
    sender_id = auth.uid()
    AND EXISTS (
        SELECT 1 FROM public.questions q
        WHERE q.id = question_id
          AND (
              q.user_id = auth.uid()
              OR q.solver_id = auth.uid()
          )
    )
    AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.full_name = sender_name
          AND p.role = sender_role
    )
);

COMMIT;


BEGIN;

CREATE OR REPLACE FUNCTION public.solve_question(
    p_question_id uuid,
    p_answer text,
    p_answer_image_url text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Oturum açmanız gerekiyor.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'qa_coach'
    ) THEN
        RAISE EXCEPTION 'Çözüm gönderme yetkiniz yok.';
    END IF;

    IF NULLIF(trim(p_answer), '') IS NULL
       AND p_answer_image_url IS NULL THEN
        RAISE EXCEPTION 'Çözüm boş olamaz.';
    END IF;

    IF p_answer_image_url IS NOT NULL THEN
        IF NOT EXISTS (
            SELECT 1
            FROM storage.objects
            WHERE bucket_id = 'question-images'
              AND name = p_answer_image_url
              AND owner_id = auth.uid()::text
        ) THEN
            RAISE EXCEPTION 'Geçersiz çözüm görseli.';
        END IF;
    END IF;

    UPDATE public.questions
    SET
        answer = p_answer,
        answer_image_url = p_answer_image_url,
        solver_id = auth.uid(),
        solver_name = (
            SELECT full_name
            FROM public.profiles
            WHERE id = auth.uid()
        ),
        status = 'Cevaplandı'
    WHERE id = p_question_id
      AND user_id <> auth.uid()
      AND status = 'Bekliyor'
      AND solver_id IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Soru bulunamadı veya daha önce çözüldü.';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION
    public.solve_question(uuid, text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.solve_question(uuid, text, text)
TO authenticated;

COMMIT;


BEGIN;

CREATE OR REPLACE FUNCTION public.answer_teacher_question(
    p_question_id bigint,
    p_answer text
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Oturum açmanız gerekiyor.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'teacher'
    ) THEN
        RAISE EXCEPTION 'Öğretmen yetkisi gerekiyor.';
    END IF;

    IF NULLIF(trim(p_answer), '') IS NULL THEN
        RAISE EXCEPTION 'Cevap boş olamaz.';
    END IF;

    UPDATE public.questions_pool
    SET
        answer_text = trim(p_answer),
        answered_by_id = auth.uid(),
        answered_by = (
            SELECT full_name
            FROM public.profiles
            WHERE id = auth.uid()
        )
    WHERE id = p_question_id
      AND recipient_id = auth.uid()
      AND answered_by_id IS NULL
      AND answer_text IS NULL;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Soru bulunamadı, yetkiniz yok veya soru cevaplanmış.';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION
    public.answer_teacher_question(bigint, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.answer_teacher_question(bigint, text)
TO authenticated;

COMMIT;


BEGIN;

DROP POLICY IF EXISTS educoach_read_qa_images
ON storage.objects;

CREATE POLICY educoach_read_qa_images
ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id = 'question-images'
    AND EXISTS (
        SELECT 1
        FROM public.questions q
        WHERE (
            (
                q.image_url = storage.objects.name
                AND q.user_id::text = storage.objects.owner_id
            )
            OR (
                q.answer_image_url = storage.objects.name
                AND q.solver_id::text = storage.objects.owner_id
            )
        )
        AND (
            q.user_id = auth.uid()
            OR q.solver_id = auth.uid()
            OR (
                q.status = 'Bekliyor'
                AND q.solver_id IS NULL
                AND EXISTS (
                    SELECT 1
                    FROM public.profiles p
                    WHERE p.id = auth.uid()
                    AND p.role = 'qa_coach'
                )
            )
        )
    )
);

DROP POLICY IF EXISTS educoach_read_teacher_question_images
ON storage.objects;

CREATE POLICY educoach_read_teacher_question_images
ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id = 'question-images'
    AND EXISTS (
        SELECT 1
        FROM public.questions_pool q
        WHERE q.image_url = storage.objects.name
          AND q.student_id::text = storage.objects.owner_id
          AND (
              q.student_id = auth.uid()
              OR q.recipient_id = auth.uid()
          )
    )
);

COMMIT;

DO $$
DECLARE
    t text;
    seq_name text;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'questions',
        'questions_pool',
        'question_threads'
    ]
    LOOP
        seq_name := pg_get_serial_sequence(
            'public.' || t, 'id'
        );

        IF seq_name IS NOT NULL THEN
            EXECUTE format(
                'REVOKE ALL ON SEQUENCE %s
                 FROM PUBLIC, anon, authenticated',
                seq_name
            );

            EXECUTE format(
                'GRANT USAGE ON SEQUENCE %s
                 TO authenticated',
                seq_name
            );
        END IF;
    END LOOP;
END $$;
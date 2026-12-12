BEGIN;

ALTER TABLE public.payout_requests
ENABLE ROW LEVEL SECURITY;

-- Eski güvensiz politikayı kaldır
DROP POLICY IF EXISTS payout_requests_all
ON public.payout_requests;

-- Tablo erişimlerini kaldır
REVOKE ALL ON public.payout_requests
FROM PUBLIC, anon, authenticated;

-- Sütun bazlı yetkileri de kaldır
DO $$
DECLARE
    cols text;
BEGIN
    SELECT string_agg(quote_ident(column_name), ', ')
    INTO cols
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'payout_requests';

    EXECUTE format(
        'REVOKE ALL (%s) ON public.payout_requests
         FROM PUBLIC, anon, authenticated',
        cols
    );
END $$;

GRANT SELECT ON public.payout_requests
TO authenticated;

-- Koç yalnızca kendi ödeme taleplerini okuyabilir
CREATE POLICY payout_owner_read
ON public.payout_requests
FOR SELECT TO authenticated
USING (
    coach_id = auth.uid()
);

-- Puanların negatif olmasını engelle
UPDATE public.profiles
SET coach_points = 0
WHERE coach_points IS NULL;

ALTER TABLE public.profiles
ALTER COLUMN coach_points SET DEFAULT 0;

ALTER TABLE public.profiles
ALTER COLUMN coach_points SET NOT NULL;

ALTER TABLE public.profiles
DROP CONSTRAINT IF EXISTS profiles_coach_points_check;

ALTER TABLE public.profiles
ADD CONSTRAINT profiles_coach_points_check
CHECK (coach_points >= 0);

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

    -- Başarılı çözüm için 10 puan
    UPDATE public.profiles
    SET coach_points = coach_points + 10
    WHERE id = auth.uid()
      AND role = 'qa_coach';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Puan kaydedilemedi.';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION
    public.solve_question(uuid, text, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.solve_question(uuid, text, text)
TO authenticated;

COMMIT;temp


BEGIN;

CREATE OR REPLACE FUNCTION public.request_demo_payout()
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_coach_name text;
    v_payout_id uuid;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Oturum açmanız gerekiyor.';
    END IF;

    -- Puan kontrolü ve atomik puan düşme işlemi
    UPDATE public.profiles
    SET coach_points = coach_points - 200
    WHERE id = auth.uid()
      AND role = 'qa_coach'
      AND coach_points >= 200
    RETURNING full_name INTO v_coach_name;

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Yetersiz puan veya geçersiz kullanıcı rolü.';
    END IF;

    -- Simülasyon ödül talebi
    INSERT INTO public.payout_requests (
        coach_id,
        coach_name,
        iban,
        points_used,
        amount_tl,
        status
    )
    VALUES (
        auth.uid(),
        v_coach_name,
        'DEMO_ONLY',
        200,
        100.00,
        'İnceleniyor'
    )
    RETURNING id INTO v_payout_id;

    RETURN v_payout_id;
END;
$$;

REVOKE ALL ON FUNCTION
    public.request_demo_payout()
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.request_demo_payout()
TO authenticated;

COMMIT;
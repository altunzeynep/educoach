BEGIN;

-- Eski politikaları ve erişim izinlerini temizle
DO $$
DECLARE
    p record;
    t text;
    cols text;
BEGIN
    FOR p IN
        SELECT tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
        AND tablename IN (
            'tutoring_listings',
            'tutoring_requests'
        )
    LOOP
        EXECUTE format(
            'DROP POLICY %I ON public.%I',
            p.policyname, p.tablename
        );
    END LOOP;

    FOREACH t IN ARRAY ARRAY[
        'tutoring_listings',
        'tutoring_requests'
    ]
    LOOP
        EXECUTE format(
            'ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',
            t
        );

        EXECUTE format(
            'REVOKE ALL ON public.%I
             FROM PUBLIC, anon, authenticated',
            t
        );

        SELECT string_agg(quote_ident(column_name), ', ')
        INTO cols
        FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = t;

        EXECUTE format(
            'REVOKE ALL (%s) ON public.%I
             FROM PUBLIC, anon, authenticated',
            cols, t
        );
    END LOOP;
END $$;

-- Okuma izinleri
GRANT SELECT ON public.tutoring_listings
TO authenticated;

GRANT SELECT ON public.tutoring_requests
TO authenticated;

-- İlan oluşturma izni
GRANT INSERT (
    teacher_id,
    teacher_name,
    subject,
    grade_level,
    hourly_rate,
    location_type,
    description
)
ON public.tutoring_listings TO authenticated;

-- Başvuru oluşturma izni
GRANT INSERT (
    listing_id,
    student_id,
    student_name,
    teacher_id
)
ON public.tutoring_requests TO authenticated;

-- Giriş yapan kullanıcılar ilanları görebilir
CREATE POLICY tutoring_listings_read
ON public.tutoring_listings
FOR SELECT TO authenticated
USING (true);

-- Eğitmen yalnızca kendi adına ilan verebilir
CREATE POLICY tutoring_listings_insert
ON public.tutoring_listings
FOR INSERT TO authenticated
WITH CHECK (
    teacher_id = auth.uid()
    AND hourly_rate > 0
    AND length(trim(subject)) > 0
    AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role IN ('teacher', 'tutor', 'coach')
          AND p.full_name = teacher_name
    )
);

-- Başvuruları yalnızca ilgili kişiler okuyabilir
CREATE POLICY tutoring_requests_read
ON public.tutoring_requests
FOR SELECT TO authenticated
USING (
    student_id = auth.uid()
    OR teacher_id = auth.uid()
);

-- Güvenli özel ders başvurusu
CREATE POLICY tutoring_requests_insert
ON public.tutoring_requests
FOR INSERT TO authenticated
WITH CHECK (
    student_id = auth.uid()
    AND teacher_id <> auth.uid()
    AND status = 'Bekliyor'
    AND EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role IN (
              'student', 'parent', 'tutor_seeker'
          )
          AND p.full_name = student_name
    )
    AND EXISTS (
        SELECT 1
        FROM public.tutoring_listings l
        WHERE l.id = listing_id
          AND l.teacher_id = tutoring_requests.teacher_id
    )
);

COMMIT;


BEGIN;

-- Aynı ilana birden fazla başvuru yapılmasını engelle
CREATE UNIQUE INDEX IF NOT EXISTS
    tutoring_requests_unique_application
ON public.tutoring_requests (listing_id, student_id);

ALTER TABLE public.tutoring_requests
DROP CONSTRAINT IF EXISTS tutoring_requests_status_check;

-- Başvuru durumlarını sınırlandır
ALTER TABLE public.tutoring_requests
ADD CONSTRAINT tutoring_requests_status_check
CHECK (
    status IS NOT NULL
    AND status IN (
        'Bekliyor',
        'Onaylandı',
        'Reddedildi'
    )
);

-- Güvenli başvuru kabul ve ret fonksiyonu
CREATE OR REPLACE FUNCTION public.respond_tutoring_request(
    p_request_id bigint,
    p_accept boolean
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

    IF p_accept IS NULL THEN
        RAISE EXCEPTION 'Geçersiz karar.';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role IN ('teacher', 'tutor', 'coach')
    ) THEN
        RAISE EXCEPTION 'Eğitmen yetkisi gerekiyor.';
    END IF;

    UPDATE public.tutoring_requests
    SET status = CASE
        WHEN p_accept THEN 'Onaylandı'
        ELSE 'Reddedildi'
    END
    WHERE id = p_request_id
      AND teacher_id = auth.uid()
      AND status = 'Bekliyor';

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Başvuru bulunamadı, yetkiniz yok veya daha önce cevaplandı.';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION
    public.respond_tutoring_request(bigint, boolean)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.respond_tutoring_request(bigint, boolean)
TO authenticated;

COMMIT;


BEGIN;

-- Eğitmen yalnızca kendi ilanını silebilir
GRANT DELETE ON public.tutoring_listings
TO authenticated;

DROP POLICY IF EXISTS tutoring_listings_delete
ON public.tutoring_listings;

CREATE POLICY tutoring_listings_delete
ON public.tutoring_listings
FOR DELETE TO authenticated
USING (
    teacher_id = auth.uid()
    AND NOT EXISTS (
        SELECT 1
        FROM public.tutoring_requests r
        WHERE r.listing_id = tutoring_listings.id
    )
);

-- Sequence güvenliği
DO $$
DECLARE
    t text;
    seq_name text;
BEGIN
    FOREACH t IN ARRAY ARRAY[
        'tutoring_listings',
        'tutoring_requests'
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

COMMIT;
BEGIN;

ALTER TABLE public.content_reports
ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS
    "Users can insert own reports"
ON public.content_reports;

REVOKE ALL ON public.content_reports
FROM PUBLIC, anon, authenticated;

-- Sütun bazlı eski yetkileri temizle
DO $$
DECLARE
    cols text;
    seq_name text;
BEGIN
    SELECT string_agg(quote_ident(column_name), ', ')
    INTO cols
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'content_reports';

    EXECUTE format(
        'REVOKE ALL (%s) ON public.content_reports
         FROM PUBLIC, anon, authenticated',
        cols
    );

    seq_name := pg_get_serial_sequence(
        'public.content_reports', 'id'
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
END $$;

GRANT SELECT ON public.content_reports
TO authenticated;

GRANT INSERT (
    reporter_id,
    reported_user_id,
    target_id,
    target_type,
    reason
)
ON public.content_reports TO authenticated;

-- Kullanıcı kendi adına şikayet oluşturabilir
CREATE POLICY reports_insert_own
ON public.content_reports
FOR INSERT TO authenticated
WITH CHECK (
    reporter_id = auth.uid()
    AND status = 'pending'
    AND length(trim(reason)) BETWEEN 3 AND 2000
    AND length(trim(target_id)) > 0
    AND length(trim(target_type)) > 0
);

-- Kullanıcı kendi şikayetlerini okuyabilir
CREATE POLICY reports_read_own
ON public.content_reports
FOR SELECT TO authenticated
USING (
    reporter_id = auth.uid()
);

-- Yönetici tüm şikayetleri okuyabilir
CREATE POLICY reports_admin_read
ON public.content_reports
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.role = 'admin'
    )
);

COMMIT;



BEGIN;

CREATE OR REPLACE FUNCTION public.resolve_content_report(
    p_report_id bigint,
    p_status text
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
          AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Yönetici yetkisi gerekiyor.';
    END IF;

    IF p_status IS NULL OR
       p_status NOT IN ('resolved', 'rejected') THEN
        RAISE EXCEPTION 'Geçersiz şikayet durumu.';
    END IF;

    UPDATE public.content_reports
    SET status = p_status
    WHERE id = p_report_id
      AND status = 'pending';

    IF NOT FOUND THEN
        RAISE EXCEPTION
            'Şikayet bulunamadı veya daha önce sonuçlandırıldı.';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION
    public.resolve_content_report(bigint, text)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.resolve_content_report(bigint, text)
TO authenticated;

COMMIT;
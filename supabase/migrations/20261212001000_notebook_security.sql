BEGIN;

-- Eski politikaları ve yetkileri temizle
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
        AND tablename IN ('notebooks', 'notebook_pages')
    LOOP
        EXECUTE format(
            'DROP POLICY %I ON public.%I',
            p.policyname, p.tablename
        );
    END LOOP;

    FOREACH t IN ARRAY ARRAY[
        'notebooks',
        'notebook_pages'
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

-- Defter erişim izinleri
GRANT SELECT, DELETE
ON public.notebooks TO authenticated;

GRANT INSERT (
    owner_id,
    owner_name,
    title,
    color,
    is_shared,
    shared_with_id,
    shared_with_name
)
ON public.notebooks TO authenticated;

GRANT UPDATE (
    title,
    color,
    is_shared,
    shared_with_id,
    shared_with_name
)
ON public.notebooks TO authenticated;

-- Sayfa erişim izinleri
GRANT SELECT, DELETE
ON public.notebook_pages TO authenticated;

GRANT INSERT (
    notebook_id,
    author_id,
    author_name,
    title,
    content_text,
    image_url,
    sketch_image_url,
    youtube_url
)
ON public.notebook_pages TO authenticated;

GRANT UPDATE (
    title,
    content_text,
    image_url,
    sketch_image_url,
    youtube_url
)
ON public.notebook_pages TO authenticated;

-- Defter sahibi ve davet edilen kullanıcı okuyabilir
CREATE POLICY notebooks_read
ON public.notebooks
FOR SELECT TO authenticated
USING (
    owner_id = auth.uid()
    OR (
        is_shared = true
        AND shared_with_id = auth.uid()
    )
);

-- Kullanıcı kendi adına defter oluşturabilir
CREATE POLICY notebooks_insert
ON public.notebooks
FOR INSERT TO authenticated
WITH CHECK (
    owner_id = auth.uid()
    AND length(trim(title)) > 0
    AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.full_name = owner_name
    )
);

-- Yalnızca defter sahibi ayarları değiştirebilir
CREATE POLICY notebooks_update
ON public.notebooks
FOR UPDATE TO authenticated
USING (owner_id = auth.uid())
WITH CHECK (owner_id = auth.uid());

-- Yalnızca defter sahibi defteri silebilir
CREATE POLICY notebooks_delete
ON public.notebooks
FOR DELETE TO authenticated
USING (owner_id = auth.uid());

-- Erişilebilir defterlerin sayfaları okunabilir
CREATE POLICY notebook_pages_read
ON public.notebook_pages
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.notebooks n
        WHERE n.id = notebook_pages.notebook_id
        AND (
            n.owner_id = auth.uid()
            OR (
                n.is_shared = true
                AND n.shared_with_id = auth.uid()
            )
        )
    )
);

-- Kullanıcı erişebildiği deftere kendi adına sayfa ekleyebilir
CREATE POLICY notebook_pages_insert
ON public.notebook_pages
FOR INSERT TO authenticated
WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
        SELECT 1 FROM public.profiles p
        WHERE p.id = auth.uid()
          AND p.full_name = author_name
    )
    AND EXISTS (
        SELECT 1 FROM public.notebooks n
        WHERE n.id = notebook_pages.notebook_id
        AND (
            n.owner_id = auth.uid()
            OR (
                n.is_shared = true
                AND n.shared_with_id = auth.uid()
            )
        )
    )
);

-- Kullanıcı erişebildiği defterde kendi sayfasını düzenleyebilir
CREATE POLICY notebook_pages_update
ON public.notebook_pages
FOR UPDATE TO authenticated
USING (
    author_id = auth.uid()
    AND EXISTS (
        SELECT 1 FROM public.notebooks n
        WHERE n.id = notebook_pages.notebook_id
    )
)
WITH CHECK (
    author_id = auth.uid()
    AND EXISTS (
        SELECT 1 FROM public.notebooks n
        WHERE n.id = notebook_pages.notebook_id
    )
);

-- Defter sahibi veya erişimi devam eden sayfa yazarı silebilir
CREATE POLICY notebook_pages_delete
ON public.notebook_pages
FOR DELETE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.notebooks n
        WHERE n.id = notebook_pages.notebook_id
        AND (
            n.owner_id = auth.uid()
            OR (
                n.is_shared = true
                AND n.shared_with_id = auth.uid()
                AND notebook_pages.author_id = auth.uid()
            )
        )
    )
);

COMMIT;




BEGIN;

DROP POLICY IF EXISTS educoach_read_notebook_images
ON storage.objects;

CREATE POLICY educoach_read_notebook_images
ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id = 'question-images'
    AND EXISTS (
        SELECT 1
        FROM public.notebook_pages np
        JOIN public.notebooks n
            ON n.id = np.notebook_id
        WHERE np.image_url = storage.objects.name
          AND np.author_id::text = storage.objects.owner_id
          AND (
              n.owner_id = auth.uid()
              OR (
                  n.is_shared = true
                  AND n.shared_with_id = auth.uid()
              )
          )
    )
);

COMMIT;
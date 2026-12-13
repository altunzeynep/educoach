BEGIN;

CREATE TABLE public.educational_content (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    module text NOT NULL CHECK (
        module IN (
            'arena',
            'english',
            'parent_academy',
            'career',
            'university'
        )
    ),
    title text NOT NULL CHECK (
        length(trim(title)) BETWEEN 1 AND 250
    ),
    category text NOT NULL DEFAULT '',
    payload jsonb NOT NULL DEFAULT '{}'::jsonb
        CHECK (jsonb_typeof(payload) = 'object'),
    is_published boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.educational_content
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.educational_content
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.educational_content TO authenticated;

CREATE POLICY educational_content_read
ON public.educational_content
FOR SELECT TO authenticated
USING (
    (is_published = true AND module <> 'arena')
    OR EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    )
);

CREATE POLICY educational_content_admin
ON public.educational_content
FOR ALL TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    )
);

GRANT INSERT, UPDATE
ON public.curriculum_topics TO authenticated;

CREATE POLICY curriculum_admin_insert
ON public.curriculum_topics
FOR INSERT TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    )
);

CREATE POLICY curriculum_admin_update
ON public.curriculum_topics
FOR UPDATE TO authenticated
USING (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    )
);

COMMIT;
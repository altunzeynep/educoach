BEGIN;

ALTER TABLE public.notebook_pages
ADD COLUMN IF NOT EXISTS audio_path text;

ALTER TABLE public.notebook_pages
ADD CONSTRAINT notebook_audio_owner_check
CHECK (
    audio_path IS NULL
    OR (
        author_id IS NOT NULL
        AND split_part(audio_path, '/', 1) = author_id::text
    )
);

GRANT INSERT (audio_path), UPDATE (audio_path)
ON public.notebook_pages
TO authenticated;

INSERT INTO storage.buckets (
    id,
    name,
    public,
    file_size_limit,
    allowed_mime_types
)
VALUES (
    'educoach-audio',
    'educoach-audio',
    false,
    20971520,
    ARRAY[
        'audio/webm',
        'audio/ogg',
        'audio/mp4',
        'audio/mpeg',
        'audio/wav'
    ]
);

CREATE POLICY educoach_audio_upload
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id = 'educoach-audio'
    AND (storage.foldername(name))[1] = auth.uid()::text
);

CREATE POLICY educoach_audio_read
ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id = 'educoach-audio'
    AND (
        (storage.foldername(name))[1] = auth.uid()::text
        OR EXISTS (
            SELECT 1
            FROM public.notebook_pages p
            WHERE p.audio_path = storage.objects.name
        )
    )
);

COMMIT;

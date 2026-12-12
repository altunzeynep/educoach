BEGIN;

-- Eski güvensiz politikaları kaldır
DROP POLICY IF EXISTS
    "Authenticated upload question images"
ON storage.objects;

DROP POLICY IF EXISTS
    "Public read question images"
ON storage.objects;

DROP POLICY IF EXISTS educoach_media_public_all
ON storage.objects;

DROP POLICY IF EXISTS educoach_upload_own_folder
ON storage.objects;

DROP POLICY IF EXISTS educoach_read_own_files
ON storage.objects;

DROP POLICY IF EXISTS educoach_read_message_images
ON storage.objects;

-- Kullanıcı yalnızca kendi klasörüne yükleyebilir
CREATE POLICY educoach_upload_own_folder
ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
    bucket_id IN ('question-images', 'educoach-media')
    AND (storage.foldername(name))[1] = auth.uid()::text
);

-- Dosya sahibi kendi dosyalarını okuyabilir
CREATE POLICY educoach_read_own_files
ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id IN ('question-images', 'educoach-media')
    AND owner_id = auth.uid()::text
);

-- Mesaj tarafları ilgili fotoğrafı okuyabilir
CREATE POLICY educoach_read_message_images
ON storage.objects
FOR SELECT TO authenticated
USING (
    bucket_id = 'question-images'
    AND EXISTS (
        SELECT 1
        FROM public.messages m
        WHERE m.image_url = storage.objects.name
          AND m.sender_id::text = storage.objects.owner_id
          AND (
              m.sender_id = auth.uid()
              OR m.receiver_id = auth.uid()
          )
    )
);

COMMIT;
-- Bucket configuration verification
SELECT
    id,
    NOT public AS is_private,
    file_size_limit = 5242880 AS size_limit_ok,
    allowed_mime_types @> ARRAY[
        'image/jpeg',
        'image/png',
        'image/webp'
    ]
    AND cardinality(allowed_mime_types) = 3 AS mime_types_ok
FROM storage.buckets
WHERE id IN ('question-images', 'educoach-media')
ORDER BY id;

-- Storage policy verification
SELECT
    policyname,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE schemaname = 'storage'
AND tablename = 'objects'
ORDER BY policyname;

-- Existing file ownership verification
SELECT
    bucket_id,
    owner_id IS NOT NULL AS has_owner,
    (storage.foldername(name))[1] = owner_id
        AS folder_matches_owner
FROM storage.objects
WHERE bucket_id IN ('question-images', 'educoach-media');
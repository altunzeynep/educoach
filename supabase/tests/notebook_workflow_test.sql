BEGIN;

-- Test kullanıcılarını belirle
SELECT set_config(
    'test.owner_id',
    (SELECT id::text FROM public.profiles
     WHERE email = 'qa.student@example.com'),
    true
);

SELECT set_config(
    'test.shared_id',
    (SELECT id::text FROM public.profiles
     WHERE email = 'qa.coach@example.com'),
    true
);

SELECT set_config(
    'test.other_id',
    (SELECT id::text FROM public.profiles
     WHERE role = 'teacher' LIMIT 1),
    true
);

-- Defter sahibi olarak giriş yap
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.owner_id'),
    true
);

SET LOCAL ROLE authenticated;

-- Test defteri oluştur
WITH new_notebook AS (
    INSERT INTO public.notebooks (
        owner_id,
        owner_name,
        title,
        color,
        is_shared,
        shared_with_id,
        shared_with_name
    )
    VALUES (
        auth.uid(),
        'Test Öğrenci',
        'Güvenlik Testi Defteri',
        '#7774d8',
        true,
        current_setting('test.shared_id')::uuid,
        'Test Koç'
    )
    RETURNING id
)
SELECT set_config(
    'test.notebook_id', id::text, true
)
FROM new_notebook;

-- Deftere sayfa ekle
INSERT INTO public.notebook_pages (
    notebook_id,
    author_id,
    author_name,
    title,
    content_text
)
VALUES (
    current_setting('test.notebook_id')::uuid,
    auth.uid(),
    'Test Öğrenci',
    'Test Notu',
    'Bu bir güvenlik testidir.'
);

SELECT
    COUNT(*) = 1 AS owner_can_read
FROM public.notebook_pages
WHERE notebook_id =
    current_setting('test.notebook_id')::uuid;

RESET ROLE;

-- Paylaşılan kullanıcıya geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.shared_id'),
    true
);

SET LOCAL ROLE authenticated;

SELECT
    COUNT(*) = 1 AS shared_user_can_read
FROM public.notebook_pages
WHERE notebook_id =
    current_setting('test.notebook_id')::uuid;

-- Paylaşılan kullanıcı kendi notunu eklesin
INSERT INTO public.notebook_pages (
    notebook_id,
    author_id,
    author_name,
    title,
    content_text
)
VALUES (
    current_setting('test.notebook_id')::uuid,
    auth.uid(),
    'Test Koç',
    'Koç Notu',
    'Paylaşım testi.'
);

SELECT
    COUNT(*) = 2 AS shared_user_can_add
FROM public.notebook_pages
WHERE notebook_id =
    current_setting('test.notebook_id')::uuid;

RESET ROLE;

-- İlgisiz kullanıcıya geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.other_id'),
    true
);

SET LOCAL ROLE authenticated;

SELECT
    COUNT(*) = 0 AS unauthorized_read_blocked
FROM public.notebooks
WHERE id = current_setting('test.notebook_id')::uuid;

SELECT
    COUNT(*) = 0 AS unauthorized_pages_blocked
FROM public.notebook_pages
WHERE notebook_id =
    current_setting('test.notebook_id')::uuid;

RESET ROLE;

-- Defter sahibi paylaşımı iptal etsin
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.owner_id'),
    true
);

SET LOCAL ROLE authenticated;

UPDATE public.notebooks
SET
    is_shared = false,
    shared_with_id = NULL,
    shared_with_name = NULL
WHERE id = current_setting('test.notebook_id')::uuid;

RESET ROLE;

-- Eski paylaşılan kullanıcıya geç
SELECT set_config(
    'request.jwt.claim.sub',
    current_setting('test.shared_id'),
    true
);

SET LOCAL ROLE authenticated;

SELECT
    COUNT(*) = 0 AS revoked_access_blocked
FROM public.notebook_pages
WHERE notebook_id =
    current_setting('test.notebook_id')::uuid;

RESET ROLE;

ROLLBACK;
BEGIN;

REVOKE SELECT ON public.arena_answers
FROM authenticated;

-- 1. Yarışma oluşturma

CREATE OR REPLACE FUNCTION public.arena_create_match(
    p_title text,
    p_category text,
    p_count integer
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_match uuid;
    v_count integer;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Yönetici yetkisi gerekli';
    END IF;

    IF p_count IS NULL
       OR p_count NOT IN (10,20,50)
       OR p_title IS NULL
       OR length(trim(p_title)) NOT BETWEEN 1 AND 100
       OR p_category IS NULL
       OR length(trim(p_category)) NOT BETWEEN 1 AND 100
    THEN
        RAISE EXCEPTION 'Geçersiz yarışma bilgileri';
    END IF;

    INSERT INTO public.arena_matches (
        title, category, created_by,
        mode, question_count, status
    )
    VALUES (
        trim(p_title), trim(p_category), auth.uid(),
        'global', p_count, 'waiting'
    )
    RETURNING id INTO v_match;

    INSERT INTO public.arena_match_questions (
        match_id, question_id, position,
        question_text, options, correct_option
    )
    SELECT
        v_match,
        q.id,
        row_number() OVER ()::integer,
        q.title,
        q.payload->'options',
        (q.payload->>'correct_option')::integer
    FROM (
        SELECT id, title, payload
        FROM public.educational_content
        WHERE module = 'arena'
        AND is_published = true
        AND (
            category = p_category
            OR p_category = 'all'
        )
        AND CASE
            WHEN jsonb_typeof(payload->'options') = 'array'
            THEN jsonb_array_length(payload->'options') = 4
            ELSE false
        END
        AND payload->>'correct_option' IN ('0','1','2','3')
        ORDER BY random()
        LIMIT p_count
    ) q;

    GET DIAGNOSTICS v_count = ROW_COUNT;

    IF v_count <> p_count THEN
        RAISE EXCEPTION 'Yeterli sayıda geçerli soru yok';
    END IF;

    RETURN v_match;
END;
$$;


-- 2. Yarışmaya katılma

CREATE OR REPLACE FUNCTION public.arena_join_match(
    p_match uuid,
    p_nickname text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_id uuid;
    v_match public.arena_matches%ROWTYPE;
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role IN ('student','qa_student')
    ) THEN
        RAISE EXCEPTION 'Öğrenci hesabı gerekli';
    END IF;

    IF p_nickname IS NULL
       OR length(trim(p_nickname)) NOT BETWEEN 2 AND 30
    THEN
        RAISE EXCEPTION 'Geçersiz takma ad';
    END IF;

    SELECT * INTO v_match
    FROM public.arena_matches
    WHERE id = p_match
    FOR UPDATE;

    IF NOT FOUND
       OR v_match.mode <> 'global'
       OR v_match.status <> 'waiting'
    THEN
        RAISE EXCEPTION 'Yarışmaya katılım kapalı';
    END IF;

    INSERT INTO public.arena_participants (
        match_id, user_id, nickname
    )
    VALUES (
        p_match, auth.uid(), trim(p_nickname)
    )
    ON CONFLICT (match_id, user_id) DO NOTHING
    RETURNING id INTO v_id;

    IF v_id IS NULL THEN
        SELECT id INTO v_id
        FROM public.arena_participants
        WHERE match_id = p_match
        AND user_id = auth.uid();
    END IF;

    RETURN v_id;
END;
$$;


-- 3. Yarışmayı başlatma

CREATE OR REPLACE FUNCTION public.arena_start_match(
    p_match uuid,
    p_minutes integer DEFAULT 10
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
        AND role = 'admin'
    ) THEN
        RAISE EXCEPTION 'Yetkisiz işlem';
    END IF;

    IF p_minutes IS NULL
       OR p_minutes NOT BETWEEN 1 AND 60
    THEN
        RAISE EXCEPTION 'Geçersiz süre';
    END IF;

    UPDATE public.arena_matches
    SET status = 'active',
        starts_at = clock_timestamp(),
        ends_at = clock_timestamp()
            + make_interval(mins => p_minutes)
    WHERE id = p_match
    AND created_by = auth.uid()
    AND mode = 'global'
    AND status = 'waiting';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Yarışma başlatılamadı';
    END IF;
END;
$$;


-- 4. Soruları doğru cevap olmadan getirme

CREATE OR REPLACE FUNCTION public.arena_get_questions(
    p_match uuid
)
RETURNS TABLE (
    question_id uuid,
    "position" integer,
    question_text text,
    options jsonb
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM public.arena_participants p
        JOIN public.arena_matches m
          ON m.id = p.match_id
        WHERE p.match_id = p_match
        AND p.user_id = auth.uid()
        AND m.mode = 'global'
        AND m.status = 'active'
        AND clock_timestamp() >= m.starts_at
        AND clock_timestamp() < m.ends_at
    ) THEN
        RAISE EXCEPTION 'Yarışmaya erişilemiyor';
    END IF;

    RETURN QUERY
    SELECT q.question_id,
           q.position,
           q.question_text,
           q.options
    FROM public.arena_match_questions q
    WHERE q.match_id = p_match
    ORDER BY q.position;
END;
$$;


-- 5. Cevap doğrulama ve güvenli puanlama

CREATE OR REPLACE FUNCTION public.arena_submit_answer(
    p_match uuid,
    p_question uuid,
    p_option integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_participant uuid;
    v_correct integer;
    v_match public.arena_matches%ROWTYPE;
    v_inserted integer;
BEGIN
    IF p_option IS NULL
       OR p_option NOT BETWEEN 0 AND 3
    THEN
        RAISE EXCEPTION 'Geçersiz cevap';
    END IF;

    SELECT * INTO v_match
    FROM public.arena_matches
    WHERE id = p_match
    FOR SHARE;

    IF NOT FOUND
       OR v_match.mode <> 'global'
       OR v_match.status <> 'active'
       OR clock_timestamp() < v_match.starts_at
       OR clock_timestamp() >= v_match.ends_at
    THEN
        RAISE EXCEPTION 'Yarışma aktif değil';
    END IF;

    SELECT id INTO v_participant
    FROM public.arena_participants
    WHERE match_id = p_match
    AND user_id = auth.uid()
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Katılım kaydı bulunamadı';
    END IF;

    IF clock_timestamp() >= v_match.ends_at THEN
        RAISE EXCEPTION 'Yarışma süresi doldu';
    END IF;

    SELECT correct_option INTO v_correct
    FROM public.arena_match_questions
    WHERE match_id = p_match
    AND question_id = p_question;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Geçersiz soru';
    END IF;

    INSERT INTO public.arena_answers (
        participant_id,
        question_id,
        selected_option,
        is_correct
    )
    VALUES (
        v_participant,
        p_question,
        p_option,
        p_option = v_correct
    )
    ON CONFLICT (
        participant_id, question_id
    ) DO NOTHING;

    GET DIAGNOSTICS v_inserted = ROW_COUNT;

    IF v_inserted = 0 THEN
        RAISE EXCEPTION 'Bu soru zaten cevaplandı';
    END IF;

    IF p_option = v_correct THEN
        UPDATE public.arena_participants
        SET score = score + 10
        WHERE id = v_participant;
    END IF;
END;
$$;


-- 6. Yarışma sonuçları

CREATE OR REPLACE FUNCTION public.arena_leaderboard(
    p_match uuid
)
RETURNS TABLE (
    ranking bigint,
    nickname text,
    score integer
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Giriş gerekli';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM public.arena_matches m
        WHERE m.id = p_match
        AND m.mode = 'global'
        AND (
            m.status = 'finished'
            OR (
                m.status = 'active'
                AND clock_timestamp() >= m.ends_at
            )
        )
    ) THEN
        RAISE EXCEPTION 'Sonuçlar henüz hazır değil';
    END IF;

    RETURN QUERY
    SELECT
        rank() OVER (ORDER BY p.score DESC),
        p.nickname,
        p.score
    FROM public.arena_participants p
    WHERE p.match_id = p_match
    ORDER BY p.score DESC, p.joined_at, p.id
    LIMIT 100;
END;
$$;


-- 7. Yarışmayı süre dolduktan sonra kapatma

CREATE OR REPLACE FUNCTION public.arena_finish_match(
    p_match uuid
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Giriş gerekli';
    END IF;

    UPDATE public.arena_matches
    SET status = 'finished'
    WHERE id = p_match
    AND mode = 'global'
    AND status = 'active'
    AND ends_at <= clock_timestamp();
END;
$$;


-- 8. Fonksiyon erişim güvenliği

REVOKE ALL ON FUNCTION
    public.arena_create_match(text,text,integer),
    public.arena_join_match(uuid,text),
    public.arena_start_match(uuid,integer),
    public.arena_get_questions(uuid),
    public.arena_submit_answer(uuid,uuid,integer),
    public.arena_leaderboard(uuid),
    public.arena_finish_match(uuid)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION
    public.arena_create_match(text,text,integer),
    public.arena_join_match(uuid,text),
    public.arena_start_match(uuid,integer),
    public.arena_get_questions(uuid),
    public.arena_submit_answer(uuid,uuid,integer),
    public.arena_leaderboard(uuid),
    public.arena_finish_match(uuid)
TO authenticated;

COMMIT;
BEGIN;

CREATE TABLE public.arena_matches (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    title text NOT NULL,
    category text NOT NULL,
    created_by uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,
    mode text NOT NULL
        CHECK (mode IN ('global', 'classroom')),
    status text NOT NULL DEFAULT 'waiting'
        CHECK (status IN (
            'waiting', 'active', 'finished', 'cancelled'
        )),
    join_code text UNIQUE,
    question_count integer NOT NULL DEFAULT 20
        CHECK (question_count IN (10, 20, 50)),
    created_at timestamptz NOT NULL DEFAULT now(),
    starts_at timestamptz,
    ends_at timestamptz
);

CREATE TABLE public.arena_participants (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    match_id uuid NOT NULL
        REFERENCES public.arena_matches(id)
        ON DELETE CASCADE,
    user_id uuid NOT NULL
        REFERENCES public.profiles(id)
        ON DELETE CASCADE,
    nickname text NOT NULL
        CHECK (length(trim(nickname)) BETWEEN 2 AND 30),
    score integer NOT NULL DEFAULT 0
        CHECK (score >= 0),
    joined_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (match_id, user_id)
);

CREATE TABLE public.arena_answers (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    participant_id uuid NOT NULL
        REFERENCES public.arena_participants(id)
        ON DELETE CASCADE,
    question_id uuid NOT NULL
        REFERENCES public.educational_content(id),
    selected_option integer NOT NULL
        CHECK (selected_option BETWEEN 0 AND 3),
    is_correct boolean NOT NULL DEFAULT false,
    answered_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (participant_id, question_id)
);

ALTER TABLE public.arena_matches
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.arena_participants
ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.arena_answers
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON
    public.arena_matches,
    public.arena_participants,
    public.arena_answers
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON
    public.arena_matches,
    public.arena_participants,
    public.arena_answers
TO authenticated;

CREATE POLICY arena_participant_read_own
ON public.arena_participants
FOR SELECT TO authenticated
USING (user_id = auth.uid());

CREATE POLICY arena_match_read
ON public.arena_matches
FOR SELECT TO authenticated
USING (
    created_by = auth.uid()
    OR mode = 'global'
    OR EXISTS (
        SELECT 1
        FROM public.arena_participants p
        WHERE p.match_id = arena_matches.id
        AND p.user_id = auth.uid()
    )
);

CREATE POLICY arena_answer_read_own
ON public.arena_answers
FOR SELECT TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.arena_participants p
        WHERE p.id = arena_answers.participant_id
        AND p.user_id = auth.uid()
    )
);

COMMIT;
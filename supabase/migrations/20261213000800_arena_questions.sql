BEGIN;

CREATE TABLE public.arena_match_questions (
    match_id uuid NOT NULL
        REFERENCES public.arena_matches(id)
        ON DELETE CASCADE,

    question_id uuid NOT NULL
        REFERENCES public.educational_content(id)
        ON DELETE RESTRICT,

    position integer NOT NULL
        CHECK (position BETWEEN 1 AND 50),

    question_text text NOT NULL,

    options jsonb NOT NULL
        CHECK (
            CASE
                WHEN jsonb_typeof(options) = 'array'
                THEN jsonb_array_length(options) = 4
                ELSE false
            END
        ),

    correct_option integer NOT NULL
        CHECK (correct_option BETWEEN 0 AND 3),

    PRIMARY KEY (match_id, question_id),

    UNIQUE (match_id, position)
);

ALTER TABLE public.arena_match_questions
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.arena_match_questions
FROM PUBLIC, anon, authenticated;

CREATE INDEX IF NOT EXISTS idx_arena_participants_user
ON public.arena_participants(user_id);

CREATE INDEX IF NOT EXISTS idx_arena_matches_status
ON public.arena_matches(status);

COMMIT;
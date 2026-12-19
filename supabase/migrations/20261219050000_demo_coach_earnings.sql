BEGIN;

CREATE TABLE IF NOT EXISTS public.demo_coach_earnings (
    question_id uuid PRIMARY KEY
        REFERENCES public.questions(id) ON DELETE CASCADE,
    coach_id uuid NOT NULL REFERENCES public.profiles(id),
    student_id uuid NOT NULL REFERENCES public.profiles(id),
    amount_tl numeric(10,2) NOT NULL CHECK (amount_tl > 0),
    price_band text NOT NULL,
    bonus_applied boolean NOT NULL DEFAULT false,
    rating smallint CHECK (rating BETWEEN 1 AND 5),
    earned_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.demo_coach_earnings
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.demo_coach_earnings
FROM PUBLIC, anon, authenticated;

GRANT SELECT ON public.demo_coach_earnings
TO authenticated;

DROP POLICY IF EXISTS demo_earnings_read
ON public.demo_coach_earnings;

CREATE POLICY demo_earnings_read
ON public.demo_coach_earnings
FOR SELECT TO authenticated
USING (
    coach_id = auth.uid()
    OR student_id = auth.uid()
);

CREATE OR REPLACE FUNCTION public.ec57_award_demo_earning()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_length integer;
    v_amount numeric;
    v_band text;
    v_bonus boolean;
BEGIN
    IF auth.uid() IS NULL
       OR NEW.solver_id IS DISTINCT FROM auth.uid()
       OR OLD.solver_id IS NOT NULL
       OR NEW.user_id IS NULL
       OR NEW.user_id = auth.uid()
       OR NEW.status IS DISTINCT FROM U&'Cevapland\0131'
    THEN
        RETURN NEW;
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'qa_coach'
    ) THEN
        RETURN NEW;
    END IF;

    v_length := char_length(coalesce(NEW.question, ''));

    IF v_length >= 500 THEN
        v_amount := 12;
        v_band := 'advanced';
    ELSIF v_length >= 250 THEN
        v_amount := 8;
        v_band := 'hard';
    ELSIF v_length >= 80 OR NEW.image_url IS NOT NULL THEN
        v_amount := 5;
        v_band := 'medium';
    ELSE
        v_amount := 3;
        v_band := 'easy';
    END IF;

    IF NEW.branch IN ('Matematik', 'Geometri', 'Fizik') THEN
        v_amount := v_amount + 1;
    END IF;

    v_bonus := extract(
        hour FROM now() AT TIME ZONE 'Europe/Istanbul'
    ) BETWEEN 19 AND 22;

    IF v_bonus THEN
        v_amount := v_amount * 1.25;
    END IF;

    INSERT INTO public.demo_coach_earnings (
        question_id, coach_id, student_id,
        amount_tl, price_band, bonus_applied
    )
    VALUES (
        NEW.id, NEW.solver_id, NEW.user_id,
        round(v_amount, 2), v_band, v_bonus
    )
    ON CONFLICT (question_id) DO NOTHING;

    RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.ec57_award_demo_earning()
FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS ec57_demo_earning
ON public.questions;

CREATE TRIGGER ec57_demo_earning
AFTER UPDATE OF solver_id, status
ON public.questions
FOR EACH ROW
EXECUTE FUNCTION public.ec57_award_demo_earning();

CREATE OR REPLACE FUNCTION public.ec57_rate_solution(
    p_question_id uuid,
    p_rating integer
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
    IF auth.uid() IS NULL
       OR p_rating IS NULL
       OR p_rating NOT BETWEEN 1 AND 5
    THEN
        RAISE EXCEPTION 'Invalid rating.';
    END IF;

    UPDATE public.demo_coach_earnings
    SET rating = p_rating
    WHERE question_id = p_question_id
      AND student_id = auth.uid();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Solution not found.';
    END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.ec57_rate_solution(uuid, integer)
FROM PUBLIC, anon, authenticated;

GRANT EXECUTE ON FUNCTION public.ec57_rate_solution(uuid, integer)
TO authenticated;

CREATE OR REPLACE FUNCTION public.request_demo_payout()
RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
    RAISE EXCEPTION 'Payouts are disabled.'
        USING ERRCODE = '42501';
END;
$$;

REVOKE ALL ON FUNCTION public.request_demo_payout()
FROM PUBLIC, anon, authenticated;

REVOKE ALL ON public.payout_requests
FROM PUBLIC, anon, authenticated;

DROP POLICY IF EXISTS payout_owner_read
ON public.payout_requests;

COMMIT;

BEGIN;

CREATE TABLE public.exam_review_notes (
    exam_id bigint PRIMARY KEY
        REFERENCES public.exam_results(id) ON DELETE CASCADE,

    student_id uuid NOT NULL
        REFERENCES public.profiles(id) ON DELETE CASCADE,

    note text NOT NULL DEFAULT ''
        CHECK (length(note) <= 4000),

    color text NOT NULL DEFAULT 'default'
        CHECK (
            color IN (
                'default','blue','green',
                'amber','purple','red'
            )
        ),

    updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.exam_review_notes
ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.exam_review_notes
FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE
ON public.exam_review_notes TO authenticated;

CREATE POLICY exam_note_select
ON public.exam_review_notes
FOR SELECT TO authenticated
USING (student_id = auth.uid());

CREATE POLICY exam_note_insert
ON public.exam_review_notes
FOR INSERT TO authenticated
WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (
        SELECT 1
        FROM public.exam_results e
        WHERE e.id = exam_id
        AND e.student_id = auth.uid()
    )
);

CREATE POLICY exam_note_update
ON public.exam_review_notes
FOR UPDATE TO authenticated
USING (student_id = auth.uid())
WITH CHECK (
    student_id = auth.uid()
    AND EXISTS (
        SELECT 1
        FROM public.exam_results e
        WHERE e.id = exam_id
        AND e.student_id = auth.uid()
    )
);

CREATE POLICY exam_note_delete
ON public.exam_review_notes
FOR DELETE TO authenticated
USING (student_id = auth.uid());

COMMIT;

BEGIN;
CREATE TABLE public.mentor_applications (
 mentor_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 expertise text NOT NULL CHECK (length(trim(expertise)) BETWEEN 3 AND 500),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected'))
);
CREATE TABLE public.mentor_requests (
 student_id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 goal text NOT NULL CHECK(length(trim(goal)) BETWEEN 3 AND 500),
 mentor_id uuid REFERENCES public.mentor_applications(mentor_id) ON DELETE SET NULL,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.mentor_meetings (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 student_id uuid NOT NULL REFERENCES public.mentor_requests(student_id) ON DELETE CASCADE,
 starts_at timestamptz NOT NULL,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','confirmed','declined')),
 UNIQUE(student_id,starts_at)
);
CREATE TABLE public.learning_cards (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 subject text NOT NULL CHECK(length(trim(subject)) BETWEEN 1 AND 100),
 prompt text NOT NULL CHECK(length(trim(prompt)) BETWEEN 1 AND 2000),
 answer text NOT NULL CHECK(length(trim(answer)) BETWEEN 1 AND 3000),
 kind text NOT NULL DEFAULT 'flashcard' CHECK(kind IN ('flashcard','mistake')),
 stage integer NOT NULL DEFAULT 0 CHECK(stage BETWEEN 0 AND 5),
 due_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.mentor_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mentor_meetings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.learning_cards ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.mentor_applications,public.mentor_requests,public.mentor_meetings,public.learning_cards FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.mentor_applications,public.mentor_requests,public.mentor_meetings TO authenticated;
GRANT INSERT(mentor_id,expertise) ON public.mentor_applications TO authenticated;
GRANT INSERT(student_id,goal) ON public.mentor_requests TO authenticated;
GRANT INSERT(student_id,starts_at) ON public.mentor_meetings TO authenticated;
GRANT UPDATE(status) ON public.mentor_meetings TO authenticated;
GRANT SELECT,INSERT,DELETE ON public.learning_cards TO authenticated;
GRANT UPDATE(subject,prompt,answer,kind,stage,due_at) ON public.learning_cards TO authenticated;
CREATE POLICY mentor_application_read ON public.mentor_applications FOR SELECT TO authenticated USING(mentor_id=auth.uid());
CREATE POLICY mentor_application_insert ON public.mentor_applications FOR INSERT TO authenticated WITH CHECK(mentor_id=auth.uid() AND status='pending' AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role IN ('teacher','tutor','qa_coach','coach')));
CREATE POLICY mentor_request_read ON public.mentor_requests FOR SELECT TO authenticated USING(student_id=auth.uid() OR (mentor_id=auth.uid() AND EXISTS(SELECT 1 FROM public.mentor_applications a WHERE a.mentor_id=auth.uid() AND a.status='approved')));
CREATE POLICY mentor_request_insert ON public.mentor_requests FOR INSERT TO authenticated WITH CHECK(student_id=auth.uid() AND mentor_id IS NULL AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role IN ('student','qa_student')));
CREATE POLICY mentor_meeting_read ON public.mentor_meetings FOR SELECT TO authenticated USING(EXISTS(SELECT 1 FROM public.mentor_requests r WHERE r.student_id=mentor_meetings.student_id AND r.mentor_id IS NOT NULL AND (r.student_id=auth.uid() OR r.mentor_id=auth.uid())));
CREATE POLICY mentor_meeting_insert ON public.mentor_meetings FOR INSERT TO authenticated WITH CHECK(student_id=auth.uid() AND status='pending' AND starts_at>now() AND EXISTS(SELECT 1 FROM public.mentor_requests r WHERE r.student_id=auth.uid() AND r.mentor_id IS NOT NULL));
CREATE POLICY mentor_meeting_update ON public.mentor_meetings FOR UPDATE TO authenticated USING(status='pending' AND EXISTS(SELECT 1 FROM public.mentor_requests r WHERE r.student_id=mentor_meetings.student_id AND r.mentor_id=auth.uid())) WITH CHECK(status IN ('confirmed','declined') AND EXISTS(SELECT 1 FROM public.mentor_requests r WHERE r.student_id=mentor_meetings.student_id AND r.mentor_id=auth.uid()));
CREATE POLICY learning_card_own ON public.learning_cards FOR ALL TO authenticated USING(student_id=auth.uid() AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role IN ('student','qa_student'))) WITH CHECK(student_id=auth.uid() AND EXISTS(SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role IN ('student','qa_student')));
COMMIT;

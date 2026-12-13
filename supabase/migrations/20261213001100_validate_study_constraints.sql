BEGIN;

ALTER TABLE public.study_sessions
VALIDATE CONSTRAINT study_sessions_minutes_check;

ALTER TABLE public.study_sessions
VALIDATE CONSTRAINT study_sessions_source_check;

ALTER TABLE public.study_sessions
VALIDATE CONSTRAINT study_sessions_subject_check;

COMMIT;

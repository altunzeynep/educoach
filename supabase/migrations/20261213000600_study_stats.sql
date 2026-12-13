BEGIN;

ALTER TABLE public.study_sessions
ADD COLUMN IF NOT EXISTS subject text
NOT NULL DEFAULT 'Genel';

ALTER TABLE public.study_sessions
ADD COLUMN IF NOT EXISTS source text
NOT NULL DEFAULT 'pomodoro';

ALTER TABLE public.study_sessions
ADD COLUMN IF NOT EXISTS study_date date;

ALTER TABLE public.study_sessions
ADD CONSTRAINT study_sessions_source_check
CHECK (source IN ('pomodoro', 'manual'))
NOT VALID;

ALTER TABLE public.study_sessions
ADD CONSTRAINT study_sessions_minutes_check
CHECK (minutes BETWEEN 1 AND 1440)
NOT VALID;

ALTER TABLE public.study_sessions
ADD CONSTRAINT study_sessions_subject_check
CHECK (length(trim(subject)) BETWEEN 1 AND 100)
NOT VALID;

CREATE INDEX IF NOT EXISTS idx_study_sessions_student_date
ON public.study_sessions (student_id, study_date);

COMMIT;

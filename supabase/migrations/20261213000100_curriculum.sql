BEGIN;
CREATE TABLE public.curriculum_topics (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 track text NOT NULL CHECK (track IN ('LGS','TYT','AYT','YDT')),
 subject text NOT NULL CHECK (length(trim(subject)) BETWEEN 1 AND 100),
 title text NOT NULL CHECK (length(trim(title)) BETWEEN 1 AND 200),
 sort_order integer NOT NULL DEFAULT 0,
 UNIQUE(track,subject,title)
);
CREATE TABLE public.curriculum_progress (
 student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
 topic_id uuid NOT NULL REFERENCES public.curriculum_topics(id) ON DELETE CASCADE,
 status text NOT NULL CHECK (status IN ('learning','practicing','completed','review')),
 PRIMARY KEY(student_id,topic_id)
);
ALTER TABLE public.curriculum_topics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.curriculum_progress ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.curriculum_topics,public.curriculum_progress FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.curriculum_topics TO authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.curriculum_progress TO authenticated;
CREATE POLICY curriculum_read ON public.curriculum_topics FOR SELECT TO authenticated USING (true);
CREATE POLICY curriculum_own ON public.curriculum_progress FOR ALL TO authenticated
 USING (student_id=auth.uid() AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role IN ('student','qa_student')))
 WITH CHECK (student_id=auth.uid() AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id=auth.uid() AND p.role IN ('student','qa_student')));
-- Illustrative starter data, not an official or exhaustive exam syllabus.
INSERT INTO public.curriculum_topics(track,subject,title,sort_order) VALUES
 ('LGS','Matematik','Çarpanlar ve Katlar',1),('LGS','Matematik','Üslü İfadeler',2),('LGS','Türkçe','Paragraf',1),('LGS','Fen Bilimleri','Mevsimler ve İklim',1),
 ('TYT','Matematik','Temel Kavramlar',1),('TYT','Matematik','Problemler',2),('TYT','Türkçe','Paragraf',1),('TYT','Coğrafya','Harita Bilgisi',1),
 ('AYT','Matematik','Fonksiyonlar',1),('AYT','Matematik','Trigonometri',2),('AYT','Fizik','Vektörler',1),('YDT','İngilizce','Vocabulary',1),('YDT','İngilizce','Reading',2);
COMMIT;

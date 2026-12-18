-- EduCoach: teacher-published, class-scoped individual exams.
-- Additive migration; existing Arena data remains untouched.
begin;
create table if not exists public.ec54_class_exams (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.teacher_classes(id) on delete cascade,
  teacher_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  questions jsonb not null check (jsonb_typeof(questions) = 'array'),
  opened_at timestamptz not null default now(),
  closed_at timestamptz
);
create table if not exists public.ec54_class_exam_attempts (
  exam_id uuid not null references public.ec54_class_exams(id) on delete cascade,
  student_id uuid not null references public.profiles(id) on delete cascade,
  score integer not null check (score >= 0),
  total integer not null check (total > 0 and score <= total),
  submitted_at timestamptz not null default now(),
  primary key(exam_id, student_id)
);
create index if not exists ec54_class_exams_class_idx on public.ec54_class_exams(class_id);
alter table public.ec54_class_exams enable row level security;
alter table public.ec54_class_exam_attempts enable row level security;
revoke all on public.ec54_class_exams, public.ec54_class_exam_attempts from public, anon, authenticated;

create or replace function public.ec54_class_exam(
  p_action text, p_exam uuid default null, p_class uuid default null,
  p_title text default null, p_questions jsonb default null, p_answers jsonb default null
) returns jsonb
language plpgsql security definer set search_path = ''
as $func$
declare
  me uuid := auth.uid();
  teacher boolean;
  exam public.ec54_class_exams%rowtype;
  q jsonb;
  opt jsonb;
  idx integer;
  n integer;
  points integer := 0;
  result jsonb;
begin
  if me is null then raise exception 'Giriş yapmalısın.'; end if;
  select coalesce(p.role='teacher' or 'teacher'=any(p.roles),false)
    into teacher from public.profiles p where p.id=me;
  if p_action in ('teacher_list','publish','close','results') then
    if teacher is distinct from true then raise exception 'Öğretmen hesabı gerekli.'; end if;
    if p_action='teacher_list' then
      return jsonb_build_object(
        'classes',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.class_name) order by c.class_name)
          from public.teacher_classes c where c.teacher_id=me),'[]'::jsonb),
        'exams',coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'title',e.title,'class_name',c.class_name,
          'count',jsonb_array_length(e.questions),'closed',e.closed_at is not null,
          'submitted',(select count(*) from public.ec54_class_exam_attempts a where a.exam_id=e.id))
          order by e.opened_at desc)
          from public.ec54_class_exams e join public.teacher_classes c on c.id=e.class_id
          where e.teacher_id=me and c.teacher_id=me),'[]'::jsonb));
    elsif p_action='publish' then
      if not exists(select 1 from public.teacher_classes c where c.id=p_class and c.teacher_id=me) then
        raise exception 'Bu sınıf sana ait değil.';
      end if;
      if p_title is null or char_length(btrim(p_title)) not between 1 and 100 then raise exception 'Sınav adı gerekli.'; end if;
      if p_questions is null or jsonb_typeof(p_questions) is distinct from 'array' then raise exception 'Soru listesi gerekli.'; end if;
      n:=jsonb_array_length(p_questions);
      if n not between 1 and 50 then raise exception '1–50 soru ekle.'; end if;
      for q in select value from jsonb_array_elements(p_questions) loop
        if jsonb_typeof(q) is distinct from 'object'
           or jsonb_typeof(q->'text') is distinct from 'string'
           or char_length(btrim(q->>'text')) not between 1 and 1000
           or jsonb_typeof(q->'options') is distinct from 'array'
           or jsonb_typeof(q->'correct') is distinct from 'number'
           or (q->>'correct') !~ '^[0-3]$' then raise exception 'Geçersiz soru.'; end if;
        if jsonb_array_length(q->'options') <> 4 then raise exception 'Her soruda dört seçenek olmalı.'; end if;
        for opt in select value from jsonb_array_elements(q->'options') loop
          if jsonb_typeof(opt) is distinct from 'string' or char_length(btrim(opt#>>'{}')) not between 1 and 300 then
            raise exception 'Seçenekler boş olamaz.';
          end if;
        end loop;
        if (select count(distinct lower(btrim(value))) from jsonb_array_elements_text(q->'options'))<>4 then
          raise exception 'Seçenekler birbirinden farklı olmalı.';
        end if;
      end loop;
      insert into public.ec54_class_exams(class_id,teacher_id,title,questions)
      values(p_class,me,btrim(p_title),p_questions) returning id into p_exam;
      return jsonb_build_object('id',p_exam);
    else
      select e.* into exam from public.ec54_class_exams e
      where e.id=p_exam and e.teacher_id=me and exists(select 1 from public.teacher_classes c where c.id=e.class_id and c.teacher_id=me)
      for update;
      if not found then raise exception 'Sınav bulunamadı.'; end if;
      if p_action='close' then
        update public.ec54_class_exams set closed_at=coalesce(closed_at,now()) where id=p_exam;
        return jsonb_build_object('closed',true);
      end if;
      return coalesce((select jsonb_agg(jsonb_build_object('name',p.full_name,'score',a.score,'total',a.total,'submitted_at',a.submitted_at)
          order by a.score desc,a.submitted_at)
        from public.ec54_class_exam_attempts a join public.profiles p on p.id=a.student_id
        where a.exam_id=p_exam),'[]'::jsonb);
    end if;
  elsif p_action='student_list' then
    return coalesce((select jsonb_agg(jsonb_build_object('id',e.id,'title',e.title,'class_name',c.class_name,
      'teacher_name',p.full_name,'count',jsonb_array_length(e.questions),'closed',e.closed_at is not null,
      'score',a.score,'total',a.total) order by e.opened_at desc)
      from public.ec54_class_exams e join public.teacher_classes c on c.id=e.class_id and c.teacher_id=e.teacher_id
      join public.profiles p on p.id=e.teacher_id
      left join public.ec54_class_exam_attempts a on a.exam_id=e.id and a.student_id=me
      where exists(select 1 from public.class_members m where m.class_id=e.class_id and m.student_id=me)),'[]'::jsonb);
  elsif p_action in ('start','submit') then
    select e.* into exam from public.ec54_class_exams e
      where e.id=p_exam and exists(select 1 from public.teacher_classes c where c.id=e.class_id and c.teacher_id=e.teacher_id)
      and exists(select 1 from public.class_members m where m.class_id=e.class_id and m.student_id=me)
      for update;
    if not found then raise exception 'Bu sınava erişimin yok.'; end if;
    select jsonb_build_object('score',a.score,'total',a.total) into result
      from public.ec54_class_exam_attempts a where a.exam_id=p_exam and a.student_id=me;
    if found then
      if p_action='submit' then return result; end if;
      raise exception 'Bu sınavı zaten tamamladın.';
    end if;
    if exam.closed_at is not null then raise exception 'Sınav kapatılmış.'; end if;
    n:=jsonb_array_length(exam.questions);
    if p_action='start' then
      return jsonb_build_object('title',exam.title,'questions',
        (select jsonb_agg(jsonb_build_object('text',v->>'text','options',v->'options') order by ord)
          from jsonb_array_elements(exam.questions) with ordinality as t(v,ord)));
    end if;
    if p_answers is null or jsonb_typeof(p_answers) is distinct from 'array' then raise exception 'Yanıtlar gerekli.'; end if;
    if jsonb_array_length(p_answers)<>n then raise exception 'Tüm soruları cevapla.'; end if;
    for idx in 0..n-1 loop
      if jsonb_typeof(p_answers->idx) is distinct from 'number' or (p_answers->>idx) !~ '^[0-3]$' then
        raise exception 'Geçersiz yanıt.';
      end if;
      if (p_answers->>idx)::integer=(exam.questions->idx->>'correct')::integer then points:=points+1; end if;
    end loop;
    insert into public.ec54_class_exam_attempts(exam_id,student_id,score,total) values(p_exam,me,points,n);
    return jsonb_build_object('score',points,'total',n);
  else
    raise exception 'Geçersiz işlem.';
  end if;
end;
$func$;
revoke all on function public.ec54_class_exam(text,uuid,uuid,text,jsonb,jsonb) from public, anon;
grant execute on function public.ec54_class_exam(text,uuid,uuid,text,jsonb,jsonb) to authenticated;
commit;

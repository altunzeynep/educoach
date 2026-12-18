-- App56: authenticated school/QA student -> shared QA pool;
-- coach-owned introduction and branches. Private school messages stay private.
begin;
create or replace function public.ec56_qa_post(p_branch text,p_grade text,p_text text,p_image text default null)
returns uuid language plpgsql security definer set search_path='' as $f$
declare me uuid:=auth.uid(); prof public.profiles%rowtype; new_id uuid;
begin
  select * into prof from public.profiles where id=me;
  if not found or prof.role not in ('student','qa_student') then raise exception 'Öğrenci hesabı gerekli.'; end if;
  if p_branch is null or p_branch not in ('Matematik','Geometri','Fizik','Kimya','Biyoloji','Türkçe / Edebiyat','Tarih','Coğrafya','İngilizce','Fen Bilimleri','Türkçe') then raise exception 'Geçerli bir branş seç.'; end if;
  if p_grade is null or char_length(btrim(p_grade)) not between 1 and 80 then raise exception 'Sınav düzeyi gerekli.'; end if;
  if char_length(coalesce(p_text,''))>4000 then raise exception 'Soru en fazla 4000 karakter olabilir.'; end if;
  if p_image is not null and (p_image !~ '^[0-9a-fA-F-]{36}/[A-Za-z0-9._-]+$' or split_part(p_image,'/',1)<>me::text) then raise exception 'Görsel yalnızca kendi hesabından yüklenebilir.'; end if;
  if nullif(btrim(coalesce(p_text,'')),'') is null and p_image is null then raise exception 'Soru metni veya fotoğraf ekle.'; end if;
  insert into public.questions(user_id,student_name,subject,branch,grade_level,question,image_url,status,solver_id,answer,answer_image_url)
  values(me,prof.full_name,p_branch,p_branch,btrim(p_grade),coalesce(nullif(btrim(p_text),''),p_branch||' fotoğraflı soru'),p_image,'Bekliyor',null,null,null)
  returning id into new_id;
  return new_id;
end;$f$;

create or replace function public.ec56_coach_profile(p_bio text,p_education text,p_branches text[])
returns jsonb language plpgsql security definer set search_path='' as $f$
declare me uuid:=auth.uid(); p public.profiles%rowtype; b text; clean text[];
begin
  select * into p from public.profiles where id=me;
  if not found or p.role is distinct from 'qa_coach' then raise exception 'Koç hesabı gerekli.'; end if;
  if char_length(coalesce(p_bio,''))>1000 or char_length(coalesce(p_education,''))>200 then raise exception 'Tanıtım veya eğitim bilgisi çok uzun.'; end if;
  if p_branches is null or cardinality(p_branches) not between 1 and 11 then raise exception 'En az bir branş seç.'; end if;
  foreach b in array p_branches loop
    if b is null or b not in ('Matematik','Geometri','Fizik','Kimya','Biyoloji','Türkçe / Edebiyat','Tarih','Coğrafya','İngilizce','Fen Bilimleri','Türkçe') then raise exception 'Geçersiz branş.'; end if;
  end loop;
  select array_agg(distinct x order by x) into clean from unnest(p_branches) as t(x);
  update public.profiles set bio=btrim(coalesce(p_bio,'')),education_info=btrim(coalesce(p_education,'')),coach_branches=clean,branches=array_to_string(clean,', ')
    where id=me and role='qa_coach' returning * into p;
  if not found then raise exception 'Koç hesabı gerekli.'; end if;
  return jsonb_build_object('bio',p.bio,'education_info',p.education_info,'coach_branches',p.coach_branches,'branches',p.branches);
end;$f$;

-- Only a student whose question this coach solved may request that coach's intro.
create or replace function public.ec56_coach_intro(p_question uuid)
returns jsonb language plpgsql security definer set search_path='' as $f$
declare me uuid:=auth.uid(); result jsonb;
begin
  if me is null then raise exception 'Giriş gerekli.'; end if;
  select jsonb_build_object('name',p.full_name,'bio',p.bio,'education',p.education_info,'branches',coalesce(p.coach_branches,array[]::text[]))
    into result from public.questions q join public.profiles p on p.id=q.solver_id
    where q.id=p_question and q.user_id=me and q.status='Cevaplandı' and p.role='qa_coach';
  if result is null then raise exception 'Bu koç profiline erişimin yok.'; end if;
  return result;
end;$f$;
revoke all on function public.ec56_qa_post(text,text,text,text) from public,anon;
revoke all on function public.ec56_coach_profile(text,text,text[]) from public,anon;
revoke all on function public.ec56_coach_intro(uuid) from public,anon;
grant execute on function public.ec56_qa_post(text,text,text,text) to authenticated;
grant execute on function public.ec56_coach_profile(text,text,text[]) to authenticated;
grant execute on function public.ec56_coach_intro(uuid) to authenticated;
-- Existing question RLS is intentionally not broadened.
commit;

-- ساينساوي — Supabase schema
-- شغّل الملف ده مرة واحدة في SQL Editor داخل مشروع Supabase مستقل خاص بساينساوي.
-- ملحوظة: BGE-M3 بينتج embeddings بأبعاد 1024، فعمود chunks.embedding مضبوط على 1024.

create extension if not exists vector;
create extension if not exists pgcrypto;

-- ---------- الجداول ----------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  cohort text,
  department text,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  status text not null default 'draft' check (status in ('draft','review','published','archived')),
  is_free boolean not null default true,
  price_egp numeric(10,2),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  summary text,
  body text,
  status text not null default 'draft' check (status in ('draft','review','published','archived')),
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  title text not null,
  source_type text not null default 'upload',
  storage_path text,
  page_count int,
  created_at timestamptz not null default now()
);

create table if not exists public.chunks (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  document_id uuid references public.documents(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  content text not null,
  page_number int,
  chunk_index int not null default 0,
  embedding vector(1024),
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  question text not null,
  choices jsonb not null,
  correct_index int not null,
  explanation text,
  status text not null default 'draft' check (status in ('draft','review','published','archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.flashcards (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete set null,
  front text not null,
  back text not null,
  status text not null default 'draft' check (status in ('draft','review','published','archived')),
  created_at timestamptz not null default now()
);

create table if not exists public.enrollments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active' check (status in ('active','expired','revoked')),
  created_at timestamptz not null default now(),
  unique (user_id, course_id)
);

create table if not exists public.progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid references public.courses(id) on delete cascade,
  lesson_id uuid references public.lessons(id) on delete cascade,
  question_id uuid references public.questions(id) on delete cascade,
  flashcard_id uuid references public.flashcards(id) on delete cascade,
  completed boolean not null default false,
  correct boolean,
  updated_at timestamptz not null default now()
);

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  course_id uuid references public.courses(id) on delete set null,
  rating int check (rating between 1 and 5),
  message text,
  created_at timestamptz not null default now()
);

create table if not exists public.error_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  course_id uuid references public.courses(id) on delete set null,
  course_slug text,
  question text,
  answer text,
  status text not null default 'open' check (status in ('open','fixed','dismissed')),
  created_at timestamptz not null default now()
);

create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  course_id uuid references public.courses(id) on delete set null,
  action text not null default 'ask',
  created_at timestamptz not null default now()
);

-- أعمدة ربط مستقرة مع بيانات الموقع المحلية وملف seed
alter table public.lessons add column if not exists slug text;
alter table public.lessons add column if not exists source text;
alter table public.questions add column if not exists external_id text;
alter table public.questions add column if not exists topic text;
alter table public.questions add column if not exists tag text;
alter table public.flashcards add column if not exists external_id text;
alter table public.chunks add column if not exists heading text;
alter table public.chunks add column if not exists source_label text;
create unique index if not exists lessons_course_slug_uidx
  on public.lessons(course_id, slug) where slug is not null;
create unique index if not exists questions_course_external_uidx
  on public.questions(course_id, external_id) where external_id is not null;
create unique index if not exists flashcards_course_external_uidx
  on public.flashcards(course_id, external_id) where external_id is not null;

create index if not exists chunks_course_idx on public.chunks(course_id);
create index if not exists chunks_embedding_idx on public.chunks using hnsw (embedding vector_cosine_ops);
create index if not exists lessons_course_idx on public.lessons(course_id, sort_order);
create index if not exists questions_course_idx on public.questions(course_id, status);
create index if not exists flashcards_course_idx on public.flashcards(course_id, status);
create index if not exists usage_logs_user_day_idx on public.usage_logs(user_id, created_at desc);

-- ---------- بروفايل تلقائي عند إنشاء حساب ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data ->> 'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- بحث المقاطع لخدمة المساعد ----------
drop function if exists public.match_chunks(vector, uuid, int, float);
create function public.match_chunks(
  query_embedding vector(1024),
  match_course_id uuid,
  match_count int default 6,
  min_similarity float default 0.35
)
returns table (
  id uuid,
  content text,
  page_number int,
  lesson_id uuid,
  document_id uuid,
  lesson_title text,
  source_label text,
  similarity float
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.content, c.page_number, c.lesson_id, c.document_id,
         l.title as lesson_title,
         coalesce(c.source_label, l.source) as source_label,
         1 - (c.embedding <=> query_embedding) as similarity
  from public.chunks c
  left join public.lessons l on l.id = c.lesson_id
  where c.course_id = match_course_id
    and c.embedding is not null
    and 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit match_count;
$$;

-- الدالة دي للخادم بس (service role)، مش للواجهة العامة
revoke all on function public.match_chunks(vector, uuid, int, float) from public, anon, authenticated;
grant execute on function public.match_chunks(vector, uuid, int, float) to service_role;

-- ---------- حد يومي آمن (حجز ذري قبل تنفيذ الطلب) ----------
-- الخادم بينادي الدالة دي قبل أي طلب مدفوع الحصة؛ بترجع true لو الطلب
-- داخل الحد وبتسجله في نفس العملية، فمفيش سباق بين طلبات متزامنة.
create or replace function public.claim_daily_usage(
  p_user_id uuid,
  p_course_id uuid,
  p_action text,
  p_limit int
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  used int;
begin
  if p_user_id is null or p_limit is null or p_limit <= 0 then
    return false;
  end if;
  perform pg_advisory_xact_lock(hashtextextended(p_user_id::text || ':' || p_action, 0));
  select count(*) into used
  from public.usage_logs
  where user_id = p_user_id
    and action = p_action
    and (created_at at time zone 'Africa/Cairo')::date
        = (now() at time zone 'Africa/Cairo')::date;
  if used >= p_limit then
    return false;
  end if;
  insert into public.usage_logs (user_id, course_id, action)
  values (p_user_id, p_course_id, p_action);
  return true;
end;
$$;

revoke all on function public.claim_daily_usage(uuid, uuid, text, int) from public, anon, authenticated;
grant execute on function public.claim_daily_usage(uuid, uuid, text, int) to service_role;

-- ---------- Row Level Security ----------
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.documents enable row level security;
alter table public.chunks enable row level security;
alter table public.questions enable row level security;
alter table public.flashcards enable row level security;
alter table public.enrollments enable row level security;
alter table public.progress enable row level security;
alter table public.feedback enable row level security;
alter table public.error_reports enable row level security;
alter table public.usage_logs enable row level security;

-- المحتوى المنشور بس هو اللي يتشاف من الواجهة
drop policy if exists "published courses are public" on public.courses;
create policy "published courses are public" on public.courses
  for select using (status = 'published');

drop policy if exists "published lessons are public" on public.lessons;
create policy "published lessons are public" on public.lessons
  for select using (status = 'published');

drop policy if exists "published questions are public" on public.questions;
create policy "published questions are public" on public.questions
  for select using (status = 'published');

drop policy if exists "published flashcards are public" on public.flashcards;
create policy "published flashcards are public" on public.flashcards
  for select using (status = 'published');

-- documents وchunks: مفيش سياسات عامة، الوصول من الـBackend بمفتاح service role بس

drop policy if exists "own profile" on public.profiles;
create policy "own profile select" on public.profiles
  for select using (auth.uid() = id);
create policy "own profile insert" on public.profiles
  for insert with check (auth.uid() = id and is_admin = false);
create policy "own profile update" on public.profiles
  for update using (auth.uid() = id)
  with check (auth.uid() = id and is_admin = false);
-- ملحوظة: ترقية is_admin بتتعمل من لوحة Supabase أو بمفتاح service role بس.

drop policy if exists "own enrollments" on public.enrollments;
create policy "own enrollments" on public.enrollments
  for select using (auth.uid() = user_id);

drop policy if exists "own progress" on public.progress;
create policy "own progress" on public.progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- إدخال الآراء عبر الـWorker بس (service role) بحد معدل؛ مفيش إدخال مباشر من المتصفح.
drop policy if exists "insert feedback" on public.feedback;

drop policy if exists "own feedback" on public.feedback;
create policy "own feedback" on public.feedback
  for select using (auth.uid() = user_id);

-- إدخال بلاغات الأخطاء عبر الـWorker بس (service role) بحد معدل.
drop policy if exists "insert error reports" on public.error_reports;

drop policy if exists "own usage" on public.usage_logs;
create policy "own usage" on public.usage_logs
  for select using (auth.uid() = user_id);

-- ---------- Storage buckets ----------
-- course-files: ملفات المادة الأصلية (خاصة). course-assets: صور/رسومات منشورة (عامة للقراءة).
insert into storage.buckets (id, name, public)
values ('course-files', 'course-files', false),
       ('course-assets', 'course-assets', true)
on conflict (id) do nothing;

drop policy if exists "public read course assets" on storage.objects;
create policy "public read course assets" on storage.objects
  for select using (bucket_id = 'course-assets');
-- رفع وقراءة course-files من الـBackend بمفتاح service role بس، من غير سياسات عامة.

-- ---------- صلاحيات صريحة (RLS فوقها) ----------
grant usage on schema public to anon, authenticated;
revoke all on public.documents, public.chunks from anon, authenticated;
grant select on public.courses, public.lessons, public.questions, public.flashcards
  to anon, authenticated;
grant select, insert, update on public.profiles, public.progress to authenticated;
grant select on public.enrollments, public.usage_logs to authenticated;
revoke insert on public.feedback, public.error_reports from anon, authenticated;
grant select on public.feedback to authenticated;

-- ---------- ترقية جدول الأسئلة لبنك الأسئلة الموسع (628 سؤالًا) ----------
-- نفس محتوى supabase/upgrade-questions.sql، علشان اللي ينشئ مشروع جديد
-- من schema.sql يبقى جاهز، واللي عنده مشروع حي يشغّل ملف الترقية لوحده.
alter table public.questions add column if not exists type text not null default 'mcq';
alter table public.questions add column if not exists answer text;
alter table public.questions add column if not exists source text;
alter table public.questions add column if not exists difficulty text;
alter table public.questions add column if not exists doctor_pattern text;
alter table public.questions add column if not exists warning text;
alter table public.questions add column if not exists notes text;
alter table public.questions add column if not exists legibility text;

-- الأسئلة غير الاختيارية (إكمال/تصحيح كلمة/مقالي/رسم) مفيهاش correct_index
alter table public.questions alter column correct_index drop not null;
alter table public.questions alter column choices set default '[]'::jsonb;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'questions_type_check'
      and conrelid = 'public.questions'::regclass
  ) then
    alter table public.questions
      add constraint questions_type_check
      check (type in ('mcq', 'true-false', 'completion', 'correct-word', 'short-answer', 'diagram'));
  end if;
  if not exists (
    select 1 from pg_constraint
    where conname = 'questions_difficulty_check'
      and conrelid = 'public.questions'::regclass
  ) then
    alter table public.questions
      add constraint questions_difficulty_check
      check (difficulty is null or difficulty in ('easy', 'medium', 'hard'));
  end if;
end $$;

create index if not exists questions_course_type_idx
  on public.questions(course_id, type);
create index if not exists questions_course_difficulty_idx
  on public.questions(course_id, difficulty);

-- صلاحيات دور الخدمة (الخادم فقط؛ المفتاح السري لا يصل للمتصفح)
grant usage on schema public to service_role;
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
grant execute on all functions in schema public to service_role;
alter default privileges in schema public grant all privileges on tables to service_role;
alter default privileges in schema public grant all privileges on sequences to service_role;
alter default privileges in schema public grant execute on functions to service_role;


-- ---------- ترقية إكمال البيانات وصلاحيات الإدارة 2026-12-28 ----------
-- نفس محتوى supabase/upgrade-profile-admin-2026-12-28.sql علشان المشروع
-- الجديد من schema.sql يبقى كامل، والحي يشغّل ملف الترقية لوحده.
-- ساينساوي — ترقية إكمال بيانات الطالب وصلاحيات الإدارة (2026-12-28)
-- شغّل الملف ده كله مرة واحدة في Supabase Dashboard > SQL Editor
-- داخل مشروع fqvfufrmwgcmlmnxjmyf. الملف آمن لإعادة التشغيل (idempotent).
--
-- الإدارة الكاملة محصورة في إيميلين فقط:
--   shehab.ibrahim.a@gmail.com
--   sciencaawy@gmail.com
-- الطالب العادي يقرأ ويعدّل بياناته هو فقط، ولا يستطيع ترقية نفسه:
-- سياسات RLS + trigger بيمنع أي حساب غير الإيميلين من ضبط is_admin.
--
-- ملحوظة منفصلة عن SQL: تسجيل الدخول بجوجل يحتاج تفعيل مزوّد Google في
-- Authentication > Providers (Client ID/Secret من Google Cloud) وضبط
-- Site URL وRedirect URLs على عنوان الموقع. ده مش بيتم من SQL.

-- ---------- أعمدة بيانات الطالب الشاملة ----------
alter table public.profiles add column if not exists name_ar text;
alter table public.profiles add column if not exists name_en text;
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists whatsapp text;
alter table public.profiles add column if not exists university text;
alter table public.profiles add column if not exists university_other text;
alter table public.profiles add column if not exists faculty text;
alter table public.profiles add column if not exists faculty_other text;
alter table public.profiles add column if not exists academic_year text;
alter table public.profiles add column if not exists department_other text;
alter table public.profiles add column if not exists governorate text;
alter table public.profiles add column if not exists city text;
alter table public.profiles add column if not exists gender text;
alter table public.profiles add column if not exists birth_date date;
alter table public.profiles add column if not exists program_type text;
alter table public.profiles add column if not exists study_language text;
alter table public.profiles add column if not exists specialization text;
alter table public.profiles add column if not exists second_department text;
alter table public.profiles add column if not exists expected_graduation_year int;
alter table public.profiles add column if not exists alt_phone text;
alter table public.profiles add column if not exists telegram text;
alter table public.profiles add column if not exists how_heard text;
alter table public.profiles add column if not exists interests text;
alter table public.profiles add column if not exists notes text;
alter table public.profiles add column if not exists profile_completed_at timestamptz;
alter table public.profiles add column if not exists updated_at timestamptz not null default now();

-- تعبئة أولية من البيانات القديمة وحسابات الدخول (من غير ما نمسح أي حاجة)
update public.profiles p
set name_ar = coalesce(p.name_ar, p.full_name),
    academic_year = coalesce(p.academic_year, p.cohort),
    email = coalesce(p.email, u.email),
    is_admin = (lower(coalesce(u.email, '')) in
      ('shehab.ibrahim.a@gmail.com', 'sciencaawy@gmail.com'))
from auth.users u
where u.id = p.id;

-- قيود سلامة خفيفة (لا تمنع البيانات القديمة الناقصة من البقاء)
do $$
begin
  if not exists (select 1 from pg_constraint
                 where conname = 'profiles_whatsapp_check'
                   and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_whatsapp_check
      check (whatsapp is null or whatsapp ~ '^01[0125][0-9]{8}$');
  end if;
  if not exists (select 1 from pg_constraint
                 where conname = 'profiles_graduation_year_check'
                   and conrelid = 'public.profiles'::regclass) then
    alter table public.profiles add constraint profiles_graduation_year_check
      check (expected_graduation_year is null
             or expected_graduation_year between 2024 and 2045);
  end if;
end $$;

create index if not exists profiles_email_idx on public.profiles (lower(email));
create index if not exists profiles_university_year_idx
  on public.profiles (university, academic_year);

-- ---------- تعريف الإدارة بالإيميل (مصدر الحقيقة في RLS) ----------
create or replace function public.is_sciencawy_admin()
returns boolean
language sql
stable
set search_path = public
as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) in
    ('shehab.ibrahim.a@gmail.com', 'sciencaawy@gmail.com');
$$;
revoke all on function public.is_sciencawy_admin() from public;
grant execute on function public.is_sciencawy_admin() to authenticated;

-- بروفايل تلقائي عند إنشاء حساب (إيميل أو جوجل)، والإدارة بالإيميل فقط
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, name_ar, name_en, email, is_admin)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    case when coalesce(new.raw_user_meta_data ->> 'full_name',
                       new.raw_user_meta_data ->> 'name', '') ~ '[\u0600-\u06FF]'
         then coalesce(new.raw_user_meta_data ->> 'full_name',
                       new.raw_user_meta_data ->> 'name') end,
    case when coalesce(new.raw_user_meta_data ->> 'full_name',
                       new.raw_user_meta_data ->> 'name', '') !~ '[\u0600-\u06FF]'
         then coalesce(new.raw_user_meta_data ->> 'full_name',
                       new.raw_user_meta_data ->> 'name') end,
    new.email,
    lower(coalesce(new.email, '')) in
      ('shehab.ibrahim.a@gmail.com', 'sciencaawy@gmail.com')
  )
  on conflict (id) do update
    set email = excluded.email,
        is_admin = excluded.is_admin;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- منع ترقية النفس: أي مستخدم موثّق غير الإيميلين لا يقدر يضبط is_admin=true
-- لا لنفسه ولا لغيره. (service role من اللوحة/الخادم خارج auth.uid فيعدي.)
create or replace function public.guard_profile_admin_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_sciencawy_admin() then
    if new.is_admin is distinct from false then
      raise exception 'is_admin can only be set by Sciencawy admins';
    end if;
    -- الطالب ما يغيّرش إيميل بروفايله لغير إيميل حسابه
    if new.email is not null
       and lower(new.email) is distinct from lower(coalesce(auth.jwt() ->> 'email', '')) then
      raise exception 'profile email must match the login email';
    end if;
  end if;
  new.updated_at = now();
  if new.name_ar is not null then new.full_name = new.name_ar; end if;
  if new.academic_year is not null then new.cohort = new.academic_year; end if;
  return new;
end;
$$;

drop trigger if exists profiles_guard_admin_flag on public.profiles;
create trigger profiles_guard_admin_flag
  before insert or update on public.profiles
  for each row execute function public.guard_profile_admin_flag();

-- ---------- RLS: الطالب لبياناته، والإيميلان لكل حاجة ----------
alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.lessons enable row level security;
alter table public.documents enable row level security;
alter table public.chunks enable row level security;
alter table public.questions enable row level security;
alter table public.flashcards enable row level security;
alter table public.enrollments enable row level security;
alter table public.progress enable row level security;
alter table public.feedback enable row level security;
alter table public.error_reports enable row level security;
alter table public.usage_logs enable row level security;

-- profiles
drop policy if exists "own profile" on public.profiles;
drop policy if exists "own profile select" on public.profiles;
drop policy if exists "own profile insert" on public.profiles;
drop policy if exists "own profile update" on public.profiles;
drop policy if exists "admin profiles all" on public.profiles;
create policy "own profile select" on public.profiles
  for select using (auth.uid() = id or public.is_sciencawy_admin());
create policy "own profile insert" on public.profiles
  for insert with check (
    (auth.uid() = id and is_admin = false) or public.is_sciencawy_admin());
create policy "own profile update" on public.profiles
  for update using (auth.uid() = id or public.is_sciencawy_admin())
  with check (
    (auth.uid() = id and is_admin = false) or public.is_sciencawy_admin());
create policy "admin profiles delete" on public.profiles
  for delete using (public.is_sciencawy_admin());

-- المحتوى: المنشور عام للقراءة، والإدارة تدير كل الحالات
drop policy if exists "published courses are public" on public.courses;
create policy "published courses are public" on public.courses
  for select using (status = 'published' or public.is_sciencawy_admin());
drop policy if exists "admin courses write" on public.courses;
create policy "admin courses write" on public.courses
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());

drop policy if exists "published lessons are public" on public.lessons;
create policy "published lessons are public" on public.lessons
  for select using (status = 'published' or public.is_sciencawy_admin());
drop policy if exists "admin lessons write" on public.lessons;
create policy "admin lessons write" on public.lessons
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());

drop policy if exists "published questions are public" on public.questions;
create policy "published questions are public" on public.questions
  for select using (status = 'published' or public.is_sciencawy_admin());
drop policy if exists "admin questions write" on public.questions;
create policy "admin questions write" on public.questions
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());

drop policy if exists "published flashcards are public" on public.flashcards;
create policy "published flashcards are public" on public.flashcards
  for select using (status = 'published' or public.is_sciencawy_admin());
drop policy if exists "admin flashcards write" on public.flashcards;
create policy "admin flashcards write" on public.flashcards
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());

-- documents/chunks: الإدارة فقط من الواجهة (والخادم بـservice role كالمعتاد)
drop policy if exists "admin documents all" on public.documents;
create policy "admin documents all" on public.documents
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());
drop policy if exists "admin chunks all" on public.chunks;
create policy "admin chunks all" on public.chunks
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());

-- بيانات الطالب التشغيلية: صاحبها أو الإدارة
drop policy if exists "own enrollments" on public.enrollments;
create policy "own enrollments" on public.enrollments
  for select using (auth.uid() = user_id or public.is_sciencawy_admin());
drop policy if exists "admin enrollments write" on public.enrollments;
create policy "admin enrollments write" on public.enrollments
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());

drop policy if exists "own progress" on public.progress;
create policy "own progress" on public.progress
  for all using (auth.uid() = user_id or public.is_sciencawy_admin())
  with check (auth.uid() = user_id or public.is_sciencawy_admin());

drop policy if exists "own feedback" on public.feedback;
create policy "own feedback" on public.feedback
  for select using (auth.uid() = user_id or public.is_sciencawy_admin());
drop policy if exists "admin feedback write" on public.feedback;
create policy "admin feedback write" on public.feedback
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());

drop policy if exists "own error reports" on public.error_reports;
create policy "own error reports" on public.error_reports
  for select using (auth.uid() = user_id or public.is_sciencawy_admin());
drop policy if exists "admin error reports write" on public.error_reports;
create policy "admin error reports write" on public.error_reports
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());

drop policy if exists "own usage" on public.usage_logs;
create policy "own usage" on public.usage_logs
  for select using (auth.uid() = user_id or public.is_sciencawy_admin());
drop policy if exists "admin usage write" on public.usage_logs;
create policy "admin usage write" on public.usage_logs
  for all using (public.is_sciencawy_admin())
  with check (public.is_sciencawy_admin());

-- ---------- صلاحيات صريحة (RLS فوقها بيحسم الصفوف) ----------
grant usage on schema public to anon, authenticated;
grant select on public.courses, public.lessons, public.questions, public.flashcards
  to anon, authenticated;
grant insert, update, delete on public.courses, public.lessons,
  public.questions, public.flashcards to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.documents, public.chunks
  to authenticated;
grant select, insert, update, delete on public.enrollments, public.progress,
  public.feedback, public.error_reports, public.usage_logs to authenticated;
-- الزائر (anon) ما يوصلش لبيانات أي طالب
revoke all on public.profiles, public.documents, public.chunks,
  public.enrollments, public.progress, public.feedback,
  public.error_reports, public.usage_logs from anon;

-- تحقق سريع بعد التشغيل (اختياري، شغّله لوحده):
-- select email, is_admin, profile_completed_at from public.profiles order by created_at;

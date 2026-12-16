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
create or replace function public.match_chunks(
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
  similarity float
)
language sql
stable
security definer
set search_path = public
as $$
  select c.id, c.content, c.page_number, c.lesson_id, c.document_id,
         1 - (c.embedding <=> query_embedding) as similarity
  from public.chunks c
  where c.course_id = match_course_id
    and c.embedding is not null
    and 1 - (c.embedding <=> query_embedding) >= min_similarity
  order by c.embedding <=> query_embedding
  limit match_count;
$$;

-- الدالة دي للـBackend بس (service role)، مش للواجهة العامة
revoke all on function public.match_chunks(vector, uuid, int, float) from public, anon, authenticated;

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
create policy "own profile" on public.profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own enrollments" on public.enrollments;
create policy "own enrollments" on public.enrollments
  for select using (auth.uid() = user_id);

drop policy if exists "own progress" on public.progress;
create policy "own progress" on public.progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "insert feedback" on public.feedback;
create policy "insert feedback" on public.feedback
  for insert with check (user_id is null or auth.uid() = user_id);

drop policy if exists "own feedback" on public.feedback;
create policy "own feedback" on public.feedback
  for select using (auth.uid() = user_id);

drop policy if exists "insert error reports" on public.error_reports;
create policy "insert error reports" on public.error_reports
  for insert with check (user_id is null or auth.uid() = user_id);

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

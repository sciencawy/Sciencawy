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
alter table public.profiles add column if not exists academic_year_other text;
alter table public.profiles add column if not exists program_type_other text;
alter table public.profiles add column if not exists how_heard_other text;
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

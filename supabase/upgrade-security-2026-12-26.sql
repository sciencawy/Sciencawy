-- ساينساوي: سد تجاوز حدود المعدل (2026-12-26)
-- شغّل الملف ده مرة واحدة في Supabase SQL Editor.
-- بعدها إدخال الآراء وبلاغات الأخطاء يبقى عبر الـWorker بس (service role)
-- بحدوده، ومفيش إدخال مباشر من المتصفح بالمفتاح العام.
drop policy if exists "insert feedback" on public.feedback;
drop policy if exists "insert error reports" on public.error_reports;
revoke insert on public.feedback, public.error_reports from anon, authenticated;

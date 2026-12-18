# ساينساوي — Sciencawy

**مقررك منظم… ذاكره ببساطة**

موقع مذاكرة لطلاب كلية العلوم: شرح مبسط، بنك أسئلة، بطاقات مراجعة، مساعد مذاكرة بيجاوب من محتوى المقرر فقط مع ذكر المصدر، وشرح صوتي.

> **الحالة الحالية:** مقرر البيولوجيا الجزيئية التجريبي المجاني منشور من بيانات ثابتة في `data/molecular-biology.json` (18 درسًا و628 سؤالًا و72 بطاقة)، والموقع كله عربي/إنجليزي بزر تبديل في الهيدر (الاختيار يتحفظ في `localStorage` بمفتاح `sciencawy_lang`، والعربي هو الافتراضي) والمحتوى الإنجليزي في `data/molecular-biology.en.json` بنفس البنية والمعرّفات، وهي ملخصات أصلية للمراجعة مبنية على مواد المقرر المرسلة، من غير رفع ملفات المواد نفسها. الدروس والأسئلة والبطاقات والمساعد المحلي والشرح الصوتي بالمتصفح شغالة من غير Supabase. طبقة الربط الحقيقية مجهزة في المشروع (Supabase schema + seed + Cloudflare Worker) لكن لسه مش مفعّلة فعليًا لحد ما يتعمل مشروع Supabase وحساب Cloudflare وتتضبط الأسرار ويتنشر الـWorker.

---

## المعمارية — خطة صفر التكلفة

```
طالب (موبايل/متصفح)
   │
   ├── واجهة ثابتة على GitHub Pages (HTML/CSS/JS)
   │      رئيسية، مقررات، صفحة مقرر، مساعد، أسئلة، بطاقات، دخول، إدارة
   │      والمقرر التجريبي شغال من data/molecular-biology.json
   │
   ├── Supabase Free (مشروع مستقل خاص بساينساوي)
   │      Auth للحسابات + PostgreSQL + pgvector + Storage
   │      جداول: profiles, courses, lessons, documents, chunks(vector 1024),
   │      questions, flashcards, enrollments, progress, feedback,
   │      error_reports, usage_logs — كلها بـRLS
   │
   └── Cloudflare Worker (خادم وسيط) + Workers AI
          /ask        تحقق جلسة واشتراك وحد يومي → BGE-M3 embedding
                      → بحث pgvector → Gemma بيجاوب من المقاطع فقط مع مصادر
          /transcribe Whisper لتحويل السؤال الصوتي لنص
          /ingest     نصوص جاهزة (إدارة فقط) → تقسيم → embeddings → Supabase
          /ingest/embeddings  توليد بصمات مقاطع seed الناقصة (إدارة فقط)
          /error-reports  بلاغات أخطاء المساعد
          /health     فحص حالة وإعدادات من غير أسرار
```

**ليه GitHub Pages لوحده مش كفاية؟** GitHub Pages بيقدم ملفات ثابتة بس؛ مفيش خادم يشغّل نماذج ذكاء اصطناعي، ولا مكان آمن للمفاتيح السرية. علشان كده الواجهة على GitHub Pages، والبيانات والحسابات في Supabase، والذكاء في Cloudflare Worker.

**حدود الخطة المجانية بصراحة:**
- **Supabase Free:** حوالي 500MB قاعدة بيانات، والمشروع **بيوقف بعد أسبوع من الخمول** وبيحتاج إعادة تشغيل يدوية من اللوحة. راقبه أسبوعيًا وقت الإطلاق، أو انقل لخطة مدفوعة صغيرة من أول دخل.
- **Workers AI:** ‏10,000 neurons في اليوم مجانًا لكل النماذج مجتمعة. المساعد مضبوط بحد يومي لكل طالب (افتراضيًا 20 سؤالًا و20 تحويل صوت)، ولو الحصة خلصت بيرجع رسالة عربية صادقة بدل ما يفشل بصمت.
- **النماذج الافتراضية:** `@cf/baai/bge-m3` للبصمات (1024 بعد)، و`@cf/google/gemma-4-26b-a4b-it` للإجابة (النموذج السابق qwen3-30b-a3b-fp8 تقاعد على Workers AI في 2026-11-20)، و`@cf/openai/whisper-large-v3-turbo` للصوت. كلها قابلة للتغيير من متغيرات `wrangler.toml`، وراجع كتالوج Workers AI قبل النشر لأن النماذج بتتحدث وبتتقاعد.
- استخراج PDF وOCR مش شغالين داخل الـWorker؛ المادة بتتعالج محليًا أو بخادم FastAPI الاختياري في `backend/` وبعدين تتبعت كنص لـ`/ingest`.

**الصوت:** سماع الشرح والسؤال الصوتي بيشتغلوا أولًا بأدوات المتصفح (Web Speech API) من غير تكلفة، وجودتهما حسب جهاز الطالب. Whisper في الـWorker بديل أدق للسؤال الصوتي. Piper خيار لاحق لصوت عربي محلي، مع مراجعة رخصته ورخص الأصوات قبل الاستخدام التجاري.

---

## بنية المشروع

```
sciencawy/
├── index.html  courses.html  course.html  assistant.html
├── questions.html  flashcards.html  login.html  admin.html
├── about.html  privacy.html  terms.html  404.html
├── assets/
│   ├── css/style.css
│   ├── favicon.svg
│   └── js/  config.js (إعدادات الواجهة) + app/courses/course/assistant/
│            questions/flashcards/auth/admin
├── data/courses.json            المقررات المنشورة محليًا
├── data/molecular-biology.json  دروس وأسئلة وبطاقات البيولوجيا الجزيئية (عربي)
├── data/molecular-biology.en.json  نفس المحتوى بالإنجليزية
├── supabase/
│   ├── schema.sql               جداول + pgvector + RLS + match_chunks
│   │                            + claim_daily_usage + buckets
│   └── seed.sql                 مقرر البيولوجيا الجزيئية جاهز للإدخال
│                                (متولد من scripts/make_seed.py)
├── scripts/make_seed.py         توليد seed.sql من بيانات المقرر
├── cloudflare/
│   ├── wrangler.toml            إعدادات Worker وربط Workers AI والمتغيرات
│   ├── src/index.js             health/ask/transcribe/ingest/error-reports
│   └── .dev.vars.example        أسماء الأسرار للتجربة المحلية (من غير قيم)
└── backend/                     FastAPI اختياري للاستضافة الذاتية لاحقًا
    ├── app/main.py              health/ask/ingest(PDF+OCR)/transcribe
    ├── requirements.txt         (+ requirements-optional.txt لـDocling)
    ├── Dockerfile               Python + Tesseract عربي/إنجليزي
    └── .env.example             متغيرات البيئة (من غير مفاتيح حقيقية)
```

---

## خطوات التفعيل بالترتيب

### 1) إنشاء مشروع Supabase مستقل
1. اعمل مشروع Supabase جديد خاص بساينساوي بإيميل المشروع (مش مشروع NGD Academy).
2. من **SQL Editor** شغّل `supabase/schema.sql` كله مرة واحدة، وبعده
   `supabase/upgrade-questions.sql` مرة واحدة لترقية جدول الأسئلة.
   - الـschema بيفعّل pgvector وينشئ الجداول وRLS ودالتي `match_chunks`
     و`claim_daily_usage` وbuckets: ‏`course-files` خاص و`course-assets` عام للقراءة.
   - زرع بيانات المقرر نفسه بيتم من الـWorker في الخطوة 3، لأن SQL Editor
     لا يدعم استيراد ملفات وملفات seed كبيرة على اللصق اليدوي.
3. من إعدادات المشروع خد `Project URL` و`anon key` و`service_role key`.
   - `anon key` عام ويتحط في الواجهة. `service_role key` سري ويتحط في الـWorker بس.
4. فعّل تسجيل الدخول بالبريد في Authentication، وحط عنوان الموقع
   `https://sciencawy.github.io/Sciencawy/` في Site URL والروابط المسموحة.

### 2) نشر Cloudflare Worker
```bash
cd cloudflare
npx wrangler login
npx wrangler secret put SUPABASE_URL
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put ADMIN_API_KEY   # مفتاح إدارة طويل عشوائي من عندك
npx wrangler deploy
```
- الأسرار بتتخزن عند Cloudflare ومش بتتكتب في المشروع أو GitHub.
- النماذج والحدود اليومية والأصول المسموحة (CORS) بتتضبط من `[vars]` في `wrangler.toml`.
- بعد النشر افتح `https://<worker>.workers.dev/health` واتأكد إن `configured: true`.

### 3) زرع بيانات المقرر ثم توليد البصمات
أضف سر `ADMIN_API_KEY` في Cloudflare (مفتاح إدارة طويل عشوائي من عندك؛
ده سر لا يُنشر ولا يتحط في الكود أو GitHub أو الواجهة)، وبعدين نادِ
نقطة الإعداد المؤقتة `/setup-seed` بمفتاح الإدارة. هي بتجلب JSON المقرر
المنشور على GitHub Pages وتمسح أي مقرر بنفس slug وتدخله من جديد:
18 درسًا و63 مقطعًا و628 سؤالًا و72 بطاقة، وإعادة تشغيلها آمنة.
```bash
curl -X POST "$API_BASE_URL/setup-seed" \
  -H "X-Admin-Key: $ADMIN_API_KEY"
```
المقاطع بتدخل من غير embeddings، فكرر الطلب ده بمفتاح الإدارة لحد ما `embedded` تبقى صفر:
```bash
curl -X POST "$API_BASE_URL/ingest/embeddings" \
  -H "X-Admin-Key: $ADMIN_API_KEY" -H "Content-Type: application/json" \
  -d '{"course_slug":"molecular-biology","batch":20}'
```

### 4) ضبط إعدادات الواجهة ونشرها
في `assets/js/config.js` املأ:
```js
window.SCIENCAWY_CONFIG = {
  SUPABASE_URL: "https://your-project.supabase.co",
  SUPABASE_ANON_KEY: "…",
  API_BASE_URL: "https://sciencawy-api.<account>.workers.dev"
};
```
وبعدين ارفع التعديل على GitHub Pages. لحد ما القيم دي تتملأ، المقرر بيشتغل
من البيانات الثابتة المحلية والمساعد بيبحث في الدروس المنشورة. بعد التفعيل
المساعد الذكي بيحتاج تسجيل دخول الطالب، وبيتحقق من اشتراكه وحدّه اليومي.
جرّب بأسئلة معروفة وأسئلة بره المقرر (لازم يرفض) قبل ما تبعت الرابط للطلاب.

### بديل لاحق: FastAPI باستضافة ذاتية
مجلد `backend/` فيه نفس النقاط تقريبًا مع استخراج PDF وOCR محليًا
(PyMuPDF وDocling اختياري وTesseract) ونماذج BGE-M3 وGemma وWhisper
بتتشغل ذاتيًا. ده خيار لو الحصة المجانية ما كفتش أو احتجت معالجة ملفات
على الخادم، وبيحتاج استضافة بذاكرة كافية ومتغيرات بيئة من `backend/.env.example`.

---

## إضافة مقرر جديد (بعد ما المادة توصل)

1. **المادة توصل:** محاضرات/كتاب/ملخصات أصلية، بإذن صاحبها عند الحاجة.
   ممنوع نشر كتب أو مذكرات الغير من غير إذن، ومراجعة حقوق المادة قبل أي بيع.
2. **الرفع:** استخرج نص المادة محليًا أو بخادم FastAPI (PDF/OCR)، وبعدين ابعته
   نصًا جاهزًا للـWorker بمفتاح الإدارة:
   ```bash
   curl -X POST "$API_BASE_URL/ingest" \
     -H "X-Admin-Key: $ADMIN_API_KEY" -H "Content-Type: application/json" \
     -d '{"course_slug":"molecular-biology","lesson_title":"اسم الدرس","source_label":"مصدر المادة","text":"نص الدرس..."}'
   ```
   المقاطع بتتقسم وتتولد بصماتها وتتحفظ في Supabase للمراجعة قبل الاعتماد عليها.
3. **المراجعة:** راجع الدروس والمقاطع، وجهّز الأسئلة والبطاقات من المحتوى وراجعها،
   وبعدين غيّر حالة المقرر والدروس والأسئلة والبطاقات لـ`published` في Supabase.
4. **التجربة:** جرّب المساعد بأسئلة معروفة وأسئلة بره المقرر (لازم يرفض)،
   واتأكد إن المصادر (الدرس/الصفحة) صحيحة قبل ما تبعت الرابط للطلاب.

---

## الأمان والرخص

- مفاتيح حقيقية ممنوع تتحط في الكود أو GitHub؛ `service_role` و`ADMIN_API_KEY` أسرار Worker/FastAPI بس.
- RLS مفعّلة: المنشور بس يتشاف من الواجهة، و`documents/chunks` للخادم فقط، والمستخدم ما يقدرش يرقّي نفسه admin.
- المساعد مقيد بالمقاطع المسترجعة، مع تحقق جلسة واشتراك وحد يومي ذري عبر `claim_daily_usage`.
- راجع رخصة نموذج Gemma المحدد اللي هتستخدمه قبل البيع، ورخص Piper والأصوات لو فعّلته لاحقًا،
  وحقوق مواد كل مقرر قبل نشرها أو بيعها.
- لا وعود بدرجات أو أسئلة مضمونة، ولا مساعدة في الغش.

---

## English summary

Sciencawy is a study site for Faculty of Science students. The static frontend
(GitHub Pages) currently serves the free Molecular Biology trial course from
`data/molecular-biology.json` (18 lessons, 628 questions, 72 flashcards).
The real integration layer is prepared but not yet activated: an independent
Supabase project (Auth + PostgreSQL + pgvector, `supabase/schema.sql` +
`supabase/seed.sql` generated by `scripts/make_seed.py`) and a Cloudflare
Worker (`cloudflare/`) using Workers AI — BGE-M3 embeddings (1024-dim),
a Gemma model answering strictly from retrieved course chunks with citations,
and Whisper for voice questions — with session, enrollment, and atomic
daily-limit checks. Free-tier limits: Supabase pauses after a week of
inactivity, and Workers AI allows 10,000 neurons/day. A FastAPI backend in
`backend/` remains as a self-hosted alternative with local PDF/OCR ingestion.

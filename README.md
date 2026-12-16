# ساينساوي — Sciencawy

**مقررك منظم… ذاكره ببساطة**

موقع مذاكرة لطلاب كلية العلوم: شرح مبسط، بنك أسئلة، بطاقات مراجعة، مساعد مذاكرة بيجاوب من محتوى المقرر فقط مع ذكر المصدر، وشرح صوتي.

> **الحالة الحالية:** مقرر البيولوجيا الجزيئية التجريبي المجاني منشور من بيانات ثابتة في `data/molecular-biology.json` (18 درسًا و92 سؤالًا و72 بطاقة)، وهي ملخصات أصلية للمراجعة مبنية على مواد المقرر المرسلة، من غير رفع ملفات المواد نفسها. الدروس والأسئلة والبطاقات والمساعد المحلي والشرح الصوتي بالمتصفح شغالة من غير Supabase. الخدمات (Supabase والـBackend) لسه مش متصلة فعليًا لحد ما تتعمل الحسابات وتتضبط المفاتيح ويتنشر الـBackend، ومسارها محفوظ للمستقبل.

---

## المعمارية

```
طالب (موبايل/متصفح)
   │
   ├── واجهة ثابتة على GitHub Pages (HTML/CSS/JS)
   │      رئيسية، مقررات، صفحة مقرر، مساعد، أسئلة، بطاقات، دخول، إدارة
   │
   ├── Supabase (مشروع مستقل)
   │      Auth للحسابات + PostgreSQL + pgvector + Storage
   │      جداول: profiles, courses, lessons, documents, chunks(vector 1024),
   │      questions, flashcards, enrollments, progress, feedback,
   │      error_reports, usage_logs — كلها بـRLS
   │
   └── Backend API (FastAPI، منفصل عن GitHub Pages)
          /ask        BGE-M3 embedding → بحث pgvector → Qwen بيجاوب من المقاطع فقط
          /ingest     PDF/صور/نصوص → PyMuPDF (+Docling اختياري) + OCR Tesseract
                      → تقسيم chunks مع رقم الصفحة → embeddings → Supabase
          /transcribe Whisper لتحويل السؤال الصوتي لنص (بديل لتعرف المتصفح)
          /health     فحص حالة من غير تحميل نماذج
```

**ليه GitHub Pages لوحده مش كفاية؟** GitHub Pages بيقدم ملفات ثابتة بس؛ مفيش خادم يشغّل نماذج ذكاء اصطناعي، ولا مكان آمن للمفاتيح السرية، ولا معالجة PDF/OCR. علشان كده الواجهة على GitHub Pages، والذكاء والمعالجة في Backend منفصل، والبيانات والحسابات في Supabase.

**الصوت:** سماع الشرح والسؤال الصوتي بيشتغلوا أولًا بأدوات المتصفح (Web Speech API) من غير تكلفة، وجودتهما حسب جهاز الطالب. Whisper موجود في الـBackend كبديل أدق للسؤال الصوتي. Piper خيار لاحق لصوت عربي محلي، مع مراجعة رخصته ورخص الأصوات قبل الاستخدام التجاري.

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
├── data/courses.json        المقررات المنشورة محليًا
├── data/molecular-biology.json  دروس وأسئلة وبطاقات البيولوجيا الجزيئية
├── supabase/schema.sql      جداول + pgvector + RLS + دالة match_chunks + buckets
└── backend/
    ├── app/main.py          FastAPI: health/ask/ingest/transcribe/error-reports
    ├── requirements.txt     (+ requirements-optional.txt لـDocling)
    ├── Dockerfile           Python + Tesseract عربي/إنجليزي
    └── .env.example         متغيرات البيئة (من غير مفاتيح حقيقية)
```

---

## خطوات التفعيل

### 1) إنشاء مشروع Supabase مستقل
1. اعمل مشروع Supabase جديد خاص بساينساوي (مش مشروع NGD Academy).
2. من **SQL Editor** شغّل ملف `supabase/schema.sql` كله مرة واحدة.
   - بيفعّل `vector` (pgvector)، وينشئ الجداول وسياسات RLS ودالة `match_chunks`،
     وينشئ buckets: `course-files` (خاص) و`course-assets` (عام للقراءة).
3. من إعدادات المشروع خد: `Project URL` و`anon key` و`service_role key`.
   - `anon key` عام ويتحط في الواجهة. `service_role key` سري ويتحط في الـBackend بس.

### 2) نشر الـBackend
الـBackend محتاج ذاكرة كافية لنموذج BGE-M3 (وبيتحمل عند أول طلب). خيارات واقعية:
- **تشغيل محلي للتجربة:** `uvicorn` على جهازك + Ollama لنموذج Qwen.
- **استضافة حاويات منخفضة التكلفة:** أي منصة بتشغّل Dockerfile (مثل Fly.io أو Railway أو Render أو VPS صغير).
  - تحذير: الخطط المجانية غالبًا ذاكرتها صغيرة أو بتنام بعد الخمول، وده بيبطّأ أول طلب أو يفشل تحميل النماذج. جرّب بحذر، ولو الطلاب زادوا انقل لخطة مدفوعة صغيرة من دخل المشروع.
- نموذج الإجابة Qwen: تشغيل ذاتي بـOllama/vLLM، أو خدمة مستضافة بواجهة متوافقة مع OpenAI.
  اضبط `LLM_BASE_URL` و`LLM_MODEL` و`LLM_API_KEY` لو الخدمة محتاجة مفتاح.

```bash
cd backend
cp .env.example .env   # املأ القيم الحقيقية، ومترفعش .env على GitHub
pip install -r requirements.txt
uvicorn app.main:app --host 0.0.0.0 --port 8000
# فحص: GET http://localhost:8000/health
```

أو بـDocker:
```bash
cd backend
docker build -t sciencawy-api .
docker run --env-file .env -p 8000:8000 sciencawy-api
```

### 3) ضبط إعدادات الواجهة
في `assets/js/config.js` املأ:
```js
window.SCIENCAWY_CONFIG = {
  SUPABASE_URL: "https://your-project.supabase.co",
  SUPABASE_ANON_KEY: "…",
  API_BASE_URL: "https://your-api.example.com"
};
```
لحد ما القيم دي تتملأ، مقرر البيولوجيا الجزيئية بيشتغل من البيانات الثابتة المحلية، والمساعد بيبحث في دروسه المنشورة ويذكر مصدره. عند ضبط Supabase والـBackend ينتقل المساعد لخدمة RAG من غير تغيير واجهة الطالب.
وفي `CORS_ORIGINS` في الـBackend حط عنوان موقع GitHub Pages بتاعك.

### 4) نشر الواجهة على GitHub Pages
1. اعمل repository جديد (مثلًا `sciencawy`) وارفع ملفات المشروع.
2. من إعدادات الـrepository: **Settings → Pages → Deploy from a branch → main / (root)**.
3. الموقع هيظهر على `https://<username>.github.io/sciencawy/`.
   - ملحوظة: صفحة `404.html` وروابطها النسبية بتشتغل أحسن مع دومين خاص أو نشر من جذر الموقع.

---

## إضافة مقرر جديد (بعد ما المادة توصل)

1. **المادة توصل:** محاضرات/كتاب/ملخصات أصلية، بإذن صاحبها عند الحاجة.
   ممنوع نشر كتب أو مذكرات الغير من غير إذن، ومراجعة حقوق المادة قبل أي بيع.
2. **الرفع:** من صفحة `admin.html` بمفتاح الإدارة، أو مباشرة:
   ```bash
   curl -X POST "$API_BASE_URL/ingest" \
     -H "X-Admin-Key: $ADMIN_API_KEY" \
     -F "course_title=البيولوجيا الجزيئية" \
     -F "course_slug=molecular-biology" \
     -F "lesson_title=اسم الدرس" \
     -F "files=@lecture1.pdf"
   ```
   المادة بتتعالج (استخراج/OCR/تقسيم/embeddings) وتتحفظ **مسودة**.
3. **المراجعة:** راجع الدروس والمقاطع، وجهّز الأسئلة والبطاقات من المحتوى وراجعها،
   وبعدين غيّر حالة المقرر والدروس والأسئلة والبطاقات لـ`published` في Supabase.
4. **التجربة:** جرّب المساعد بأسئلة معروفة وأسئلة بره المقرر (لازم يرفض)،
   واتأكد إن المصادر (الدرس/الصفحة) صحيحة قبل ما تبعت الرابط للطلاب.

---

## الأمان والرخص

- مفاتيح حقيقية ممنوع تتحط في الكود أو GitHub؛ `service_role` و`ADMIN_API_KEY` في الـBackend بس.
- RLS مفعّلة: المنشور بس يتشاف من الواجهة، و`documents/chunks` للـBackend فقط.
- المساعد مقيد بالمقاطع المسترجعة، مع حد يومي للأسئلة وتحقق اشتراك للمقررات المدفوعة عند تفعيله.
- راجع رخصة نموذج Qwen المحدد اللي هتستخدمه قبل البيع، ورخص Piper والأصوات لو فعّلته لاحقًا،
  وحقوق مواد كل مقرر قبل نشرها أو بيعها.
- لا وعود بدرجات أو أسئلة مضمونة، ولا مساعدة في الغش.

---

## English summary

Sciencawy is a study site for Faculty of Science students. The static frontend
(GitHub Pages) talks to a separate FastAPI backend and an independent Supabase
project (Auth + PostgreSQL + pgvector). Course material is ingested via
PyMuPDF (+ optional Docling) and Tesseract OCR, chunked with page numbers,
embedded with BGE-M3 (1024-dim), and stored in Supabase. The study assistant
retrieves course chunks and answers with an open-weight Qwen model strictly
from those chunks, with citations, refusing when no source is found. Voice
uses browser speech APIs first, with Whisper in the backend as an option.

**Current state:** technically ready to receive courses; no lessons or
scientific content are published, and services are not connected until
accounts/keys are configured and the backend is deployed. See the Arabic
sections above for setup, deployment, and course-ingestion steps.

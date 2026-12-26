"""ساينساوي — Backend API.

خدمة منفصلة عن واجهة GitHub Pages:
- /health      فحص الحالة والإعدادات من غير تحميل أي نموذج
- /ask         سؤال من داخل مقرر: BGE-M3 embedding + بحث pgvector + Qwen
               بيجاوب من المقاطع المسترجعة فقط مع مصادر، ويرفض عند غياب المصدر
- /transcribe  تحويل صوت لنص بـWhisper (اختياري، النموذج يتحمل عند أول طلب)
- /ingest      إدخال مادة مقرر (PDF/صور/نصوص) بمفتاح إدارة:
               استخراج PyMuPDF، وDocling اختياري، وOCR بـTesseract عند الحاجة،
               تقسيم chunks مع رقم الصفحة، embeddings بـBGE-M3، وحفظ في Supabase
- /error-reports  بلاغات أخطاء المساعد

كل النماذج lazy loading: الخدمة بتشتغل و/health بيرد من غير ما تنزّل أي نموذج.
المفاتيح من متغيرات البيئة فقط، ومفيش أي مفاتيح حقيقية في الكود.
"""

import io
import os
import re
import tempfile
from datetime import datetime, timezone
from typing import Optional

import httpx
from fastapi import FastAPI, File, Form, Header, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# ---------------- الإعدادات من البيئة ----------------
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_ANON_KEY = os.getenv("SUPABASE_ANON_KEY", "")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
ADMIN_API_KEY = os.getenv("ADMIN_API_KEY", "")

# نموذج الإجابة: أي واجهة متوافقة مع OpenAI (تشغيل ذاتي بـOllama/vLLM أو خدمة مستضافة)
LLM_BASE_URL = os.getenv("LLM_BASE_URL", "").rstrip("/")  # مثال: http://localhost:11434/v1
LLM_API_KEY = os.getenv("LLM_API_KEY", "")
LLM_MODEL = os.getenv("LLM_MODEL", "qwen3:8b")

EMBEDDING_MODEL = os.getenv("EMBEDDING_MODEL", "BAAI/bge-m3")  # أبعاد 1024
WHISPER_MODEL = os.getenv("WHISPER_MODEL", "small")
USE_DOCLING = os.getenv("USE_DOCLING", "false").lower() == "true"
DAILY_ASK_LIMIT = int(os.getenv("DAILY_ASK_LIMIT", "30"))
REQUIRE_ENROLLMENT = os.getenv("REQUIRE_ENROLLMENT", "false").lower() == "true"
MIN_SIMILARITY = float(os.getenv("MIN_SIMILARITY", "0.35"))
CORS_ORIGINS = [o.strip() for o in os.getenv("CORS_ORIGINS", "https://sciencawy.github.io").split(",") if o.strip()]

app = FastAPI(title="Sciencawy API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["Authorization", "Content-Type", "X-Admin-Key"],
)

_embedder = None
_whisper = None


def supabase_ready() -> bool:
    return bool(SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY)


def llm_ready() -> bool:
    return bool(LLM_BASE_URL and LLM_MODEL)


def service_headers() -> dict:
    return {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
    }


async def supabase_get(path: str, params: dict) -> list:
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.get(
            f"{SUPABASE_URL}/rest/v1/{path}", params=params, headers=service_headers()
        )
        r.raise_for_status()
        return r.json()


async def supabase_insert(table: str, rows: list) -> list:
    async with httpx.AsyncClient(timeout=60) as client:
        r = await client.post(
            f"{SUPABASE_URL}/rest/v1/{table}",
            json=rows,
            headers={**service_headers(), "Prefer": "return=representation"},
        )
        r.raise_for_status()
        return r.json()


def get_embedder():
    """تحميل كسول لنموذج BGE-M3 عند أول استخدام فقط."""
    global _embedder
    if _embedder is None:
        from sentence_transformers import SentenceTransformer

        _embedder = SentenceTransformer(EMBEDDING_MODEL)
    return _embedder


def embed_texts(texts: list[str]) -> list[list[float]]:
    model = get_embedder()
    vectors = model.encode(texts, normalize_embeddings=True)
    return [v.tolist() for v in vectors]


# ---------------- الصحة ----------------
@app.get("/health")
def health():
    return {
        "status": "ok",
        "service": "sciencawy-api",
        "configured": {
            "supabase": supabase_ready(),
            "llm": llm_ready(),
            "admin_key": bool(ADMIN_API_KEY),
        },
        "models": {
            "embedding": EMBEDDING_MODEL,
            "llm": LLM_MODEL,
            "whisper": WHISPER_MODEL,
            "docling": USE_DOCLING,
        },
        "note": "النماذج بتتحمل عند أول طلب فعلي، مش عند بدء الخدمة.",
    }


# ---------------- مساعد المذاكرة ----------------
class AskRequest(BaseModel):
    course_slug: str
    question: str


async def current_user(authorization: Optional[str]) -> Optional[dict]:
    if not authorization or not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1]
    async with httpx.AsyncClient(timeout=15) as client:
        r = await client.get(
            f"{SUPABASE_URL}/auth/v1/user",
            headers={"apikey": SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY,
                     "Authorization": f"Bearer {token}"},
        )
        if r.status_code != 200:
            return None
        return r.json()


@app.post("/ask")
async def ask(req: AskRequest, authorization: Optional[str] = Header(default=None)):
    if not supabase_ready():
        raise HTTPException(503, "خدمة المساعد لسه مش مضبوطة: إعدادات قاعدة البيانات ناقصة.")
    if not llm_ready():
        raise HTTPException(503, "خدمة المساعد لسه مش مضبوطة: نموذج الإجابة مش متصل بعد.")
    question = req.question.strip()
    if not question:
        raise HTTPException(400, "اكتب سؤالك الأول.")

    courses = await supabase_get(
        "courses",
        {"select": "id,slug,title,status,is_free", "slug": f"eq.{req.course_slug}"},
    )
    if not courses or courses[0]["status"] != "published":
        raise HTTPException(404, "المقرر ده لسه مش منشور.")
    course = courses[0]

    user = await current_user(authorization)
    if REQUIRE_ENROLLMENT and not course["is_free"]:
        if not user:
            raise HTTPException(401, "سجل دخولك الأول علشان تسأل في المقرر ده.")
        enrollments = await supabase_get(
            "enrollments",
            {"select": "id", "user_id": f"eq.{user['id']}",
             "course_id": f"eq.{course['id']}", "status": "eq.active"},
        )
        if not enrollments:
            raise HTTPException(403, "المقرر ده مش مفتوح لحسابك لسه.")

    if user:
        today = datetime.now(timezone.utc).strftime("%Y-%m-%dT00:00:00Z")
        usage = await supabase_get(
            "usage_logs",
            {"select": "id", "user_id": f"eq.{user['id']}",
             "action": "eq.ask", "created_at": f"gte.{today}"},
        )
        if len(usage) >= DAILY_ASK_LIMIT:
            raise HTTPException(429, "وصلت لحد أسئلة النهاردة. جرّب تاني بكرة.")

    # بحث في مقاطع المقرر فقط
    query_embedding = embed_texts([question])[0]
    async with httpx.AsyncClient(timeout=30) as client:
        r = await client.post(
            f"{SUPABASE_URL}/rest/v1/rpc/match_chunks",
            json={
                "query_embedding": query_embedding,
                "match_course_id": course["id"],
                "match_count": 6,
                "min_similarity": MIN_SIMILARITY,
            },
            headers=service_headers(),
        )
        r.raise_for_status()
        chunks = r.json()

    if not chunks:
        return {
            "answer": "مش لاقي إجابة السؤال ده في محتوى المقرر المنشور. جرّب تصيغه بكلمات من الدرس، أو اسأل عن جزء تاني من المنهج.",
            "sources": [],
        }

    # عناوين الدروس والمستندات للمصادر
    lesson_ids = sorted({c["lesson_id"] for c in chunks if c.get("lesson_id")})
    document_ids = sorted({c["document_id"] for c in chunks if c.get("document_id")})
    lesson_titles, document_titles = {}, {}
    if lesson_ids:
        for row in await supabase_get(
            "lessons", {"select": "id,title", "id": f"in.({','.join(lesson_ids)})"}
        ):
            lesson_titles[row["id"]] = row["title"]
    if document_ids:
        for row in await supabase_get(
            "documents", {"select": "id,title", "id": f"in.({','.join(document_ids)})"}
        ):
            document_titles[row["id"]] = row["title"]

    context = "\n\n".join(
        f"[{i + 1}] (صفحة {c.get('page_number') or 'غير محددة'})\n{c['content']}"
        for i, c in enumerate(chunks)
    )
    prompt = (
        "إنت مساعد مذاكرة لطلاب كلية العلوم. جاوب بالعربي البسيط مع المصطلح الإنجليزي عند الحاجة.\n"
        "قواعد صارمة:\n"
        "- جاوب من المقاطع اللي تحت بس، ومتضيفش معلومة من براها.\n"
        "- لو المقاطع مش كفاية للإجابة، قول بوضوح إن الإجابة مش موجودة في محتوى المقرر.\n"
        "- اذكر رقم المصدر بين قوسين زي [1] بعد كل معلومة.\n"
        "- متعدش بدرجات ومتقولش إن السؤال مضمون في الامتحان.\n\n"
        f"المقاطع:\n{context}\n\nسؤال الطالب: {question}"
    )

    headers = {"Content-Type": "application/json"}
    if LLM_API_KEY:
        headers["Authorization"] = f"Bearer {LLM_API_KEY}"
    async with httpx.AsyncClient(timeout=120) as client:
        r = await client.post(
            f"{LLM_BASE_URL}/chat/completions",
            json={
                "model": LLM_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.2,
            },
            headers=headers,
        )
        r.raise_for_status()
        answer = r.json()["choices"][0]["message"]["content"].strip()

    if user:
        await supabase_insert(
            "usage_logs",
            [{"user_id": user["id"], "course_id": course["id"], "action": "ask"}],
        )

    return {
        "answer": answer,
        "sources": [
            {
                "lesson_title": lesson_titles.get(c.get("lesson_id")),
                "document_title": document_titles.get(c.get("document_id")),
                "page_number": c.get("page_number"),
                "similarity": round(c.get("similarity", 0), 3),
            }
            for c in chunks
        ],
    }


# ---------------- بلاغات الأخطاء ----------------
class ErrorReport(BaseModel):
    course_slug: Optional[str] = None
    question: Optional[str] = None
    answer: Optional[str] = None


@app.post("/error-reports")
async def error_reports(req: ErrorReport, authorization: Optional[str] = Header(default=None)):
    if not supabase_ready():
        raise HTTPException(503, "خدمة البلاغات لسه مش مضبوطة.")
    user = await current_user(authorization)
    course_id = None
    if req.course_slug:
        rows = await supabase_get(
            "courses", {"select": "id", "slug": f"eq.{req.course_slug}"}
        )
        if rows:
            course_id = rows[0]["id"]
    await supabase_insert(
        "error_reports",
        [{
            "user_id": user["id"] if user else None,
            "course_id": course_id,
            "course_slug": req.course_slug,
            "question": req.question,
            "answer": req.answer,
        }],
    )
    return {"status": "received"}


# ---------------- تحويل الصوت لنص بـWhisper ----------------
@app.post("/transcribe")
async def transcribe(file: UploadFile = File(...)):
    global _whisper
    if _whisper is None:
        from faster_whisper import WhisperModel

        _whisper = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
    data = await file.read()
    with tempfile.NamedTemporaryFile(suffix=os.path.splitext(file.filename or "")[1] or ".webm") as tmp:
        tmp.write(data)
        tmp.flush()
        segments, _info = _whisper.transcribe(tmp.name, language="ar")
        text = "".join(segment.text for segment in segments).strip()
    return {"text": text}


# ---------------- إدخال مادة مقرر ----------------
def extract_pdf_pages(data: bytes) -> list[tuple[int, str]]:
    """استخراج نص PDF صفحة صفحة بـPyMuPDF، وOCR بـTesseract للصفحات المصورة."""
    import fitz  # PyMuPDF

    pages: list[tuple[int, str]] = []
    with fitz.open(stream=data, filetype="pdf") as doc:
        for i, page in enumerate(doc, start=1):
            text = page.get_text("text").strip()
            if len(text) < 40:  # صفحة مصورة غالبًا: OCR
                text = ocr_image(page.get_pixmap(dpi=200).tobytes("png"))
            if text:
                pages.append((i, text))
    return pages


def extract_with_docling(data: bytes, filename: str) -> list[tuple[int, str]]:
    """استخراج اختياري بـDocling للمستندات المعقدة (USE_DOCLING=true)."""
    from docling.document_converter import DocumentConverter

    with tempfile.NamedTemporaryFile(suffix=os.path.splitext(filename)[1] or ".pdf") as tmp:
        tmp.write(data)
        tmp.flush()
        result = DocumentConverter().convert(tmp.name)
        text = result.document.export_to_markdown()
    return [(1, text)] if text.strip() else []


def ocr_image(data: bytes) -> str:
    try:
        import pytesseract
        from PIL import Image

        return pytesseract.image_to_string(
            Image.open(io.BytesIO(data)), lang="ara+eng"
        ).strip()
    except Exception:
        return ""


def chunk_text(text: str, size: int = 900, overlap: int = 150) -> list[str]:
    text = re.sub(r"\s+", " ", text).strip()
    if len(text) <= size:
        return [text] if text else []
    chunks, start = [], 0
    while start < len(text):
        end = min(start + size, len(text))
        if end < len(text):
            boundary = text.rfind(". ", start, end)
            if boundary > start + size // 2:
                end = boundary + 1
        chunks.append(text[start:end].strip())
        if end >= len(text):
            break
        start = max(end - overlap, start + 1)
    return [c for c in chunks if c]


@app.post("/ingest")
async def ingest(
    course_title: str = Form(...),
    course_slug: str = Form(...),
    lesson_title: Optional[str] = Form(default=None),
    files: list[UploadFile] = File(...),
    x_admin_key: Optional[str] = Header(default=None),
):
    if not ADMIN_API_KEY or x_admin_key != ADMIN_API_KEY:
        raise HTTPException(401, "مفتاح الإدارة مش صحيح.")
    if not supabase_ready():
        raise HTTPException(503, "إعدادات قاعدة البيانات ناقصة في خدمة الإدخال.")

    # المقرر: إنشاء كمسودة لو مش موجود (النشر قرار منفصل بعد المراجعة)
    courses = await supabase_get(
        "courses", {"select": "id,slug,title,status", "slug": f"eq.{course_slug}"}
    )
    if courses:
        course = courses[0]
    else:
        course = (await supabase_insert(
            "courses",
            [{"slug": course_slug, "title": course_title, "status": "draft", "is_free": True}],
        ))[0]

    lesson_id = None
    if lesson_title:
        lesson_id = (await supabase_insert(
            "lessons",
            [{"course_id": course["id"], "title": lesson_title, "status": "draft"}],
        ))[0]["id"]

    report = []
    for upload in files:
        data = await upload.read()
        name = upload.filename or "file"
        ext = os.path.splitext(name)[1].lower()
        if ext == ".pdf":
            pages = extract_with_docling(data, name) if USE_DOCLING else extract_pdf_pages(data)
        elif ext in {".txt", ".md"}:
            pages = [(1, data.decode("utf-8", errors="ignore"))]
        elif ext in {".png", ".jpg", ".jpeg", ".webp"}:
            text = ocr_image(data)
            pages = [(1, text)] if text else []
        else:
            report.append({"file": name, "status": "skipped", "reason": "نوع ملف غير مدعوم"})
            continue

        if not pages:
            report.append({"file": name, "status": "empty", "reason": "مفيش نص قابل للاستخراج"})
            continue

        document = (await supabase_insert(
            "documents",
            [{
                "course_id": course["id"],
                "lesson_id": lesson_id,
                "title": name,
                "source_type": ext.lstrip("."),
                "page_count": max(p for p, _ in pages),
            }],
        ))[0]

        chunk_rows, texts = [], []
        index = 0
        for page_number, page_text in pages:
            for piece in chunk_text(page_text):
                chunk_rows.append({
                    "course_id": course["id"],
                    "document_id": document["id"],
                    "lesson_id": lesson_id,
                    "content": piece,
                    "page_number": page_number,
                    "chunk_index": index,
                })
                texts.append(piece)
                index += 1

        embeddings = embed_texts(texts)
        for row, vector in zip(chunk_rows, embeddings):
            row["embedding"] = vector
        # إدخال على دفعات
        for i in range(0, len(chunk_rows), 100):
            await supabase_insert("chunks", chunk_rows[i:i + 100])

        report.append({
            "file": name,
            "status": "ingested",
            "pages": len(pages),
            "chunks": len(chunk_rows),
        })

    return {
        "course": {"slug": course["slug"], "title": course["title"], "status": course["status"]},
        "lesson_id": lesson_id,
        "files": report,
        "note": "المادة اتحفظت كمسودة. راجعها وعدّل حالة المقرر والدروس لـpublished علشان تظهر للطلاب.",
    }

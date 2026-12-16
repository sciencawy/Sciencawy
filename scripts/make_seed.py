#!/usr/bin/env python3
"""حوّل data/molecular-biology.json إلى seed SQL جاهز لـSupabase.

الاستخدام:
  python3 scripts/make_seed.py            # يكتب supabase/seed.sql ويطبع الأعداد
  python3 scripts/make_seed.py --json     # يطبع ملخص JSON بس من غير كتابة

الملف الناتج idempotent (upsert بمعرّفات ثابتة)، فتشغيله أكتر من مرة آمن.
المقاطع (chunks) بتتولد من نص الدروس من غير embeddings؛ البصمات بتتولد
لاحقًا عبر Worker: POST /ingest/embeddings بمفتاح الإدارة، دفعات صغيرة.
"""
import json
import sys
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data" / "molecular-biology.json"
OUT = ROOT / "supabase" / "seed.sql"
NS = uuid.UUID("6f1d2c3a-0000-4000-8000-000000000001")


def uid(kind: str, key: str) -> str:
    return str(uuid.uuid5(NS, f"sciencawy:{kind}:{key}"))


def q(value) -> str:
    """SQL string literal آمن بـdollar quoting."""
    if value is None:
        return "null"
    text = str(value)
    tag = "seed"
    while f"${tag}$" in text:
        tag += "x"
    return f"${tag}${text}${tag}$"


def chunk_text(text: str, max_chars: int = 800, overlap: int = 120):
    paras = [p.strip() for p in text.replace("\r\n", "\n").split("\n\n") if p.strip()]
    chunks, current = [], ""
    for para in paras:
        if len(para) > max_chars:
            if current.strip():
                chunks.append(current.strip())
                current = ""
            step = max_chars - overlap
            for i in range(0, len(para), step):
                chunks.append(para[i:i + max_chars])
            continue
        if current and len(current) + len(para) + 2 > max_chars:
            chunks.append(current.strip())
            current = current[-overlap:] + "\n\n" + para
        else:
            current = current + "\n\n" + para if current else para
    if current.strip():
        chunks.append(current.strip())
    return chunks


def lesson_body(lesson: dict) -> str:
    parts = [f"# {lesson['title']}", f"الهدف: {lesson.get('objective', '')}"]
    for heading, body in lesson.get("sections", []):
        parts.append(f"## {heading}\n{body}")
    if lesson.get("key"):
        parts.append("## نقاط مفتاحية\n" + "\n".join(f"- {k}" for k in lesson["key"]))
    table = lesson.get("table") or {}
    if table.get("headers") and table.get("rows"):
        rows = [" | ".join(table["headers"])] + [" | ".join(r) for r in table["rows"]]
        parts.append("## جدول مقارنة\n" + "\n".join(rows))
    if lesson.get("terms"):
        parts.append("## مصطلحات\n" + "\n".join(f"- {t[0]}: {t[1]}" for t in lesson["terms"]))
    if lesson.get("mistakes"):
        parts.append("## أخطاء شائعة\n" + "\n".join(f"- {m}" for m in lesson["mistakes"]))
    if lesson.get("summary"):
        parts.append(f"## الخلاصة\n{lesson['summary']}")
    if lesson.get("quick"):
        parts.append("## أسئلة سريعة\n" + "\n".join(f"- {a} {b}" for a, b in lesson["quick"]))
    return "\n\n".join(p for p in parts if p.strip())


def main() -> int:
    data = json.loads(DATA.read_text(encoding="utf-8"))
    course = data["course"]
    course_id = uid("course", course["slug"])
    lessons = sorted(data["lessons"], key=lambda l: l.get("order", 0))
    lesson_ids = {l["id"]: uid("lesson", f"{course['slug']}:{l['id']}") for l in lessons}

    lines = [
        "-- ساينساوي — seed مقرر البيولوجيا الجزيئية (متولد من data/molecular-biology.json)",
        "-- شغّله في SQL Editor بعد supabase/schema.sql. آمن للتشغيل أكتر من مرة.",
        "-- المقاطع من غير embeddings؛ ولّدها بعدين عبر Worker POST /ingest/embeddings.",
        "begin;",
        "",
        "insert into public.courses (id, slug, title, description, status, is_free)",
        f"values ({q(course_id)}, {q(course['slug'])}, {q(course['title'])}, "
        f"{q(course.get('description'))}, 'published', true)",
        "on conflict (slug) do update set title = excluded.title,",
        "  description = excluded.description, status = 'published', is_free = true;",
        "",
    ]

    chunk_total = 0
    for lesson in lessons:
        lid = lesson_ids[lesson["id"]]
        body = lesson_body(lesson)
        source = " — ".join(x for x in [lesson.get("chapter"), lesson.get("pages"),
                                         lesson.get("source")] if x)
        lines += [
            "insert into public.lessons (id, course_id, slug, title, summary, body, source, status, sort_order)",
            f"values ({q(lid)}, {q(course_id)}, {q(lesson['id'])}, {q(lesson['title'])}, "
            f"{q(lesson.get('summary'))}, {q(body)}, {q(source)}, 'published', {int(lesson.get('order', 0))})",
            "on conflict (id) do update set title = excluded.title, summary = excluded.summary,",
            "  body = excluded.body, source = excluded.source, status = 'published',",
            "  sort_order = excluded.sort_order;",
            "",
        ]
        pieces = chunk_text(body)
        chunk_total += len(pieces)
        # إعادة توليد مقاطع الدرس من الصفر علشان ما تتكررش عند إعادة التشغيل
        lines.append(f"delete from public.chunks where lesson_id = {q(lid)};")
        for i, piece in enumerate(pieces):
            lines.append(
                "insert into public.chunks (id, course_id, lesson_id, content, chunk_index, heading, source_label) "
                f"values ({q(uid('chunk', course['slug'] + ':' + lesson['id'] + ':' + str(i)))}, "
                f"{q(course_id)}, {q(lid)}, {q(piece)}, {i}, {q(lesson['title'])}, {q(source)});"
            )
        lines.append("")

    for question in data["questions"]:
        qid = uid("question", f"{course['slug']}:{question['id']}")
        lid = lesson_ids.get(question.get("lessonId"))
        lines += [
            "insert into public.questions (id, course_id, lesson_id, external_id, topic, tag, question, choices, correct_index, explanation, status)",
            f"values ({q(qid)}, {q(course_id)}, {q(lid)}, {q(question['id'])}, "
            f"{q(question.get('topic'))}, {q(question.get('tag'))}, {q(question['question'])}, "
            f"{q(json.dumps(question['choices'], ensure_ascii=False))}::jsonb, "
            f"{int(question['correctIndex'])}, {q(question.get('explanation'))}, 'published')",
            "on conflict (id) do update set question = excluded.question, choices = excluded.choices,",
            "  correct_index = excluded.correct_index, explanation = excluded.explanation, status = 'published';",
        ]
    lines.append("")

    for card in data["flashcards"]:
        cid = uid("flashcard", f"{course['slug']}:{card['id']}")
        lid = lesson_ids.get(card.get("lessonId"))
        lines += [
            "insert into public.flashcards (id, course_id, lesson_id, external_id, front, back, status)",
            f"values ({q(cid)}, {q(course_id)}, {q(lid)}, {q(card['id'])}, "
            f"{q(card['front'])}, {q(card['back'])}, 'published')",
            "on conflict (id) do update set front = excluded.front, back = excluded.back, status = 'published';",
        ]

    lines += ["", "commit;", ""]
    summary = {
        "course": course["slug"],
        "lessons": len(lessons),
        "questions": len(data["questions"]),
        "flashcards": len(data["flashcards"]),
        "chunks_without_embeddings": chunk_total,
        "output": str(OUT.relative_to(ROOT)),
    }
    if "--json" in sys.argv:
        print(json.dumps(summary, ensure_ascii=False))
        return 0
    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(json.dumps(summary, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

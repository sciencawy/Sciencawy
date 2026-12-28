// ساينساوي — Cloudflare Worker (خادم وسيط صفر تكلفة بداية)
// الواجهة على GitHub Pages، البيانات والحسابات في Supabase،
// والنماذج عبر Workers AI binding (env.AI).
//
// الأسرار المطلوبة (wrangler secret put، لا تُكتب هنا أبدًا):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_API_KEY
// متغيرات عادية قابلة للضبط في wrangler.toml [vars].

const DEFAULTS = {
  EMBED_MODEL: "@cf/baai/bge-m3",
  // qwen3-30b-a3b-fp8 تقاعد على Workers AI في 2026-11-20 وطلباته بتفشل.
  // البديل الموصى به من Cloudflare ومتاح على الخطة المجانية ومتعدد اللغات.
  LLM_MODEL: "@cf/qwen/qwen3.8-27b",
  LLM_FALLBACKS: "@cf/google/gemma-4-26b-a4b-it",
  DAILY_ASK_LIMIT: "20",
  MATCH_COUNT: "6",
  MIN_SIMILARITY: "0.35",
  MAX_QUESTION_CHARS: "1000",
  MAX_INGEST_CHARS: "200000",
  ALLOWED_ORIGINS: "https://sciencawy.github.io",
};

function cfg(env, key) {
  return (env && env[key]) || DEFAULTS[key] || "";
}
function intCfg(env, key) {
  const n = parseInt(cfg(env, key), 10);
  return Number.isFinite(n) ? n : parseInt(DEFAULTS[key], 10);
}
function floatCfg(env, key) {
  const n = parseFloat(cfg(env, key));
  return Number.isFinite(n) ? n : parseFloat(DEFAULTS[key]);
}
function configured(env) {
  return Boolean(env && env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY && env.AI);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = cfg(env, "ALLOWED_ORIGINS").split(",").map((s) => s.trim()).filter(Boolean);
  const headers = {
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Admin-Key",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
  if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
  }
  return headers;
}
function json(request, env, status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders(request, env) },
  });
}
function fail(request, env, status, detail) {
  return json(request, env, status, { detail });
}

// ---------- Supabase REST (service role، من الخادم فقط) ----------
async function supabase(env, path, options = {}) {
  const base = String(env.SUPABASE_URL).replace(/\/$/, "");
  const res = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      ...(String(env.SUPABASE_SERVICE_ROLE_KEY).startsWith("sb_") ? {} : { Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}` }),
      "Content-Type": "application/json",
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) {
    const err = new Error(`supabase ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}
const rest = (env, path, options) => supabase(env, `/rest/v1/${path}`, options);
const rpc = (env, name, body) =>
  rest(env, `rpc/${name}`, { method: "POST", body: JSON.stringify(body) });

async function getUser(request, env) {
  const auth = request.headers.get("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  try {
    const user = await supabase(env, "/auth/v1/user", {
      headers: { Authorization: `Bearer ${token}` },
    });
    return user && user.id ? user : null;
  } catch {
    return null;
  }
}

async function getCourse(env, slug) {
  const rows = await rest(
    env,
    `courses?select=id,slug,title,status,is_free&slug=eq.${encodeURIComponent(slug)}&limit=1`
  );
  return Array.isArray(rows) && rows.length ? rows[0] : null;
}

async function checkEnrollment(env, userId, course) {
  if (course.is_free) {
    // المقرر المجاني: نسجّل اشتراكًا تلقائيًا عند أول استخدام (idempotent).
    await rest(env, "enrollments?on_conflict=user_id,course_id", {
      method: "POST",
      headers: { Prefer: "resolution=ignore-duplicates" },
      body: JSON.stringify({ user_id: userId, course_id: course.id, status: "active" }),
    }).catch(() => {});
    return true;
  }
  const rows = await rest(
    env,
    `enrollments?select=status&user_id=eq.${userId}&course_id=eq.${course.id}&status=eq.active&limit=1`
  );
  return Array.isArray(rows) && rows.length > 0;
}

// ---------- Workers AI ----------
function aiQuotaError(err) {
  const msg = String((err && err.message) || err || "").toLowerCase();
  return /quota|neuron|rate.?limit|429|capacity|exceeded/.test(msg);
}
async function embed(env, texts) {
  const out = await env.AI.run(cfg(env, "EMBED_MODEL"), { text: texts });
  const data = out && (out.data || out.embeddings);
  if (!Array.isArray(data) || !data.length || !Array.isArray(data[0])) {
    throw new Error("embedding shape");
  }
  return data;
}
function chunkText(text, maxChars = 800, overlap = 120) {
  const clean = String(text || "").replace(/\r\n/g, "\n").trim();
  if (!clean) return [];
  const paras = clean.split(/\n{2,}/).map((p) => p.trim()).filter(Boolean);
  const chunks = [];
  let current = "";
  const push = () => { if (current.trim()) chunks.push(current.trim()); };
  for (const para of paras) {
    if (para.length > maxChars) {
      push(); current = "";
      for (let i = 0; i < para.length; i += maxChars - overlap) {
        chunks.push(para.slice(i, i + maxChars));
      }
      continue;
    }
    if (current && current.length + para.length + 2 > maxChars) {
      push();
      current = current.slice(-overlap) + "\n\n" + para;
    } else {
      current = current ? current + "\n\n" + para : para;
    }
  }
  push();
  return chunks;
}
function timingSafeEqual(a, b) {
  const x = String(a || ""), y = String(b || "");
  if (!x || !y || x.length !== y.length) return false;
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
function requireAdmin(request, env) {
  return Boolean(env.ADMIN_API_KEY) &&
    timingSafeEqual(request.headers.get("X-Admin-Key") || "", env.ADMIN_API_KEY);
}

const adminFailures = new Map(); // ip -> [timestamps]
const errorReportHits = new Map();
function rateLimited(map, key, max, windowMs) {
  const now = Date.now();
  const hits = (map.get(key) || []).filter((t) => now - t < windowMs);
  map.set(key, hits);
  return hits.length >= max;
}
function recordHit(map, key) {
  const hits = map.get(key) || [];
  hits.push(Date.now());
  map.set(key, hits.slice(-200));
}
function clientIp(request) {
  return request.headers.get("CF-Connecting-IP") || "unknown";
}
// يرجّع رد خطأ لو محاولات مفتاح الإدارة كترت أو المفتاح غلط، وnull لو تمام.
function guardAdmin(request, env) {
  const ip = clientIp(request);
  if (rateLimited(adminFailures, ip, 10, 10 * 60 * 1000)) {
    return fail(request, env, 429, "محاولات كتير. استنى شوية وحاول تاني.");
  }
  if (!requireAdmin(request, env)) {
    recordHit(adminFailures, ip);
    return fail(request, env, 401, "مفتاح الإدارة غير صحيح.");
  }
  adminFailures.delete(ip);
  return null;
}

function base64FromBuffer(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

// ---------- النقاط ----------
async function handleAsk(request, env) {
  if (!configured(env)) {
    return fail(request, env, 503, "خدمة المساعد الذكي لسه مش مفعّلة. جرّب المساعد المحلي في صفحة المقرر.");
  }
  const body = await request.json().catch(() => ({}));
  const slug = String(body.course_slug || "molecular-biology").trim();
  const question = String(body.question || "").trim();
  const language = body.language === "en" ? "en" : "ar";
  if (!question) return fail(request, env, 400, "اكتب سؤالك الأول.");
  if (question.length > intCfg(env, "MAX_QUESTION_CHARS")) {
    return fail(request, env, 400, "السؤال طويل زيادة. اختصره وحاول تاني.");
  }
  const user = await getUser(request, env);
  if (!user) return fail(request, env, 401, "سجّل دخولك الأول علشان تستخدم المساعد الذكي.");
  const course = await getCourse(env, slug).catch(() => null);
  if (!course || course.status !== "published") {
    return fail(request, env, 404, "المقرر ده مش منشور أو مش موجود.");
  }
  if (!(await checkEnrollment(env, user.id, course))) {
    return fail(request, env, 403, "المقرر ده محتاج اشتراك فعّال علشان تستخدم مساعده.");
  }
  const allowed = await rpc(env, "claim_daily_usage", {
    p_user_id: user.id,
    p_course_id: course.id,
    p_action: "ask",
    p_limit: intCfg(env, "DAILY_ASK_LIMIT"),
  }).catch(() => null);
  if (allowed !== true) {
    return fail(request, env, 429, "وصلت لحد أسئلة النهاردة في المساعد الذكي. ارجع بكرة، أو راجع الدروس وبنك الأسئلة.");
  }

  let vectors;
  try {
    vectors = await embed(env, [question]);
  } catch (err) {
    if (aiQuotaError(err)) {
      return fail(request, env, 429, "حصة الذكاء الاصطناعي المجانية خلصت النهاردة. جرّب بكرة، أو راجع الدروس مباشرة.");
    }
    return fail(request, env, 502, "المساعد ما قدرش يجهز إجابة دلوقتي. حاول تاني.");
  }
  const matches = await rpc(env, "match_chunks", {
    query_embedding: vectors[0],
    match_course_id: course.id,
    match_count: intCfg(env, "MATCH_COUNT"),
    min_similarity: floatCfg(env, "MIN_SIMILARITY"),
  }).catch(() => []);
  if (!Array.isArray(matches) || !matches.length) {
    return json(request, env, 200, {
      answer: language === "en"
        ? "I could not find a sufficient answer in the published course content. Try a term from the lesson, or review the lessons on the course page."
        : "مش لاقي إجابة كافية في محتوى المقرر المنشور هنا. جرّب تسأل بمصطلح من الدرس، أو راجع الدروس في صفحة المقرر.",
      sources: [],
    });
  }
  const context = matches
    .map((m, i) => `[مصدر ${i + 1}] ${m.lesson_title || ""}\n${m.content}`)
    .join("\n\n---\n\n");
  let answer = "";
  const models = [cfg(env, "LLM_MODEL"), ...cfg(env, "LLM_FALLBACKS").split(",").map((m) => m.trim()).filter(Boolean)];
  let lastErr = null;
  for (const model of models) {
  try {
    const out = await env.AI.run(model, {
      messages: [
        {
          role: "system",
          content: language === "en"
            ? "You are a study assistant for Faculty of Science students. Answer in simple English using only the supplied course excerpts, with no information from outside them. If the excerpts are not sufficient, say so clearly. Keep the answer focused and direct."
            : "إنت مساعد مذاكرة لطلاب كلية العلوم. جاوب بالعربي البسيط من المقاطع المعطاة فقط، " +
              "من غير أي معلومة من بره المقاطع. لو المقاطع مش كافية للإجابة قول كده صراحة. " +
              "اذكر المصطلح الإنجليزي بين قوسين عند الحاجة، وخلي الإجابة مركزة ومباشرة.",
        },
        { role: "user", content: `المقاطع من المقرر:\n${context}\n\nسؤال الطالب: ${question}` },
      ],
      max_tokens: 700,
      temperature: 0.2,
      // Gemma 4 نموذج تفكير: من غير تعطيل التفكير ممكن يستهلك حد
      // التوكنات كله ويرجع محتوى فاضي.
      chat_template_kwargs: { enable_thinking: false },
    });
    // صيغ الإخراج بتختلف بين النماذج: response المسطحة، أو
    // choices[0].message.content بصيغة OpenAI (Gemma 4).
    const choice = out && Array.isArray(out.choices) ? out.choices[0] : null;
    const rawAnswer =
      (out && (out.response || out.result)) ||
      (choice && choice.message && choice.message.content) ||
      (choice && choice.text) ||
      "";
    answer = String(rawAnswer).replace(/<think>[\s\S]*?<\/think>/gi, "").trim();
    if (answer) break;
  } catch (err) {
    lastErr = err;
    if (aiQuotaError(err)) {
      return fail(request, env, 429, "حصة الذكاء الاصطناعي المجانية خلصت النهاردة. جرّب بكرة، أو راجع الدروس مباشرة.");
    }
  }
  }
  if (!answer && lastErr) {
    return fail(request, env, 502, "المساعد ما قدرش يجهز إجابة دلوقتي. حاول تاني.");
  }
  if (!answer) {
    return fail(request, env, 502, "المساعد ما قدرش يجهز إجابة دلوقتي. حاول تاني.");
  }
  const seen = new Set();
  const sources = [];
  for (const m of matches) {
    const key = `${m.lesson_title || ""}|${m.page_number || ""}|${m.source_label || ""}`;
    if (seen.has(key)) continue;
    seen.add(key);
    sources.push({
      lesson_title: m.lesson_title || null,
      page_number: m.page_number || null,
      document_title: m.source_label || null,
      similarity: typeof m.similarity === "number" ? Number(m.similarity.toFixed(3)) : null,
    });
  }
  return json(request, env, 200, { answer, sources });
}

async function handleIngest(request, env) {
  { const denied = guardAdmin(request, env); if (denied) return denied; }
  if (!configured(env)) return fail(request, env, 503, "الخدمة لسه مش مفعّلة: ناقص إعدادات Supabase أو Workers AI.");
  // يقبل JSON {course_slug, lesson_title?, source_label?, text, page_number?}
  // أو multipart بملفات نصية (.txt/.md) فقط. استخراج PDF/OCR يفضل في FastAPI/محليًا.
  let slug = "molecular-biology", lessonTitle = "", sourceLabel = "", text = "", pageNumber = null;
  const contentType = request.headers.get("Content-Type") || "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    if (!form) return fail(request, env, 400, "بيانات الرفع غير مفهومة.");
    slug = String(form.get("course_slug") || slug);
    lessonTitle = String(form.get("lesson_title") || "");
    sourceLabel = String(form.get("source_label") || form.get("course_title") || "");
    const parts = [];
    for (const entry of form.getAll("files")) {
      if (entry && typeof entry.text === "function") {
        const name = String(entry.name || "");
        if (!/\.(txt|md|markdown)$/i.test(name)) {
          return fail(request, env, 415, "الخادم ده بيقبل نصوص جاهزة بس. ملفات PDF والصور بتتعالج محليًا أو بخادم FastAPI وبعدين تتبعت كنص.");
        }
        parts.push(await entry.text());
      }
    }
    text = parts.join("\n\n");
  } else {
    const body = await request.json().catch(() => ({}));
    slug = String(body.course_slug || slug);
    lessonTitle = String(body.lesson_title || "");
    sourceLabel = String(body.source_label || "");
    text = String(body.text || "");
    pageNumber = Number.isInteger(body.page_number) ? body.page_number : null;
  }
  text = text.trim();
  if (!text) return fail(request, env, 400, "مفيش نص للإدخال.");
  if (text.length > intCfg(env, "MAX_INGEST_CHARS")) {
    return fail(request, env, 413, "النص طويل زيادة على دفعة واحدة. قسّمه وحاول تاني.");
  }
  const course = await getCourse(env, slug).catch(() => null);
  if (!course) return fail(request, env, 404, "المقرر مش موجود في Supabase. أنشئه الأول أو شغّل ملف seed.");
  let lessonId = null;
  if (lessonTitle) {
    const rows = await rest(
      env,
      `lessons?select=id&course_id=eq.${course.id}&title=eq.${encodeURIComponent(lessonTitle)}&limit=1`
    ).catch(() => []);
    if (Array.isArray(rows) && rows.length) lessonId = rows[0].id;
  }
  const pieces = chunkText(text);
  let vectors;
  try {
    vectors = [];
    for (let i = 0; i < pieces.length; i += 20) {
      vectors.push(...(await embed(env, pieces.slice(i, i + 20))));
    }
  } catch (err) {
    if (aiQuotaError(err)) return fail(request, env, 429, "حصة الذكاء الاصطناعي المجانية خلصت النهاردة. كمّل الإدخال بكرة.");
    return fail(request, env, 502, "فشل توليد بصمات النص. حاول بعد شوية.");
  }
  const rows = pieces.map((content, i) => ({
    course_id: course.id,
    lesson_id: lessonId,
    content,
    page_number: pageNumber,
    chunk_index: i,
    heading: lessonTitle || null,
    source_label: sourceLabel || null,
    embedding: vectors[i],
  }));
  await rest(env, "chunks", { method: "POST", body: JSON.stringify(rows) });
  return json(request, env, 200, {
    course_slug: slug,
    chunks_inserted: rows.length,
    note: "المقاطع اتحفظت. راجعها قبل الاعتماد عليها في إجابات الطلاب.",
  });
}

// توليد embeddings لمقاطع seed اللي لسه من غير بصمة (إدارة فقط، دفعات صغيرة)
async function handleEmbedMissing(request, env) {
  { const denied = guardAdmin(request, env); if (denied) return denied; }
  if (!configured(env)) return fail(request, env, 503, "الخدمة لسه مش مفعّلة.");
  const body = await request.json().catch(() => ({}));
  const slug = String(body.course_slug || "molecular-biology");
  const batch = Math.min(Math.max(parseInt(body.batch, 10) || 20, 1), 50);
  const course = await getCourse(env, slug).catch(() => null);
  if (!course) return fail(request, env, 404, "المقرر مش موجود في Supabase.");
  const missing = await rest(
    env,
    `chunks?select=id,content&course_id=eq.${course.id}&embedding=is.null&order=chunk_index.asc&limit=${batch}`
  ).catch(() => []);
  if (!Array.isArray(missing) || !missing.length) {
    return json(request, env, 200, { course_slug: slug, embedded: 0, remaining_hint: "مفيش مقاطع ناقصة بصمة في الدفعة دي." });
  }
  let vectors;
  try {
    vectors = await embed(env, missing.map((m) => m.content));
  } catch (err) {
    if (aiQuotaError(err)) return fail(request, env, 429, "حصة الذكاء الاصطناعي المجانية خلصت النهاردة. كمّل بكرة.");
    return fail(request, env, 502, "فشل توليد البصمات. حاول بعد شوية.");
  }
  for (let i = 0; i < missing.length; i++) {
    await rest(env, `chunks?id=eq.${missing[i].id}`, {
      method: "PATCH",
      body: JSON.stringify({ embedding: vectors[i] }),
    });
  }
  return json(request, env, 200, {
    course_slug: slug,
    embedded: missing.length,
    note: "كرر الطلب لحد ما embedded تبقى صفر.",
  });
}

// ---------- إعداد مؤقت: زرع بيانات المقرر من JSON المنشور ----------
// SQL Editor في Supabase لا يستورد ملفات، وseed-core.sql حجمه ~183KB،
// فالنقطة دي بتجلب JSON المقرر المنشور علنًا على GitHub Pages وتزرعه
// عبر REST بمفتاح service role. محمية بمفتاح الإدارة ADMIN_API_KEY فقط،
// ولا يوجد أي توكن ثابت في الكود. إعادة التشغيل آمنة: بتمسح المقرر
// بنفس slug (cascade) وتدخله من جديد.
const SEED_DATA_URLS = {
  "molecular-biology": "https://sciencawy.github.io/Sciencawy/data/molecular-biology.json",
  "entomology-2": "https://sciencawy.github.io/Sciencawy/data/entomology-2.json",
  "invertebrates-2": "https://sciencawy.github.io/Sciencawy/data/invertebrates-2.json",
  "plant-physiology-2": "https://sciencawy.github.io/Sciencawy/data/plant-physiology-2.json",
  "tissue-culture-2": "https://sciencawy.github.io/Sciencawy/data/tissue-culture-2.json",
  "genetics-2": "https://sciencawy.github.io/Sciencawy/data/genetics-2.json",
  "vertebrates-2": "https://sciencawy.github.io/Sciencawy/data/vertebrates-2.json",
  "bacteriology-2": "https://sciencawy.github.io/Sciencawy/data/bacteriology-2.json",
  "physical-chemistry-2": "https://sciencawy.github.io/Sciencawy/data/physical-chemistry-2.json",
  "organic-chemistry-2": "https://sciencawy.github.io/Sciencawy/data/organic-chemistry-2.json",
  "microbial-toxins": "https://sciencawy.github.io/Sciencawy/data/microbial-toxins.json",
  "industrial-biotechnology": "https://sciencawy.github.io/Sciencawy/data/industrial-biotechnology.json",
};

// نفس منطق lesson_body في scripts/make_seed.py
function lessonBody(lesson) {
  const parts = [`# ${lesson.title}`, `الهدف: ${lesson.objective || ""}`];
  for (const [heading, body] of lesson.sections || []) {
    parts.push(`## ${heading}\n${body}`);
  }
  if (lesson.key && lesson.key.length) {
    parts.push("## نقاط مفتاحية\n" + lesson.key.map((k) => `- ${k}`).join("\n"));
  }
  const table = lesson.table || {};
  if (table.headers && table.rows) {
    const rows = [table.headers.join(" | ")].concat(
      table.rows.map((r) => r.join(" | "))
    );
    parts.push("## جدول مقارنة\n" + rows.join("\n"));
  }
  if (lesson.terms && lesson.terms.length) {
    parts.push("## مصطلحات\n" + lesson.terms.map((t) => `- ${t[0]}: ${t[1]}`).join("\n"));
  }
  if (lesson.mistakes && lesson.mistakes.length) {
    parts.push("## أخطاء شائعة\n" + lesson.mistakes.map((m) => `- ${m}`).join("\n"));
  }
  if (lesson.summary) parts.push(`## الخلاصة\n${lesson.summary}`);
  if (lesson.quick && lesson.quick.length) {
    parts.push("## أسئلة سريعة\n" + lesson.quick.map((q) => `- ${q[0]} ${q[1]}`).join("\n"));
  }
  return parts.filter((p) => p.trim()).join("\n\n");
}

async function insertBatches(env, table, rows, batchSize = 100) {
  let inserted = 0;
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize);
    await rest(env, table, {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(batch),
    });
    inserted += batch.length;
  }
  return inserted;
}

async function handleSetupSeed(request, env) {
  { const denied = guardAdmin(request, env); if (denied) return denied; }
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail(request, env, 503, "الخدمة لسه مش مفعّلة: ناقص إعدادات Supabase.");
  }
  let stage = "جلب بيانات المقرر";
  try {
    const seedBody = await request.json().catch(() => ({}));
    const seedSlug = String(seedBody.slug || "molecular-biology");
    const dataUrl = SEED_DATA_URLS[seedSlug];
    if (!dataUrl) return fail(request, env, 400, "مقرر غير معروف للزرع.");
    const res = await fetch(dataUrl);
    if (!res.ok) throw new Error(`seed data ${res.status}`);
    const data = await res.json();
    const course = data && data.course;
    if (
      !course || !course.slug || !course.title ||
      !Array.isArray(data.lessons) || !data.lessons.length ||
      !Array.isArray(data.questions) || !Array.isArray(data.flashcards)
    ) {
      return fail(request, env, 502, "بيانات المقرر المنشورة ناقصة أو بنيتها غير متوقعة.");
    }
    const slug = course.slug;

    stage = "مسح المقرر القديم";
    const deleted = await rest(env, `courses?slug=eq.${encodeURIComponent(slug)}`, {
      method: "DELETE",
      headers: { Prefer: "return=representation" },
    });

    stage = "إدخال المقرر";
    const courseRows = await rest(env, "courses", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        slug,
        title: course.title,
        description: course.description || null,
        status: "published",
        is_free: true,
      }),
    });
    const courseId = Array.isArray(courseRows) && courseRows[0] && courseRows[0].id;
    if (!courseId) throw new Error("course insert returned no id");

    stage = "إدخال الدروس";
    const lessons = [...data.lessons].sort((a, b) => (a.order || 0) - (b.order || 0));
    const lessonSource = (lesson) =>
      [lesson.chapter, lesson.pages, lesson.source].filter(Boolean).join(" — ") || null;
    const lessonRows = await rest(env, "lessons", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(
        lessons.map((lesson) => ({
          course_id: courseId,
          slug: lesson.id,
          title: lesson.title,
          summary: lesson.summary || null,
          body: lessonBody(lesson),
          source: lessonSource(lesson),
          status: "published",
          sort_order: lesson.order || 0,
        }))
      ),
    });
    const lessonIds = {};
    for (const row of Array.isArray(lessonRows) ? lessonRows : []) {
      lessonIds[row.slug] = row.id;
    }
    if (Object.keys(lessonIds).length !== lessons.length) {
      throw new Error("lesson insert returned incomplete rows");
    }

    stage = "إدخال مقاطع البحث";
    const chunkRows = [];
    for (const lesson of lessons) {
      const pieces = chunkText(lessonBody(lesson));
      pieces.forEach((content, i) => {
        chunkRows.push({
          course_id: courseId,
          lesson_id: lessonIds[lesson.id],
          content,
          chunk_index: i,
          heading: lesson.title,
          source_label: lessonSource(lesson),
        });
      });
    }
    const chunksInserted = await insertBatches(env, "chunks", chunkRows, 50);

    stage = "إدخال الأسئلة";
    const questionRows = data.questions.map((q) => ({
      course_id: courseId,
      lesson_id: lessonIds[q.lessonId] || null,
      external_id: q.id,
      topic: q.topic || null,
      tag: q.tag || null,
      type: q.type || "mcq",
      difficulty: q.difficulty || null,
      source: q.source || null,
      question: q.question,
      choices: Array.isArray(q.choices) ? q.choices : [],
      correct_index: Number.isInteger(q.correctIndex) ? q.correctIndex : null,
      answer: q.answer || q.modelAnswer || null,
      explanation: q.explanation || null,
      doctor_pattern: q.doctorPattern || null,
      warning: q.warning || null,
      notes: q.notes || null,
      legibility: q.legibility || null,
      status: "published",
    }));
    const questionsInserted = await insertBatches(env, "questions", questionRows, 100);

    stage = "إدخال البطاقات";
    const cardRows = data.flashcards.map((card) => ({
      course_id: courseId,
      lesson_id: lessonIds[card.lessonId] || null,
      external_id: card.id,
      front: card.front,
      back: card.back,
      status: "published",
    }));
    const cardsInserted = await insertBatches(env, "flashcards", cardRows, 100);

    return json(request, env, 200, {
      ok: true,
      course_slug: slug,
      course_id: courseId,
      replaced_courses: Array.isArray(deleted) ? deleted.length : 0,
      lessons_inserted: lessons.length,
      chunks_inserted: chunksInserted,
      questions_inserted: questionsInserted,
      flashcards_inserted: cardsInserted,
      note: "الزرع اكتمل. الخطوة التالية: POST /ingest/embeddings بمفتاح الإدارة وكرره لحد ما embedded تبقى صفر.",
    });
  } catch (err) {
    return fail(request, env, 502, "فشل زرع البيانات. إعادة تشغيل /setup-seed آمنة لأنها بتمسح المقرر وتدخله من جديد.");
  }
}

// ---------- آراء الطلاب (استمارة «اطلب مقررك») ----------
// التخزين في جدول feedback الحالي من غير أي تغيير مخطط: الحقول منظمة
// JSON جوه message. القراءة والإدارة بمفتاح الإدارة بس عبر الخادم
// (service role)؛ الواجهة العامة ما عندهاش أي صلاحية قراءة (RLS).
const FEEDBACK_LIMITS = { course: 120, cohort: 120, payment: 80, feature: 80, notes: 1000 };

function cleanField(value, max) {
  return String(value || "").replace(/\s+/g, " ").trim().slice(0, max);
}
async function ipHash(request, env) {
  const ip = request.headers.get("CF-Connecting-IP") || "";
  if (!ip) return null;
  const data = new TextEncoder().encode(`sciencawy-feedback:${env.ADMIN_API_KEY || ""}:${ip}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 32);
}
function parseFeedbackRow(row) {
  let parsed = null;
  try { parsed = JSON.parse(row.message || ""); } catch { parsed = null; }
  if (parsed && parsed.v === 1 && parsed.type === "opinion") {
    return {
      id: row.id, created_at: row.created_at,
      course: parsed.course || "", cohort: parsed.cohort || "",
      payment: parsed.payment || "", feature: parsed.feature || "",
      notes: parsed.notes || "", lang: parsed.lang || "ar",
      read: Boolean(parsed.read),
    };
  }
  // رسائل قديمة/حرة: تتعرض كنص في الملاحظات من غير ما تضيع.
  return {
    id: row.id, created_at: row.created_at, course: "", cohort: "",
    payment: "", feature: "", notes: String(row.message || ""),
    lang: "ar", read: false,
  };
}

async function handleFeedbackSubmit(request, env) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail(request, env, 503, "خدمة الآراء لسه مش مفعّلة.");
  }
  const body = await request.json().catch(() => ({}));
  // مصيدة سبام: حقل مخفي البشر ما بيملوهوش.
  if (String(body.website || "").trim()) {
    return json(request, env, 200, { ok: true });
  }
  const fields = {
    course: cleanField(body.course, FEEDBACK_LIMITS.course),
    cohort: cleanField(body.cohort, FEEDBACK_LIMITS.cohort),
    payment: cleanField(body.payment, FEEDBACK_LIMITS.payment),
    feature: cleanField(body.feature, FEEDBACK_LIMITS.feature),
    notes: String(body.notes || "").trim().slice(0, FEEDBACK_LIMITS.notes),
  };
  if (!fields.course && !fields.notes) {
    return fail(request, env, 400, "اكتب اسم المقرر اللي محتاجه أو ملاحظاتك الأول.");
  }
  const hash = await ipHash(request, env);
  try {
    // حد معدل: 5 إرسالات من نفس العنوان في 10 دقائق، و200 في الساعة إجمالًا.
    const since10 = new Date(Date.now() - 10 * 60 * 1000).toISOString();
    if (hash) {
      const mine = await rest(env,
        `feedback?select=id&created_at=gte.${encodeURIComponent(since10)}` +
        `&message=ilike.${encodeURIComponent(`%"ip":"${hash}"%`)}&limit=6`);
      if (Array.isArray(mine) && mine.length >= 5) {
        return fail(request, env, 429, "بعت آراء كتير في وقت قصير. استنى شوية وحاول تاني.");
      }
    }
    const sinceHour = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const recent = await rest(env,
      `feedback?select=id&created_at=gte.${encodeURIComponent(sinceHour)}&limit=201`);
    if (Array.isArray(recent) && recent.length >= 200) {
      return fail(request, env, 429, "الخدمة مشغولة دلوقتي. حاول بعد شوية.");
    }
    const user = await getUser(request, env).catch(() => null);
    await rest(env, "feedback", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({
        user_id: user ? user.id : null,
        message: JSON.stringify({
          v: 1, type: "opinion", ...fields,
          lang: body.lang === "en" ? "en" : "ar",
          ip: hash, read: false, via: "worker",
        }),
      }),
    });
  } catch {
    return fail(request, env, 502, "مش قادرين نحفظ رأيك دلوقتي. حاول تاني بعد شوية.");
  }
  return json(request, env, 200, { ok: true });
}

async function handleAdminFeedbackList(request, env) {
  { const denied = guardAdmin(request, env); if (denied) return denied; }
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail(request, env, 503, "خدمة الآراء لسه مش مفعّلة.");
  }
  const rows = await rest(env,
    "feedback?select=id,message,created_at&order=created_at.desc&limit=200")
    .catch(() => null);
  if (!Array.isArray(rows)) return fail(request, env, 502, "تعذّرت قراءة الآراء دلوقتي.");
  const items = rows.map(parseFeedbackRow);
  return json(request, env, 200, {
    ok: true,
    count: items.length,
    unread: items.filter((i) => !i.read).length,
    items,
  });
}

async function handleAdminFeedbackUpdate(request, env) {
  { const denied = guardAdmin(request, env); if (denied) return denied; }
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail(request, env, 503, "خدمة الآراء لسه مش مفعّلة.");
  }
  const body = await request.json().catch(() => ({}));
  const id = String(body.id || "");
  const action = String(body.action || "");
  if (!/^[0-9a-f-]{36}$/i.test(id) || !["read", "unread", "delete"].includes(action)) {
    return fail(request, env, 400, "طلب غير مفهوم.");
  }
  try {
    if (action === "delete") {
      await rest(env, `feedback?id=eq.${id}`, { method: "DELETE", headers: { Prefer: "return=minimal" } });
      return json(request, env, 200, { ok: true, deleted: id });
    }
    const rows = await rest(env, `feedback?select=id,message&id=eq.${id}&limit=1`);
    if (!Array.isArray(rows) || !rows.length) return fail(request, env, 404, "الرأي ده مش موجود.");
    let parsed = null;
    try { parsed = JSON.parse(rows[0].message || ""); } catch { parsed = null; }
    const next = parsed && parsed.v === 1 && parsed.type === "opinion"
      ? { ...parsed, read: action === "read" }
      : { v: 1, type: "opinion", course: "", cohort: "", payment: "", feature: "",
          notes: String(rows[0].message || ""), lang: "ar", ip: null, read: action === "read" };
    await rest(env, `feedback?id=eq.${id}`, {
      method: "PATCH", headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ message: JSON.stringify(next) }),
    });
    return json(request, env, 200, { ok: true, id, read: next.read });
  } catch {
    return fail(request, env, 502, "تعذّر تحديث الرأي دلوقتي.");
  }
}

async function handleErrorReports(request, env) {
  const ip = clientIp(request);
  if (rateLimited(errorReportHits, ip, 10, 10 * 60 * 1000) ||
      rateLimited(errorReportHits, "__all__", 200, 60 * 60 * 1000)) {
    return fail(request, env, 429, "بلاغات كتير في وقت قصير. استنى شوية وحاول تاني.");
  }
  recordHit(errorReportHits, ip);
  recordHit(errorReportHits, "__all__");
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return fail(request, env, 503, "خدمة البلاغات لسه مش مفعّلة.");
  }
  const body = await request.json().catch(() => ({}));
  const user = await getUser(request, env).catch(() => null);
  let courseId = null;
  const slug = String(body.course_slug || "").trim();
  if (slug) {
    const course = await getCourse(env, slug).catch(() => null);
    if (course) courseId = course.id;
  }
  await rest(env, "error_reports", {
    method: "POST",
    body: JSON.stringify({
      user_id: user ? user.id : null,
      course_id: courseId,
      course_slug: slug || null,
      question: String(body.question || "").slice(0, 2000) || null,
      answer: String(body.answer || "").slice(0, 4000) || null,
    }),
  });
  return json(request, env, 200, { ok: true });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, "") || "/";
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }
    try {
      if (path === "/health" && request.method === "GET") {
        return json(request, env, 200, { ok: true, service: "sciencawy-worker" });
      }
      if (path === "/ask" && request.method === "POST") return await handleAsk(request, env);
      if (path === "/ingest" && request.method === "POST") return await handleIngest(request, env);
      if (path === "/ingest/embeddings" && request.method === "POST") return await handleEmbedMissing(request, env);
      if (path === "/setup-seed" && request.method === "POST") return await handleSetupSeed(request, env);
      if (path === "/error-reports" && request.method === "POST") return await handleErrorReports(request, env);
      if (path === "/feedback" && request.method === "POST") return await handleFeedbackSubmit(request, env);
      if (path === "/admin/feedback" && request.method === "GET") return await handleAdminFeedbackList(request, env);
      if (path === "/admin/feedback/update" && request.method === "POST") return await handleAdminFeedbackUpdate(request, env);
      return fail(request, env, 404, "المسار ده مش موجود.");
    } catch (err) {
      return fail(request, env, 500, "حصلت مشكلة غير متوقعة في الخدمة. حاول بعد شوية.");
    }
  },
};

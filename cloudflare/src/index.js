// ساينساوي — Cloudflare Worker (خادم وسيط صفر تكلفة بداية)
// الواجهة على GitHub Pages، البيانات والحسابات في Supabase،
// والنماذج عبر Workers AI binding (env.AI).
//
// الأسرار المطلوبة (wrangler secret put، لا تُكتب هنا أبدًا):
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, ADMIN_API_KEY
// متغيرات عادية قابلة للضبط في wrangler.toml [vars].

const DEFAULTS = {
  EMBED_MODEL: "@cf/baai/bge-m3",
  LLM_MODEL: "@cf/qwen/qwen3-30b-a3b-fp8",
  WHISPER_MODEL: "@cf/openai/whisper-large-v3-turbo",
  DAILY_ASK_LIMIT: "20",
  DAILY_TRANSCRIBE_LIMIT: "20",
  MATCH_COUNT: "6",
  MIN_SIMILARITY: "0.35",
  MAX_QUESTION_CHARS: "1000",
  MAX_AUDIO_BYTES: String(8 * 1024 * 1024),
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
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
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
    return fail(request, env, 502, "حصلت مشكلة مؤقتة في خدمة المساعد. حاول بعد شوية.");
  }
  const matches = await rpc(env, "match_chunks", {
    query_embedding: vectors[0],
    match_course_id: course.id,
    match_count: intCfg(env, "MATCH_COUNT"),
    min_similarity: floatCfg(env, "MIN_SIMILARITY"),
  }).catch(() => []);
  if (!Array.isArray(matches) || !matches.length) {
    return json(request, env, 200, {
      answer: "مش لاقي إجابة كافية في محتوى المقرر المنشور هنا. جرّب تسأل بمصطلح من الدرس، أو راجع الدروس في صفحة المقرر.",
      sources: [],
    });
  }
  const context = matches
    .map((m, i) => `[مصدر ${i + 1}] ${m.lesson_title || ""}\n${m.content}`)
    .join("\n\n---\n\n");
  let answer = "";
  try {
    const out = await env.AI.run(cfg(env, "LLM_MODEL"), {
      messages: [
        {
          role: "system",
          content:
            "إنت مساعد مذاكرة لطلاب كلية العلوم. جاوب بالعربي البسيط من المقاطع المعطاة فقط، " +
            "من غير أي معلومة من بره المقاطع. لو المقاطع مش كافية للإجابة قول كده صراحة. " +
            "اذكر المصطلح الإنجليزي بين قوسين عند الحاجة، وخلي الإجابة مركزة ومباشرة.",
        },
        { role: "user", content: `المقاطع من المقرر:\n${context}\n\nسؤال الطالب: ${question}` },
      ],
      max_tokens: 700,
      temperature: 0.2,
    });
    answer = String((out && (out.response || out.result)) || "").trim();
  } catch (err) {
    if (aiQuotaError(err)) {
      return fail(request, env, 429, "حصة الذكاء الاصطناعي المجانية خلصت النهاردة. جرّب بكرة، أو راجع الدروس مباشرة.");
    }
    return fail(request, env, 502, "حصلت مشكلة مؤقتة في خدمة المساعد. حاول بعد شوية.");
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

async function handleTranscribe(request, env) {
  if (!configured(env)) {
    return fail(request, env, 503, "خدمة تحويل الصوت لسه مش مفعّلة. اكتب سؤالك أو استخدم صوت المتصفح.");
  }
  const user = await getUser(request, env);
  if (!user) return fail(request, env, 401, "سجّل دخولك الأول علشان تستخدم تحويل الصوت.");
  const allowed = await rpc(env, "claim_daily_usage", {
    p_user_id: user.id,
    p_course_id: null,
    p_action: "transcribe",
    p_limit: intCfg(env, "DAILY_TRANSCRIBE_LIMIT"),
  }).catch(() => null);
  if (allowed !== true) {
    return fail(request, env, 429, "وصلت لحد تحويل الصوت النهاردة. اكتب سؤالك أو ارجع بكرة.");
  }
  let buffer = null;
  const contentType = request.headers.get("Content-Type") || "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    const file = form && (form.get("audio") || form.get("file"));
    if (file && typeof file.arrayBuffer === "function") buffer = await file.arrayBuffer();
  } else {
    buffer = await request.arrayBuffer().catch(() => null);
  }
  if (!buffer || !buffer.byteLength) return fail(request, env, 400, "مفيش ملف صوت وصلنا.");
  if (buffer.byteLength > intCfg(env, "MAX_AUDIO_BYTES")) {
    return fail(request, env, 413, "ملف الصوت كبير زيادة. سجّل سؤال أقصر وحاول تاني.");
  }
  try {
    const out = await env.AI.run(cfg(env, "WHISPER_MODEL"), {
      audio: base64FromBuffer(buffer),
      task: "transcribe",
      language: "ar",
      vad_filter: true,
    });
    const text = String((out && out.text) || "").trim();
    if (!text) return fail(request, env, 422, "مش قادرين نفهم التسجيل. قرّب من المايك وحاول تاني.");
    return json(request, env, 200, { text });
  } catch (err) {
    if (aiQuotaError(err)) {
      return fail(request, env, 429, "حصة الذكاء الاصطناعي المجانية خلصت النهاردة. اكتب سؤالك أو جرّب بكرة.");
    }
    return fail(request, env, 502, "حصلت مشكلة مؤقتة في تحويل الصوت. حاول بعد شوية.");
  }
}

async function handleIngest(request, env) {
  if (!requireAdmin(request, env)) return fail(request, env, 401, "مفتاح الإدارة غير صحيح.");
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
  if (!requireAdmin(request, env)) return fail(request, env, 401, "مفتاح الإدارة غير صحيح.");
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

async function handleErrorReports(request, env) {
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
        return json(request, env, 200, {
          ok: true,
          service: "sciencawy-worker",
          configured: configured(env),
          supabase_configured: Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY),
          ai_binding: Boolean(env.AI),
          admin_configured: Boolean(env.ADMIN_API_KEY),
          models: {
            embedding: cfg(env, "EMBED_MODEL"),
            llm: cfg(env, "LLM_MODEL"),
            whisper: cfg(env, "WHISPER_MODEL"),
          },
          daily_limits: {
            ask: intCfg(env, "DAILY_ASK_LIMIT"),
            transcribe: intCfg(env, "DAILY_TRANSCRIBE_LIMIT"),
          },
        });
      }
      if (path === "/ask" && request.method === "POST") return await handleAsk(request, env);
      if (path === "/transcribe" && request.method === "POST") return await handleTranscribe(request, env);
      if (path === "/ingest" && request.method === "POST") return await handleIngest(request, env);
      if (path === "/ingest/embeddings" && request.method === "POST") return await handleEmbedMissing(request, env);
      if (path === "/error-reports" && request.method === "POST") return await handleErrorReports(request, env);
      return fail(request, env, 404, "المسار ده مش موجود.");
    } catch (err) {
      return fail(request, env, 500, "حصلت مشكلة غير متوقعة في الخدمة. حاول بعد شوية.");
    }
  },
};

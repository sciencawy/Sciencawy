// ساينساوي — حارس تسجيل الدخول.
// أي زائر غير مسجل يحاول فتح مادة أو دروسها أو أسئلتها أو بطاقاتها أو
// ليلة امتحانها أو امتحانها أو محاكاتها أو تحديها أو خطتها أو مساعدها
// (وكل أدوات الطالب) يتحول لصفحة تسجيل الدخول أولًا، وبعد الدخول يرجع
// لنفس الصفحة اللي كان رايحها عن طريق return آمن داخلي فقط.
// الصفحة الرئيسية وقائمة المقررات والتعريف والخصوصية والشروط والحالة
// وصفحة الدخول نفسها تفضل مفتوحة للزائر.
// بيتحمّل في <head> من غير defer علشان يشتغل قبل عرض محتوى المادة،
// وبيعتمد على نفس جلسة Supabase المحفوظة في localStorage
// (sciencawy_session) اللي بيستخدمها app.js وrefreshSession.
(function () {
  "use strict";

  var GUARDED = {
    "course.html": true,      // المادة ودروسها
    "questions.html": true,   // بنك الأسئلة
    "flashcards.html": true,  // البطاقات
    "night.html": true,       // ليلة الامتحان
    "exam.html": true,        // الامتحان المؤقت
    "simulation.html": true,  // المحاكاة الكاملة
    "challenge.html": true,   // التحدي اليومي
    "plan.html": true,        // خطة المذاكرة
    "assistant.html": true,   // المساعد الذكي
    "progress.html": true,    // تقدم الطالب
    "calendar.html": true,    // تقويم الامتحانات
    "focus.html": true,       // جلسات التركيز
    "admin.html": true        // لوحة الإدارة
  };

  // return آمن: صفحة داخلية محروسة واحدة فقط، من غير نطاق ولا مسار
  // مطلق ولا ../ ولا صفحة الدخول نفسها (علشان ما يحصلش حلقة تحويل).
  function safeReturn(value) {
    if (!value || typeof value !== "string") return null;
    var v = value.trim();
    if (!v || v.length > 300) return null;
    if (/[\s\\]/.test(v)) return null;
    if (v.indexOf("://") !== -1 || v.charAt(0) === "/" || v.charAt(0) === ".") return null;
    var m = /^([a-z0-9-]+\.html)(\?[^#]*)?(#.*)?$/i.exec(v);
    if (!m) return null;
    var page = m[1].toLowerCase();
    if (!GUARDED[page]) return null;
    return page + (m[2] || "") + (m[3] || "");
  }

  window.SciencawyGuard = { guarded: GUARDED, safeReturn: safeReturn };

  var page = (window.location.pathname.split("/").pop() || "").toLowerCase();
  if (!GUARDED[page]) return; // صفحة مفتوحة (منها login.html): لا تحويل

  function toLogin() {
    var ret = page + window.location.search + window.location.hash;
    window.location.replace("login.html?return=" + encodeURIComponent(ret));
  }

  var session = null;
  try { session = JSON.parse(localStorage.getItem("sciencawy_session") || "null"); }
  catch (e) { session = null; }

  if (!session || !session.access_token) { toLogin(); return; }

  var expiresAt = Number(session.expires_at || 0);
  // جلسة صالحة لسه (أو من غير وقت انتهاء مسجل): ادخل عادي من غير شبكة.
  if (!expiresAt || expiresAt * 1000 > Date.now() + 60000) return;

  var cfg = window.SCIENCAWY_CONFIG || {};
  if (!session.refresh_token || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) {
    if (expiresAt * 1000 <= Date.now()) {
      try { localStorage.removeItem("sciencawy_session"); } catch (e) {}
      toLogin();
    }
    return;
  }

  // الجلسة منتهية أو قربت تنتهي: اخفي الصفحة لحد ما التجديد يتحسم،
  // علشان محتوى المادة ما يظهرش قبل التأكد من الدخول.
  var hide = document.createElement("style");
  hide.textContent = "html{visibility:hidden!important}";
  (document.head || document.documentElement).appendChild(hide);
  function show() { if (hide.parentNode) hide.parentNode.removeChild(hide); }

  fetch(cfg.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: cfg.SUPABASE_ANON_KEY },
    body: JSON.stringify({ refresh_token: session.refresh_token })
  }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (data) {
      if (r.ok && data.access_token) {
        try {
          localStorage.setItem("sciencawy_session", JSON.stringify({
            access_token: data.access_token,
            refresh_token: data.refresh_token || session.refresh_token,
            user: data.user || session.user,
            expires_at: data.expires_at ||
              (data.expires_in ? Math.floor(Date.now() / 1000) + Number(data.expires_in) : null)
          }));
        } catch (e) {}
        show();
        return;
      }
      if (r.status === 400 || r.status === 401) {
        // جلسة قديمة مرفوضة: امسحها وحوّل للدخول مع الرجوع لنفس الصفحة.
        try { localStorage.removeItem("sciencawy_session"); } catch (e) {}
        toLogin();
        return;
      }
      show(); // خطأ خادم مؤقت: الجلسة محفوظة، ما نطردش الطالب المسجل
    });
  }).catch(function () {
    show(); // مفيش شبكة: الجلسة محفوظة للمحاولة بها، زي refreshSession
  });
})();

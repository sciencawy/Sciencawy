// ساينساوي — حارس تسجيل الدخول وإكمال البيانات وصلاحية الإدارة.
// الزائر غير المسجل يتحول للدخول، والمسجل اللي بياناته ناقصة يتحول
// لصفحة إكمال البيانات، وبعد الإكمال يرجع لنفس الصفحة (return آمن داخلي).
// الإدارة محصورة في الإيميلين المعلنين هنا وفي سياسات RLS بقاعدة البيانات؛
// إخفاء الواجهة وحده مش حماية، الحماية الفعلية في Supabase بعد تشغيل SQL الترقية.
(function () {
  "use strict";

  var ADMIN_EMAILS = ["shehab.ibrahim.a@gmail.com", "sciencaawy@gmail.com"];
  var GUARDED = {
    "course.html": true, "questions.html": true, "flashcards.html": true,
    "night.html": true, "exam.html": true, "simulation.html": true,
    "challenge.html": true, "plan.html": true, "assistant.html": true,
    "progress.html": true, "calendar.html": true, "focus.html": true,
    "admin.html": true
  };
  // الحقول المطلوبة لإكمال بيانات الطالب (نفس قائمة profile.js وSQL الترقية).
  var REQUIRED_PROFILE_FIELDS = [
    "name_ar", "name_en", "whatsapp", "university", "faculty", "academic_year",
    "department", "program_type", "how_heard"
  ];

  function isGoogleUser(user) {
    if (!user) return false;
    var meta = user.app_metadata || {};
    if (meta.provider === "google") return true;
    if (Array.isArray(meta.providers) && meta.providers.indexOf("google") !== -1) return true;
    return Array.isArray(user.identities) && user.identities.some(function (i) {
      return i && i.provider === "google";
    });
  }
  function isAdminEmail(email) {
    return ADMIN_EMAILS.indexOf(String(email || "").trim().toLowerCase()) !== -1;
  }
  function normalizePhone(value) {
    var v = String(value || "")
      .replace(/[٠-٩]/g, function (d) { return "٠١٢٣٤٥٦٧٨٩".indexOf(d); })
      .replace(/[\s\-()]/g, "");
    if (v.indexOf("+20") === 0) v = "0" + v.slice(3);
    else if (v.indexOf("0020") === 0) v = "0" + v.slice(4);
    else if (/^20(10|11|12|15)\d{8}$/.test(v)) v = "0" + v.slice(2);
    return v;
  }
  function isValidEgyptianMobile(value) {
    return /^01[0125]\d{8}$/.test(normalizePhone(value));
  }
  function fieldValue(profile, field) {
    if (!profile) return "";
    var v = profile[field];
    if ((v == null || v === "") && field === "name_ar") v = profile.full_name;
    if ((v == null || v === "") && field === "academic_year") v = profile.cohort;
    return String(v == null ? "" : v).trim();
  }
  function missingProfileFields(profile) {
    return REQUIRED_PROFILE_FIELDS.filter(function (field) {
      var v = fieldValue(profile, field);
      if (!v) return true;
      if (field === "whatsapp" && (!isValidEgyptianMobile(v) || normalizePhone(v) === "01000000000")) return true;
      if (field === "name_ar" && /تجريبي|اختبار/.test(v)) return true;
      if (field === "name_en" && /test/i.test(v)) return true;
      if (field === "how_heard" && /اختبار|تجريبي/.test(fieldValue(profile, "how_heard_other"))) return true;
      if (["university","faculty","academic_year","department","program_type","how_heard"].indexOf(field) !== -1 &&
          v === "أخرى" && !fieldValue(profile, field + "_other")) return true;
      return false;
    });
  }
  function isProfileComplete(profile) {
    return !!profile && missingProfileFields(profile).length === 0;
  }
  function profileCacheKey(userId) { return "sciencawy_profile_" + userId; }
  function readProfileCache(userId) {
    if (!userId) return null;
    try { return JSON.parse(localStorage.getItem(profileCacheKey(userId)) || "null"); }
    catch (e) { return null; }
  }
  function writeProfileCache(userId, profile, cloudSaved) {
    if (!userId || !profile) return;
    try {
      localStorage.setItem(profileCacheKey(userId), JSON.stringify({
        profile: profile, cloud_saved: !!cloudSaved, saved_at: Date.now()
      }));
    } catch (e) {}
  }
  function cachedProfile(userId) {
    var cached = readProfileCache(userId);
    return cached && cached.profile ? cached.profile : null;
  }

  // return آمن: صفحة داخلية محروسة واحدة فقط (أو courses.html كوجهة عامة
  // بعد الإكمال)، من غير نطاق ولا مسار مطلق ولا ../ ولا login/profile.
  function safeReturn(value) {
    if (!value || typeof value !== "string") return null;
    var v = value.trim();
    if (!v || v.length > 300) return null;
    if (/[\s\\]/.test(v)) return null;
    if (v.indexOf("://") !== -1 || v.charAt(0) === "/" || v.charAt(0) === ".") return null;
    var m = /^([a-z0-9-]+\.html)(\?[^#]*)?(#.*)?$/i.exec(v);
    if (!m) return null;
    var page = m[1].toLowerCase();
    if (!GUARDED[page] && page !== "courses.html" && page !== "index.html") return null;
    return page + (m[2] || "") + (m[3] || "");
  }

  window.SciencawyGuard = {
    guarded: GUARDED, safeReturn: safeReturn, adminEmails: ADMIN_EMAILS.slice(),
    isAdminEmail: isAdminEmail, isGoogleUser: isGoogleUser, requiredProfileFields: REQUIRED_PROFILE_FIELDS.slice(),
    missingProfileFields: missingProfileFields, isProfileComplete: isProfileComplete,
    normalizePhone: normalizePhone, isValidEgyptianMobile: isValidEgyptianMobile,
    readProfileCache: readProfileCache, writeProfileCache: writeProfileCache,
    cachedProfile: cachedProfile, profileCacheKey: profileCacheKey
  };

  var page = (window.location.pathname.split("/").pop() || "").toLowerCase();
  if (!GUARDED[page]) return; // صفحة مفتوحة (منها login/profile): لا تحويل هنا

  function currentReturn() {
    return page + window.location.search + window.location.hash;
  }
  function toLogin() {
    window.location.replace("login.html?return=" + encodeURIComponent(currentReturn()));
  }
  function toProfile() {
    window.location.replace("profile.html?return=" + encodeURIComponent(currentReturn()));
  }

  var session = null;
  try { session = JSON.parse(localStorage.getItem("sciencawy_session") || "null"); }
  catch (e) { session = null; }
  if (!session || !session.access_token) { toLogin(); return; }

  var user = session.user || {};
  var userId = user.id || null;
  var email = user.email || "";
  var admin = isAdminEmail(email);
  // إكمال البيانات والمقررات للطالب بعد دخول جوجل تحديدًا (الإدارة مستثناة).
  if (!isGoogleUser(user)) { toLogin(); return; }

  // لوحة الإدارة للإيميلين فقط في الواجهة، وRLS بيمنع قراءة بيانات غيرهم فعليًا.
  if (page === "admin.html" && !admin) {
    window.location.replace("courses.html");
    return;
  }
  var cfg = window.SCIENCAWY_CONFIG || {};
  var expiresAt = Number(session.expires_at || 0);
  var sessionFresh = !expiresAt || expiresAt * 1000 > Date.now() + 60000;
  var localProfile = cachedProfile(userId);

  // بيانات مكتملة محفوظة محليًا (سحابيًا أو احتياطيًا معلنًا): ادخل فورًا،
  // ونتحقق في الخلفية من السحابة لو الجلسة صالحة من غير ما نعطّل الطالب.
  if (isProfileComplete(localProfile) && sessionFresh) {
    verifyProfileInBackground();
    return;
  }

  // غير كده: اخفي المحتوى لحد ما يتأكد الدخول واكتمال البيانات.
  var hide = document.createElement("style");
  hide.textContent = "html{visibility:hidden!important}";
  (document.head || document.documentElement).appendChild(hide);
  function show() { if (hide.parentNode) hide.parentNode.removeChild(hide); }

  function fetchProfile(token) {
    var fields = REQUIRED_PROFILE_FIELDS.concat([
      "id", "email", "full_name", "cohort", "university_other", "faculty_other",
      "academic_year_other", "department_other", "program_type_other", "how_heard_other", "profile_completed_at", "is_admin"
    ]).join(",");
    return fetch(cfg.SUPABASE_URL.replace(/\/$/, "") +
      "/rest/v1/profiles?id=eq." + encodeURIComponent(userId) +
      "&select=" + encodeURIComponent(fields), {
      headers: { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + token }
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (data) {
        return { ok: r.ok, status: r.status, rows: Array.isArray(data) ? data : null };
      });
    });
  }

  function decideFromProfile(profile, cloudSaved) {
    if (profile) writeProfileCache(userId, profile, cloudSaved);
    if (isProfileComplete(profile)) { show(); return; }
    toProfile();
  }

  function verifyProfileInBackground() {
    if (!userId || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) return;
    fetchProfile(session.access_token).then(function (res) {
      if (res.ok && res.rows && res.rows[0]) {
        var remote = res.rows[0];
        // لو السحابة بتقول ناقص والمحلي مكتمل كاحتياطي (SQL لسه ما اشتغلش)،
        // ما نطردش الطالب في حلقة؛ المحلي المكتمل يفضل هو البوابة لحد الحفظ السحابي.
        if (isProfileComplete(remote)) writeProfileCache(userId, remote, true);
      }
    }).catch(function () {});
  }

  function checkProfile(token) {
    if (!userId || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) {
      decideFromProfile(localProfile, false);
      return;
    }
    fetchProfile(token).then(function (res) {
      if (res.ok && res.rows) {
        var remote = res.rows[0] || null;
        if (isProfileComplete(remote)) { decideFromProfile(remote, true); return; }
        if (isProfileComplete(localProfile)) { show(); return; }
        // ادمج القديم (full_name/cohort/department) في الاحتياطي علشان النموذج يعبّيه.
        if (remote) writeProfileCache(userId, remote, true);
        toProfile();
        return;
      }
      // أعمدة جديدة لسه مش موجودة (SQL الترقية ما اشتغلش) أو خطأ خادم:
      // الاحتياطي المحلي المكتمل يفتح، وغير المكتمل يروح يكمل بياناته.
      if (isProfileComplete(localProfile)) { show(); return; }
      toProfile();
    }).catch(function () {
      if (isProfileComplete(localProfile)) { show(); return; }
      toProfile();
    });
  }

  if (sessionFresh) { checkProfile(session.access_token); return; }

  if (!session.refresh_token || !cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) {
    if (expiresAt * 1000 <= Date.now()) {
      try { localStorage.removeItem("sciencawy_session"); } catch (e) {}
      toLogin();
    } else if (isProfileComplete(localProfile)) show();
    else toProfile();
    return;
  }

  fetch(cfg.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/token?grant_type=refresh_token", {
    method: "POST",
    headers: { "Content-Type": "application/json", apikey: cfg.SUPABASE_ANON_KEY },
    body: JSON.stringify({ refresh_token: session.refresh_token })
  }).then(function (r) {
    return r.json().catch(function () { return {}; }).then(function (data) {
      if (r.ok && data.access_token) {
        var freshUser = data.user || session.user;
        try {
          localStorage.setItem("sciencawy_session", JSON.stringify({
            access_token: data.access_token,
            refresh_token: data.refresh_token || session.refresh_token,
            user: freshUser,
            expires_at: data.expires_at ||
              (data.expires_in ? Math.floor(Date.now() / 1000) + Number(data.expires_in) : null)
          }));
        } catch (e) {}
        if (!isGoogleUser(freshUser)) { toLogin(); return; }
        if (page === "admin.html" && !isAdminEmail(freshUser && freshUser.email)) { window.location.replace("courses.html"); return; }
        userId = (freshUser && freshUser.id) || userId;
        localProfile = cachedProfile(userId);
        checkProfile(data.access_token);
        return;
      }
      if (r.status === 400 || r.status === 401) {
        try { localStorage.removeItem("sciencawy_session"); } catch (e) {}
        toLogin();
        return;
      }
      if (isProfileComplete(localProfile)) show(); else toProfile();
    });
  }).catch(function () {
    if (isProfileComplete(localProfile)) show(); else toProfile();
  });
})();

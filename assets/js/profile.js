// ساينساوي — إكمال بيانات الطالب وتعديلها (على غرار بيانات NGD Academy).
// الحفظ الأساسي في جدول profiles في Supabase (RLS: الطالب لبياناته فقط،
// والإيميلان الإداريان لكل الطلاب). لو أعمدة الترقية لسه مش موجودة في
// القاعدة، بيتحفظ احتياطي محلي واضح الرسالة ولا يُدّعى الحفظ السحابي.
(function () {
  "use strict";
  var S = window.Sciencawy;
  var G = window.SciencawyGuard || {};
  var root = document.querySelector("[data-profile-form]");
  if (!root || !S) return;

  var params = new URLSearchParams(window.location.search);
  var returnTo = G.safeReturn ? G.safeReturn(params.get("return")) : null;
  var adminEditId = params.get("admin_edit");
  var session = S.session();
  var user = (session && session.user) || {};
  var isAdmin = G.isAdminEmail ? G.isAdminEmail(user.email) : false;
  var editingOther = Boolean(adminEditId && isAdmin && adminEditId !== user.id);
  var targetId = editingOther ? adminEditId : user.id;

  var UNIVERSITIES = [
    "جامعة الأزهر — أسيوط", "جامعة الأزهر — القاهرة", "جامعة الأزهر — طنطا",
    "جامعة أسيوط", "جامعة القاهرة", "جامعة عين شمس", "جامعة الإسكندرية",
    "جامعة المنصورة", "جامعة الزقازيق", "جامعة طنطا", "جامعة حلوان",
    "جامعة بنها", "جامعة المنوفية", "جامعة كفر الشيخ", "جامعة الفيوم",
    "جامعة بني سويف", "جامعة المنيا", "جامعة سوهاج", "جامعة جنوب الوادي",
    "جامعة أسوان", "جامعة قناة السويس", "جامعة بورسعيد", "جامعة دمياط",
    "جامعة العريش", "جامعة مطروح", "جامعة الوادي الجديد", "جامعة الأقصر",
    "جامعة السويس", "جامعة دمنهور", "جامعة مدينة السادات", "جامعة الجلالة",
    "جامعة الملك سلمان الدولية", "جامعة العلمين الدولية", "جامعة المنصورة الجديدة",
    "جامعة أهلية أو خاصة", "أخرى"
  ];
  var FACULTIES = [
    "كلية العلوم", "كلية العلوم بنين", "كلية العلوم بنات", "كلية علوم الأرض",
    "كلية علوم البحار والمصايد", "كلية العلوم الصحية التطبيقية",
    "كلية الحاسبات والمعلومات", "كلية الهندسة", "كلية الصيدلة",
    "كلية الطب البيطري", "كلية الزراعة", "كلية التربية — شعبة علوم", "أخرى"
  ];
  var YEARS = [
    "الفرقة الإعدادية", "الفرقة الأولى", "الفرقة الثانية", "الفرقة الثالثة",
    "الفرقة الرابعة", "الفرقة الخامسة", "دبلوم دراسات عليا",
    "ماجستير", "دكتوراه", "خريج"
  ];
  var DEPARTMENTS = [
    "علم الحيوان", "علم النبات", "الكيمياء", "الفيزياء", "الرياضيات",
    "علوم الحاسب", "الجيولوجيا", "الميكروبيولوجي", "الكيمياء الحيوية",
    "العلوم البيئية", "الإحصاء", "الفلك وعلوم الفضاء", "التشريح والأجنة",
    "علم الحيوان والكيمياء", "علم النبات والكيمياء", "الكيمياء والفيزياء",
    "الرياضيات وعلوم الحاسب", "الجيولوجيا والكيمياء", "شعبة عامة", "أخرى"
  ];
  var GOVERNORATES = [
    "القاهرة", "الجيزة", "الإسكندرية", "الدقهلية", "البحر الأحمر", "البحيرة",
    "الفيوم", "الغربية", "الإسماعيلية", "المنوفية", "المنيا", "القليوبية",
    "الوادي الجديد", "السويس", "أسوان", "أسيوط", "بني سويف", "بورسعيد",
    "دمياط", "الشرقية", "جنوب سيناء", "كفر الشيخ", "مطروح", "الأقصر",
    "قنا", "شمال سيناء", "سوهاج", "خارج مصر"
  ];

  function opts(list) { return list.map(function (v) { return [v, v]; }); }
  // [key, labelAr, labelEn, type, required, options, hintAr, hintEn, autocomplete]
  var FIELDS = [
    ["name_ar", "الاسم بالعربي (رباعي لو أمكن)", "Full name in Arabic", "text", true, null,
      "زي ما هو مكتوب في الكارنيه.", "As written on your student ID.", "name"],
    ["name_en", "الاسم بالإنجليزي (للشهادات)", "Name in English (for certificates)", "text", true, null,
      "حروف إنجليزية بس.", "English letters only.", "name"],
    ["email", "البريد الإلكتروني", "Email", "email", true, null,
      "من حساب الدخول، ومش بيتعدل من هنا.", "From your login account; not editable here.", "email"],
    ["whatsapp", "رقم الواتساب", "WhatsApp number", "tel", true, null,
      "رقم موبايل مصري: 01xxxxxxxxx", "Egyptian mobile: 01xxxxxxxxx", "tel"],
    ["university", "الجامعة", "University", "select", true, opts(UNIVERSITIES), "", "", "organization"],
    ["university_other", "اسم الجامعة (لو اخترت أخرى)", "University name (if other)", "text", false, null, "", "", "organization"],
    ["faculty", "الكلية", "Faculty", "select", true, opts(FACULTIES), "", "", ""],
    ["faculty_other", "اسم الكلية (لو اخترت أخرى)", "Faculty name (if other)", "text", false, null, "", "", ""],
    ["academic_year", "الفرقة / السنة الدراسية", "Academic year", "select", true, opts(YEARS), "", "", ""],
    ["department", "القسم / الشعبة / التخصص", "Department / division / major", "select", true, opts(DEPARTMENTS), "", "", ""],
    ["department_other", "اسم القسم (لو اخترت أخرى)", "Department name (if other)", "text", false, null, "", "", ""],
    ["governorate", "المحافظة", "Governorate", "select", true, opts(GOVERNORATES), "", "", "address-level1"],
    ["city", "المدينة / المركز", "City / district", "text", true, null, "", "", "address-level2"],
    ["gender", "النوع", "Gender", "select", false,
      [["ذكر", "ذكر / Male"], ["أنثى", "أنثى / Female"], ["أفضل عدم الذكر", "أفضل عدم الذكر / Prefer not to say"]], "", "", "sex"],
    ["birth_date", "تاريخ الميلاد", "Date of birth", "date", false, null, "", "", "bday"],
    ["program_type", "نوع البرنامج", "Program type", "select", false,
      opts(["عام", "خاص / بمصروفات", "ساعات معتمدة", "مميز", "أخرى"]), "", "", ""],
    ["study_language", "لغة الدراسة / الشعبة", "Study language / section", "select", false,
      opts(["عربي", "إنجليزي", "عربي وإنجليزي"]), "", "", ""],
    ["specialization", "تخصص دقيق / مسار", "Specialization / track", "text", false, null,
      "مثال: كيمياء تحليلية، حشرات طبية…", "E.g. analytical chemistry, medical entomology…", ""],
    ["second_department", "قسم ثانٍ / تخصص فرعي", "Second department / minor", "text", false, null, "", "", ""],
    ["expected_graduation_year", "سنة التخرج المتوقعة", "Expected graduation year", "number", false, null, "", "", ""],
    ["alt_phone", "رقم هاتف بديل", "Alternative phone", "tel", false, null, "", "", "tel"],
    ["telegram", "حساب تيليجرام", "Telegram username", "text", false, null, "@username", "@username", ""],
    ["how_heard", "عرفت ساينساوي منين؟", "How did you hear about Sciencawy?", "select", false,
      opts(["زميل أو صديق", "جروب الكلية", "فيسبوك", "واتساب", "تيليجرام", "بحث جوجل", "أخرى"]), "", "", ""],
    ["interests", "المهارات والاهتمامات والمقررات اللي محتاجها", "Skills, interests and courses you need", "textarea", false, null, "", "", ""],
    ["notes", "ملاحظات إضافية", "Additional notes", "textarea", false, null, "", "", ""]
  ];
  var ALL_KEYS = FIELDS.map(function (f) { return f[0]; });

  var values = {};
  var statusEl = null;
  var cloudState = "unknown"; // unknown | saved | local-only

  function esc(v) { return S.escapeHtml(v == null ? "" : v); }
  function label(f) { return S.t(f[1], f[2]); }

  function render() {
    var requiredNote = S.t("الحقول اللي جنبها * مطلوبة لإكمال بياناتك وفتح المقررات.",
                           "Fields marked * are required to complete your profile and open the courses.");
    var html = '<form class="feedback-form profile-form" id="profile-form" novalidate data-no-i18n>';
    html += '<p class="form-note profile-required-note">' + esc(requiredNote) + "</p>";
    if (editingOther) {
      html += '<p class="notice">' + esc(S.t(
        "إنت بتعدّل بيانات طالب تاني بصفتك إدارة ساينساوي.",
        "You are editing another student's profile as Sciencawy admin.")) + "</p>";
    }
    FIELDS.forEach(function (f) {
      var key = f[0], type = f[3], required = f[4];
      var conditional = /_other$/.test(key);
      html += '<div class="field profile-field" data-field="' + key + '"' +
        (conditional ? ' data-other-for="' + key.replace(/_other$/, "") + '" hidden' : "") + ">";
      html += '<label for="pf-' + key + '">' + esc(label(f)) +
        (required ? ' <span class="req" aria-hidden="true">*</span>' : "") + "</label>";
      var val = values[key] == null ? "" : values[key];
      if (type === "select") {
        html += '<select id="pf-' + key + '" name="' + key + '"' + (required ? " required" : "") + ">";
        html += '<option value="">' + esc(S.t("اختر…", "Choose…")) + "</option>";
        (f[5] || []).forEach(function (o) {
          html += '<option value="' + esc(o[0]) + '"' + (String(val) === o[0] ? " selected" : "") +
            ">" + esc(o[1]) + "</option>";
        });
        html += "</select>";
      } else if (type === "textarea") {
        html += '<textarea id="pf-' + key + '" name="' + key + '" rows="3">' + esc(val) + "</textarea>";
      } else {
        html += '<input id="pf-' + key + '" name="' + key + '" type="' + type + '" value="' + esc(val) + '"' +
          (required ? " required" : "") +
          (key === "email" ? " readonly" : "") +
          (key === "whatsapp" || key === "alt_phone" ? ' inputmode="tel" dir="ltr"' : "") +
          (key === "name_en" || key === "telegram" ? ' dir="ltr"' : "") +
          (f[8] ? ' autocomplete="' + f[8] + '"' : "") +
          (type === "number" ? ' min="2024" max="2045" step="1"' : "") + ">";
      }
      var hint = S.t(f[6], f[7]);
      if (hint) html += '<p class="form-note">' + esc(hint) + "</p>";
      html += '<p class="field-error" data-error-for="' + key + '" role="alert" hidden></p>';
      html += "</div>";
    });
    html += '<div class="hero-actions profile-actions">' +
      '<button class="btn btn-primary" type="submit">' +
      esc(editingOther ? S.t("حفظ بيانات الطالب", "Save student profile")
        : S.t("حفظ وإكمال البيانات", "Save and complete my profile")) + "</button>" +
      (returnTo ? '<a class="btn btn-secondary" href="' + esc(returnTo) + '">' +
        esc(S.t("رجوع من غير حفظ", "Back without saving")) + "</a>" : "") +
      "</div>";
    html += '<p class="form-status" id="profile-status" role="status" aria-live="polite"></p>';
    html += "</form>";
    root.innerHTML = html;
    statusEl = root.querySelector("#profile-status");
    root.querySelector("#profile-form").addEventListener("submit", onSubmit);
    root.querySelectorAll("select").forEach(function (sel) {
      sel.addEventListener("change", syncOtherFields);
    });
    syncOtherFields();
  }

  function syncOtherFields() {
    ["university", "faculty", "department"].forEach(function (key) {
      var sel = root.querySelector("#pf-" + key);
      var wrap = root.querySelector('[data-other-for="' + key + '"]');
      if (!sel || !wrap) return;
      var showOther = sel.value === "أخرى";
      wrap.hidden = !showOther;
      var input = wrap.querySelector("input");
      if (input) input.required = showOther;
    });
  }

  function collect() {
    var out = {};
    FIELDS.forEach(function (f) {
      var el = root.querySelector("#pf-" + f[0]);
      out[f[0]] = el ? String(el.value || "").trim() : "";
    });
    out.whatsapp = G.normalizePhone ? G.normalizePhone(out.whatsapp) : out.whatsapp;
    if (out.alt_phone) out.alt_phone = G.normalizePhone ? G.normalizePhone(out.alt_phone) : out.alt_phone;
    return out;
  }

  function validate(data) {
    var errors = {};
    function req(key, ar, en) { if (!data[key]) errors[key] = S.t(ar, en); }
    req("name_ar", "اكتب اسمك بالعربي.", "Enter your name in Arabic.");
    if (data.name_ar && !/[\u0600-\u06FF]/.test(data.name_ar)) {
      errors.name_ar = S.t("الاسم بالعربي لازم يكون بحروف عربية.", "The Arabic name must use Arabic letters.");
    }
    req("name_en", "اكتب اسمك بالإنجليزي.", "Enter your name in English.");
    if (data.name_en && !/^[A-Za-z][A-Za-z .'-]*$/.test(data.name_en)) {
      errors.name_en = S.t("الاسم بالإنجليزي بحروف إنجليزية بس.", "The English name must use English letters only.");
    }
    req("email", "البريد الإلكتروني مطلوب.", "Email is required.");
    req("whatsapp", "اكتب رقم الواتساب.", "Enter your WhatsApp number.");
    if (data.whatsapp && G.isValidEgyptianMobile && !G.isValidEgyptianMobile(data.whatsapp)) {
      errors.whatsapp = S.t("رقم الواتساب لازم يكون موبايل مصري صحيح: 01xxxxxxxxx",
                            "WhatsApp must be a valid Egyptian mobile: 01xxxxxxxxx");
    }
    ["university", "faculty", "academic_year", "department", "governorate", "city"]
      .forEach(function (key) { req(key, "الحقل ده مطلوب.", "This field is required."); });
    ["university", "faculty", "department"].forEach(function (key) {
      if (data[key] === "أخرى" && !data[key + "_other"]) {
        errors[key + "_other"] = S.t("اكتب الاسم لو اخترت أخرى.", "Type the name if you chose Other.");
      }
    });
    if (data.alt_phone && G.isValidEgyptianMobile && !G.isValidEgyptianMobile(data.alt_phone)) {
      errors.alt_phone = S.t("رقم الهاتف البديل مش صحيح.", "The alternative phone is not valid.");
    }
    if (data.expected_graduation_year) {
      var y = Number(data.expected_graduation_year);
      if (!Number.isInteger(y) || y < 2024 || y > 2045) {
        errors.expected_graduation_year = S.t("اكتب سنة تخرج صحيحة.", "Enter a valid graduation year.");
      }
    }
    if (data.birth_date && new Date(data.birth_date) > new Date()) {
      errors.birth_date = S.t("تاريخ الميلاد مش صحيح.", "Date of birth is not valid.");
    }
    return errors;
  }

  function showErrors(errors) {
    var first = null;
    FIELDS.forEach(function (f) {
      var errEl = root.querySelector('[data-error-for="' + f[0] + '"]');
      var input = root.querySelector("#pf-" + f[0]);
      if (errEl) {
        errEl.textContent = errors[f[0]] || "";
        errEl.hidden = !errors[f[0]];
      }
      if (input) input.setAttribute("aria-invalid", errors[f[0]] ? "true" : "false");
      if (errors[f[0]] && !first) first = input;
    });
    if (first) first.focus();
    return Object.keys(errors).length === 0;
  }

  function toDbPayload(data) {
    var payload = { id: targetId };
    ALL_KEYS.forEach(function (key) {
      var v = data[key];
      if (key === "expected_graduation_year") payload[key] = v ? Number(v) : null;
      else if (key === "birth_date") payload[key] = v || null;
      else payload[key] = v || null;
    });
    payload.full_name = data.name_ar;
    payload.cohort = data.academic_year;
    payload.profile_completed_at = new Date().toISOString();
    payload.updated_at = new Date().toISOString();
    return payload;
  }

  function saveToCloud(payload) {
    return S.refreshSession().then(function (fresh) {
      var token = (fresh || session || {}).access_token;
      if (!token) throw new Error("no-session");
      return fetch(S.config.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/profiles", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: S.config.SUPABASE_ANON_KEY,
          Authorization: "Bearer " + token,
          Prefer: "resolution=merge-duplicates,return=representation"
        },
        body: JSON.stringify(payload)
      }).then(function (r) {
        return r.json().catch(function () { return null; }).then(function (data) {
          if (!r.ok) {
            var err = new Error("supabase " + r.status);
            err.status = r.status;
            err.detail = data && (data.message || data.code || "");
            throw err;
          }
          return Array.isArray(data) ? data[0] : data;
        });
      });
    });
  }

  function onSubmit(event) {
    event.preventDefault();
    var data = collect();
    values = data;
    if (!showErrors(validate(data))) {
      statusEl.textContent = S.t("كمّل الحقول المطلوبة اللي متعلم عليها الأول.",
                                  "Complete the highlighted required fields first.");
      return;
    }
    var btn = root.querySelector("button[type=submit]");
    if (btn) btn.disabled = true;
    statusEl.textContent = S.t("بنحفظ بياناتك…", "Saving your profile…");
    var payload = toDbPayload(data);
    saveToCloud(payload).then(function (saved) {
      cloudState = "saved";
      var profile = Object.assign({}, data, saved || {});
      if (G.writeProfileCache) G.writeProfileCache(targetId, profile, true);
      statusEl.textContent = S.t("اتحفظت بياناتك في حسابك بنجاح.",
                                  "Your profile was saved to your account.");
      finish();
    }).catch(function (err) {
      // الاحتياطي المحلي: يتقال بوضوح إنه مش حفظ سحابي، وبيفتح المحتوى
      // على الجهاز ده لحد ما SQL الترقية يشتغل في لوحة Supabase.
      cloudState = "local-only";
      if (G.writeProfileCache) G.writeProfileCache(targetId, data, false);
      statusEl.textContent = S.t(
        "اتحفظت بياناتك على الجهاز ده كاحتياطي مؤقت، لكن الحفظ السحابي في حسابك لسه مش مؤكد (خدمة البيانات محتاجة تفعيل من الإدارة). تقدر تكمل مذاكرة دلوقتي، وهنحاول الحفظ السحابي تاني لما تفتح الصفحة دي.",
        "Your profile was saved on this device as a temporary backup, but cloud saving to your account is not confirmed yet (the data service needs admin activation). You can keep studying now, and we will retry cloud saving when you open this page again.");
      if (btn) btn.disabled = false;
      window.setTimeout(finish, 1600);
    });
  }

  function finish() {
    if (editingOther) {
      window.location.replace("admin.html");
      return;
    }
    window.location.replace(returnTo || "courses.html");
  }

  function applyProfile(profile) {
    if (!profile) return;
    ALL_KEYS.forEach(function (key) {
      if (profile[key] != null && profile[key] !== "") values[key] = profile[key];
    });
    if (!values.name_ar && profile.full_name) values.name_ar = profile.full_name;
    if (!values.academic_year && profile.cohort) values.academic_year = profile.cohort;
    if (!values.email && profile.email) values.email = profile.email;
  }

  function loadRemote() {
    if (!targetId || !S.supabaseReady) return Promise.resolve(null);
    return S.refreshSession().then(function (fresh) {
      var token = (fresh || session || {}).access_token;
      if (!token) return null;
      var fields = ALL_KEYS.concat(["id", "full_name", "cohort", "is_admin",
        "profile_completed_at", "created_at"]).join(",");
      return fetch(S.config.SUPABASE_URL.replace(/\/$/, "") +
        "/rest/v1/profiles?id=eq." + encodeURIComponent(targetId) +
        "&select=" + encodeURIComponent(fields), {
        headers: { apikey: S.config.SUPABASE_ANON_KEY, Authorization: "Bearer " + token }
      }).then(function (r) {
        if (!r.ok) return null; // أعمدة الترقية لسه مش موجودة: نعتمد على المحلي/القديم
        return r.json().then(function (rows) { return rows && rows[0] ? rows[0] : null; });
      });
    }).catch(function () { return null; });
  }

  function loadLegacyRemote() {
    // قبل تشغيل SQL الترقية الأعمدة الجديدة مش موجودة؛ نقرأ القديم للتعبئة.
    if (!targetId || !S.supabaseReady) return Promise.resolve(null);
    var token = (session || {}).access_token;
    if (!token) return Promise.resolve(null);
    return fetch(S.config.SUPABASE_URL.replace(/\/$/, "") +
      "/rest/v1/profiles?id=eq." + encodeURIComponent(targetId) +
      "&select=id,full_name,cohort,department,is_admin,created_at", {
      headers: { apikey: S.config.SUPABASE_ANON_KEY, Authorization: "Bearer " + token }
    }).then(function (r) {
      if (!r.ok) return null;
      return r.json().then(function (rows) { return rows && rows[0] ? rows[0] : null; });
    }).catch(function () { return null; });
  }

  if (!session || !session.access_token) {
    root.innerHTML = '<div class="feedback-form"><p>' + esc(S.t(
      "سجّل دخولك الأول علشان تكمل بياناتك.",
      "Log in first to complete your profile.")) +
      '</p><p><a class="btn btn-primary" href="login.html' +
      (returnTo ? "?return=" + encodeURIComponent(returnTo) : "") + '">' +
      esc(S.t("تسجيل الدخول", "Log in")) + "</a></p></div>";
    return;
  }
  if (adminEditId && !isAdmin) {
    root.innerHTML = '<div class="feedback-form"><p>' + esc(S.t(
      "تعديل بيانات طالب تاني متاح لإدارة ساينساوي فقط.",
      "Editing another student's profile is for Sciencawy admins only.")) + "</p></div>";
    return;
  }

  values.email = user.email || "";
  var meta = user.user_metadata || {};
  if (meta.full_name || meta.name) {
    // اسم جوجل ممكن يكون عربي أو إنجليزي؛ نحطه في مكانه المناسب كبداية بس.
    var googleName = String(meta.full_name || meta.name);
    if (/[\u0600-\u06FF]/.test(googleName)) values.name_ar = googleName;
    else values.name_en = googleName;
  }
  if (!editingOther && G.cachedProfile) applyProfile(G.cachedProfile(targetId));
  render();
  if (statusEl) statusEl.textContent = S.t("بنحمّل بياناتك المحفوظة…", "Loading your saved profile…");

  loadRemote().then(function (remote) {
    if (remote) {
      applyProfile(remote);
      if (G.writeProfileCache && G.isProfileComplete && G.isProfileComplete(remote)) {
        G.writeProfileCache(targetId, remote, true);
      }
      render();
      return null;
    }
    return loadLegacyRemote().then(function (legacy) {
      if (legacy) { applyProfile(legacy); render(); }
    });
  }).then(function () {
    // لو فيه احتياطي محلي مكتمل لسه ما اتحفظش سحابيًا، حاول تاني بهدوء.
    var cached = G.readProfileCache ? G.readProfileCache(targetId) : null;
    if (!editingOther && cached && cached.profile && !cached.cloud_saved &&
        G.isProfileComplete && G.isProfileComplete(cached.profile)) {
      var data = {};
      ALL_KEYS.forEach(function (k) { data[k] = cached.profile[k] || ""; });
      if (!data.email) data.email = user.email || "";
      if (Object.keys(validate(data)).length === 0) {
        saveToCloud(toDbPayload(data)).then(function (saved) {
          if (G.writeProfileCache) {
            G.writeProfileCache(targetId, Object.assign({}, data, saved || {}), true);
          }
          if (statusEl) statusEl.textContent = S.t(
            "اتأكد حفظ بياناتك سحابيًا في حسابك.",
            "Your profile is now confirmed saved to your account.");
        }).catch(function () {
          if (statusEl) statusEl.textContent = S.t(
            "بياناتك محفوظة على الجهاز ده كاحتياطي مؤقت، والحفظ السحابي لسه مش مؤكد.",
            "Your profile is saved on this device as a temporary backup; cloud saving is not confirmed yet.");
        });
      }
    }
  });

  document.addEventListener("sciencawy:langchange", function () {
    values = Object.assign({}, values, collect());
    render();
  });

  // للاختبارات المحلية فقط: منطق نقي من غير DOM إضافي.
  window.SciencawyProfile = {
    fields: FIELDS, validate: validate, collect: collect,
    isAdmin: isAdmin, editingOther: editingOther
  };
})();

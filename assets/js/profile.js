// ساينساوي — إكمال بيانات الطالب الأساسية وتعديلها.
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
    "جامعة الأزهر — المنصورة", "جامعة الأزهر — الزقازيق", "جامعة الأزهر — الإسكندرية",
    "جامعة القاهرة", "جامعة عين شمس", "جامعة حلوان", "جامعة بنها",
    "جامعة الزقازيق", "جامعة المنصورة", "جامعة طنطا", "جامعة المنوفية",
    "جامعة كفر الشيخ", "جامعة دمنهور", "جامعة الإسكندرية", "جامعة مدينة السادات",
    "جامعة قناة السويس", "جامعة بورسعيد", "جامعة السويس", "جامعة العريش",
    "جامعة دمياط", "جامعة الفيوم", "جامعة بني سويف", "جامعة المنيا",
    "جامعة أسيوط", "جامعة سوهاج", "جامعة جنوب الوادي", "جامعة الأقصر",
    "جامعة أسوان", "جامعة الوادي الجديد", "جامعة مطروح", "جامعة الغردقة",
    "الجامعة الأمريكية بالقاهرة", "الجامعة الألمانية بالقاهرة", "الجامعة البريطانية في مصر",
    "جامعة المستقبل", "جامعة مصر الدولية", "جامعة 6 أكتوبر", "جامعة أكتوبر للعلوم الحديثة والآداب",
    "جامعة النيل", "جامعة زويل للعلوم والتكنولوجيا", "الجامعة المصرية اليابانية للعلوم والتكنولوجيا",
    "جامعة الجلالة", "جامعة الملك سلمان الدولية", "جامعة العلمين الدولية",
    "جامعة المنصورة الجديدة", "جامعة مصر للعلوم والتكنولوجيا", "جامعة فاروس بالإسكندرية",
    "جامعة بدر بالقاهرة", "جامعة حورس", "جامعة الدلتا للعلوم والتكنولوجيا",
    "جامعة النهضة", "جامعة دراية", "جامعة ميريت", "جامعة سفنكس",
    "الجامعة المصرية الروسية", "جامعة الأهرام الكندية", "جامعة سيناء",
    "جامعة العاصمة (حلوان سابقًا)", "جامعة القاهرة الأهلية", "جامعة عين شمس الأهلية",
    "جامعة حلوان الأهلية", "جامعة بنها الأهلية", "جامعة الزقازيق الأهلية",
    "جامعة المنصورة الأهلية", "جامعة طنطا الأهلية", "جامعة المنوفية الأهلية",
    "جامعة كفر الشيخ الأهلية", "جامعة الإسكندرية الأهلية", "جامعة أسيوط الأهلية",
    "جامعة المنيا الأهلية", "جامعة سوهاج الأهلية", "جامعة جنوب الوادي الأهلية",
    "جامعة بني سويف الأهلية", "جامعة الفيوم الأهلية", "جامعة قناة السويس الأهلية",
    "جامعة شرق بورسعيد الأهلية", "جامعة دمياط الأهلية", "جامعة أسوان الأهلية",
    "جامعة الأقصر الأهلية", "جامعة الوادي الجديد الأهلية", "جامعة مطروح الأهلية",
    "جامعة العريش الأهلية", "جامعة السويس الأهلية", "جامعة دمنهور الأهلية",
    "جامعة السادات الأهلية", "جامعة تكنولوجية", "معهد عالٍ", "أخرى"
  ];
  var FACULTIES = [
    "كلية العلوم", "كلية العلوم بنين", "كلية العلوم بنات", "كلية علوم الأرض",
    "كلية علوم البحار والمصايد", "كلية العلوم الصحية التطبيقية", "كلية الحاسبات والمعلومات",
    "كلية الذكاء الاصطناعي", "كلية الهندسة", "كلية الصيدلة", "كلية الطب",
    "كلية طب الأسنان", "كلية العلاج الطبيعي", "كلية التمريض", "كلية الطب البيطري",
    "كلية الزراعة", "كلية التربية", "كلية التربية النوعية", "كلية التجارة",
    "كلية الحقوق", "كلية الآداب", "كلية الألسن", "كلية الإعلام", "كلية الاقتصاد والعلوم السياسية",
    "كلية الآثار", "كلية السياحة والفنادق", "كلية الفنون الجميلة", "كلية الفنون التطبيقية",
    "كلية التربية الرياضية", "كلية الخدمة الاجتماعية", "كلية دار العلوم",
    "كلية أصول الدين", "كلية الشريعة والقانون", "كلية الدراسات الإسلامية والعربية",
    "كلية اللغة العربية", "كلية الدعوة الإسلامية", "كلية القرآن الكريم",
    "كلية التربية بنين", "كلية التربية بنات", "كلية الاقتصاد المنزلي",
    "كلية تكنولوجيا العلوم الصحية", "كلية الملاحة وتكنولوجيا الفضاء",
    "كلية علوم الثروة السمكية والمصايد", "كلية الاستزراع المائي والمصايد البحرية",
    "كلية تكنولوجيا المصايد والأسماك", "كلية النانوتكنولوجي", "أخرى"
  ];
  var YEARS = [
    "الفرقة الإعدادية", "الفرقة الأولى", "الفرقة الثانية", "الفرقة الثالثة",
    "الفرقة الرابعة", "الفرقة الخامسة", "الفرقة السادسة", "الامتياز",
    "دبلوم دراسات عليا", "تمهيدي ماجستير", "ماجستير", "دكتوراه", "خريج", "أخرى"
  ];
  var DEPARTMENTS = [
    "شعبة عامة", "علم الحيوان", "علم النبات", "الكيمياء", "الفيزياء", "الرياضيات",
    "علوم الحاسب", "الجيولوجيا", "الميكروبيولوجي", "الكيمياء الحيوية",
    "العلوم البيئية", "الإحصاء", "الفلك وعلوم الفضاء", "التشريح والأجنة",
    "علم الحيوان والكيمياء", "علم النبات والكيمياء", "الكيمياء والفيزياء",
    "الرياضيات وعلوم الحاسب", "الجيولوجيا والكيمياء", "الكيمياء والميكروبيولوجي",
    "علم الحيوان والميكروبيولوجي", "علم النبات والميكروبيولوجي",
    "الكيمياء التطبيقية", "الكيمياء العضوية", "الكيمياء غير العضوية",
    "الكيمياء الفيزيائية", "الكيمياء التحليلية", "البيوتكنولوجي", "الوراثة",
    "علم الحشرات", "علم الأسماك", "علم الطيور", "علم الثدييات", "علم الزواحف والبرمائيات",
    "الطفيليات", "المناعة", "علم الأنسجة", "علم الخلية", "علم وظائف الأعضاء",
    "علوم البحار", "الجيولوجيا التطبيقية", "الجيوفيزياء", "علوم البترول والتعدين",
    "الرياضيات التطبيقية", "الرياضيات البحتة", "الإحصاء وعلوم الحاسب",
    "الفيزياء الحيوية", "فيزياء الليزر", "علوم المواد", "النانوتكنولوجي",
    "الذكاء الاصطناعي", "علوم البيانات", "الأمن السيبراني", "نظم المعلومات",
    "هندسة البرمجيات", "الطب والجراحة", "طب الأسنان", "الصيدلة الإكلينيكية",
    "التمريض", "العلاج الطبيعي", "الطب البيطري", "الإنتاج الحيواني", "الإنتاج النباتي",
    "علوم الأغذية", "الأراضي والمياه", "وقاية النبات", "الاقتصاد الزراعي",
    "المحاسبة", "إدارة الأعمال", "الاقتصاد", "العلوم السياسية", "القانون",
    "اللغة العربية", "اللغة الإنجليزية", "التاريخ", "الجغرافيا", "علم النفس",
    "علم الاجتماع", "الإعلام", "الشريعة الإسلامية", "أصول الدين", "أخرى"
  ];
  var PROGRAM_TYPES = [
    "انتظام", "انتساب", "انتساب موجه", "برنامج خاص / مميز", "برنامج ساعات معتمدة",
    "برنامج باللغة الإنجليزية", "تعليم مفتوح", "تعليم مدمج", "دراسات عليا",
    "دبلوم مهني", "دبلوم أكاديمي", "ماجستير مهني", "ماجستير أكاديمي",
    "دكتوراه مهنية", "دكتوراه أكاديمية", "أخرى"
  ];
  var HOW_HEARD = [
    "صديق أو زميل", "جروب الدفعة على واتساب", "قناة أو جروب تيليجرام",
    "فيسبوك", "إنستجرام", "تيك توك", "يوتيوب", "لينكدإن", "بحث جوجل",
    "دكتور أو معيد", "إعلان", "من طالب في الكلية", "أخرى"
  ];

  function opts(list) { return list.map(function (v) { return [v, v]; }); }
  // [key, labelAr, labelEn, type, required, options, hintAr, hintEn, autocomplete]
  var FIELDS = [
    ["name_ar", "الاسم بالعربي", "Full name in Arabic", "text", true, null,
      "زي ما هو مكتوب في الكارنيه.", "As written on your student ID.", "name"],
    ["name_en", "الاسم بالإنجليزي", "Full name in English", "text", true, null,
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
    ["academic_year_other", "اكتب الفرقة / السنة (لو اخترت أخرى)", "Academic year (if other)", "text", false, null, "", "", ""],
    ["department", "القسم / الشعبة / التخصص", "Department / division / major", "select", true, opts(DEPARTMENTS), "", "", ""],
    ["department_other", "اسم القسم (لو اخترت أخرى)", "Department name (if other)", "text", false, null, "", "", ""],
    ["program_type", "نوع البرنامج", "Program type", "select", true, opts(PROGRAM_TYPES), "", "", ""],
    ["program_type_other", "اكتب نوع البرنامج (لو اخترت أخرى)", "Program type (if other)", "text", false, null, "", "", ""],
    ["how_heard", "عرفت ساينساوي منين؟", "How did you hear about Sciencawy?", "select", true, opts(HOW_HEARD), "", "", ""],
    ["how_heard_other", "اكتب عرفتنا منين (لو اخترت أخرى)", "How you heard about us (if other)", "text", false, null, "", "", ""]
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
          (key === "whatsapp" ? ' inputmode="tel" dir="ltr"' : "") +
          (f[8] ? ' autocomplete="' + f[8] + '"' : "") +
 ">";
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
    ["university", "faculty", "academic_year", "department", "program_type", "how_heard"].forEach(function (key) {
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
    if (data.name_en && /[\u0600-\u06FF]/.test(data.name_en)) {
      errors.name_en = S.t("الاسم بالإنجليزي لازم يكون بحروف إنجليزية.", "The English name must use English letters.");
    }
    req("email", "البريد الإلكتروني مطلوب.", "Email is required.");
    req("whatsapp", "اكتب رقم الواتساب.", "Enter your WhatsApp number.");
    if (data.whatsapp && ((G.isValidEgyptianMobile && !G.isValidEgyptianMobile(data.whatsapp)) ||
        (G.normalizePhone && G.normalizePhone(data.whatsapp) === "01000000000"))) {
      errors.whatsapp = S.t("رقم الواتساب لازم يكون موبايل مصري صحيح: 01xxxxxxxxx",
                            "WhatsApp must be a valid Egyptian mobile: 01xxxxxxxxx");
    }
    ["university", "faculty", "academic_year", "department", "program_type", "how_heard"]
      .forEach(function (key) { req(key, "الحقل ده مطلوب.", "This field is required."); });
    ["university", "faculty", "academic_year", "department", "program_type", "how_heard"].forEach(function (key) {
      if (data[key] === "أخرى" && !data[key + "_other"]) {
        errors[key + "_other"] = S.t("اكتب الاسم لو اخترت أخرى.", "Type the name if you chose Other.");
      }
    });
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
      payload[key] = v || null;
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
      window.location.replace("courses.html");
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
    if (/تجريبي|اختبار/.test(values.name_ar || "")) values.name_ar = "";
    if (/test/i.test(values.name_en || "")) values.name_en = "";
    if (G.normalizePhone && G.normalizePhone(values.whatsapp || "") === "01000000000") values.whatsapp = "";
    if (/اختبار|تجريبي/.test(values.how_heard_other || "")) { values.how_heard = ""; values.how_heard_other = ""; }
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
  if (!(G.isGoogleUser && G.isGoogleUser(user))) {
    root.innerHTML = '<div class="feedback-form"><p>' + esc(S.t(
      "قبل ما تملأ بياناتك لازم تسجل دخولك بحساب جوجل الأول.",
      "Before filling in your profile, you must sign in with your Google account first.")) +
      '</p><p><a class="btn btn-primary" href="login.html' +
      (returnTo ? "?return=" + encodeURIComponent(returnTo) : "") + '">' +
      esc(S.t("تسجيل الدخول بحساب جوجل", "Sign in with Google")) + "</a></p></div>";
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
if (/[\u0600-\u06FF]/.test(googleName)) values.name_ar = googleName; else values.name_en = googleName;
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

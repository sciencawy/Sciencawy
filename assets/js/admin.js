(function () {
  "use strict";
  var S = window.Sciencawy;
  var G = window.SciencawyGuard || {};
  var session0 = S.session && S.session();
  var isAdmin = Boolean(session0 && session0.user && G.isAdminEmail &&
    G.isAdminEmail(session0.user.email));
  var form = document.querySelector("#ingest-form");
  var status = document.querySelector("#ingest-status");
  var result = document.querySelector("#ingest-result");

  if (!S.apiReady) {
    S.showNotice(S.t("خدمة إدخال المقررات لسه مش متصلة. الصفحة جاهزة، لكن الرفع هيشتغل بعد نشر خدمة الإدخال وضبط عنوانها.", "The course ingestion service is not connected yet. This page is ready, but uploading will work after the service is deployed and its address is set."));
  }

  // ---------- لوحة المتابعة ----------
  // البيانات المعروضة بتتقرأ من Supabase بمفتاح النشر العام عبر S.supabaseSelect،
  // فاللي يظهر هو اللي صلاحيات الواجهة (RLS) تسمح به بس: المحتوى المنشور.
  // البلاغات والآراء وعدد الطلاب محميين في المخطط، فلو القراءة فشلت بنقول كده
  // بصراحة من غير أي أرقام مخترعة. مفتاح الإدارة مش بيتحفظ في أي تخزين؛
  // بيتبعت مرة واحدة للتحقق ويفضل في حقل كلمة المرور طول ما الصفحة مفتوحة بس.
  var dash = document.querySelector("[data-admin-dash]");
  var dashState = { busy: false, status: null, data: null, loadedAt: null, feedback: null, students: null, studentQuery: '' };

  function esc(value) { return S.escapeHtml(value); }
  function num(n) {
    return Number(n).toLocaleString(S.lang() === "en" ? "en-US" : "ar-EG-u-nu-latn");
  }
  function fmtDate(value) {
    var d = new Date(value);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleString(S.lang() === "en" ? "en-GB" : "ar-EG-u-nu-latn");
  }
  function setDashStatus(ar, en) { dashState.status = { ar: ar, en: en }; }

  function quickLinksHtml() {
    var links = [
      { href: "https://sciencawy.github.io/Sciencawy/", ar: "الموقع المنشور", en: "Live site", ext: true },
      { href: "course.html?slug=molecular-biology", ar: "مقرر البيولوجيا الجزيئية", en: "Molecular Biology course" },
      { href: "course.html?slug=entomology-2", ar: "مقرر علم الحشرات 2", en: "Entomology 2 course" },
      { href: "course.html?slug=invertebrates-2", ar: "مقرر اللافقاريات 2", en: "Invertebrates 2 course" },
      { href: "course.html?slug=plant-physiology-2", ar: "مقرر فسيولوجي النبات 2", en: "Plant Physiology 2 course" },
      { href: "course.html?slug=tissue-culture-2", ar: "مقرر زراعة الأنسجة 2", en: "Tissue Culture 2 course" },
      { href: "course.html?slug=genetics-2", ar: "مقرر الوراثة 2", en: "Genetics 2 course" },
      { href: "course.html?slug=vertebrates-2", ar: "مقرر الفقاريات 2", en: "Vertebrates 2 course" },
      { href: "course.html?slug=bacteriology-2", ar: "مقرر مدخل علم البكتيريا", en: "Introduction to Bacteriology course" },
      { href: "course.html?slug=physical-chemistry-2", ar: "مقرر الكيمياء الفيزيائية", en: "Physical Chemistry course" },
      { href: "course.html?slug=organic-chemistry-2", ar: "مقرر الكيمياء العضوية الأليفاتية", en: "Aliphatic Organic Chemistry course" },
      { href: "course.html?slug=microbial-toxins", ar: "مقرر السموم الميكروبية", en: "Microbial Toxins course" }
    ];
    // رابط مشروع Supabase مشتق من عنوانه العام في الإعدادات (مش سر).
    var ref = String((S.config && S.config.SUPABASE_URL) || "")
      .replace(/^https?:\/\//, "").split(".")[0];
    if (ref) {
      links.push({ href: "https://supabase.com/dashboard/project/" + encodeURIComponent(ref),
                   ar: "مشروع Supabase", en: "Supabase project", ext: true });
    }
    links.push({ href: "https://dash.cloudflare.com/", ar: "لوحة Cloudflare", en: "Cloudflare dashboard", ext: true });
    if (S.apiReady) {
      links.push({ href: S.config.API_BASE_URL.replace(/\/$/, "") + "/health",
                   ar: "صحة خدمة المساعد (Worker)", en: "Assistant service health (Worker)", ext: true });
    }
    return '<h3>' + esc(S.t("روابط سريعة", "Quick links")) + "</h3>" +
      '<p class="hero-actions" style="margin-top:10px">' + links.map(function (l) {
        return '<a class="btn btn-secondary" href="' + esc(l.href) + '"' +
          (l.ext ? ' target="_blank" rel="noopener"' : "") + ">" + esc(S.t(l.ar, l.en)) + "</a>";
      }).join("") + "</p>";
  }

  function unreadableHtml(ar, en) {
    return '<div class="notice">' + esc(S.t(ar, en)) + "</div>";
  }

  // رسالة صادقة حسب سبب فشل القراءة: صلاحيات ولا مشكلة تانية.
  function readFailureHtml(labelAr, labelEn, err) {
    var code = err && err.status ? " (" + err.status + ")" : "";
    if (err && (err.status === 401 || err.status === 403)) {
      return unreadableHtml(
        labelAr + ": غير مقروء بصلاحيات الواجهة" + code + ". دي بيانات محمية بـRLS، وتتشاف من لوحة Supabase بس.",
        labelEn + ": not readable with front-end permissions" + code + ". This data is protected by RLS and is only visible from the Supabase dashboard.");
    }
    return unreadableHtml(
      labelAr + ": تعذّرت القراءة دلوقتي" + code + ". مفيش رقم بديل هنعرضه.",
      labelEn + ": could not be read right now" + code + ". We will not show a substitute number.");
  }

  function statCard(labelAr, labelEn, value) {
    return '<div class="card"><h3>' + esc(num(value)) + "</h3><p>" +
      esc(S.t(labelAr, labelEn)) + "</p></div>";
  }

  function resultsHtml(data) {
    var html = "";
    var session = S.session && S.session();
    html += '<p class="form-note">' + esc(S.t(
      "الأعداد دي للمحتوى المنشور بس، مقروءة دلوقتي من Supabase بمفتاح النشر العام" +
        (dashState.loadedAt ? " (" + fmtDate(dashState.loadedAt) + ")" : "") + ".",
      "These counts cover published content only, read just now from Supabase with the public publishable key" +
        (dashState.loadedAt ? " (" + fmtDate(dashState.loadedAt) + ")" : "") + ".")) + "</p>";
    if (session && session.access_token) {
      html += '<p class="form-note">' + esc(S.t(
        "أنت مسجّل دخول بإيميل إدارة ساينساوي، فبيانات الطلاب تحت بتتقرأ بصلاحيات الإدارة في RLS بعد تشغيل SQL الترقية في لوحة Supabase.",
        "You are signed in with a Sciencawy admin email, so student profiles below are read with admin RLS permissions once the upgrade SQL has run in the Supabase dashboard.")) + "</p>";
    }

    // أعداد المحتوى المنشور
    var cards = "";
    if (data.courses.ok) cards += statCard("مقررات منشورة", "Published courses", data.courses.rows.length);
    if (data.lessons.ok) cards += statCard("دروس منشورة", "Published lessons", data.lessons.rows.length);
    if (data.questions.ok) cards += statCard("أسئلة منشورة", "Published questions", data.questions.rows.length);
    if (data.flashcards.ok) cards += statCard("بطاقات منشورة", "Published flashcards", data.flashcards.rows.length);
    if (cards) html += '<div class="cards">' + cards + "</div>";
    ["courses", "lessons", "questions", "flashcards"].forEach(function (key) {
      if (!data[key].ok) {
        var labels = { courses: ["المقررات", "Courses"], lessons: ["الدروس", "Lessons"],
                       questions: ["الأسئلة", "Questions"], flashcards: ["البطاقات", "Flashcards"] };
        html += readFailureHtml(labels[key][0], labels[key][1], data[key].error);
      }
    });

    // تفصيل كل مقرر منشور
    if (data.courses.ok && data.courses.rows.length) {
      function countFor(rows, courseId) {
        if (!rows) return null;
        return rows.filter(function (r) { return r.course_id === courseId; }).length;
      }
      html += "<h3>" + esc(S.t("المقررات المنشورة بالتفصيل", "Published courses in detail")) + "</h3><ul>";
      data.courses.rows.forEach(function (course) {
        var parts = [];
        [["lessons", "درس", "lessons"], ["questions", "سؤال", "questions"], ["flashcards", "بطاقة", "flashcards"]]
          .forEach(function (spec) {
            var n = data[spec[0]].ok ? countFor(data[spec[0]].rows, course.id) : null;
            if (n !== null) parts.push(num(n) + " " + S.t(spec[1], spec[2]));
          });
        html += "<li><strong>" + esc(course.title || course.slug) + "</strong> (" +
          esc(course.slug) + ")" + (parts.length ? " — " + esc(parts.join("، ")) : "") + "</li>";
      });
      html += "</ul>";
    } else if (data.courses.ok) {
      html += unreadableHtml("مفيش مقررات منشورة راجعة من Supabase دلوقتي.",
                             "No published courses are coming back from Supabase right now.");
    }

    // بلاغات الأخطاء: في المخطط مفيش صلاحية قراءة للواجهة أصلًا (إدخال بس).
    html += "<h3>" + esc(S.t("آخر بلاغات الأخطاء", "Latest error reports")) + "</h3>";
    if (!data.errorReports.ok) {
      html += readFailureHtml("بلاغات الأخطاء", "Error reports", data.errorReports.error);
    } else if (!data.errorReports.rows.length) {
      html += '<p class="form-note">' + esc(S.t(
        "القراءة نجحت ومفيش بلاغات راجعة بصلاحيات الواجهة الحالية. ده مش إثبات إن مفيش بلاغات خالص؛ التأكد من لوحة Supabase.",
        "The read succeeded and no reports came back under current front-end permissions. That does not prove there are none at all; check the Supabase dashboard.")) + "</p>";
    } else {
      html += "<ul>" + data.errorReports.rows.map(function (r) {
        return "<li>" + esc(fmtDate(r.created_at)) + " — " + esc(r.course_slug || "") +
          " [" + esc(r.status || "") + "]<br>" +
          esc(String(r.question || "").slice(0, 300)) +
          (r.answer ? "<br>" + esc(String(r.answer).slice(0, 300)) : "") + "</li>";
      }).join("") + "</ul>";
    }

    // عدد الطلاب: البروفايلات بتتقرأ لصاحبها بس، فالعدد الكلي مش متاح من الواجهة.
    html += "<h3>" + esc(S.t("عدد الطلاب", "Number of students")) + "</h3>";
    if (!data.profiles.ok) {
      html += readFailureHtml("عدد الطلاب (جدول profiles)", "Student count (profiles table)", data.profiles.error);
    } else {
      html += '<p class="form-note">' + esc(S.t(
        "عدد صفوف الطلاب الراجعة بصلاحيات الإدارة: " + num(data.profiles.rows.length) +
        " (تفاصيلهم في قسم بيانات الطلاب). لو العدد ده حسابك بس وفيه طلاب تانيين، SQL ترقية الصلاحيات لسه ما اشتغلش في لوحة Supabase.",
        "Student rows returned with admin permissions: " + num(data.profiles.rows.length) +
        " (details in the Student profiles section). If that is only your account while other students exist, the permissions upgrade SQL has not run in the Supabase dashboard yet.")) + "</p>";
    }
    return html;
  }

  function inboxHtml() {
    var fb = dashState.feedback;
    var html = "<h3>" + esc(S.t("آراء الطلاب", "Student feedback")) + "</h3>";
    if (!fb) {
      return html + '<p class="form-note">' + esc(S.t(
        "اكتب مفتاح الإدارة ودوس «اعرض اللوحة» علشان تشوف آراء الطلاب اللي بعتوها من استمارة الرئيسية.",
        "Enter the admin key and press \u201cShow dashboard\u201d to see the feedback students sent from the home page form.")) + "</p>";
    }
    if (fb.state === "loading") {
      return html + '<p class="form-note">' + esc(S.t("بنقرأ الآراء…", "Loading feedback…")) + "</p>";
    }
    if (fb.state === "not-deployed") {
      return html + unreadableHtml(
        "الآراء بتتحفظ فعلًا في قاعدة البيانات، لكن صندوق العرض هنا لسه محتاج نشر تحديث خدمة الـWorker (نقطة /admin/feedback). لحد ما يتنشر، الآراء تتشاف من لوحة Supabase في جدول feedback.",
        "Feedback is being stored in the database, but this inbox still needs the Worker update deployed (/admin/feedback endpoint). Until then, feedback is visible in the Supabase dashboard, feedback table.");
    }
    if (fb.state === "error") {
      return html + unreadableHtml(
        "تعذّرت قراءة الآراء دلوقتي" + (fb.code ? " (" + fb.code + ")" : "") + ". جرّب تاني بعد شوية.",
        "Feedback could not be read right now" + (fb.code ? " (" + fb.code + ")" : "") + ". Try again in a bit.");
    }
    html += '<p class="form-note">' + esc(S.t(
      "إجمالي الآراء المعروضة: " + num(fb.count) + "، منها غير مقروء: " + num(fb.unread) + ". الأحدث الأول.",
      "Feedback shown: " + num(fb.count) + ", unread: " + num(fb.unread) + ". Newest first.")) + "</p>";
    if (!fb.items.length) {
      return html + '<p class="form-note">' + esc(S.t(
        "لسه مفيش آراء وصلت.", "No feedback has arrived yet.")) + "</p>";
    }
    html += '<p class="hero-actions" style="margin-top:10px">' +
      '<button class="btn btn-secondary" type="button" data-fb-copy>' +
      esc(S.t("انسخ كل الآراء", "Copy all feedback")) + "</button></p>";
    html += "<ul>" + fb.items.map(function (r) {
      var lines = [];
      if (r.course) lines.push(S.t("المقرر: ", "Course: ") + r.course);
      if (r.cohort) lines.push(S.t("الفرقة / القسم: ", "Year / Department: ") + r.cohort);
      if (r.payment) lines.push(S.t("الاستعداد للدفع: ", "Willing to pay: ") + r.payment);
      if (r.feature) lines.push(S.t("أهم ميزة: ", "Top feature: ") + r.feature);
      if (r.notes) lines.push(S.t("ملاحظات: ", "Notes: ") + r.notes);
      return "<li>" + (r.read ? "" : "<strong>" + esc(S.t("جديد — ", "New — ")) + "</strong>") +
        esc(fmtDate(r.created_at)) + "<br>" +
        lines.map(function (l) { return esc(l); }).join("<br>") +
        '<br><button class="btn btn-secondary" type="button" data-fb-action="' +
        (r.read ? "unread" : "read") + '" data-fb-id="' + esc(r.id) + '">' +
        esc(r.read ? S.t("علّم كغير مقروء", "Mark unread") : S.t("علّم كمقروء", "Mark read")) +
        '</button> <button class="btn btn-secondary" type="button" data-fb-action="delete" data-fb-id="' +
        esc(r.id) + '">' + esc(S.t("احذف", "Delete")) + "</button></li>";
    }).join("") + "</ul>";
    return html;
  }

  function loadFeedback(adminKey) {
    if (!S.apiReady) { dashState.feedback = { state: "not-deployed" }; return Promise.resolve(); }
    dashState.feedback = { state: "loading" };
    return fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/admin/feedback", {
      headers: { "X-Admin-Key": adminKey }
    }).then(function (r) {
      if (r.status === 404) { dashState.feedback = { state: "not-deployed" }; return null; }
      if (!r.ok) { dashState.feedback = { state: "error", code: r.status }; return null; }
      return r.json();
    }).then(function (data) {
      if (data && data.ok) {
        dashState.feedback = { state: "ok", count: data.count, unread: data.unread, items: data.items || [] };
      }
    }).catch(function () {
      dashState.feedback = { state: "error", code: null };
    });
  }


  // ---------- بيانات الطلاب (للإيميلين الإداريين فقط، وRLS بيفرضها فعليًا) ----------
  function studentComplete(r) {
    return G.isProfileComplete ? G.isProfileComplete(r) : false;
  }
  function studentsHtml() {
    var st = dashState.students;
    var html = '<div class="admin-students"><h3>' +
      esc(S.t("بيانات الطلاب", "Student profiles")) + "</h3>";
    if (!st) return html + '<p class="form-note">' +
      esc(S.t("بنحمّل بيانات الطلاب…", "Loading student profiles…")) + "</p></div>";
    if (st.state === "error") {
      return html + unreadableHtml(
        "تعذّرت قراءة بيانات الطلاب دلوقتي" + (st.code ? " (" + st.code + ")" : "") +
        ". لو SQL ترقية الصلاحيات لسه ما اشتغلش في لوحة Supabase، القراءة هتفضل مقصورة على حسابك بس.",
        "Student profiles could not be read right now" + (st.code ? " (" + st.code + ")" : "") +
        ". If the permissions upgrade SQL has not run in the Supabase dashboard yet, reads stay limited to your own account.") + "</div>";
    }
    var rows = st.rows;
    var complete = rows.filter(studentComplete).length;
    html += '<p class="form-note">' + esc(S.t(
      "إجمالي الطلاب المسجلين: " + num(rows.length) + "، بياناتهم مكتملة: " + num(complete) +
      "، لسه ناقصة: " + num(rows.length - complete) + ".",
      "Registered students: " + num(rows.length) + ", complete profiles: " + num(complete) +
      ", still incomplete: " + num(rows.length - complete) + ".")) + "</p>";
    if (rows.length <= 1) {
      html += unreadableHtml(
        "الراجع دلوقتي حساب واحد بس. لو فيه طلاب تانيين مسجلين، ده معناه إن SQL ترقية صلاحيات الإدارة لسه ما اشتغلش في لوحة Supabase، وRLS لسه بيقصر القراءة على صاحب الحساب.",
        "Only one account came back. If other students are registered, the admin-permissions upgrade SQL has not run in the Supabase dashboard yet, and RLS still limits reads to the account owner.");
    }
    html += '<div class="admin-students-tools">' +
      '<input type="search" id="student-search" placeholder="' +
      esc(S.t("ابحث بالاسم أو الإيميل أو الواتساب أو الجامعة…", "Search by name, email, WhatsApp or university…")) +
      '" value="' + esc(dashState.studentQuery) + '">' +
      '<button class="btn btn-secondary" type="button" data-students-refresh>' +
      esc(S.t("تحديث", "Refresh")) + "</button>" +
      '<button class="btn btn-secondary" type="button" data-students-csv>' +
      esc(S.t("تصدير CSV", "Export CSV")) + "</button></div>";
    var q = dashState.studentQuery.trim().toLowerCase();
    var shown = rows.filter(function (r) {
      if (!q) return true;
      return [r.name_ar, r.name_en, r.full_name, r.email, r.whatsapp, r.university,
        r.faculty, r.academic_year, r.cohort, r.department, r.governorate, r.city]
        .join(" ").toLowerCase().indexOf(q) !== -1;
    });
    if (!shown.length) {
      return html + '<p class="form-note">' +
        esc(S.t("مفيش طالب مطابق للبحث.", "No student matches the search.")) + "</p></div>";
    }
    html += '<div class="student-cards">' + shown.map(function (r) {
      var done = studentComplete(r);
      var name = r.name_ar || r.full_name || r.name_en || S.t("من غير اسم", "No name");
      var lines = [
        [S.t("الاسم بالإنجليزي", "English name"), r.name_en],
        [S.t("البريد", "Email"), r.email],
        [S.t("واتساب", "WhatsApp"), r.whatsapp],
        [S.t("الجامعة", "University"), r.university === "أخرى" ? r.university_other : r.university],
        [S.t("الكلية", "Faculty"), r.faculty === "أخرى" ? r.faculty_other : r.faculty],
        [S.t("الفرقة", "Year"), r.academic_year || r.cohort],
        [S.t("القسم", "Department"), r.department === "أخرى" ? r.department_other : r.department],
        [S.t("المحافظة / المدينة", "Governorate / City"),
          [r.governorate, r.city].filter(Boolean).join(" / ")],
        [S.t("النوع", "Gender"), r.gender],
        [S.t("تاريخ الميلاد", "Date of birth"), r.birth_date],
        [S.t("البرنامج / لغة الدراسة", "Program / Study language"),
          [r.program_type, r.study_language].filter(Boolean).join(" / ")],
        [S.t("التخصص الدقيق", "Specialization"), r.specialization],
        [S.t("سنة التخرج المتوقعة", "Expected graduation"), r.expected_graduation_year],
        [S.t("تيليجرام", "Telegram"), r.telegram],
        [S.t("عرفنا منين", "Heard from"), r.how_heard],
        [S.t("الاهتمامات والمقررات المطلوبة", "Interests / Needed courses"), r.interests],
        [S.t("ملاحظات", "Notes"), r.notes],
        [S.t("تاريخ التسجيل", "Registered"), r.created_at ? fmtDate(r.created_at) : ""]
      ].filter(function (x) { return x[1]; });
      return '<article class="student-card"><h4>' + esc(name) + ' <span class="student-badge' +
        (done ? "" : " incomplete") + '">' +
        esc(done ? S.t("بيانات مكتملة", "Complete") : S.t("بيانات ناقصة", "Incomplete")) +
        (r.is_admin ? " · " + esc(S.t("إدارة", "Admin")) : "") + "</span></h4>" +
        lines.map(function (x) {
          return "<p><strong>" + esc(x[0]) + ":</strong> " + esc(x[1]) + "</p>";
        }).join("") +
        '<div class="hero-actions"><a class="btn btn-secondary" href="profile.html?admin_edit=' +
        esc(r.id) + '">' + esc(S.t("تعديل بياناته", "Edit profile")) + "</a>" +
        (r.whatsapp ? '<a class="btn btn-secondary" target="_blank" rel="noopener" href="https://wa.me/2' +
          esc(String(r.whatsapp).replace(/\D/g, "")) + '">' +
          esc(S.t("واتساب", "WhatsApp")) + "</a>" : "") +
        '<button class="btn btn-secondary" type="button" data-student-delete="' + esc(r.id) + '">' +
        esc(S.t("حذف البروفايل", "Delete profile")) + "</button></div></article>";
    }).join("") + "</div></div>";
    return html;
  }
  function loadStudents() {
    if (!S.supabaseReady) { dashState.students = { state: "error", code: null }; renderDash(true); return; }
    S.refreshSession().then(function () {
      return selectAll("profiles", "select=*&order=created_at.desc");
    }).then(function (rows) {
      dashState.students = { state: "ok", rows: rows || [] };
      renderDash(true);
    }).catch(function (error) {
      var match = /(\d{3})/.exec(String((error && error.message) || ""));
      dashState.students = { state: "error", code: match ? Number(match[1]) : null };
      renderDash(true);
    });
  }
  function exportStudentsCsv() {
    var st = dashState.students;
    if (!st || st.state !== "ok") return;
    var cols = ["name_ar","name_en","email","whatsapp","university","university_other",
      "faculty","faculty_other","academic_year","department","department_other",
      "governorate","city","gender","birth_date","program_type","study_language",
      "specialization","second_department","expected_graduation_year","alt_phone",
      "telegram","how_heard","interests","notes","is_admin","profile_completed_at","created_at"];
    function cell(v) { return '"' + String(v == null ? "" : v).replace(/"/g, '""') + '"'; }
    var csv = "\uFEFF" + cols.join(",") + "\n" + st.rows.map(function (r) {
      return cols.map(function (c) { return cell(r[c]); }).join(",");
    }).join("\n");
    var blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    var a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "sciencawy-students.csv";
    a.click();
    window.setTimeout(function () { URL.revokeObjectURL(a.href); }, 2000);
  }

  function renderDash(preserveKey) {
    if (!dash) return;
    var keyInput = dash.querySelector("#dash-admin-key");
    var keyValue = preserveKey && keyInput ? keyInput.value : "";
    dash.innerHTML =
      '<div class="feedback-form">' +
      "<h2>" + esc(S.t("لوحة متابعة شهاب", "Shehab's follow-up dashboard")) + "</h2>" +
      '<p class="form-note">' + esc(S.t(
        "عرض سريع لحالة الموقع: المحتوى المنشور في Supabase، ومحاولة قراءة البلاغات والآراء وعدد الطلاب بصلاحيات الواجهة — واللي الصلاحيات تمنعه هيتقال بصراحة من غير أرقام مخترعة.",
        "A quick view of the site's state: published content in Supabase, plus an attempt to read error reports, feedback and the student count with front-end permissions — whatever permissions block will be stated plainly, with no invented numbers.")) + "</p>" +
      '<div class="field"><label for="dash-admin-key">' +
        esc(S.t("مفتاح الإدارة (للوحة)", "Admin key (for the dashboard)")) + "</label>" +
      '<input id="dash-admin-key" type="password" autocomplete="off">' +
      '<p class="form-note">' + esc(S.t(
        "المفتاح مش بيتحفظ في المتصفح ولا في أي تخزين؛ بيتبعت مرة واحدة لخدمة الإدخال للتحقق منه بطلب فاضي ما بيكتبش أي حاجة، ويفضل في الحقل ده طول ما الصفحة مفتوحة بس.",
        "The key is not stored in the browser or anywhere else; it is sent once to the ingestion service to verify it with an empty request that writes nothing, and stays only in this field while the page is open.")) + "</p></div>" +
      '<div class="hero-actions" style="margin-top:10px"><button class="btn btn-primary" type="button" id="dash-show"' +
        (dashState.busy ? " disabled" : "") + ">" +
        esc(S.t("اعرض اللوحة", "Show dashboard")) + "</button></div>" +
      '<p class="form-status" id="dash-status" role="status" aria-live="polite">' +
        (dashState.status ? esc(S.t(dashState.status.ar, dashState.status.en)) : "") + "</p>" +
      (dashState.data ? resultsHtml(dashState.data) : "") +
      studentsHtml() +
      inboxHtml() +
      quickLinksHtml() +
      "</div>";
    if (keyValue) dash.querySelector("#dash-admin-key").value = keyValue;
    dash.querySelector("#dash-show").addEventListener("click", showDashboard);
    dash.querySelector("#dash-admin-key").addEventListener("keydown", function (event) {
      if (event.key === "Enter") { event.preventDefault(); showDashboard(); }
    });
  }

  // قراءة كل الصفوف على دفعات، لأن PostgREST بيرجّع 1000 صف كحد أقصى في الطلب.
  function selectAll(table, query) {
    var pageSize = 1000;
    var rows = [];
    function page(offset) {
      return S.supabaseSelect(table, query + "&limit=" + pageSize + "&offset=" + offset)
        .then(function (batch) {
          rows = rows.concat(batch || []);
          if (batch && batch.length === pageSize && offset < pageSize * 50) {
            return page(offset + pageSize);
          }
          return rows;
        });
    }
    return page(0);
  }

  function attempt(promise) {
    return promise.then(
      function (rows) { return { ok: true, rows: rows || [] }; },
      function (error) {
        var match = /(\d{3})/.exec(String((error && error.message) || ""));
        return { ok: false, rows: [], error: { status: match ? Number(match[1]) : null } };
      });
  }

  function loadDashboardData() {
    if (!S.supabaseReady) {
      return Promise.reject(new Error("supabase not configured"));
    }
    return Promise.all([
      attempt(selectAll("courses", "select=id,slug,title&status=eq.published&order=created_at.asc")),
      attempt(selectAll("lessons", "select=id,course_id&status=eq.published")),
      attempt(selectAll("questions", "select=id,course_id&status=eq.published")),
      attempt(selectAll("flashcards", "select=id,course_id&status=eq.published")),
      attempt(S.supabaseSelect("error_reports",
        "select=id,course_slug,question,answer,status,created_at&order=created_at.desc&limit=10")),
      attempt(selectAll("profiles", "select=id,created_at&order=created_at.desc"))
    ]).then(function (r) {
      return { courses: r[0], lessons: r[1], questions: r[2], flashcards: r[3],
               errorReports: r[4], profiles: r[5] };
    });
  }

  function showDashboard() {
    if (dashState.busy) return;
    var keyInput = dash.querySelector("#dash-admin-key");
    var adminKey = keyInput ? keyInput.value : "";
    if (!adminKey) {
      setDashStatus("اكتب مفتاح الإدارة الأول علشان نعرض اللوحة.",
                    "Enter the admin key first to show the dashboard.");
      renderDash(true);
      return;
    }
    if (!S.apiReady) {
      setDashStatus("مش قادرين نتحقق من المفتاح: خدمة الإدخال مش مضبوط عنوانها في الإعدادات، فمش هنعرض اللوحة من غير تحقق.",
                    "We cannot verify the key: the ingestion service address is not set in the configuration, so we will not show the dashboard unverified.");
      renderDash(true);
      return;
    }
    dashState.busy = true;
    setDashStatus("بنتحقق من المفتاح…", "Verifying the key…");
    renderDash(true);
    // تحقق آمن: POST /ingest بجسم فاضي. الخادم بيفحص المفتاح الأول (401 لو غلط)،
    // ولو صح بيرفض الطلب الفاضي (400 «مفيش نص») أو 503 لو الخدمة ناقصها إعداد —
    // في الحالتين المفتاح عدى الفحص ومفيش أي كتابة حصلت.
    fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/ingest", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Key": adminKey },
      body: "{}"
    }).then(function (r) {
      if (r.status === 401) {
        dashState.data = null;
        setDashStatus("مفتاح الإدارة غير صحيح، فمش هنعرض اللوحة.",
                      "The admin key is incorrect, so the dashboard will not be shown.");
        return null;
      }
      if (r.status !== 400 && r.status !== 503) {
        dashState.data = null;
        setDashStatus("مش قادرين نتحقق من المفتاح دلوقتي (الخادم رد " + r.status + ")، فمش هنعرض اللوحة من غير تحقق.",
                      "We cannot verify the key right now (the server replied " + r.status + "), so we will not show the dashboard unverified.");
        return null;
      }
      setDashStatus("المفتاح صح. بنقرأ البيانات من Supabase…",
                    "Key verified. Reading data from Supabase…");
      renderDash(true);
      return Promise.all([loadDashboardData(), loadFeedback(adminKey)]).then(function (pair) {
        var data = pair[0];
        dashState.data = data;
        dashState.loadedAt = new Date().toISOString();
        setDashStatus("اتعرضت اللوحة. اللي صلاحيات الواجهة تمنع قراءته مكتوب تحت بصراحة.",
                      "Dashboard shown. Anything front-end permissions block is stated plainly below.");
      }, function () {
        dashState.data = null;
        setDashStatus("المفتاح صح، لكن قراءة Supabase مش مضبوطة في الإعدادات، فمفيش بيانات نعرضها.",
                      "The key is correct, but Supabase reading is not configured, so there is no data to show.");
      });
    }).catch(function () {
      dashState.data = null;
      setDashStatus("مش قادرين نوصل لخدمة الإدخال للتحقق من المفتاح، فمش هنعرض اللوحة من غير تحقق. جرّب تاني بعد شوية.",
                    "We cannot reach the ingestion service to verify the key, so we will not show the dashboard unverified. Try again in a bit.");
    }).then(function () {
      dashState.busy = false;
      renderDash(true);
    });
  }

  if (!isAdmin) {
    if (dash) dash.innerHTML = '<div class="feedback-form"><h2>' +
      esc(S.t("لوحة الإدارة", "Admin dashboard")) + "</h2><p>" + esc(S.t(
        "الصفحة دي لإدارة ساينساوي فقط. بيانات الطلاب مش بتظهر لأي حساب تاني.",
        "This page is for Sciencawy admins only. Student data is not shown to any other account.")) +
      '</p><p><a class="btn btn-primary" href="courses.html">' +
      esc(S.t("المقررات", "Courses")) + "</a></p></div>";
    if (form) form.hidden = true;
    return;
  }
  renderDash(false);
  loadStudents();

  dash.addEventListener("input", function (event) {
    if (event.target && event.target.id === "student-search") {
      dashState.studentQuery = event.target.value;
      var pos = event.target.selectionStart;
      renderDash(true);
      var input = dash.querySelector("#student-search");
      if (input) { input.focus(); try { input.setSelectionRange(pos, pos); } catch (e) {} }
    }
  });
  dash.addEventListener("click", function (event) {
    if (event.target.closest("[data-students-refresh]")) { loadStudents(); return; }
    if (event.target.closest("[data-students-csv]")) { exportStudentsCsv(); return; }
    var delBtn = event.target.closest("[data-student-delete]");
    if (delBtn) {
      if (!window.confirm(S.t("تحذف بروفايل الطالب ده نهائيًا؟ حساب الدخول نفسه مش هيتمسح.",
                               "Delete this student's profile permanently? The login account itself will not be deleted."))) return;
      delBtn.disabled = true;
      S.refreshSession().then(function (fresh) {
        var token = (fresh || S.session() || {}).access_token;
        return fetch(S.config.SUPABASE_URL.replace(/\/$/, "") +
          "/rest/v1/profiles?id=eq." + encodeURIComponent(delBtn.getAttribute("data-student-delete")), {
          method: "DELETE",
          headers: { apikey: S.config.SUPABASE_ANON_KEY, Authorization: "Bearer " + token }
        });
      }).then(function (r) {
        if (!r.ok) throw new Error("delete " + r.status);
        loadStudents();
      }).catch(function () {
        setDashStatus("تعذّر حذف البروفايل. ممكن SQL صلاحيات الإدارة لسه ما اشتغلش في لوحة Supabase.",
                      "Could not delete the profile. The admin-permissions SQL may not have run in the Supabase dashboard yet.");
        renderDash(true);
      });
      return;
    }
    var copyBtn = event.target.closest("[data-fb-copy]");
    if (copyBtn && dashState.feedback && dashState.feedback.items) {
      var text = dashState.feedback.items.map(function (r) {
        return [fmtDate(r.created_at), r.course, r.cohort, r.payment, r.feature, r.notes]
          .filter(Boolean).join(" | ");
      }).join("\n");
      if (S.copyText) S.copyText(text, dash.querySelector("#dash-status"));
      return;
    }
    var btn = event.target.closest("[data-fb-action]");
    if (!btn) return;
    var keyInput = dash.querySelector("#dash-admin-key");
    var adminKey = keyInput ? keyInput.value : "";
    if (!adminKey || !S.apiReady) return;
    if (btn.getAttribute("data-fb-action") === "delete" &&
        !window.confirm(S.t("تحذف الرأي ده نهائيًا؟", "Delete this feedback permanently?"))) return;
    btn.disabled = true;
    fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/admin/feedback/update", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Admin-Key": adminKey },
      body: JSON.stringify({ id: btn.getAttribute("data-fb-id"), action: btn.getAttribute("data-fb-action") })
    }).then(function (r) {
      if (!r.ok) throw new Error("update failed");
      return loadFeedback(adminKey);
    }).then(function () { renderDash(true); })
      .catch(function () {
        setDashStatus("تعذّر تحديث الرأي دلوقتي.", "Could not update the feedback right now.");
        renderDash(true);
      });
  });

  document.addEventListener("sciencawy:langchange", function () {
    renderDash(true);
    if (!S.apiReady) {
      S.showNotice(S.t("خدمة إدخال المقررات لسه مش متصلة. الصفحة جاهزة، لكن الرفع هيشتغل بعد نشر خدمة الإدخال وضبط عنوانها.",
                       "The course ingestion service is not connected yet. This page is ready, but uploading will work after the service is deployed and its address is set."));
    }
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!S.apiReady) {
      status.textContent = S.t("مش قادرين نرفع دلوقتي: خدمة الإدخال مش منشورة أو عنوانها مش مضبوط في الإعدادات.", "We cannot upload right now: the ingestion service is not deployed or its address is not set in the configuration.");
      return;
    }
    var data = new FormData(form);
    var adminKey = String(data.get("admin_key") || "");
    data.delete("admin_key");
    data.delete("rights");
    status.textContent = S.t("بنرفع المادة ونعالجها… ده ممكن ياخد وقت حسب حجم الملفات.", "Uploading and processing the material… this may take a while depending on file size.");
    result.hidden = true;
    fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/ingest", {
      method: "POST",
      headers: { "X-Admin-Key": adminKey },
      body: data
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok) throw new Error(data.detail || S.t("حصلت مشكلة أثناء معالجة المادة.", "Something went wrong while processing the material."));
          return data;
        });
      })
      .then(function (data) {
        status.textContent = S.t("اتعالجت المادة واتحفظت كمسودة للمراجعة. لسه مش منشورة للطلاب.", "The material was processed and saved as a draft for review. It is not published to students yet.");
        result.hidden = false;
        result.textContent = JSON.stringify(data, null, 2);
      })
      .catch(function (error) { status.textContent = error.message; });
  });
})();

(function () {
  "use strict";
  var S = window.Sciencawy;
  var G = window.SciencawyGuard || {};
  var session0 = S.session && S.session();
  var isAdmin = Boolean(session0 && session0.user && G.isAdminEmail &&
    G.isAdminEmail(session0.user.email));
  var dash = document.querySelector("[data-admin-students]");
  var dashState = { status: null, students: null, studentQuery: '' };
  function setDashStatus(ar, en) { dashState.status = { ar: ar, en: en }; }
  function unreadableHtml(ar, en) {
    return '<div class="notice">' + esc(S.t(ar, en)) + "</div>";
  }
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
        r.faculty, r.academic_year, r.cohort, r.department, r.program_type, r.how_heard]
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
        [S.t("الفرقة", "Year"), (r.academic_year || r.cohort) === "أخرى" ? r.academic_year_other : (r.academic_year || r.cohort)],
        [S.t("القسم", "Department"), r.department === "أخرى" ? r.department_other : r.department],
        [S.t("نوع البرنامج", "Program type"), r.program_type === "أخرى" ? r.program_type_other : r.program_type],
        [S.t("عرفت ساينساوي منين", "How heard about Sciencawy"), r.how_heard === "أخرى" ? r.how_heard_other : r.how_heard],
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
    if (!S.supabaseReady) { dashState.students = { state: "error", code: null }; renderAdmin(); return; }
    S.refreshSession().then(function () {
      return selectAll("profiles", "select=*&order=created_at.desc");
    }).then(function (rows) {
      dashState.students = { state: "ok", rows: rows || [] };
      renderAdmin();
    }).catch(function (error) {
      var match = /(\d{3})/.exec(String((error && error.message) || ""));
      dashState.students = { state: "error", code: match ? Number(match[1]) : null };
      renderAdmin();
    });
  }
  function exportStudentsCsv() {
    var st = dashState.students;
    if (!st || st.state !== "ok") return;
    var cols = ["name_ar","name_en","email","whatsapp","university","university_other","faculty","faculty_other","academic_year","academic_year_other","department","department_other","program_type","program_type_other","how_heard","how_heard_other","is_admin","profile_completed_at","created_at"];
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


  function renderAdmin() {
    if (!dash) return;
    if (!isAdmin) {
      dash.innerHTML = '<div class="feedback-form"><h2>' +
        esc(S.t("بيانات الطلاب", "Student profiles")) + "</h2><p>" + esc(S.t(
          "الصفحة دي لإدارة ساينساوي فقط، وبيانات الطلاب مش بتظهر لأي حساب تاني.",
          "This page is for Sciencawy admins only; student data is not shown to any other account.")) +
        '</p><p><a class="btn btn-primary" href="courses.html">' +
        esc(S.t("المقررات", "Courses")) + "</a></p></div>";
      return;
    }
    dash.innerHTML = '<div class="feedback-form">' +
      '<p class="form-status" role="status" aria-live="polite">' +
      (dashState.status ? esc(S.t(dashState.status.ar, dashState.status.en)) : "") + "</p>" +
      studentsHtml() + "</div>";
  }
  renderAdmin();
  if (isAdmin) loadStudents();
  if (dash) {
    dash.addEventListener("input", function (event) {
      if (event.target && event.target.id === "student-search") {
        dashState.studentQuery = event.target.value;
        var pos = event.target.selectionStart;
        renderAdmin();
        var input = dash.querySelector("#student-search");
        if (input) { input.focus(); try { input.setSelectionRange(pos, pos); } catch (e) {} }
      }
    });
    dash.addEventListener("click", function (event) {
      if (event.target.closest("[data-students-refresh]")) { loadStudents(); return; }
      if (event.target.closest("[data-students-csv]")) { exportStudentsCsv(); return; }
      var delBtn = event.target.closest("[data-student-delete]");
      if (!delBtn) return;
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
        setDashStatus("تعذّر حذف البروفايل دلوقتي.", "Could not delete the profile right now.");
        renderAdmin();
      });
    });
  }
  document.addEventListener("sciencawy:langchange", renderAdmin);
})();

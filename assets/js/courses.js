(function () {
  "use strict";
  var S = window.Sciencawy;
  var upcoming = document.querySelector("[data-upcoming-courses]");
  var published = document.querySelector("[data-published-courses]");

  // المقررات القادمة من ملف البيانات المحلي
  if (upcoming) {
    fetch("data/courses.json", { cache: "no-store" })
      .then(function (r) { if (!r.ok) throw new Error("no data"); return r.json(); })
      .then(function (data) {
        var items = Array.isArray(data.upcoming) ? data.upcoming : [];
        if (!items.length) return;
        upcoming.innerHTML = items.map(function (c) {
          return '<article class="course-card"><div><span class="status-pill">' +
            S.escapeHtml(c.status || "قيد الإعداد") + '</span><h2 style="margin-top:14px">' +
            S.escapeHtml(c.title || "مقرر قادم") + '</h2><p>لسه مفيش دروس منشورة، والمحتوى هيظهر بعد إدخال المادة ومراجعتها.</p>' +
            '<div class="course-meta"><span class="tag">' + S.escapeHtml(c.access || "") + '</span></div></div>' +
            (c.slug ? '<a class="btn btn-secondary" href="course.html?slug=' + encodeURIComponent(c.slug) + '">صفحة المقرر</a>' : "") +
            "</article>";
        }).join("");
      })
      .catch(function () { /* الحالة الثابتة في الصفحة تفضل ظاهرة */ });
  }

  // المقررات المنشورة من Supabase لو الإعدادات جاهزة
  if (published && S.supabaseReady) {
    S.supabaseSelect("courses", "select=slug,title,description,is_free&status=eq.published&order=created_at.asc")
      .then(function (rows) {
        if (!rows.length) return;
        published.innerHTML = "<h2 style='margin-top:36px'>مقررات منشورة</h2>" + rows.map(function (c) {
          return '<article class="course-card"><div><span class="status-pill">منشور</span><h2 style="margin-top:14px">' +
            S.escapeHtml(c.title) + "</h2><p>" + S.escapeHtml(c.description || "") + "</p>" +
            '<div class="course-meta"><span class="tag">' + (c.is_free ? "مجاني" : "مدفوع") + "</span></div></div>" +
            '<a class="btn btn-primary" href="course.html?slug=' + encodeURIComponent(c.slug) + '">افتح المقرر</a></article>';
        }).join("");
      })
      .catch(function () { /* من غير مقررات منشورة، الحالة الفارغة تكفي */ });
  }
})();

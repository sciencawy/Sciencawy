(function () {
  "use strict";
  var S = window.Sciencawy;
  var slug = new URLSearchParams(location.search).get("slug") || "";
  var titleEl = document.querySelector("[data-course-title]");
  var descEl = document.querySelector("[data-course-description]");
  var statusEl = document.querySelector("[data-course-status]");
  var accessEl = document.querySelector("[data-course-access]");
  var emptyEl = document.querySelector("[data-course-empty]");
  var lessonsEl = document.querySelector("[data-lessons]");

  if (!S.supabaseReady) return; // الحالة الفارغة الصادقة تفضل كما هي

  S.supabaseSelect("courses", "select=id,slug,title,description,status,is_free&slug=eq." + encodeURIComponent(slug))
    .then(function (rows) {
      if (!rows.length) return;
      var course = rows[0];
      titleEl.textContent = course.title;
      if (course.description) descEl.textContent = course.description;
      statusEl.textContent = course.status === "published" ? "منشور" : "قيد الإعداد";
      accessEl.textContent = course.is_free ? "مجاني" : "مدفوع";
      if (course.status !== "published") return;
      return S.supabaseSelect("lessons",
        "select=title,summary,sort_order&course_id=eq." + course.id + "&status=eq.published&order=sort_order.asc")
        .then(function (lessons) {
          if (!lessons.length) return;
          emptyEl.hidden = true;
          lessonsEl.innerHTML = lessons.map(function (lesson, i) {
            return '<article class="card" style="margin-bottom:16px"><h3>' + (i + 1) + ". " +
              S.escapeHtml(lesson.title) + "</h3><p>" + S.escapeHtml(lesson.summary || "") + "</p></article>";
          }).join("");
        });
    })
    .catch(function () { /* الحالة الفارغة تفضل ظاهرة */ });
})();

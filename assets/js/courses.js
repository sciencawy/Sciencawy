(function () {
  "use strict";
  var S = window.Sciencawy;
  var upcoming = document.querySelector("[data-upcoming-courses]");
  var published = document.querySelector("[data-published-courses]");
  fetch("data/courses.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("no data"); return r.json(); })
    .then(function (data) {
      var courses = Array.isArray(data.courses) ? data.courses : [];
      if (published && courses.length) {
        published.innerHTML = courses.map(function (c) {
          return '<article class="course-card"><div><span class="status-pill">' +
            S.escapeHtml(c.status || "متاح الآن") + '</span><h2 style="margin-top:14px">' +
            S.escapeHtml(c.title) + '</h2><p>' + S.escapeHtml(c.description || "") + '</p>' +
            '<div class="course-meta"><span class="tag">' + S.escapeHtml(c.access || "") + '</span>' +
            '<span class="tag">' + c.lessons + ' درسًا</span><span class="tag">' + c.questions +
            ' سؤالًا</span><span class="tag">' + c.flashcards + ' بطاقة</span></div></div>' +
            '<a class="btn btn-primary" href="course.html?slug=' + encodeURIComponent(c.slug) + '">افتح المقرر</a></article>';
        }).join("");
        if (upcoming) upcoming.hidden = true;
      }
    })
    .catch(function () {});
  if (published && S.supabaseReady) {
    S.supabaseSelect("courses", "select=slug,title,description,is_free&status=eq.published&order=created_at.asc")
      .then(function (rows) {
        rows.filter(function (c) { return c.slug !== "molecular-biology"; }).forEach(function (c) {
          published.insertAdjacentHTML("beforeend",
            '<article class="course-card"><div><span class="status-pill">منشور</span><h2 style="margin-top:14px">' +
            S.escapeHtml(c.title) + '</h2><p>' + S.escapeHtml(c.description || "") + '</p>' +
            '<div class="course-meta"><span class="tag">' + (c.is_free ? "مجاني" : "مدفوع") + '</span></div></div>' +
            '<a class="btn btn-primary" href="course.html?slug=' + encodeURIComponent(c.slug) + '">افتح المقرر</a></article>');
        });
      })
      .catch(function () {});
  }
})();

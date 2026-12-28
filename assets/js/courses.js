(function () {
  "use strict";
  var S = window.Sciencawy;
  var upcoming = document.querySelector("[data-upcoming-courses]");
  var published = document.querySelector("[data-published-courses]");
  var localCourses = null;
  var remoteCourses = [];

  function pick(course, field) {
    if (S.lang() === "en" && course[field + "_en"]) return course[field + "_en"];
    return course[field] || "";
  }
  function progressHtml(c) {
    var map = {};
    try { map = JSON.parse(localStorage.getItem("sciencawy_course_progress") || "{}"); } catch (e) {}
    var p = map[c.slug] || { done: 0, total: c.lessons };
    var pct = p.total ? Math.round(p.done / p.total * 100) : 0;
    return '<div class="course-progress"><div class="course-progress-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><span style="width:' + pct + '%"></span></div><small>' +
      S.t("خلصت " + p.done + " من " + p.total + " درسًا", "Finished " + p.done + " of " + p.total + " lessons") + "</small></div>";
  }
  function render() {
    if (!published) return;
    var html = "";
    if (localCourses && localCourses.length) {
      var profile = S.studentProfile ? S.studentProfile() : null;
      html += S.sortCoursesForStudent(localCourses).map(function (c) {
        var mine = profile && S.courseScore(c.slug, profile) >= 5;
        return '<article class="course-card course-accent-' + c.slug + '"><div><span class="status-pill">' +
          S.escapeHtml(pick(c, "status") || S.t("متاح الآن", "Available now")) +
          '</span>' + (mine ? ' <span class="tag">' + S.t("من مقررات فرقتك وقسمك", "For your year and department") + '</span>' : '') + '<h2 style="margin-top:14px">' + S.escapeHtml(pick(c, "title")) + "</h2><p>" +
          S.escapeHtml(pick(c, "description")) + '</p><div class="course-meta"><span class="tag">' +
          S.escapeHtml(pick(c, "access")) + '</span><span class="tag">' +
          S.t(c.lessons + " درسًا", c.lessons + " lessons") + '</span><span class="tag">' +
          S.t(c.questions + " سؤالًا", c.questions + " questions") + '</span><span class="tag">' +
          S.t(c.flashcards + " بطاقة", c.flashcards + " flashcards") + "</span></div>" + progressHtml(c) + "</div>" +
          '<a class="btn btn-primary" href="course.html?slug=' + encodeURIComponent(c.slug) + '">' +
          S.t("افتح المقرر", "Open the course") + "</a></article>";
      }).join("");
      if (upcoming) upcoming.hidden = true;
    }
    html += remoteCourses.map(function (c) {
      return '<article class="course-card"><div><span class="status-pill">' +
        S.t("منشور", "Published") + '</span><h2 style="margin-top:14px">' +
        S.escapeHtml(c.title) + "</h2><p>" + S.escapeHtml(c.description || "") +
        '</p><div class="course-meta"><span class="tag">' +
        (c.is_free ? S.t("مجاني", "Free") : S.t("مدفوع", "Paid")) + "</span></div></div>" +
        '<a class="btn btn-primary" href="course.html?slug=' + encodeURIComponent(c.slug) + '">' +
        S.t("افتح المقرر", "Open the course") + "</a></article>";
    }).join("");
    if (html) published.innerHTML = html;
  }

  fetch("data/courses.json", { cache: "no-store" })
    .then(function (r) { if (!r.ok) throw new Error("no data"); return r.json(); })
    .then(function (data) {
      localCourses = Array.isArray(data.courses) ? data.courses : [];
      render();
    })
    .catch(function () {});
  if (published && S.supabaseReady) {
    S.supabaseSelect("courses", "select=slug,title,description,is_free&status=eq.published&order=created_at.asc")
      .then(function (rows) {
        var localSlugs = (localCourses || []).map(function (c) { return c.slug; });
        remoteCourses = rows.filter(function (c) { return localSlugs.indexOf(c.slug) === -1 && c.slug !== "molecular-biology" && c.slug !== "entomology-2" && c.slug !== "invertebrates-2" && c.slug !== "plant-physiology-2" && c.slug !== "tissue-culture-2" && c.slug !== "genetics-2" && c.slug !== "vertebrates-2" && c.slug !== "bacteriology-2" && c.slug !== "physical-chemistry-2" && c.slug !== "organic-chemistry-2" && c.slug !== "microbial-toxins" && c.slug !== "industrial-biotechnology"; });
        render();
      })
      .catch(function () {});
  }
  document.addEventListener("sciencawy:langchange", render);
})();

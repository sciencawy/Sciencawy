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
  function render() {
    if (!published) return;
    var html = "";
    if (localCourses && localCourses.length) {
      html += localCourses.map(function (c) {
        return '<article class="course-card course-accent-' + (c.slug === "entomology-2" ? "entomology" : c.slug === "invertebrates-2" ? "invertebrates" : c.slug === "plant-physiology-2" ? "plant" : c.slug === "tissue-culture-2" ? "tissue" : c.slug === "genetics-2" ? "genetics" : c.slug === "vertebrates-2" ? "vertebrates" : "molecular") + '"><div><span class="status-pill">' +
          S.escapeHtml(pick(c, "status") || S.t("متاح الآن", "Available now")) +
          '</span><h2 style="margin-top:14px">' + S.escapeHtml(pick(c, "title")) + "</h2><p>" +
          S.escapeHtml(pick(c, "description")) + '</p><div class="course-meta"><span class="tag">' +
          S.escapeHtml(pick(c, "access")) + '</span><span class="tag">' +
          S.t(c.lessons + " درسًا", c.lessons + " lessons") + '</span><span class="tag">' +
          S.t(c.questions + " سؤالًا", c.questions + " questions") + '</span><span class="tag">' +
          S.t(c.flashcards + " بطاقة", c.flashcards + " flashcards") + "</span></div></div>" +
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
        remoteCourses = rows.filter(function (c) { return localSlugs.indexOf(c.slug) === -1 && c.slug !== "molecular-biology" && c.slug !== "entomology-2" && c.slug !== "invertebrates-2" && c.slug !== "plant-physiology-2" && c.slug !== "tissue-culture-2" && c.slug !== "genetics-2" && c.slug !== "vertebrates-2" && c.slug !== "bacteriology-2" && c.slug !== "physical-chemistry-2" && c.slug !== "organic-chemistry-2" && c.slug !== "microbial-toxins"; });
        render();
      })
      .catch(function () {});
  }
  document.addEventListener("sciencawy:langchange", render);
})();

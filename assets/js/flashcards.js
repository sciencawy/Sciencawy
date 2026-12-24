(function () {
  "use strict";
  var S = window.Sciencawy;
  var empty = document.querySelector("[data-flash-empty]");
  var wrap = document.querySelector("[data-flashcards]");
  var rows = [];
  var courseSelect = document.querySelector("#course-select");
  var courseSlug = new URLSearchParams(location.search).get("slug") || "molecular-biology";
  var index = 0, flipped = false;
  function applyCourseTheme(){document.body.classList.toggle("course-theme-entomology",courseSlug==="entomology-2");document.body.classList.toggle("course-theme-invertebrates",courseSlug==="invertebrates-2");document.body.classList.toggle("course-theme-plant",courseSlug==="plant-physiology-2");document.body.classList.toggle("course-theme-tissue",courseSlug==="tissue-culture-2");document.body.classList.toggle("course-theme-genetics",courseSlug==="genetics-2");document.body.classList.toggle("course-theme-vertebrates",courseSlug==="vertebrates-2");;document.body.classList.toggle("course-theme-molecular",courseSlug!=="entomology-2"&&courseSlug!=="invertebrates-2"&&courseSlug!=="plant-physiology-2"&&courseSlug!=="tissue-culture-2"&&courseSlug!=="genetics-2"&&courseSlug!=="vertebrates-2");}
  applyCourseTheme();

  function knownIds() {
    try { return JSON.parse(localStorage.getItem("sciencawy_known_cards") || "[]"); }
    catch (e) { return []; }
  }
  function render() {
    if (!rows.length) return;
    empty.hidden = true;
    var card = rows[index];
    var known = knownIds();
    wrap.innerHTML =
      '<p class="form-status" style="text-align:center">' + S.t(
        "عرفت " + known.length + " من " + rows.length + " بطاقة على هذا الجهاز.",
        "You know " + known.length + " of " + rows.length + " flashcards on this device.") + "</p>" +
      '<div class="progress-track" aria-hidden="true"><span style="width:' + (rows.length ? Math.round(known.length / rows.length * 100) : 0) + '%"></span></div>' +
      '<div class="flashcard" role="button" tabindex="0" aria-label="' +
      S.t("اقلب البطاقة", "Flip the card") + '">' +
      '<span class="tag">' + S.t("بطاقة " + (index + 1) + " من " + rows.length,
                                 "Card " + (index + 1) + " of " + rows.length) + "</span>" +
      "<h2 style='margin-top:18px'>" + S.escapeHtml(flipped ? card.back : card.front) + "</h2>" +
      "<p>" + (flipped
        ? S.t("اضغط علشان ترجع للوجه الأول", "Click to go back to the front")
        : S.t("اضغط علشان تشوف الإجابة", "Click to see the answer")) + "</p></div>" +
      '<div class="hero-actions" style="justify-content:center">' +
      '<button class="btn btn-secondary" type="button" data-prev>' + S.t("اللي قبلها", "Previous") + "</button>" +
      '<button class="btn btn-primary" type="button" data-known>' + S.t("عرفتها", "I knew it") + "</button>" +
      '<button class="btn btn-secondary" type="button" data-next>' + S.t("اللي بعدها", "Next") + "</button></div>";
    var el = wrap.querySelector(".flashcard");
    el.addEventListener("click", function () { flipped = !flipped; render(); });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipped = !flipped; render(); }
    });
    wrap.querySelector("[data-prev]").addEventListener("click", function () {
      index = (index - 1 + rows.length) % rows.length; flipped = false; render();
    });
    wrap.querySelector("[data-next]").addEventListener("click", function () {
      index = (index + 1) % rows.length; flipped = false; render();
    });
    wrap.querySelector("[data-known]").addEventListener("click", function () {
      var knownNow = knownIds();
      if (knownNow.indexOf(card.id) === -1) knownNow.push(card.id);
      localStorage.setItem("sciencawy_known_cards", JSON.stringify(knownNow));
      index = (index + 1) % rows.length; flipped = false; render();
    });
  }
  function load() {
    S.loadLocalCourse(courseSlug).then(function (data) {
      rows = data.flashcards;
      var wanted = new URLSearchParams(location.search).get("card");
      if (wanted) {
        var at = rows.findIndex(function (c) { return c.id === wanted; });
        if (at !== -1) index = at;
      }
      if (index >= rows.length) index = 0;
      render();
    }).catch(function () {
      if (!S.supabaseReady) {
        S.showNotice(S.t("مش قادرين نحمّل البطاقات دلوقتي.",
                         "We could not load the flashcards right now."));
        return;
      }
      S.supabaseSelect("flashcards", "select=id,front,back&status=eq.published&order=created_at.asc")
        .then(function (data) { rows = data; render(); }).catch(function () {});
    });
  }
  function fillCourses() {
    if (!courseSelect) { load(); return; }
    S.loadCourseRegistry().then(function (courses) {
      courseSelect.innerHTML = courses.map(function (c) {
        return '<option value="' + S.escapeHtml(c.slug) + '">' +
          S.escapeHtml(S.lang() === "en" && c.title_en ? c.title_en : c.title) + "</option>";
      }).join("");
      courseSelect.value = courseSlug;
      load();
    }).catch(load);
  }
  if (courseSelect) courseSelect.addEventListener("change", function () {
    courseSlug = courseSelect.value; applyCourseTheme(); index = 0; flipped = false; load();
  });
  fillCourses();
  document.addEventListener("sciencawy:langchange", fillCourses);
})();

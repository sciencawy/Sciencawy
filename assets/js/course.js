(function () {
  "use strict";
  var S = window.Sciencawy;
  var slug = new URLSearchParams(location.search).get("slug") || "molecular-biology";
  var titleEl = document.querySelector("[data-course-title]");
  var descEl = document.querySelector("[data-course-description]");
  var statusEl = document.querySelector("[data-course-status]");
  var accessEl = document.querySelector("[data-course-access]");
  var countsEl = document.querySelector("[data-course-counts]");
  var emptyEl = document.querySelector("[data-course-empty]");
  var lessonsEl = document.querySelector("[data-lessons]");
  var searchEl = document.querySelector("#lesson-search");
  var progressEl = document.querySelector("[data-lesson-progress]");
  var allLessons = [];
  document.body.classList.add(slug === "entomology-2" ? "course-theme-entomology" : "course-theme-molecular");

  function doneIds() {
    try { return JSON.parse(localStorage.getItem("sciencawy_done_lessons") || "[]"); } catch (e) { return []; }
  }
  function renderProgress() {
    if (!progressEl) return;
    progressEl.style.setProperty("--progress", (allLessons.length ? Math.round(doneIds().length / allLessons.length * 100) : 0) + "%");
    progressEl.textContent = S.t(
      "أنهيت " + doneIds().length + " من " + allLessons.length + " درسًا على هذا الجهاز.",
      "You have finished " + doneIds().length + " of " + allLessons.length + " lessons on this device.");
  }
  function lessonText(lesson) {
    return lesson.title + ". " + lesson.objective + " " +
      lesson.sections.map(function (s) { return s[0] + ". " + s[1]; }).join(" ") +
      " " + S.t("الخلاصة: ", "Summary: ") + lesson.summary;
  }
  function render(lessons) {
    if (!lessons.length) {
      lessonsEl.innerHTML = '<div class="empty-state"><h2>' +
        S.t("مفيش درس مطابق لبحثك", "No lesson matches your search") + "</h2><p>" +
        S.t("جرّب كلمة أبسط أو مصطلحًا إنجليزيًا.", "Try a simpler word or an English term.") + "</p></div>";
      return;
    }
    var done = doneIds();
    lessonsEl.innerHTML = lessons.map(function (lesson) {
      var sections = lesson.sections.map(function (s) {
        return "<h4>" + S.escapeHtml(s[0]) + "</h4><p>" + S.escapeHtml(s[1]) + "</p>";
      }).join("");
      var table = "";
      if (lesson.table) {
        table = '<div class="table-wrap"><table class="lesson-table"><thead><tr>' +
          lesson.table.headers.map(function (h) { return "<th>" + S.escapeHtml(h) + "</th>"; }).join("") +
          "</tr></thead><tbody>" + lesson.table.rows.map(function (row) {
            return "<tr>" + row.map(function (c) { return "<td>" + S.escapeHtml(c) + "</td>"; }).join("") + "</tr>";
          }).join("") + "</tbody></table></div>";
      }
      return '<details class="lesson-card" id="lesson-' + S.escapeHtml(lesson.id) + '">' +
        "<summary>" + lesson.order + ". " + S.escapeHtml(lesson.title) + "</summary>" +
        '<div class="lesson-meta"><span class="tag">' + S.escapeHtml(lesson.priority) + "</span>" +
        '<span class="tag">' + S.escapeHtml(lesson.chapter) + "</span>" +
        (S.favorites ? S.favorites.starHtml("lesson", slug, lesson.id, lesson.title,
          "course.html?slug=" + slug + "#lesson-" + lesson.id) : "") + "</div>" +
        '<div class="lesson-body"><p><strong>' + S.t("هدف الدرس:", "Lesson objective:") + "</strong> " +
        S.escapeHtml(lesson.objective) + "</p>" +
        sections + table +
        "<h4>" + S.t("نقاط مفتاحية", "Key points") + "</h4><ul>" +
        lesson.key.map(function (k) { return "<li>" + S.escapeHtml(k) + "</li>"; }).join("") + "</ul>" +
        "<h4>" + S.t("مصطلحات", "Terms") + '</h4><div class="term-grid">' + lesson.terms.map(function (t) {
          return "<div><strong>" + S.escapeHtml(t[0]) + "</strong><br>" + S.escapeHtml(t[1]) + "</div>";
        }).join("") + "</div>" +
        "<h4>" + S.t("أخطاء شائعة", "Common mistakes") + "</h4><ul>" +
        lesson.mistakes.map(function (m) { return "<li>" + S.escapeHtml(m) + "</li>"; }).join("") + "</ul>" +
        "<h4>" + S.t("الخلاصة", "Summary") + "</h4><p>" + S.escapeHtml(lesson.summary) + "</p>" +
        "<h4>" + S.t("أسئلة سريعة", "Quick questions") + "</h4>" + lesson.quick.map(function (q) {
          return "<p><strong>" + S.escapeHtml(q[0]) + "</strong><br>" + S.escapeHtml(q[1]) + "</p>";
        }).join("") +
        '<p class="source-note"><strong>' + S.t("مصدر الدرس:", "Lesson source:") + "</strong> " +
        S.escapeHtml(lesson.source) + "<br>" +
        S.t("ملخص أصلي للمراجعة مبني على مادة المقرر.",
            "An original review summary based on the course material.") + "</p>" +
        '<div class="hero-actions voice-controls"><button class="btn btn-secondary" type="button" data-listen="' +
        S.escapeHtml(lesson.id) + '">' + S.t("اسمع الدرس", "Listen to the lesson") + "</button>" +
        '<button class="btn btn-secondary" type="button" data-summary-audio="' +
        S.escapeHtml(lesson.id) + '">' + S.t("ملخص صوتي", "Audio summary") + "</button>" +
        '<button class="btn btn-secondary" type="button" data-pause>' + S.t("إيقاف مؤقت", "Pause") + "</button>" +
        '<button class="btn btn-secondary" type="button" data-resume>' + S.t("استكمال", "Resume") + "</button>" +
        '<button class="btn btn-secondary" type="button" data-stop>' + S.t("إيقاف الصوت", "Stop audio") + "</button>" +
        '<label class="voice-rate">' + S.t("سرعة الصوت", "Voice speed") +
        ' <select data-voice-rate>' +
        [0.75, 0.9, 1, 1.15, 1.3].map(function (r) {
          return '<option value="' + r + '"' + (S.voiceRate() === r ? " selected" : "") + ">" + r + "×</option>";
        }).join("") + "</select></label>" +
        '<label class="checkline"><input type="checkbox" data-done="' + S.escapeHtml(lesson.id) + '"' +
        (done.indexOf(lesson.id) !== -1 ? " checked" : "") + "> " +
        S.t("أنهيت الدرس", "I finished this lesson") + "</label></div>" +
        "</div></details>";
    }).join("");
  }
  function applySearch() {
    var q = searchEl ? searchEl.value.trim().toLowerCase() : "";
    if (!q) { render(allLessons); return; }
    render(allLessons.filter(function (lesson) {
      return (lesson.title + " " + lesson.keywords + " " + lessonText(lesson)).toLowerCase().indexOf(q) !== -1;
    }));
  }
  lessonsEl.addEventListener("toggle", function (event) {
    var card = event.target.closest && event.target.closest(".lesson-card");
    if (card && card.open && S.rememberPlace) {
      var id = card.id.replace("lesson-", "");
      var lesson = allLessons.filter(function (l) { return l.id === id; })[0];
      S.rememberPlace("course.html?slug=" + slug + "#lesson-" + id,
        lesson ? lesson.title : document.title, "lesson");
    }
  }, true);
  lessonsEl.addEventListener("click", function (event) {
    var listen = event.target.closest("[data-listen]");
    if (listen) {
      var lesson = allLessons.filter(function (l) { return l.id === listen.dataset.listen; })[0];
      if (lesson && !S.speak(lessonText(lesson))) {
        alert(S.t("متصفحك مش بيدعم سماع الشرح صوتيًا.",
                  "Your browser does not support listening to explanations."));
      }
    }
    var summaryBtn = event.target.closest("[data-summary-audio]");
    if (summaryBtn) {
      var sl = allLessons.filter(function (l) { return l.id === summaryBtn.dataset.summaryAudio; })[0];
      if (sl && !S.speak(sl.title + ". " + S.t("الخلاصة: ", "Summary: ") + sl.summary + " " +
          S.t("النقاط الأساسية: ", "Key points: ") + (sl.key || []).join(". "))) {
        alert(S.t("متصفحك مش بيدعم سماع الشرح صوتيًا.",
                  "Your browser does not support listening to explanations."));
      }
    }
    if (event.target.closest("[data-pause]")) S.pauseSpeech();
    if (event.target.closest("[data-resume]")) S.resumeSpeech();
    if (event.target.closest("[data-stop]")) S.stopSpeech();
  });
  lessonsEl.addEventListener("change", function (event) {
    var rate = event.target.closest("[data-voice-rate]");
    if (rate) { S.setVoiceRate(rate.value); return; }
    var box = event.target.closest("[data-done]");
    if (!box) return;
    var done = doneIds();
    if (box.checked && done.indexOf(box.dataset.done) === -1) done.push(box.dataset.done);
    if (!box.checked) done = done.filter(function (id) { return id !== box.dataset.done; });
    localStorage.setItem("sciencawy_done_lessons", JSON.stringify(done));
    renderProgress();
  });
  if (searchEl) searchEl.addEventListener("input", applySearch);

  function load() {
    if (true) {
      var openIds = Array.prototype.map.call(
        lessonsEl.querySelectorAll("details[open]"), function (el) { return el.id; });
      S.loadLocalCourse(slug).then(function (data) {
        titleEl.textContent = data.course.title;
        descEl.textContent = data.course.description + " " + data.course.coverage;
        statusEl.textContent = S.t("متاح الآن", "Available now");
        accessEl.textContent = data.course.access;
        if (countsEl) countsEl.textContent = S.t(
          data.lessons.length + " درسًا • " + data.questions.length + " سؤالًا • " + data.flashcards.length + " بطاقة",
          data.lessons.length + " lessons • " + data.questions.length + " questions • " + data.flashcards.length + " flashcards");
        allLessons = data.lessons;
        emptyEl.hidden = true;
        applySearch();
        renderProgress();
        openIds.forEach(function (id) {
          var el = document.getElementById(id);
          if (el) el.open = true;
        });
        var hash = location.hash.replace("#lesson-", "");
        if (hash && !openIds.length) {
          var target = document.getElementById("lesson-" + hash);
          if (target) { target.open = true; target.scrollIntoView(); }
        }
      }).catch(function () {
        emptyEl.hidden = false;
        emptyEl.innerHTML = "<h2>" + S.t("مش قادرين نحمّل الدروس", "We could not load the lessons") +
          "</h2><p>" + S.t("حدّث الصفحة أو جرّب بعد قليل.", "Refresh the page or try again shortly.") + "</p>";
      });
      return;
    }
    if (!S.supabaseReady) return;
    S.supabaseSelect("courses", "select=id,slug,title,description,status,is_free&slug=eq." + encodeURIComponent(slug))
      .then(function (rows) {
        if (!rows.length) return;
        var course = rows[0];
        titleEl.textContent = course.title;
        if (course.description) descEl.textContent = course.description;
        statusEl.textContent = course.status === "published"
          ? S.t("منشور", "Published") : S.t("قيد الإعداد", "In preparation");
        accessEl.textContent = course.is_free ? S.t("مجاني", "Free") : S.t("مدفوع", "Paid");
      }).catch(function () {});
  }
  load();
  document.addEventListener("sciencawy:langchange", load);
})();

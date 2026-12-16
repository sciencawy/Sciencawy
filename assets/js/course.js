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

  function doneIds() {
    try { return JSON.parse(localStorage.getItem("sciencawy_done_lessons") || "[]"); } catch (e) { return []; }
  }
  function renderProgress() {
    if (progressEl) progressEl.textContent = "أنهيت " + doneIds().length + " من " + allLessons.length + " درسًا على هذا الجهاز.";
  }
  function lessonText(lesson) {
    return lesson.title + ". " + lesson.objective + " " +
      lesson.sections.map(function (s) { return s[0] + ". " + s[1]; }).join(" ") +
      " الخلاصة: " + lesson.summary;
  }
  function render(lessons) {
    if (!lessons.length) {
      lessonsEl.innerHTML = '<div class="empty-state"><h2>مفيش درس مطابق لبحثك</h2><p>جرّب كلمة أبسط أو مصطلحًا إنجليزيًا.</p></div>';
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
        '<div class="lesson-meta"><span class="tag">' + S.escapeHtml(lesson.priority) + '</span>' +
        '<span class="tag">' + S.escapeHtml(lesson.chapter) + "</span></div>" +
        '<div class="lesson-body"><p><strong>هدف الدرس:</strong> ' + S.escapeHtml(lesson.objective) + "</p>" +
        sections + table +
        "<h4>نقاط مفتاحية</h4><ul>" + lesson.key.map(function (k) { return "<li>" + S.escapeHtml(k) + "</li>"; }).join("") + "</ul>" +
        "<h4>مصطلحات</h4><div class=\"term-grid\">" + lesson.terms.map(function (t) {
          return "<div><strong>" + S.escapeHtml(t[0]) + "</strong><br>" + S.escapeHtml(t[1]) + "</div>";
        }).join("") + "</div>" +
        "<h4>أخطاء شائعة</h4><ul>" + lesson.mistakes.map(function (m) { return "<li>" + S.escapeHtml(m) + "</li>"; }).join("") + "</ul>" +
        "<h4>الخلاصة</h4><p>" + S.escapeHtml(lesson.summary) + "</p>" +
        "<h4>أسئلة سريعة</h4>" + lesson.quick.map(function (q) {
          return "<p><strong>" + S.escapeHtml(q[0]) + "</strong><br>" + S.escapeHtml(q[1]) + "</p>";
        }).join("") +
        '<p class="source-note"><strong>مصدر الدرس:</strong> ' + S.escapeHtml(lesson.source) +
        "<br>ملخص أصلي للمراجعة مبني على مادة المقرر.</p>" +
        '<div class="hero-actions"><button class="btn btn-secondary" type="button" data-listen="' + S.escapeHtml(lesson.id) + '">اسمع الدرس</button>' +
        '<button class="btn btn-secondary" type="button" data-stop>إيقاف الصوت</button>' +
        '<label class="checkline"><input type="checkbox" data-done="' + S.escapeHtml(lesson.id) + '"' +
        (done.indexOf(lesson.id) !== -1 ? " checked" : "") + "> أنهيت الدرس</label></div>" +
        "</div></details>";
    }).join("");
  }
  lessonsEl.addEventListener("click", function (event) {
    var listen = event.target.closest("[data-listen]");
    if (listen) {
      var lesson = allLessons.filter(function (l) { return l.id === listen.dataset.listen; })[0];
      if (lesson && !S.speak(lessonText(lesson))) alert("متصفحك مش بيدعم سماع الشرح صوتيًا.");
    }
    if (event.target.closest("[data-stop]") && "speechSynthesis" in window) speechSynthesis.cancel();
  });
  lessonsEl.addEventListener("change", function (event) {
    var box = event.target.closest("[data-done]");
    if (!box) return;
    var done = doneIds();
    if (box.checked && done.indexOf(box.dataset.done) === -1) done.push(box.dataset.done);
    if (!box.checked) done = done.filter(function (id) { return id !== box.dataset.done; });
    localStorage.setItem("sciencawy_done_lessons", JSON.stringify(done));
    renderProgress();
  });
  if (searchEl) searchEl.addEventListener("input", function () {
    var q = searchEl.value.trim().toLowerCase();
    if (!q) { render(allLessons); return; }
    render(allLessons.filter(function (lesson) {
      return (lesson.title + " " + lesson.keywords + " " + lessonText(lesson)).toLowerCase().indexOf(q) !== -1;
    }));
  });

  if (slug === "molecular-biology") {
    S.loadLocalCourse().then(function (data) {
      titleEl.textContent = data.course.title;
      descEl.textContent = data.course.description + " " + data.course.coverage;
      statusEl.textContent = "متاح الآن";
      accessEl.textContent = data.course.access;
      if (countsEl) countsEl.textContent = data.lessons.length + " درسًا • " + data.questions.length + " سؤالًا • " + data.flashcards.length + " بطاقة";
      allLessons = data.lessons;
      emptyEl.hidden = true;
      render(allLessons);
      renderProgress();
      var hash = location.hash.replace("#lesson-", "");
      if (hash) {
        var el = document.getElementById("lesson-" + hash);
        if (el) { el.open = true; el.scrollIntoView(); }
      }
    }).catch(function () {
      emptyEl.innerHTML = "<h2>مش قادرين نحمّل الدروس</h2><p>حدّث الصفحة أو جرّب بعد قليل.</p>";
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
      statusEl.textContent = course.status === "published" ? "منشور" : "قيد الإعداد";
      accessEl.textContent = course.is_free ? "مجاني" : "مدفوع";
    }).catch(function () {});
})();

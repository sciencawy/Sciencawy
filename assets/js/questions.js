(function () {
  "use strict";
  var S = window.Sciencawy;
  var empty = document.querySelector("[data-quiz-empty]");
  var wrap = document.querySelector("[data-quiz]");
  var progressEl = document.querySelector("[data-quiz-progress]");
  var filter = document.querySelector("#quiz-filter");
  var lessonFilter = document.querySelector("#lesson-filter");
  var difficultyFilter = document.querySelector("#difficulty-filter");
  var typeFilter = document.querySelector("#type-filter");
  var sourceFilter = document.querySelector("#source-filter");
  var courseSelect = document.querySelector("#course-select");
  var courseSlug = new URLSearchParams(location.search).get("slug") || "molecular-biology";
  var focusQid = new URLSearchParams(location.search).get("q") || "";
  var wantedSource = new URLSearchParams(location.search).get("source") || "";
  function applyCourseTheme(){document.body.classList.toggle("course-theme-entomology",courseSlug==="entomology-2");document.body.classList.toggle("course-theme-invertebrates",courseSlug==="invertebrates-2");document.body.classList.toggle("course-theme-plant",courseSlug==="plant-physiology-2");document.body.classList.toggle("course-theme-tissue",courseSlug==="tissue-culture-2");document.body.classList.toggle("course-theme-genetics",courseSlug==="genetics-2");document.body.classList.toggle("course-theme-vertebrates",courseSlug==="vertebrates-2");;document.body.classList.toggle("course-theme-molecular",courseSlug!=="entomology-2"&&courseSlug!=="invertebrates-2"&&courseSlug!=="plant-physiology-2"&&courseSlug!=="tissue-culture-2"&&courseSlug!=="genetics-2"&&courseSlug!=="vertebrates-2");}
  applyCourseTheme();
  var allRows = [];
  var lessonTitles = {};
  var answers = {}; // id -> {choice, revealed, known}
  var visibleCount = 50;
  var PAGE = 50;

  function qType(q) { return q.type || "mcq"; }
  function isChoice(q) { return qType(q) === "mcq" || qType(q) === "true-false"; }
  function choicesOf(q) {
    if (Array.isArray(q.choices) && q.choices.length) return q.choices;
    if (qType(q) === "true-false") return [S.t("صح", "True"), S.t("غلط", "False")];
    return [];
  }
  function correctIndexOf(q) {
    if (typeof q.correctIndex === "number") return q.correctIndex;
    var raw = q.correctAnswer != null ? q.correctAnswer : q.answer;
    if (qType(q) === "true-false") {
      if (raw === true || raw === "true" || raw === "صح" || raw === "True") return 0;
      if (raw === false || raw === "false" || raw === "غلط" || raw === "خطأ" || raw === "False") return 1;
    }
    var choices = choicesOf(q);
    var idx = choices.indexOf(raw);
    return idx === -1 ? -1 : idx;
  }
  function modelAnswer(q) {
    return q.modelAnswer || q.correctAnswer || q.answer || q.explanation || "";
  }
  function typeLabel(type) {
    var labels = {
      "mcq": S.t("اختيار من متعدد", "Multiple choice"),
      "true-false": S.t("صح / غلط", "True / False"),
      "completion": S.t("أكمل", "Complete"),
      "correct-word": S.t("صحّح الكلمة", "Correct the word"),
      "short-answer": S.t("سؤال مقالي قصير", "Short answer"),
      "diagram": S.t("سؤال على رسم", "Diagram question")
    };
    return labels[type] || type;
  }
  function sourceLabel(source) {
    var labels = {
      "exam": S.t("من امتحانات فعلية", "From past exams"),
      "real-exam": S.t("من امتحانات فعلية", "From past exams"),
      "past-exam": S.t("من امتحانات فعلية", "From past exams"),
      "doctor-style": S.t("أسئلة تدريبية إضافية", "Extra practice questions"),
      "doctor": S.t("أسئلة تدريبية إضافية", "Extra practice questions"),
      "course": S.t("من المقرر", "From the course"),
      "practice": S.t("تدريبي", "Practice")
    };
    return labels[source] || source;
  }
  function sourceCategory(q) {
    if (q.source) return "real-exam";
    if (q.tag === "exam-style" || q.tag === "exam" || q.doctorPattern) return "doctor-style";
    return "course";
  }
  function difficultyLabel(d) {
    var labels = {
      "easy": S.t("سهل", "Easy"), "medium": S.t("متوسط", "Medium"), "hard": S.t("صعب", "Hard"),
      "سهل": S.t("سهل", "Easy"), "متوسط": S.t("متوسط", "Medium"), "صعب": S.t("صعب", "Hard")
    };
    return labels[d] || d;
  }
  function tagLabel(q) {
    if (q.source) return S.t("امتحان فعلي", "Real exam");
    if (q.tag === "exam") return S.t("أسئلة تدريبية إضافية", "Extra practice");
    if (q.tag === "exam-style") return S.t("أسئلة تدريبية إضافية", "Extra practice");
    if (q.tag === "pcr") return "PCR";
    return q.topic || S.t("المقرر", "Course");
  }

  function filteredRows() {
    return allRows.filter(function (q) {
      if (filter && filter.value !== "all" && q.tag !== filter.value) return false;
      if (lessonFilter && lessonFilter.value !== "all" && q.lessonId !== lessonFilter.value) return false;
      if (difficultyFilter && difficultyFilter.value !== "all" &&
          String(q.difficulty || "") !== difficultyFilter.value) return false;
      if (typeFilter && typeFilter.value !== "all" && qType(q) !== typeFilter.value) return false;
      if (sourceFilter && sourceFilter.value !== "all" &&
          sourceCategory(q) !== sourceFilter.value) return false;
      return true;
    });
  }

  function renderProgress(rows) {
    if (!progressEl) return;
    var answered = 0, correct = 0;
    rows.forEach(function (q) {
      var a = answers[q.id];
      if (!a) return;
      if (isChoice(q) && typeof a.choice === "number") {
        answered += 1;
        if (a.choice === correctIndexOf(q)) correct += 1;
      } else if (!isChoice(q) && typeof a.known === "boolean") {
        answered += 1;
        if (a.known) correct += 1;
      }
    });
    progressEl.style.setProperty("--progress", (rows.length ? Math.round(answered / rows.length * 100) : 0) + "%");
    progressEl.textContent = S.t(
      "عرض " + Math.min(visibleCount, rows.length) + " من " + rows.length + " سؤالًا • أجبت عن " +
        answered + " • صح/عرفتها: " + correct,
      "Showing " + Math.min(visibleCount, rows.length) + " of " + rows.length +
        " questions • Answered " + answered + " • Correct/known: " + correct);
  }

  function questionCard(q, qi) {
    var a = answers[q.id] || {};
    var tags = '<span class="tag">' + S.escapeHtml(tagLabel(q)) + "</span> " +
      '<span class="tag">' + S.escapeHtml(typeLabel(qType(q))) + "</span>" +
      ' <span class="tag">' + S.escapeHtml(sourceLabel(sourceCategory(q))) + "</span>" +
      (q.difficulty ? ' <span class="tag">' + S.escapeHtml(difficultyLabel(q.difficulty)) + "</span>" : "");
    var image = q.image || q.diagramUrl || q.diagram;
    var body = "";
    if (q.warning) body += '<p class="notice">' + S.escapeHtml(q.warning) + "</p>";
    if (q.source) body += '<p class="form-status">' + S.t("المصدر: ", "Source: ") + S.escapeHtml(q.source) + "</p>";
    if (image) {
      body += '<p><img src="' + S.escapeHtml(image) + '" alt="' +
        S.t("رسم السؤال", "Question diagram") + '" style="max-width:100%"></p>';
    }
    if (isChoice(q)) {
      var correct = correctIndexOf(q);
      var done = typeof a.choice === "number";
      body += '<div class="choice-list">' + choicesOf(q).map(function (choice, ci) {
        var cls = "choice";
        if (done && ci === correct) cls += " correct";
        if (done && ci === a.choice && ci !== correct) cls += " wrong";
        return '<button type="button" class="' + cls + '" data-qid="' + S.escapeHtml(q.id) +
          '" data-c="' + ci + '"' + (done ? " disabled" : "") + ">" + S.escapeHtml(choice) + "</button>";
      }).join("") + "</div>";
      if (done) {
        body += '<p class="form-status">' +
          (a.choice === correct ? S.t("صح. ", "Correct. ") : S.t("مش صح. ", "Not correct. ")) +
          S.escapeHtml(q.explanation || "") +
          (q.doctorPattern ? "<br>" + S.t("فكرة السؤال: ", "Question focus: ") + S.escapeHtml(q.doctorPattern) : "") + "</p>";
      }
    } else {
      body += '<div class="field"><label>' + S.t("حاول تجاوب الأول (اختياري)", "Try answering first (optional)") +
        '</label><textarea data-attempt="' + S.escapeHtml(q.id) + '" rows="2" placeholder="' +
        S.t("اكتب إجابتك هنا", "Write your answer here") + '">' +
        S.escapeHtml(a.attempt || "") + "</textarea></div>";
      if (!a.revealed) {
        body += '<button type="button" class="btn btn-secondary" data-reveal="' + S.escapeHtml(q.id) + '">' +
          S.t("اعرض الإجابة النموذجية", "Show the model answer") + "</button>";
      } else {
        body += '<div class="notice"><strong>' + S.t("الإجابة النموذجية:", "Model answer:") + "</strong> " +
          S.escapeHtml(modelAnswer(q)) +
          (q.explanation && q.explanation !== modelAnswer(q)
            ? "<br>" + S.escapeHtml(q.explanation) : "") +
          (q.doctorPattern ? "<br>" + S.t("فكرة السؤال: ", "Question focus: ") + S.escapeHtml(q.doctorPattern) : "") + "</div>";
        if (typeof a.known === "boolean") {
          body += '<p class="form-status">' + (a.known
            ? S.t("تمام، علّمتها إنك عرفتها.", "Marked as known.")
            : S.t("علّمتها إنك لسه محتاج تراجعها.", "Marked as still to review.")) + "</p>";
        } else {
          body += '<div class="hero-actions"><button type="button" class="btn btn-primary" data-known="' +
            S.escapeHtml(q.id) + '">' + S.t("عرفتها", "I knew it") + "</button>" +
            '<button type="button" class="btn btn-secondary" data-notyet="' + S.escapeHtml(q.id) + '">' +
            S.t("لسه", "Not yet") + "</button></div>";
        }
      }
    }
    var tools = '<div class="q-tools">' +
      (S.favorites ? S.favorites.starHtml("question", courseSlug, q.id, q.question,
        "questions.html?slug=" + courseSlug + "&q=" + encodeURIComponent(q.id)) : "") +
      (S.reportBtnHtml ? S.reportBtnHtml(courseSlug, q.question) : "") + "</div>";
    return '<article class="card' + (q.id === focusQid ? " focus-card" : "") +
      '" id="q-' + S.escapeHtml(q.id) + '" style="margin-bottom:16px">' + tags + tools +
      "<h3>" + (qi + 1) + ". " + S.escapeHtml(q.question) + "</h3>" + body + "</article>";
  }

  function render() {
    var rows = filteredRows();
    if (focusQid) {
      var focused = rows.filter(function (q) { return q.id === focusQid; });
      if (focused.length) rows = focused.concat(rows.filter(function (q) { return q.id !== focusQid; }));
    }
    if (!rows.length) {
      wrap.innerHTML = '<div class="empty-state"><h2>' +
        S.t("مفيش أسئلة مطابقة للفلاتر", "No questions match these filters") + "</h2><p>" +
        S.t("غيّر الفلاتر وجرّب تاني.", "Change the filters and try again.") + "</p></div>";
      empty.hidden = true;
      renderProgress(rows);
      return;
    }
    empty.hidden = true;
    var shown = rows.slice(0, visibleCount);
    wrap.innerHTML = shown.map(questionCard).join("") +
      (rows.length > visibleCount
        ? '<p style="text-align:center"><button type="button" class="btn btn-primary" data-more>' +
          S.t("اعرض أسئلة أكتر", "Show more questions") + " (" +
          (rows.length - visibleCount) + ")</button></p>"
        : "");
    renderProgress(rows);
  }

  function saveProgress(id, correct) {
    var progress = {};
    try { progress = JSON.parse(localStorage.getItem("sciencawy_progress") || "{}"); } catch (e) {}
    progress[id] = correct;
    localStorage.setItem("sciencawy_progress", JSON.stringify(progress));
  }

  wrap.addEventListener("click", function (event) {
    var more = event.target.closest("[data-more]");
    if (more) { visibleCount += PAGE; render(); return; }
    var choiceBtn = event.target.closest(".choice");
    if (choiceBtn && !choiceBtn.disabled) {
      var qid = choiceBtn.dataset.qid;
      var q = allRows.filter(function (r) { return r.id === qid; })[0];
      if (!q) return;
      answers[qid] = { choice: Number(choiceBtn.dataset.c) };
      var okChoice = answers[qid].choice === correctIndexOf(q);
      saveProgress(qid, okChoice);
      if (S.mistakes) S.mistakes.record(courseSlug,
        { id: q.id, lessonId: q.lessonId, question: q.question, choices: choicesOf(q),
          correctIndex: correctIndexOf(q), explanation: q.explanation, type: qType(q) }, okChoice);
      render();
      return;
    }
    var reveal = event.target.closest("[data-reveal]");
    if (reveal) {
      var rid = reveal.dataset.reveal;
      var attemptEl = wrap.querySelector('[data-attempt="' + rid + '"]');
      answers[rid] = { revealed: true, attempt: attemptEl ? attemptEl.value : "" };
      render();
      return;
    }
    var known = event.target.closest("[data-known]");
    var notyet = event.target.closest("[data-notyet]");
    if (known || notyet) {
      var sid = (known || notyet).dataset.known || (known || notyet).dataset.notyet;
      answers[sid] = answers[sid] || { revealed: true };
      answers[sid].known = Boolean(known);
      saveProgress(sid, Boolean(known));
      var sq = allRows.filter(function (r) { return r.id === sid; })[0];
      if (sq && S.mistakes) S.mistakes.record(courseSlug,
        { id: sq.id, lessonId: sq.lessonId, question: sq.question, choices: choicesOf(sq),
          correctIndex: correctIndexOf(sq), explanation: sq.explanation, type: qType(sq) }, Boolean(known));
      render();
    }
  });

  function fillSelect(select, allLabel, options) {
    if (!select) return;
    var current = select.value || "all";
    select.innerHTML = '<option value="all">' + S.escapeHtml(allLabel) + "</option>" +
      options.map(function (o) {
        return '<option value="' + S.escapeHtml(o.value) + '">' + S.escapeHtml(o.label) + "</option>";
      }).join("");
    select.value = options.some(function (o) { return o.value === current; }) ? current : "all";
  }
  function countBy(keyFn) {
    var counts = {};
    allRows.forEach(function (q) {
      var k = keyFn(q);
      if (k != null && k !== "") counts[k] = (counts[k] || 0) + 1;
    });
    return counts;
  }
  function buildFilters() {
    var tagCounts = countBy(function (q) { return q.tag; });
    fillSelect(filter, S.t("كل الأسئلة", "All questions") + " (" + allRows.length + ")",
      Object.keys(tagCounts).map(function (tag) {
        var label = tag === "exam" ? S.t("امتحانات فعلية", "Real exams")
          : tag === "exam-style" ? S.t("أسئلة تدريبية إضافية", "Extra practice")
          : tag === "pcr" ? "PCR" : S.t("باقي المقرر", "Rest of the course");
        return { value: tag, label: label + " (" + tagCounts[tag] + ")" };
      }));
    var lessonCounts = countBy(function (q) { return q.lessonId; });
    fillSelect(lessonFilter, S.t("كل الدروس", "All lessons"),
      Object.keys(lessonCounts).map(function (id) {
        return { value: id, label: (lessonTitles[id] || id) + " (" + lessonCounts[id] + ")" };
      }));
    var diffCounts = countBy(function (q) { return q.difficulty; });
    var diffField = document.querySelector("[data-difficulty-field]");
    if (diffField) diffField.hidden = !Object.keys(diffCounts).length;
    fillSelect(difficultyFilter, S.t("كل المستويات", "All levels"),
      Object.keys(diffCounts).map(function (d) {
        return { value: d, label: difficultyLabel(d) + " (" + diffCounts[d] + ")" };
      }));
    var typeCounts = countBy(function (q) { return qType(q); });
    var typeField = document.querySelector("[data-type-field]");
    if (typeField) typeField.hidden = Object.keys(typeCounts).length < 2;
    fillSelect(typeFilter, S.t("كل الأشكال", "All formats"),
      Object.keys(typeCounts).map(function (type) {
        return { value: type, label: typeLabel(type) + " (" + typeCounts[type] + ")" };
      }));
    var sourceCounts = countBy(function (q) { return sourceCategory(q); });
    var sourceField = document.querySelector("[data-source-field]");
    if (sourceField) sourceField.hidden = !Object.keys(sourceCounts).length;
    fillSelect(sourceFilter, S.t("كل المصادر", "All sources"),
      Object.keys(sourceCounts).map(function (source) {
        return { value: source, label: sourceLabel(source) + " (" + sourceCounts[source] + ")" };
      }));
  }

  [filter, lessonFilter, difficultyFilter, typeFilter, sourceFilter].forEach(function (select) {
    if (select) select.addEventListener("change", function () { visibleCount = PAGE; render(); });
  });

  function load() {
    S.loadLocalCourse(courseSlug).then(function (data) {
      allRows = data.questions;
      lessonTitles = {};
      (data.lessons || []).forEach(function (l) { lessonTitles[l.id] = l.title; });
      buildFilters();
      if (wantedSource && sourceFilter) sourceFilter.value = wantedSource;
      var guidance = document.querySelector("[data-exam-guidance]");
      if (guidance && S.training) {
        guidance.dataset.examGuidance = courseSlug;
        S.training.mountGuidance(guidance, courseSlug);
      }
      render();
    }).catch(function () {
      if (!S.supabaseReady) {
        S.showNotice(S.t("مش قادرين نحمّل بنك الأسئلة دلوقتي.",
                         "We could not load the question bank right now."));
        return;
      }
      S.supabaseSelect("questions", "select=id,question,choices,correct_index,explanation&status=eq.published&order=created_at.asc")
        .then(function (rows) {
          allRows = rows.map(function (q) {
            return { id: q.id, topic: S.t("المقرر", "Course"), tag: "course", question: q.question,
                     choices: q.choices, correctIndex: q.correct_index, explanation: q.explanation };
          });
          buildFilters();
          render();
        }).catch(function () {});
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
    courseSlug = courseSelect.value; applyCourseTheme(); answers = {}; visibleCount = PAGE; load();
  });
  fillCourses();
  document.addEventListener("sciencawy:langchange", fillCourses);
})();

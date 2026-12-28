(function () {
  "use strict";
  var S = window.Sciencawy;
  var root = document.querySelector("[data-night]");
  if (!S || !root) return;

  var FALLBACK_COURSES = [
    { slug: "molecular-biology", title: "البيولوجيا الجزيئية", title_en: "Molecular Biology" },
    { slug: "entomology-2", title: "علم الحشرات 2", title_en: "Entomology 2" },
    { slug: "invertebrates-2", title: "اللافقاريات 2", title_en: "Invertebrates 2" },
    { slug: "plant-physiology-2", title: "فسيولوجي النبات 2", title_en: "Plant Physiology 2" },
    { slug: "tissue-culture-2", title: "زراعة الأنسجة 2", title_en: "Tissue Culture 2" },
    { slug: "genetics-2", title: "الوراثة 2", title_en: "Genetics 2" },
    { slug: "vertebrates-2", title: "الفقاريات 2", title_en: "Vertebrates 2" },
    { slug: "bacteriology-2", title: "مدخل علم البكتيريا", title_en: "Introduction to Bacteriology" },
    { slug: "physical-chemistry-2", title: "الكيمياء الفيزيائية", title_en: "Physical Chemistry" },
    { slug: "organic-chemistry-2", title: "الكيمياء العضوية الأليفاتية", title_en: "Aliphatic Organic Chemistry" },
    { slug: "microbial-toxins", title: "السموم الميكروبية", title_en: "Microbial Toxins" }
  ];
  var MAX_QUESTIONS = 20;
  var MAX_KEY_POINTS = 3;
  var MAX_MISTAKES = 3;

  var courses = FALLBACK_COURSES.slice();
  var slugParam = new URLSearchParams(location.search).get("slug");
  var selectedSlug = FALLBACK_COURSES.some(function (c) { return c.slug === slugParam; })
    ? slugParam : "molecular-biology";
  var data = null;
  var loading = true;
  var loadError = false;
  var loadToken = 0;
  var revealed = {}; // questionId -> true

  function esc(v) { return S.escapeHtml(v); }
  function courseTitle(course) {
    if (!course) return "";
    return S.lang() === "en" && course.title_en ? course.title_en : course.title;
  }
  function titleOfSlug(slug) {
    var c = courses.filter(function (x) { return x.slug === slug; })[0];
    return c ? courseTitle(c) : slug;
  }
  function asArray(v) { return Array.isArray(v) ? v : []; }

  function renderHero() {
    var eyebrow = document.querySelector("[data-hero-eyebrow]");
    var title = document.querySelector("[data-hero-title]");
    var sub = document.querySelector("[data-hero-sub]");
    if (eyebrow) eyebrow.textContent = S.t("مراجعة ليلة الامتحان", "Exam-night review");
    if (title) title.textContent = S.t("راجع المقرر كله في صفحة واحدة",
      "Review the whole course on one page");
    if (sub) sub.textContent = S.t(
      "أهم نقاط كل درس والأخطاء الشائعة وأهم الأسئلة الفعلية الموثقة، مركزة لليلة الامتحان.",
      "The key points of every lesson, the common mistakes and the most important documented past-exam questions, focused for exam night.");
  }

  // ---------- اختيار الأسئلة الفعلية الموثقة ----------
  function isGradable(q) {
    return (q.type === "mcq" || q.type === "true-false") &&
      Array.isArray(q.choices) && q.choices.length >= 2 &&
      typeof q.correctIndex === "number" &&
      q.correctIndex >= 0 && q.correctIndex < q.choices.length;
  }
  function answerText(q) {
    if (isGradable(q)) return q.choices[q.correctIndex];
    return q.answer || q.explanation || "";
  }
  // أسئلة ليها مصدر موثق بس، موزعة بالتناوب على الدروس،
  // والقابلة للتصحيح التلقائي (اختياري/صح-غلط) قبل غيرها داخل كل درس.
  function pickQuestions(courseData) {
    var lessons = asArray(courseData.lessons);
    var sourced = asArray(courseData.questions).filter(function (q) {
      return q && q.source && answerText(q);
    });
    var byLesson = {};
    sourced.forEach(function (q) {
      var key = q.lessonId || "";
      byLesson[key] = byLesson[key] || [];
      byLesson[key].push(q);
    });
    Object.keys(byLesson).forEach(function (key) {
      byLesson[key].sort(function (a, b) {
        return (isGradable(b) ? 1 : 0) - (isGradable(a) ? 1 : 0);
      });
    });
    var order = lessons.map(function (l) { return l.id; })
      .filter(function (id) { return byLesson[id]; });
    Object.keys(byLesson).forEach(function (key) {
      if (order.indexOf(key) === -1) order.push(key);
    });
    var picked = [];
    var round = 0;
    while (picked.length < MAX_QUESTIONS) {
      var added = false;
      for (var i = 0; i < order.length && picked.length < MAX_QUESTIONS; i++) {
        var bucket = byLesson[order[i]];
        if (bucket[round]) { picked.push(bucket[round]); added = true; }
      }
      if (!added) break;
      round += 1;
    }
    return { total: sourced.length, picked: picked };
  }

  function typeLabel(q) {
    var labels = {
      "mcq": S.t("اختيار من متعدد", "Multiple choice"),
      "true-false": S.t("صح / غلط", "True / False"),
      "completion": S.t("أكمل", "Fill in the blank"),
      "correct-word": S.t("صحّح الكلمة", "Correct the word"),
      "short-answer": S.t("سؤال مقالي قصير", "Short answer"),
      "diagram": S.t("سؤال رسم", "Diagram question")
    };
    return labels[q.type] || S.t("سؤال فعلي", "Past-exam question");
  }

  function selectorHtml() {
    return '<div class="card"><h2 style="margin-top:0">' +
      S.t("اختار المقرر", "Choose the course") + "</h2>" +
      '<label for="night-course" style="display:block;font-weight:800;margin-bottom:8px">' +
      S.t("المقرر", "Course") + "</label>" +
      '<select id="night-course" style="width:100%;min-height:48px;padding:10px 12px;' +
      'border:1px solid var(--border);border-radius:12px;background:var(--surface);color:inherit;font:inherit">' +
      courses.map(function (c) {
        return '<option value="' + esc(c.slug) + '"' +
          (c.slug === selectedSlug ? " selected" : "") + ">" +
          esc(courseTitle(c)) + "</option>";
      }).join("") + "</select></div>";
  }

  function linksHtml() {
    var slug = encodeURIComponent(selectedSlug);
    return '<div class="hero-actions" style="margin-top:16px">' +
      '<a class="btn" href="course.html?slug=' + slug + '">' +
      S.t("دروس المقرر", "Course lessons") + "</a>" +
      '<a class="btn" href="questions.html?slug=' + slug + '">' +
      S.t("بنك الأسئلة", "Question bank") + "</a>" +
      '<a class="btn" href="simulation.html?slug=' + slug + '">' +
      S.t("محاكاة امتحان كاملة", "Full exam simulation") + "</a></div>";
  }

  function listHtml(items) {
    return '<ul style="margin:8px 0 0;padding-inline-start:20px;line-height:1.9">' +
      items.map(function (item) { return "<li>" + esc(item) + "</li>"; }).join("") +
      "</ul>";
  }

  function render() {
    renderHero();
    var html = selectorHtml();

    if (loading) {
      html += '<div class="empty-state"><h2>' +
        S.t("بنجهّز مراجعة ليلة الامتحان…", "Preparing your exam-night review…") +
        "</h2><p>" + S.t("ثواني والمحتوى يظهر.", "The content will appear in a moment.") +
        "</p></div>";
      root.innerHTML = html;
      return;
    }
    if (loadError || !data) {
      html += '<p class="notice" style="margin-top:22px">' + S.t(
        "مش قادرين نحمّل بيانات المقرر دلوقتي. حدّث الصفحة وجرّب تاني.",
        "We could not load this course's data right now. Refresh the page and try again.") +
        "</p>";
      root.innerHTML = html;
      return;
    }

    var lessons = asArray(data.lessons);
    var examFocus = asArray(data.examFocus);
    var pickedInfo = pickQuestions(data);
    var lessonTitleById = {};
    lessons.forEach(function (l) { lessonTitleById[l.id] = l.title; });

    // ملخص المقرر وعدّاد الأسئلة الفعلية الحقيقي من البيانات
    html += '<div class="card" style="margin-top:22px"><h2 style="margin-top:0">' +
      esc(titleOfSlug(selectedSlug)) + " — " +
      S.t("ليلة الامتحان", "exam night") + "</h2>" +
      '<p class="form-status">' +
      S.t("الدروس: " + lessons.length +
          " • أسئلة فعلية موثقة من امتحانات سابقة في المقرر: " + pickedInfo.total +
          " • المعروض هنا أهم " + pickedInfo.picked.length + " منها موزعة على الدروس",
        "Lessons: " + lessons.length +
          " • Documented past-exam questions in this course: " + pickedInfo.total +
          " • Showing the top " + pickedInfo.picked.length + " of them, spread across lessons") +
      "</p>" + linksHtml() + "</div>";

    // تركيز الامتحان
    if (examFocus.length) {
      html += '<div class="card" style="margin-top:22px"><h2 style="margin-top:0">' +
        S.t("ركّز على دول الأول", "Focus on these first") + "</h2><p>" +
        S.t("أهم موضوعات المقرر اللي تستاهل أولوية في مراجعة الليلة:",
          "The course topics that deserve priority in tonight's review:") + "</p>" +
        listHtml(examFocus) + "</div>";
    }

    // أهم نقاط كل درس + الأخطاء الشائعة
    html += '<h2 style="margin:30px 0 6px">' +
      S.t("كل درس في سطور", "Every lesson in a few lines") + "</h2><p>" +
      S.t("أهم نقاط كل درس مختصرة، ومعاها الأخطاء الشائعة اللي بتضيّع درجات.",
        "Each lesson's key points in brief, with the common mistakes that cost marks.") + "</p>";
    html += lessons.map(function (lesson, i) {
      var key = asArray(lesson.key);
      var mistakes = asArray(lesson.mistakes);
      var card = '<article class="card" style="margin-top:16px">' +
        '<span class="tag">' + S.t("الدرس " + (i + 1), "Lesson " + (i + 1)) + "</span>" +
        "<h3>" + esc(lesson.title) + "</h3>";
      if (key.length) {
        card += "<p><strong>" + S.t("أهم النقاط:", "Key points:") + "</strong></p>" +
          listHtml(key.slice(0, MAX_KEY_POINTS));
      }
      if (mistakes.length) {
        card += '<p style="margin-top:14px"><strong>' +
          S.t("أخطاء شائعة:", "Common mistakes:") + "</strong></p>" +
          listHtml(mistakes.slice(0, MAX_MISTAKES));
      }
      if (key.length > MAX_KEY_POINTS || mistakes.length > MAX_MISTAKES) {
        card += '<p style="margin-top:12px"><a href="course.html?slug=' +
          encodeURIComponent(selectedSlug) + '">' +
          S.t("باقي نقاط الدرس وأخطائه في صفحة الدروس",
            "The rest of this lesson's points and mistakes are on the lessons page") +
          "</a></p>";
      }
      return card + "</article>";
    }).join("");

    // أهم الأسئلة الفعلية الموثقة
    var revealedCount = pickedInfo.picked.filter(function (q) {
      return revealed[q.id];
    }).length;
    html += '<h2 style="margin:34px 0 6px">' +
      S.t("أهم أسئلة فعلية موثقة", "Top documented past-exam questions") + "</h2><p>" +
      S.t("أسئلة جت فعلًا في امتحانات سابقة ومذكور مصدر كل سؤال. فكّر في الإجابة الأول، وبعدين اضغط عشان تشوفها.",
        "Questions that really appeared in past exams, each with its source. Think of your answer first, then tap to reveal it.") +
      "</p>" +
      '<p class="form-status">' +
      S.t("شفت إجابة " + revealedCount + " من " + pickedInfo.picked.length + " سؤال",
        "You revealed " + revealedCount + " of " + pickedInfo.picked.length + " answers") +
      '</p><div class="progress-track" style="margin:0 0 18px;max-width:none" role="progressbar" ' +
      'aria-valuemin="0" aria-valuemax="' + pickedInfo.picked.length +
      '" aria-valuenow="' + revealedCount + '"><span style="width:' +
      (pickedInfo.picked.length
        ? Math.round(revealedCount / pickedInfo.picked.length * 100) : 0) +
      '%"></span></div>';

    if (!pickedInfo.picked.length) {
      html += '<div class="empty-state"><h2>' +
        S.t("لسه مفيش أسئلة فعلية موثقة للمقرر ده",
          "No documented past-exam questions for this course yet") +
        "</h2><p>" + S.t("راجع النقاط والأخطاء الشائعة فوق، ودرّب نفسك من بنك الأسئلة.",
          "Review the key points and common mistakes above, and practise from the question bank.") +
        "</p></div>";
    } else {
      html += pickedInfo.picked.map(function (q, i) {
        var isOpen = Boolean(revealed[q.id]);
        var card = '<article class="card" style="margin-bottom:16px">' +
          '<span class="tag">' + esc(typeLabel(q)) + "</span>" +
          (lessonTitleById[q.lessonId]
            ? ' <span class="tag">' + esc(lessonTitleById[q.lessonId]) + "</span>" : "") +
          "<h3>" + (i + 1) + ". " + esc(q.question) + "</h3>";
        if (isGradable(q)) {
          card += '<div style="display:grid;gap:10px;margin-top:14px">' +
            q.choices.map(function (choice, ci) {
              var correct = isOpen && ci === q.correctIndex;
              return '<div style="padding:12px 14px;border:1px solid var(--border);' +
                "border-radius:14px" +
                (correct
                  ? ";border-color:var(--brand);background:var(--brand-soft);font-weight:800"
                  : "") + '">' + esc(choice) +
                (correct ? " ✓" : "") + "</div>";
            }).join("") + "</div>";
        }
        card += '<p style="margin-top:14px"><strong>' +
          S.t("المصدر: ", "Source: ") + "</strong>" + esc(q.source) + "</p>";
        if (isOpen) {
          card += '<p class="form-status">' + S.t("الإجابة: ", "Answer: ") +
            esc(answerText(q)) + "</p>";
          if (q.explanation && q.explanation !== answerText(q)) {
            card += "<p><strong>" + S.t("الشرح: ", "Explanation: ") + "</strong>" +
              esc(q.explanation) + "</p>";
          }
        }
        card += '<div class="hero-actions" style="margin-top:12px">' +
          '<button type="button" class="btn" data-night-reveal="' + esc(q.id) +
          '" aria-expanded="' + isOpen + '">' +
          (isOpen ? S.t("اخفي الإجابة", "Hide the answer")
                  : S.t("شوف الإجابة", "Show the answer")) +
          "</button></div></article>";
        return card;
      }).join("");
    }

    html += '<div class="card" style="margin-top:22px"><h2 style="margin-top:0">' +
      S.t("خلصت المراجعة؟", "Done reviewing?") + "</h2><p>" +
      S.t("جرّب نفسك في محاكاة امتحان كاملة بوقت حقيقي، أو كمّل تدريب من بنك الأسئلة.",
        "Test yourself in a full timed exam simulation, or keep practising from the question bank.") +
      "</p>" + linksHtml() + "</div>";

    root.innerHTML = html;
  }

  function load() {
    var token = ++loadToken;
    loading = true;
    loadError = false;
    render();
    return S.loadCourseRegistry().then(function (list) {
      if (token !== loadToken) return null;
      if (Array.isArray(list) && list.length) courses = list;
      if (!courses.some(function (c) { return c.slug === selectedSlug; })) {
        selectedSlug = courses[0].slug;
      }
      return S.loadLocalCourse(selectedSlug);
    }).then(function (courseData) {
      if (token !== loadToken || !courseData) return;
      data = courseData;
      loading = false;
      render();
    }).catch(function () {
      if (token !== loadToken) return;
      loading = false;
      loadError = true;
      data = null;
      render();
    });
  }

  root.addEventListener("change", function (event) {
    if (event.target.id !== "night-course") return;
    selectedSlug = event.target.value;
    revealed = {};
    try {
      history.replaceState(null, "", "night.html?slug=" + encodeURIComponent(selectedSlug));
    } catch (e) { /* الرابط مش أساسي لعمل الصفحة */ }
    load();
  });

  root.addEventListener("click", function (event) {
    var btn = event.target.closest && event.target.closest("[data-night-reveal]");
    if (!btn) return;
    var id = btn.getAttribute("data-night-reveal");
    revealed[id] = !revealed[id];
    render();
    var again = root.querySelector('[data-night-reveal="' + id + '"]');
    if (again && again.focus) again.focus();
  });

  document.addEventListener("sciencawy:langchange", function () {
    load();
  });

  load();
})();

(function () {
  "use strict";
  var S = window.Sciencawy;
  var root = document.querySelector("[data-exam]");
  if (!S || !root) return;

  var ATTEMPTS_KEY = "sciencawy_exam_attempts";
  var ALLOWED = ["molecular-biology", "entomology-2", "invertebrates-2", "plant-physiology-2", "tissue-culture-2", "genetics-2", "vertebrates-2", "bacteriology-2", "physical-chemistry-2", "organic-chemistry-2", "microbial-toxins", "industrial-biotechnology"];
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
    { slug: "microbial-toxins", title: "السموم الميكروبية", title_en: "Microbial Toxins" },
    { slug: "industrial-biotechnology", title: "التكنولوجيا الحيوية الصناعية والتخمير", title_en: "Industrial Biotechnology and Fermentation" }
  ];

  var ACTUAL = {"molecular-biology":110,"entomology-2":67,"invertebrates-2":277,"plant-physiology-2":119,"tissue-culture-2":24,"genetics-2":90,"vertebrates-2":196,"bacteriology-2":0,"physical-chemistry-2":0,"organic-chemistry-2":0,"microbial-toxins":0,"industrial-biotechnology":78};
  var courses = FALLBACK_COURSES.slice();
  function hasActual(slug){var c=courses.filter(function(x){return x.slug===slug;})[0];var n=c&&typeof c.actualQuestions==="number"?c.actualQuestions:ACTUAL[slug];return n>0;}
  var slugParam = new URLSearchParams(location.search).get("slug");
  var phase = "setup"; // setup | running | done
  var selectedSlug = ALLOWED.indexOf(slugParam) !== -1 ? slugParam : "molecular-biology";
  var selectedCount = 20;
  var modeParam = new URLSearchParams(location.search).get("mode");
  var selectedMode = ["past", "mistakes"].indexOf(modeParam) !== -1 ? modeParam : "all";
  var bankCount = null; // عدد الأسئلة المؤهلة في المقرر المختار
  var loading = true;
  var loadError = false;
  var loadToken = 0;

  var exam = null; // {slug, questions, answers[], flags[], current, total, startedAt, deadline, timerId}
  var result = null; // {slug,total,correct,wrong,skipped,percent,durationSec,auto,questions,answers,flags}

  function esc(v) { return S.escapeHtml(v); }
  function courseTitle(course) {
    if (!course) return "";
    return S.lang() === "en" && course.title_en ? course.title_en : course.title;
  }
  function titleOfSlug(slug) {
    var c = courses.filter(function (x) { return x.slug === slug; })[0];
    return c ? courseTitle(c) : slug;
  }
  function applyCourseTheme() {
    if (!document.body || !document.body.classList) return;
    document.body.classList.toggle("course-theme-entomology", selectedSlug === "entomology-2");
    document.body.classList.toggle("course-theme-invertebrates", selectedSlug === "invertebrates-2"); document.body.classList.toggle("course-theme-plant", selectedSlug === "plant-physiology-2"); document.body.classList.toggle("course-theme-tissue", selectedSlug === "tissue-culture-2"); document.body.classList.toggle("course-theme-genetics", selectedSlug === "genetics-2"); document.body.classList.toggle("course-theme-vertebrates", selectedSlug === "vertebrates-2"); ;
    document.body.classList.toggle("course-theme-molecular", selectedSlug !== "entomology-2" && selectedSlug !== "invertebrates-2" && selectedSlug !== "plant-physiology-2" && selectedSlug !== "tissue-culture-2" && selectedSlug !== "genetics-2" && selectedSlug !== "vertebrates-2");
  }

  // ---------- اختيار الأسئلة المؤهلة ----------
  function choicesOf(q) {
    if (Array.isArray(q.choices) && q.choices.length) return q.choices;
    if (q.type === "true-false") return [S.t("صح", "True"), S.t("غلط", "False")];
    return [];
  }
  function isEligible(q) {
    if (!q || (q.type !== "mcq" && q.type !== "true-false")) return false;
    if (typeof q.correctIndex !== "number" || !isFinite(q.correctIndex)) return false;
    var choices = choicesOf(q);
    return choices.length >= 2 && q.correctIndex >= 0 && q.correctIndex < choices.length;
  }
  function normalize(q) {
    var copy = {};
    Object.keys(q).forEach(function (k) { copy[k] = q[k]; });
    copy.choices = choicesOf(q).slice();
    return copy;
  }
  function poolOf(data) {
    var pool = eligibleOf(data);
    if (selectedMode === "past") return pool.filter(function (q) { return Boolean(q.source); });
    if (selectedMode === "mistakes" && S.mistakes) {
      var ids = {};
      S.mistakes.list(selectedSlug).forEach(function (m) { ids[m.id] = true; });
      return pool.filter(function (q) { return ids[q.id]; });
    }
    return pool;
  }
  function eligibleOf(data) {
    return ((data && data.questions) || []).filter(isEligible).map(normalize);
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }

  // ---------- المحاولات المحفوظة ----------
  function loadAttempts() {
    try {
      var raw = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }
  function saveAttempt(attempt) {
    var all = loadAttempts();
    all.push(attempt);
    try { localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(all.slice(-50))); } catch (e) {}
  }
  function formatDate(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso || "");
    try {
      return d.toLocaleString(S.lang() === "en" ? "en-GB" : "ar-EG", {
        day: "numeric", month: "short", hour: "numeric", minute: "2-digit"
      });
    } catch (e) { return d.toLocaleString(); }
  }
  function formatClock(totalSec) {
    totalSec = Math.max(0, Math.round(totalSec));
    var m = Math.floor(totalSec / 60), s = totalSec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function percentText(p) {
    var v = Math.round(p * 10) / 10;
    return (v % 1 === 0 ? String(Math.round(v)) : String(v)) + "%";
  }

  function attemptsHtml() {
    var attempts = loadAttempts().slice(-5).reverse();
    var html = '<div class="card" style="margin-top:22px"><h3>' +
      S.t("آخر محاولاتك", "Your recent attempts") + "</h3>";
    if (!attempts.length) {
      html += "<p>" + S.t("لسه ما عملتش امتحان تجريبي. أول محاولة هتظهر هنا.",
        "You have not taken a mock exam yet. Your first attempt will appear here.") + "</p>";
    } else {
      html += '<ul style="margin:10px 0 0;padding-inline-start:20px;line-height:2">';
      attempts.forEach(function (a) {
        html += "<li><strong>" + esc(titleOfSlug(a.slug)) + "</strong> — " +
          esc(a.correct) + "/" + esc(a.total) + " (" + esc(percentText(Number(a.percent) || 0)) + ") • " +
          S.t("المدة المستخدمة ", "Time used ") + esc(formatClock(Number(a.durationSec) || 0)) +
          " • " + esc(formatDate(a.date)) + "</li>";
      });
      html += "</ul>";
    }
    return html + "</div>";
  }

  // ---------- شاشة الإعداد ----------
  function renderSetup() {
    if (selectedMode === "past" && !hasActual(selectedSlug)) selectedMode = "all";
    applyCourseTheme();
    var durationMin = selectedCount; // دقيقة لكل سؤال
    var html = '<div class="card"><h2 style="margin-top:0">' +
      S.t("جهّز امتحانك", "Set up your exam") + "</h2>" +
      "<p>" + S.t("أسئلة اختيار من متعدد وصح/غلط مخلوطة عشوائيًا من بنك المقرر، من غير تصحيح فوري أثناء الحل. النتيجة والمراجعة بيظهروا بعد التسليم.",
        "Randomly shuffled multiple-choice and true/false questions from the course bank, with no instant correction while you solve. Your result and review appear after submission.") + "</p>" +
      '<div class="filter-grid" style="margin-top:16px">' +
      '<div class="field"><label for="exam-course">' + S.t("المقرر", "Course") + '</label>' +
      '<select id="exam-course">' + courses.map(function (c) {
        return '<option value="' + esc(c.slug) + '"' + (c.slug === selectedSlug ? " selected" : "") +
          ">" + esc(courseTitle(c)) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label for="exam-count">' + S.t("عدد الأسئلة", "Number of questions") + '</label>' +
      '<select id="exam-count">' + [20, 40].map(function (n) {
        return '<option value="' + n + '"' + (n === selectedCount ? " selected" : "") + ">" +
          n + " " + S.t("سؤالًا", "questions") + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label for="exam-mode">' + S.t("مصدر الأسئلة", "Question source") + '</label>' +
      '<select id="exam-mode">' +
      [["all", S.t("كل بنك الأسئلة", "Whole question bank")],
       ["past", S.t("امتحانات فعلية محفوظة بس", "Saved past-exam questions only")],
       ["mistakes", S.t("أخطائي المحفوظة بس", "My saved mistakes only")]].filter(function(pair){return pair[0]!=="past"||hasActual(selectedSlug);}).map(function (pair) {
        return '<option value="' + pair[0] + '"' + (pair[0] === selectedMode ? " selected" : "") +
          ">" + esc(pair[1]) + "</option>";
      }).join("") + "</select></div></div>" +
      (selectedMode === "past" ? '<p class="form-status">' + S.t(
        "الامتحان ده من الأسئلة الفعلية القابلة للتصحيح التلقائي بس، وعددها بيختلف حسب المقرر؛ لو أقل من العدد المختار هيتاخد المتاح كله.",
        "This exam uses only auto-gradable past-exam questions, whose count varies by course; if fewer than chosen, all available are used.") + "</p>" : "");

    if (loadError) {
      html += '<p class="notice">' + S.t("مش قادرين نحمّل أسئلة المقرر دلوقتي. حدّث الصفحة وجرّب تاني.",
        "We could not load this course's questions right now. Refresh the page and try again.") + "</p>";
    } else {
      html += '<p class="form-status">' + (loading
        ? S.t("بنحمّل بنك الأسئلة…", "Loading the question bank…")
        : S.t("المدة: " + durationMin + " دقيقة (دقيقة لكل سؤال) • الأسئلة المتاحة للامتحان في المقرر: " + bankCount,
              "Duration: " + durationMin + " minutes (one minute per question) • Exam-eligible questions in this course: " + bankCount)) + "</p>";
    }
    html += '<div class="hero-actions" style="margin-top:8px">' +
      '<button type="button" class="btn btn-primary" data-exam-start' +
      (loading || loadError ? " disabled" : "") + ">" +
      S.t("ابدأ الامتحان", "Start the exam") + "</button></div></div>";
    html += attemptsHtml();
    root.innerHTML = html;
  }

  function loadBankCount() {
    var token = ++loadToken;
    loading = true; loadError = false; bankCount = null;
    if (phase === "setup") renderSetup();
    return S.loadLocalCourse(selectedSlug).then(function (data) {
      if (token !== loadToken) return;
      bankCount = poolOf(data).length;
      loading = false;
      if (phase === "setup") renderSetup();
    }).catch(function () {
      if (token !== loadToken) return;
      loading = false; loadError = true;
      if (phase === "setup") renderSetup();
    });
  }

  function loadRegistry() {
    return S.loadCourseRegistry().then(function (list) {
      var filtered = (list || []).filter(function (c) { return ALLOWED.indexOf(c.slug) !== -1; });
      if (filtered.length) courses = filtered;
    }).catch(function () { /* نكمل بالمقررين الافتراضيين */ });
  }

  // ---------- الامتحان ----------
  function remainingSec() {
    return Math.max(0, Math.ceil((exam.deadline - Date.now()) / 1000));
  }
  function answeredCount() {
    return exam.answers.filter(function (a) { return typeof a === "number"; }).length;
  }

  function renderExam(focusSelector) {
    applyCourseTheme();
    var q = exam.questions[exam.current];
    var total = exam.questions.length;
    var answered = answeredCount();
    var flagged = exam.flags.filter(Boolean).length;
    var remain = remainingSec();

    var html = '<div class="card">' +
      '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between">' +
      "<div><strong>" + esc(titleOfSlug(exam.slug)) + "</strong> • " +
      S.t("السؤال " + (exam.current + 1) + " من " + total, "Question " + (exam.current + 1) + " of " + total) +
      " • " + S.t("أجبت عن " + answered, "Answered " + answered) +
      (flagged ? " • " + S.t("معلّمة للمراجعة: " + flagged, "Flagged for review: " + flagged) : "") + "</div>" +
      '<div data-exam-timer role="timer" aria-label="' + esc(S.t("الوقت المتبقي", "Time remaining")) +
      '" style="font-size:1.6rem;font-weight:900;font-variant-numeric:tabular-nums;direction:ltr' +
      (remain <= 60 ? ";color:#b3261e" : "") + '">' + formatClock(remain) + "</div></div>" +
      '<div style="height:8px;border-radius:999px;background:var(--brand-soft);margin:14px 0 4px;overflow:hidden">' +
      '<div style="height:100%;width:' + Math.round(answered / total * 100) +
      '%;background:var(--brand);border-radius:999px"></div></div>';

    html += '<p style="margin:16px 0 0"><span class="tag">' +
      esc(q.type === "true-false" ? S.t("صح / غلط", "True / False") : S.t("اختيار من متعدد", "Multiple choice")) +
      "</span>" + (exam.flags[exam.current]
        ? ' <span class="tag">⚑ ' + S.t("للمراجعة", "For review") + "</span>" : "") + "</p>";
    html += '<div class="q-tools">' +
      (S.favorites ? S.favorites.starHtml("question", exam.slug, q.id, q.question,
        "questions.html?slug=" + exam.slug + "&q=" + encodeURIComponent(q.id)) : "") +
      (S.reportBtnHtml ? S.reportBtnHtml(exam.slug, q.question) : "") + "</div>";
    html += "<h3>" + (exam.current + 1) + ". " + esc(q.question) + "</h3>";
    if (q.warning) html += '<p class="notice">' + esc(q.warning) + "</p>";
    var image = q.image || q.diagramUrl || q.diagram;
    if (image) {
      html += '<p><img src="' + esc(image) + '" alt="' + esc(S.t("رسم السؤال", "Question diagram")) +
        '" style="max-width:100%"></p>';
    }

    html += '<div class="choice-list">' + q.choices.map(function (choice, ci) {
      var selected = exam.answers[exam.current] === ci;
      return '<button type="button" class="choice" data-exam-choice="' + ci + '" aria-pressed="' + selected + '"' +
        (selected ? ' style="border-color:var(--brand);background:var(--brand-soft);font-weight:800"' : "") +
        ">" + esc(choice) + "</button>";
    }).join("") + "</div>";

    html += '<div class="hero-actions" style="margin-top:20px;align-items:center">' +
      '<button type="button" class="btn btn-secondary" data-exam-prev' + (exam.current === 0 ? " disabled" : "") +
      ">" + S.t("السابق", "Previous") + "</button>" +
      '<button type="button" class="btn btn-secondary" data-exam-next' + (exam.current === total - 1 ? " disabled" : "") +
      ">" + S.t("التالي", "Next") + "</button>" +
      '<button type="button" class="btn btn-secondary" data-exam-flag aria-pressed="' + Boolean(exam.flags[exam.current]) + '">' +
      (exam.flags[exam.current]
        ? "⚑ " + S.t("إلغاء علم المراجعة", "Remove review flag")
        : "⚑ " + S.t("علّم للمراجعة", "Flag for review")) + "</button>" +
      '<button type="button" class="btn btn-primary" data-exam-submit style="margin-inline-start:auto">' +
      S.t("تسليم الامتحان", "Submit exam") + "</button></div>";

    html += '<nav aria-label="' + esc(S.t("أرقام الأسئلة", "Question numbers")) +
      '" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:20px">' +
      exam.questions.map(function (_, i) {
        var isAnswered = typeof exam.answers[i] === "number";
        var isCurrent = i === exam.current;
        var label = S.t("سؤال " + (i + 1), "Question " + (i + 1)) +
          (isAnswered ? S.t("، مجاب", ", answered") : S.t("، غير مجاب", ", unanswered")) +
          (exam.flags[i] ? S.t("، معلّم للمراجعة", ", flagged for review") : "");
        return '<button type="button" data-exam-goto="' + i + '" aria-label="' + esc(label) + '"' +
          (isCurrent ? ' aria-current="true"' : "") +
          ' style="min-width:44px;height:44px;padding:0 6px;border-radius:12px;cursor:pointer;font-weight:800;' +
          "border:1px solid var(--border);" +
          (isAnswered ? "background:var(--brand);color:#fff;" : "background:var(--surface);color:inherit;") +
          (isCurrent ? "outline:3px solid var(--teal);outline-offset:2px;" : "") + '">' +
          (i + 1) + (exam.flags[i] ? '<span aria-hidden="true" style="font-size:.75em"> ⚑</span>' : "") +
          "</button>";
      }).join("") + "</nav></div>";

    root.innerHTML = html;
    if (focusSelector) {
      var el = root.querySelector(focusSelector);
      if (el && el.focus) el.focus();
    }
  }

  function tick() {
    if (phase !== "running" || !exam) return;
    var remain = remainingSec();
    var timerEl = root.querySelector("[data-exam-timer]");
    if (timerEl) {
      timerEl.textContent = formatClock(remain);
      timerEl.style.color = remain <= 60 ? "#b3261e" : "";
    }
    if (remain <= 0) submitExam(true);
  }

  function startExam() {
    if (loading) return;
    loading = true; loadError = false;
    renderSetup();
    S.loadLocalCourse(selectedSlug).then(function (data) {
      var pool = poolOf(data);
      loading = false;
      if (!pool.length) { loadError = true; renderSetup(); return; }
      var questions = shuffle(pool).slice(0, Math.min(selectedCount, pool.length));
      var total = questions.length;
      exam = {
        slug: selectedSlug,
        questions: questions,
        answers: questions.map(function () { return null; }),
        flags: questions.map(function () { return false; }),
        current: 0,
        startedAt: Date.now(),
        deadline: Date.now() + total * 60 * 1000, // دقيقة لكل سؤال
        timerId: null
      };
      result = null;
      phase = "running";
      exam.timerId = setInterval(tick, 250);
      renderExam();
      if (root.scrollIntoView) root.scrollIntoView({ behavior: "smooth", block: "start" });
    }).catch(function () {
      loading = false; loadError = true;
      if (phase === "setup") renderSetup();
    });
  }

  function submitExam(auto) {
    if (phase !== "running" || !exam) return;
    if (!auto) {
      var unanswered = exam.questions.length - answeredCount();
      if (unanswered > 0) {
        var flagged = exam.flags.filter(Boolean).length;
        var msg = S.t(
          "لسه فيه " + unanswered + " سؤال من غير إجابة" +
            (flagged ? " و" + flagged + " معلّمة للمراجعة" : "") + ". تسلّم الامتحان دلوقتي؟",
          "You still have " + unanswered + " unanswered question(s)" +
            (flagged ? " and " + flagged + " flagged for review" : "") + ". Submit the exam now?");
        if (!window.confirm(msg)) return;
      }
    }
    if (exam.timerId) clearInterval(exam.timerId);

    var total = exam.questions.length;
    var correct = 0, wrong = 0, skipped = 0;
    exam.questions.forEach(function (q, i) {
      var a = exam.answers[i];
      if (typeof a !== "number") skipped += 1;
      else if (a === q.correctIndex) correct += 1;
      else wrong += 1;
      // الصح بيشيل السؤال من أخطائك، والغلط أو المتروك بيتسجل للمراجعة
      if (S.mistakes && S.mistakes.record) {
        S.mistakes.record(exam.slug, q, typeof a === "number" && a === q.correctIndex);
      }
    });
    var percent = total ? Math.round(correct / total * 1000) / 10 : 0;
    var durationSec = Math.min(total * 60, Math.max(0, Math.round((Date.now() - exam.startedAt) / 1000)));

    saveAttempt({
      slug: exam.slug, mode: selectedMode,
      date: new Date().toISOString(),
      total: total,
      correct: correct,
      percent: percent,
      durationSec: durationSec
    });

    result = {
      slug: exam.slug, total: total, correct: correct, wrong: wrong, skipped: skipped,
      percent: percent, durationSec: durationSec, auto: Boolean(auto),
      questions: exam.questions, answers: exam.answers.slice(), flags: exam.flags.slice()
    };
    exam = null;
    phase = "done";
    renderResult();
    if (root.scrollIntoView) root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- النتيجة والمراجعة ----------
  function renderResult() {
    applyCourseTheme();
    var r = result;
    var html = '<div class="card"><h2 style="margin-top:0">' +
      S.t("نتيجتك في ", "Your result in ") + esc(titleOfSlug(r.slug)) + "</h2>";
    if (r.auto) {
      html += '<p class="notice">' + S.t("الوقت خلص، فالامتحان اتسلّم تلقائيًا.",
        "Time ran out, so the exam was submitted automatically.") + "</p>";
    }
    html += '<p style="font-size:2.2rem;font-weight:900;margin:8px 0">' +
      r.correct + " / " + r.total + " — " + percentText(r.percent) + "</p>" +
      '<p class="form-status">' +
      S.t("صح: " + r.correct + " • غلط: " + r.wrong + " • متروك: " + r.skipped +
          " • المدة المستخدمة: " + formatClock(r.durationSec),
          "Correct: " + r.correct + " • Wrong: " + r.wrong + " • Skipped: " + r.skipped +
          " • Time used: " + formatClock(r.durationSec)) + "</p>" +
      "<p>" + S.t("الأسئلة اللي غلطت فيها أو سبتها اتسجلت في أخطائك وترجع لك على فترات لحد ما تتقنها ٣ مرات صح متباعدة.",
        "Questions you missed or skipped were saved to your mistakes and return at intervals until you answer them correctly three spaced times.") + "</p>" +
      '<div class="hero-actions" style="margin-top:8px">' +
      '<button type="button" class="btn btn-primary" data-exam-retry>' +
      S.t("امتحان جديد بنفس الإعدادات", "New exam with the same settings") + "</button>" +
      '<button type="button" class="btn btn-secondary" data-exam-setup>' +
      S.t("غيّر المقرر أو عدد الأسئلة", "Change course or question count") + "</button></div></div>";

    html += '<h2 style="margin:28px 0 14px">' + S.t("مراجعة الأسئلة", "Question review") + "</h2>";
    html += r.questions.map(function (q, i) {
      var a = r.answers[i];
      var status = typeof a !== "number" ? "skipped" : (a === q.correctIndex ? "correct" : "wrong");
      var statusLabel = status === "correct" ? S.t("صح", "Correct")
        : status === "wrong" ? S.t("غلط", "Wrong") : S.t("متروك", "Skipped");
      var card = '<article class="card" style="margin-bottom:16px"><span class="tag">' + esc(statusLabel) + "</span>" +
        (r.flags[i] ? ' <span class="tag">⚑ ' + S.t("كنت معلّمها للمراجعة", "You flagged it for review") + "</span>" : "") +
        '<div class="q-tools">' +
        (S.favorites ? S.favorites.starHtml("question", r.slug, q.id, q.question,
          "questions.html?slug=" + r.slug + "&q=" + encodeURIComponent(q.id)) : "") +
        (S.reportBtnHtml ? S.reportBtnHtml(r.slug, q.question) : "") + "</div>" +
        "<h3>" + (i + 1) + ". " + esc(q.question) + "</h3>";
      var image = q.image || q.diagramUrl || q.diagram;
      if (image) {
        card += '<p><img src="' + esc(image) + '" alt="' + esc(S.t("رسم السؤال", "Question diagram")) +
          '" style="max-width:100%"></p>';
      }
      card += '<div class="choice-list">' + q.choices.map(function (choice, ci) {
        var cls = "choice";
        if (ci === q.correctIndex) cls += " correct";
        if (ci === a && ci !== q.correctIndex) cls += " wrong";
        return '<button type="button" class="' + cls + '" disabled>' + esc(choice) + "</button>";
      }).join("") + "</div>";
      card += '<p class="form-status" style="margin-top:14px">' +
        S.t("إجابتك: ", "Your answer: ") +
        esc(typeof a === "number" ? q.choices[a] : S.t("ما جاوبتش", "No answer")) + "<br>" +
        S.t("الإجابة الصحيحة: ", "Correct answer: ") + esc(q.choices[q.correctIndex]) + "</p>";
      if (q.explanation) {
        card += "<p><strong>" + S.t("الشرح: ", "Explanation: ") + "</strong>" + esc(q.explanation) + "</p>";
      }
      if (q.doctorPattern) {
        card += "<p><strong>" + S.t("فكرة السؤال: ", "Question focus: ") + "</strong>" + esc(q.doctorPattern) + "</p>";
      }
      return card + "</article>";
    }).join("");

    html += attemptsHtml();
    root.innerHTML = html;
  }

  // ---------- الأحداث ----------
  root.addEventListener("change", function (event) {
    if (phase !== "setup") return;
    if (event.target.id === "exam-course") {
      selectedSlug = event.target.value;
      loadBankCount();
    } else if (event.target.id === "exam-count") {
      selectedCount = Number(event.target.value) === 40 ? 40 : 20;
      renderSetup();
    } else if (event.target.id === "exam-mode") {
      selectedMode = event.target.value;
      loadBankCount();
    }
  });

  root.addEventListener("click", function (event) {
    var t = event.target;
    if (!t.closest) return;

    if (t.closest("[data-exam-start]")) { startExam(); return; }
    if (t.closest("[data-exam-retry]")) { phase = "setup"; startExam(); return; }
    if (t.closest("[data-exam-setup]")) {
      phase = "setup"; result = null;
      loadBankCount();
      return;
    }
    if (phase !== "running" || !exam) return;

    var choiceBtn = t.closest("[data-exam-choice]");
    if (choiceBtn) {
      exam.answers[exam.current] = Number(choiceBtn.getAttribute("data-exam-choice"));
      renderExam('[data-exam-choice="' + exam.answers[exam.current] + '"]');
      return;
    }
    if (t.closest("[data-exam-prev]")) {
      if (exam.current > 0) { exam.current -= 1; renderExam("[data-exam-prev]"); }
      return;
    }
    if (t.closest("[data-exam-next]")) {
      if (exam.current < exam.questions.length - 1) { exam.current += 1; renderExam("[data-exam-next]"); }
      return;
    }
    if (t.closest("[data-exam-flag]")) {
      exam.flags[exam.current] = !exam.flags[exam.current];
      renderExam("[data-exam-flag]");
      return;
    }
    var gotoBtn = t.closest("[data-exam-goto]");
    if (gotoBtn) {
      exam.current = Number(gotoBtn.getAttribute("data-exam-goto"));
      renderExam('[data-exam-goto="' + exam.current + '"]');
      return;
    }
    if (t.closest("[data-exam-submit]")) submitExam(false);
  });

  window.addEventListener("beforeunload", function (event) {
    if (phase === "running") { event.preventDefault(); event.returnValue = ""; }
  });

  // تبديل اللغة: نعيد تحميل نفس الأسئلة بلغة العرض الجديدة مع الحفاظ على الحل
  document.addEventListener("sciencawy:langchange", function () {
    loadRegistry().then(function () {
      if (phase === "setup") { loadBankCount(); return; }
      var slug = phase === "running" && exam ? exam.slug : result && result.slug;
      var questions = phase === "running" && exam ? exam.questions : result && result.questions;
      if (!slug || !questions) return;
      S.loadLocalCourse(slug).then(function (data) {
        var byId = {};
        eligibleOf(data).forEach(function (q) { byId[q.id] = q; });
        var remapped = questions.map(function (q) { return byId[q.id] || q; });
        if (phase === "running" && exam) { exam.questions = remapped; renderExam(); }
        else if (phase === "done" && result) { result.questions = remapped; renderResult(); }
      }).catch(function () {
        if (phase === "running") renderExam();
        else if (phase === "done") renderResult();
      });
    });
  });

  loadRegistry().then(loadBankCount);
})();

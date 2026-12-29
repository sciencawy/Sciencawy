(function () {
  "use strict";
  var S = window.Sciencawy;
  var root = document.querySelector("[data-simulation]");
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
    { slug: "microbial-toxins", title: "السموم الميكروبية", title_en: "Microbial Toxins" },
    { slug: "industrial-biotechnology", title: "التكنولوجيا الحيوية الصناعية والتخمير", title_en: "Industrial Biotechnology and Fermentation" }
  ];
  var TOTAL_QUESTIONS = 40;
  var DURATION_SEC = 60 * 60;
  var LAST_KEY = "sciencawy_simulation_last";

  var courses = FALLBACK_COURSES.slice();
  var slugParam = new URLSearchParams(location.search).get("slug");
  var selectedSlug = FALLBACK_COURSES.some(function (c) { return c.slug === slugParam; })
    ? slugParam : "molecular-biology";
  var phase = "setup"; // setup | running | done
  var loading = true;
  var loadError = false;
  var loadToken = 0;
  var bankCount = null; // أسئلة MCQ/صح-غلط المؤهلة في المقرر المختار
  var exam = null; // {slug, questions, answers, flags, current, startedAt, deadline, timerId}
  var result = null;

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
  function formatClock(totalSec) {
    totalSec = Math.max(0, Math.round(totalSec));
    var m = Math.floor(totalSec / 60), s = totalSec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  function percentText(p) {
    var v = Math.round(p * 10) / 10;
    return (v % 1 === 0 ? String(Math.round(v)) : String(v)) + "%";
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

  function renderHero() {
    var eyebrow = document.querySelector("[data-hero-eyebrow]");
    var title = document.querySelector("[data-hero-title]");
    var sub = document.querySelector("[data-hero-sub]");
    if (eyebrow) eyebrow.textContent = S.t("محاكاة امتحان", "Exam simulation");
    if (title) title.textContent = S.t("امتحان كامل زي يوم الامتحان",
      "A full exam, like exam day");
    if (sub) sub.textContent = S.t(
      "40 سؤالًا في 60 دقيقة موزعة على دروس المقرر، مع علم مراجعة ونتيجة ومواضع ضعف حسب الدرس.",
      "40 questions in 60 minutes, spread across the course lessons, with review flags, a result and weak spots by lesson.");
  }

  // ---------- الأسئلة المؤهلة وتوزيعها على الدروس ----------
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
  function normalize(q, lessonTitle) {
    var copy = {};
    Object.keys(q).forEach(function (k) { copy[k] = q[k]; });
    copy.choices = choicesOf(q).slice();
    copy._lessonTitle = lessonTitle || "";
    return copy;
  }
  function lessonTitlesOf(data) {
    var map = {};
    asArray(data.lessons).forEach(function (l) { map[l.id] = l.title; });
    return map;
  }
  function eligibleOf(data) {
    var titles = lessonTitlesOf(data);
    return asArray(data.questions).filter(isEligible).map(function (q) {
      return normalize(q, titles[q.lessonId] || "");
    });
  }
  function shuffle(arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  // توزيع بالتناوب على الدروس (بترتيب الدروس) عشان كل درس ياخد نصيبه
  // قدر الإمكان، وبعدين خلط ترتيب الأسئلة النهائي زي الامتحان الحقيقي.
  function pickQuestions(data, count) {
    var pool = eligibleOf(data);
    var byLesson = {};
    pool.forEach(function (q) {
      var key = q.lessonId || "";
      byLesson[key] = byLesson[key] || [];
      byLesson[key].push(q);
    });
    Object.keys(byLesson).forEach(function (key) {
      byLesson[key] = shuffle(byLesson[key]);
    });
    var order = asArray(data.lessons).map(function (l) { return l.id; })
      .filter(function (id) { return byLesson[id]; });
    Object.keys(byLesson).forEach(function (key) {
      if (order.indexOf(key) === -1) order.push(key);
    });
    var picked = [];
    var round = 0;
    while (picked.length < count) {
      var added = false;
      for (var i = 0; i < order.length && picked.length < count; i++) {
        var bucket = byLesson[order[i]];
        if (bucket[round]) { picked.push(bucket[round]); added = true; }
      }
      if (!added) break;
      round += 1;
    }
    return shuffle(picked);
  }

  // ---------- آخر محاولة محفوظة محليًا (لكل مقرر) ----------
  function loadLast() {
    try {
      var raw = JSON.parse(localStorage.getItem(LAST_KEY) || "{}");
      return raw && typeof raw === "object" ? raw : {};
    } catch (e) { return {}; }
  }
  function saveLast(attempt) {
    var all = loadLast();
    all[attempt.slug] = attempt;
    try { localStorage.setItem(LAST_KEY, JSON.stringify(all)); } catch (e) {}
  }
  function lastAttemptHtml(slug) {
    var last = loadLast()[slug];
    if (!last) {
      return "<p>" + S.t("لسه ما عملتش محاكاة للمقرر ده. آخر محاولة هتظهر هنا بعد ما تخلص.",
        "You have not simulated this course yet. Your last attempt will appear here once you finish.") + "</p>";
    }
    return '<p class="form-status">' + S.t("آخر محاولة: ", "Last attempt: ") +
      esc(last.correct) + " / " + esc(last.total) +
      " (" + esc(percentText(Number(last.percent) || 0)) + ") • " +
      S.t("المدة المستخدمة ", "Time used ") + esc(formatClock(Number(last.durationSec) || 0)) +
      " • " + esc(formatDate(last.date)) + "</p>";
  }

  function marksNoticeHtml(total) {
    return '<p class="notice">' + S.t(
      "توزيع الدرجات هنا تقريبي للتدريب بس: كل سؤال بدرجة واحدة والمجموع " + total +
        " درجة. ده مش توزيع الكلية الرسمي ولا وعد بدرجة في الامتحان الحقيقي.",
      "Marking here is approximate, for practice only: one mark per question, " + total +
        " marks in total. This is not the faculty's official distribution and not a promise of any real exam grade.") +
      "</p>";
  }

  // ---------- شاشة الإعداد ----------
  function renderSetup() {
    renderHero();
    var html = '<div class="card"><h2 style="margin-top:0">' +
      S.t("جهّز محاكاة الامتحان", "Set up your exam simulation") + "</h2><p>" +
      S.t("40 سؤال اختيار من متعدد وصح/غلط موزعة على دروس المقرر قدر الإمكان، في 60 دقيقة بمؤقت تنازلي وتسليم تلقائي لما الوقت يخلص. تقدر تتنقل بين الأسئلة وتعلّم أي سؤال للمراجعة، والنتيجة ومواضع الضعف حسب الدرس بيظهروا بعد التسليم.",
        "40 multiple-choice and true/false questions spread across the course lessons as evenly as possible, in 60 minutes with a countdown timer and automatic submission when time runs out. You can move between questions and flag any for review; your result and weak spots by lesson appear after submission.") +
      "</p>" +
      '<label for="simulation-course" style="display:block;font-weight:800;margin:16px 0 8px">' +
      S.t("المقرر", "Course") + "</label>" +
      '<select id="simulation-course" style="width:100%;min-height:48px;padding:10px 12px;' +
      'border:1px solid var(--border);border-radius:12px;background:var(--surface);color:inherit;font:inherit">' +
      courses.map(function (c) {
        return '<option value="' + esc(c.slug) + '"' +
          (c.slug === selectedSlug ? " selected" : "") + ">" +
          esc(courseTitle(c)) + "</option>";
      }).join("") + "</select>";

    if (loadError) {
      html += '<p class="notice" style="margin-top:16px">' + S.t(
        "مش قادرين نحمّل أسئلة المقرر دلوقتي. حدّث الصفحة وجرّب تاني.",
        "We could not load this course's questions right now. Refresh the page and try again.") +
        "</p>";
    } else {
      html += '<p class="form-status" style="margin-top:16px">' + (loading
        ? S.t("بنحمّل بنك الأسئلة…", "Loading the question bank…")
        : S.t("الأسئلة: 40 • المدة: 60 دقيقة • الأسئلة المؤهلة في المقرر: " + bankCount,
              "Questions: 40 • Duration: 60 minutes • Eligible questions in this course: " + bankCount)) +
        "</p>";
    }
    html += marksNoticeHtml(TOTAL_QUESTIONS);
    html += '<div class="hero-actions" style="margin-top:8px">' +
      '<button type="button" class="btn" data-simulation-start' +
      (loading || loadError ? " disabled" : "") + ">" +
      S.t("ابدأ المحاكاة", "Start the simulation") + "</button>" +
      '<a class="btn" href="night.html?slug=' + encodeURIComponent(selectedSlug) + '">' +
      S.t("مراجعة ليلة الامتحان الأول", "Exam-night review first") + "</a></div></div>";

    html += '<div class="card" style="margin-top:22px"><h3 style="margin-top:0">' +
      S.t("آخر محاولة في ", "Last attempt in ") + esc(titleOfSlug(selectedSlug)) +
      "</h3>" + lastAttemptHtml(selectedSlug) + "</div>";
    root.innerHTML = html;
  }

  function loadBankCount() {
    var token = ++loadToken;
    loading = true; loadError = false; bankCount = null;
    if (phase === "setup") renderSetup();
    return S.loadCourseRegistry().then(function (list) {
      if (token !== loadToken) return null;
      if (Array.isArray(list) && list.length) courses = list;
      if (!courses.some(function (c) { return c.slug === selectedSlug; })) {
        selectedSlug = courses[0].slug;
      }
      return S.loadLocalCourse(selectedSlug);
    }).then(function (data) {
      if (token !== loadToken || !data) return;
      bankCount = eligibleOf(data).length;
      loading = false;
      if (phase === "setup") renderSetup();
    }).catch(function () {
      if (token !== loadToken) return;
      loading = false; loadError = true;
      if (phase === "setup") renderSetup();
    });
  }

  // ---------- الامتحان ----------
  function remainingSec() {
    return Math.max(0, Math.ceil((exam.deadline - Date.now()) / 1000));
  }
  function answeredCount() {
    return exam.answers.filter(function (a) { return typeof a === "number"; }).length;
  }

  function renderExam(focusSelector) {
    renderHero();
    var q = exam.questions[exam.current];
    var total = exam.questions.length;
    var answered = answeredCount();
    var flagged = exam.flags.filter(Boolean).length;
    var remain = remainingSec();

    var html = '<div class="card">' +
      '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between">' +
      "<div><strong>" + esc(titleOfSlug(exam.slug)) + "</strong> • " +
      S.t("السؤال " + (exam.current + 1) + " من " + total,
          "Question " + (exam.current + 1) + " of " + total) +
      " • " + S.t("أجبت عن " + answered, "Answered " + answered) +
      (flagged ? " • " + S.t("معلّمة للمراجعة: " + flagged,
                              "Flagged for review: " + flagged) : "") + "</div>" +
      '<div data-simulation-timer role="timer" aria-label="' +
      esc(S.t("الوقت المتبقي", "Time remaining")) +
      '" style="font-size:1.6rem;font-weight:900;font-variant-numeric:tabular-nums;direction:ltr' +
      (remain <= 300 ? ";color:#b3261e" : "") + '">' + formatClock(remain) +
      "</div></div>" +
      '<div class="progress-track" style="margin:14px 0 4px;max-width:none" role="progressbar" ' +
      'aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + answered +
      '"><span style="width:' + Math.round(answered / total * 100) + '%"></span></div>';

    html += '<p style="margin:16px 0 0"><span class="tag">' +
      esc(q.type === "true-false" ? S.t("صح / غلط", "True / False")
                                  : S.t("اختيار من متعدد", "Multiple choice")) +
      "</span>" +
      (q._lessonTitle ? ' <span class="tag">' + esc(q._lessonTitle) + "</span>" : "") +
      (exam.flags[exam.current]
        ? ' <span class="tag">⚑ ' + S.t("للمراجعة", "For review") + "</span>" : "") +
      "</p>";
    html += "<h3>" + (exam.current + 1) + ". " + esc(q.question) + "</h3>";
    if (q.warning) html += '<p class="notice">' + esc(q.warning) + "</p>";
    var image = q.image || q.diagramUrl || q.diagram;
    if (image) {
      html += '<p><img src="' + esc(image) + '" alt="' +
        esc(S.t("رسم السؤال", "Question diagram")) + '" style="max-width:100%"></p>';
    }

    html += '<div style="display:grid;gap:10px;margin-top:14px">' +
      q.choices.map(function (choice, ci) {
        var selected = exam.answers[exam.current] === ci;
        return '<button type="button" class="btn" data-simulation-choice="' + ci +
          '" aria-pressed="' + selected + '" style="justify-content:flex-start;' +
          "text-align:start;min-height:52px;padding:12px 16px;border:1px solid var(--border);" +
          "border-radius:14px;background:var(--surface);color:inherit;white-space:normal" +
          (selected
            ? ";border-color:var(--brand);background:var(--brand-soft);font-weight:800" : "") +
          '">' + esc(choice) + "</button>";
      }).join("") + "</div>";

    html += '<div class="hero-actions" style="margin-top:20px;align-items:center">' +
      '<button type="button" class="btn" data-simulation-prev' +
      (exam.current === 0 ? " disabled" : "") + ">" +
      S.t("السابق", "Previous") + "</button>" +
      '<button type="button" class="btn" data-simulation-next' +
      (exam.current === total - 1 ? " disabled" : "") + ">" +
      S.t("التالي", "Next") + "</button>" +
      '<button type="button" class="btn" data-simulation-flag aria-pressed="' +
      Boolean(exam.flags[exam.current]) + '">' +
      (exam.flags[exam.current]
        ? "⚑ " + S.t("إلغاء علم المراجعة", "Remove review flag")
        : "⚑ " + S.t("علّم للمراجعة", "Flag for review")) + "</button>" +
      '<button type="button" class="btn" data-simulation-submit style="margin-inline-start:auto">' +
      S.t("تسليم الامتحان", "Submit exam") + "</button></div>";

    html += '<nav aria-label="' + esc(S.t("أرقام الأسئلة", "Question numbers")) +
      '" style="display:flex;flex-wrap:wrap;gap:8px;margin-top:20px">' +
      exam.questions.map(function (_, i) {
        var isAnswered = typeof exam.answers[i] === "number";
        var isCurrent = i === exam.current;
        var label = S.t("سؤال " + (i + 1), "Question " + (i + 1)) +
          (isAnswered ? S.t("، مجاب", ", answered") : S.t("، غير مجاب", ", unanswered")) +
          (exam.flags[i] ? S.t("، معلّم للمراجعة", ", flagged for review") : "");
        return '<button type="button" data-simulation-goto="' + i +
          '" aria-label="' + esc(label) + '"' +
          (isCurrent ? ' aria-current="true"' : "") +
          ' style="min-width:44px;height:44px;padding:0 6px;border-radius:12px;cursor:pointer;' +
          "font-weight:800;border:1px solid var(--border);" +
          (isAnswered ? "background:var(--brand);color:#fff;"
                      : "background:var(--surface);color:inherit;") +
          (isCurrent ? "outline:3px solid var(--teal);outline-offset:2px;" : "") +
          '">' + (i + 1) +
          (exam.flags[i] ? '<span aria-hidden="true" style="font-size:.75em"> ⚑</span>' : "") +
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
    var timerEl = root.querySelector("[data-simulation-timer]");
    if (timerEl) {
      timerEl.textContent = formatClock(remain);
      timerEl.style.color = remain <= 300 ? "#b3261e" : "";
    }
    if (remain <= 0) submitExam(true);
  }

  function startExam() {
    if (loading) return;
    loading = true; loadError = false;
    renderSetup();
    S.loadLocalCourse(selectedSlug).then(function (data) {
      var questions = pickQuestions(data, TOTAL_QUESTIONS);
      loading = false;
      if (!questions.length) { loadError = true; renderSetup(); return; }
      exam = {
        slug: selectedSlug,
        questions: questions,
        answers: questions.map(function () { return null; }),
        flags: questions.map(function () { return false; }),
        current: 0,
        startedAt: Date.now(),
        deadline: Date.now() + DURATION_SEC * 1000,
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
            (flagged ? " و" + flagged + " معلّمة للمراجعة" : "") +
            ". تسلّم الامتحان دلوقتي؟",
          "You still have " + unanswered + " unanswered question(s)" +
            (flagged ? " and " + flagged + " flagged for review" : "") +
            ". Submit the exam now?");
        if (!window.confirm(msg)) return;
      }
    }
    if (exam.timerId) clearInterval(exam.timerId);

    var total = exam.questions.length;
    var correct = 0, wrong = 0, skipped = 0;
    var byLesson = {};
    exam.questions.forEach(function (q, i) {
      var a = exam.answers[i];
      var isCorrect = typeof a === "number" && a === q.correctIndex;
      if (typeof a !== "number") skipped += 1;
      else if (isCorrect) correct += 1;
      else wrong += 1;
      var key = q.lessonId || "";
      byLesson[key] = byLesson[key] || {
        lessonId: key, title: q._lessonTitle || key, total: 0, correct: 0
      };
      byLesson[key].total += 1;
      if (isCorrect) byLesson[key].correct += 1;
      // الصح بيشيل السؤال من أخطائك، والغلط أو المتروك بيتسجل للمراجعة
      if (S.mistakes && S.mistakes.record) S.mistakes.record(exam.slug, q, isCorrect);
    });
    var percent = total ? Math.round(correct / total * 1000) / 10 : 0;
    var durationSec = Math.min(DURATION_SEC,
      Math.max(0, Math.round((Date.now() - exam.startedAt) / 1000)));
    var lessonStats = Object.keys(byLesson).map(function (key) {
      var st = byLesson[key];
      st.percent = st.total ? Math.round(st.correct / st.total * 1000) / 10 : 0;
      return st;
    }).sort(function (a, b) {
      return a.percent - b.percent || b.total - a.total;
    });

    saveLast({
      slug: exam.slug,
      date: new Date().toISOString(),
      total: total,
      correct: correct,
      percent: percent,
      durationSec: durationSec,
      weakLessons: lessonStats.slice(0, 3).map(function (st) {
        return { lessonId: st.lessonId, percent: st.percent };
      })
    });

    result = {
      slug: exam.slug, total: total, correct: correct, wrong: wrong,
      skipped: skipped, percent: percent, durationSec: durationSec,
      auto: Boolean(auto), questions: exam.questions,
      answers: exam.answers.slice(), flags: exam.flags.slice(),
      lessonStats: lessonStats
    };
    exam = null;
    phase = "done";
    renderResult();
    if (root.scrollIntoView) root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- النتيجة ومواضع الضعف والمراجعة ----------
  function renderResult() {
    renderHero();
    var r = result;
    var slug = encodeURIComponent(r.slug);
    var html = '<div class="card"><h2 style="margin-top:0">' +
      S.t("نتيجتك في محاكاة ", "Your simulation result in ") +
      esc(titleOfSlug(r.slug)) + "</h2>";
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
      marksNoticeHtml(r.total) +
      "<p>" + S.t("الأسئلة اللي غلطت فيها أو سبتها اتسجلت في أخطائك وترجع لك على فترات لحد ما تتقنها.",
        "Questions you missed or skipped were saved to your mistakes and return at intervals until you master them.") +
      "</p>" +
      '<div class="hero-actions" style="margin-top:8px">' +
      '<button type="button" class="btn" data-simulation-retry>' +
      S.t("محاكاة جديدة بنفس المقرر", "New simulation, same course") + "</button>" +
      '<button type="button" class="btn" data-simulation-setup>' +
      S.t("غيّر المقرر", "Change course") + "</button>" +
      '<a class="btn" href="night.html?slug=' + slug + '">' +
      S.t("مراجعة ليلة الامتحان", "Exam-night review") + "</a>" +
      '<a class="btn" href="questions.html?slug=' + slug + '">' +
      S.t("بنك الأسئلة", "Question bank") + "</a></div></div>";

    // مواضع الضعف: أقل الدروس نسبة الأول
    var weakest = r.lessonStats.filter(function (st) { return st.percent < 100; })
      .slice(0, 3);
    html += '<div class="card" style="margin-top:22px"><h2 style="margin-top:0">' +
      S.t("مواضع ضعفك حسب الدرس", "Your weak spots by lesson") + "</h2>";
    if (weakest.length) {
      html += '<p class="notice">' + S.t("ابدأ بمراجعة الدروس دي الأول: ",
          "Start by reviewing these lessons first: ") +
        weakest.map(function (st) {
          return esc(st.title) + " (" + percentText(st.percent) + ")";
        }).join(" • ") + "</p>";
    } else {
      html += "<p>" + S.t("ما شاء الله، كل الدروس كاملة في المحاكاة دي. حافظ على المستوى بمحاكاة تانية بعد فترة.",
        "Every lesson was perfect in this simulation. Keep the level up with another simulation later.") + "</p>";
    }
    html += r.lessonStats.map(function (st) {
      return '<div style="margin-top:14px"><div style="display:flex;flex-wrap:wrap;gap:8px;' +
        'justify-content:space-between"><strong>' + esc(st.title) + "</strong><span>" +
        st.correct + " / " + st.total + " — " + percentText(st.percent) +
        '</span></div><div class="progress-track" style="margin:6px 0 0;max-width:none" ' +
        'role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' +
        Math.round(st.percent) + '" aria-label="' + esc(st.title) +
        '"><span style="width:' + Math.round(st.percent) + '%"></span></div></div>';
    }).join("");
    html += '<div class="hero-actions" style="margin-top:16px">' +
      '<a class="btn" href="course.html?slug=' + slug + '">' +
      S.t("راجع الدروس", "Review the lessons") + "</a>" +
      '<a class="btn" href="night.html?slug=' + slug + '">' +
      S.t("مراجعة ليلة الامتحان", "Exam-night review") + "</a></div></div>";

    html += '<h2 style="margin:28px 0 14px">' +
      S.t("مراجعة الإجابات", "Answer review") + "</h2>";
    html += r.questions.map(function (q, i) {
      var a = r.answers[i];
      var status = typeof a !== "number" ? "skipped"
        : (a === q.correctIndex ? "correct" : "wrong");
      var statusLabel = status === "correct" ? S.t("صح", "Correct")
        : status === "wrong" ? S.t("غلط", "Wrong") : S.t("متروك", "Skipped");
      var card = '<article class="card" style="margin-bottom:16px">' +
        '<span class="tag">' + esc(statusLabel) + "</span>" +
        (q._lessonTitle ? ' <span class="tag">' + esc(q._lessonTitle) + "</span>" : "") +
        (r.flags[i] ? ' <span class="tag">⚑ ' +
          S.t("كنت معلّمها للمراجعة", "You flagged it for review") + "</span>" : "") +
        "<h3>" + (i + 1) + ". " + esc(q.question) + "</h3>";
      var image = q.image || q.diagramUrl || q.diagram;
      if (image) {
        card += '<p><img src="' + esc(image) + '" alt="' +
          esc(S.t("رسم السؤال", "Question diagram")) + '" style="max-width:100%"></p>';
      }
      card += '<div style="display:grid;gap:10px;margin-top:14px">' +
        q.choices.map(function (choice, ci) {
          var isCorrect = ci === q.correctIndex;
          var isMine = ci === a;
          return '<div style="padding:12px 14px;border:1px solid var(--border);' +
            "border-radius:14px" +
            (isCorrect
              ? ";border-color:var(--brand);background:var(--brand-soft);font-weight:800" : "") +
            (isMine && !isCorrect
              ? ";border-color:#b3261e;background:rgba(179,38,30,.08);font-weight:800" : "") +
            '">' + esc(choice) +
            (isCorrect ? " ✓" : "") + (isMine && !isCorrect ? " ✗" : "") + "</div>";
        }).join("") + "</div>";
      card += '<p class="form-status" style="margin-top:14px">' +
        S.t("إجابتك: ", "Your answer: ") +
        esc(typeof a === "number" ? q.choices[a] : S.t("ما جاوبتش", "No answer")) + "<br>" +
        S.t("الإجابة الصحيحة: ", "Correct answer: ") + esc(q.choices[q.correctIndex]) +
        "</p>";
      if (q.explanation) {
        card += "<p><strong>" + S.t("الشرح: ", "Explanation: ") + "</strong>" +
          esc(q.explanation) + "</p>";
      }
      if (q.source) {
        card += "<p><strong>" + S.t("المصدر: ", "Source: ") + "</strong>" +
          esc(q.source) + "</p>";
      }
      return card + "</article>";
    }).join("");

    root.innerHTML = html;
  }

  // ---------- الأحداث ----------
  root.addEventListener("change", function (event) {
    if (phase !== "setup" || event.target.id !== "simulation-course") return;
    selectedSlug = event.target.value;
    try {
      history.replaceState(null, "",
        "simulation.html?slug=" + encodeURIComponent(selectedSlug));
    } catch (e) { /* الرابط مش أساسي لعمل الصفحة */ }
    loadBankCount();
  });

  root.addEventListener("click", function (event) {
    var t = event.target;
    if (!t.closest) return;
    if (t.closest("[data-simulation-start]")) { startExam(); return; }
    if (t.closest("[data-simulation-retry]")) {
      selectedSlug = result ? result.slug : selectedSlug;
      phase = "setup"; result = null;
      startExam();
      return;
    }
    if (t.closest("[data-simulation-setup]")) {
      phase = "setup"; result = null;
      loadBankCount();
      return;
    }
    if (phase !== "running" || !exam) return;

    var choiceBtn = t.closest("[data-simulation-choice]");
    if (choiceBtn) {
      exam.answers[exam.current] = Number(choiceBtn.getAttribute("data-simulation-choice"));
      renderExam('[data-simulation-choice="' + exam.answers[exam.current] + '"]');
      return;
    }
    if (t.closest("[data-simulation-prev]")) {
      if (exam.current > 0) { exam.current -= 1; renderExam("[data-simulation-prev]"); }
      return;
    }
    if (t.closest("[data-simulation-next]")) {
      if (exam.current < exam.questions.length - 1) {
        exam.current += 1; renderExam("[data-simulation-next]");
      }
      return;
    }
    if (t.closest("[data-simulation-flag]")) {
      exam.flags[exam.current] = !exam.flags[exam.current];
      renderExam("[data-simulation-flag]");
      return;
    }
    var gotoBtn = t.closest("[data-simulation-goto]");
    if (gotoBtn) {
      exam.current = Number(gotoBtn.getAttribute("data-simulation-goto"));
      renderExam('[data-simulation-goto="' + exam.current + '"]');
      return;
    }
    if (t.closest("[data-simulation-submit]")) submitExam(false);
  });

  window.addEventListener("beforeunload", function (event) {
    if (phase === "running") { event.preventDefault(); event.returnValue = ""; }
  });

  // تبديل اللغة: نفس الأسئلة والإجابات، بلغة العرض الجديدة
  document.addEventListener("sciencawy:langchange", function () {
    if (phase === "setup") { loadBankCount(); return; }
    var slug = phase === "running" && exam ? exam.slug : result && result.slug;
    var questions = phase === "running" && exam ? exam.questions
      : result && result.questions;
    if (!slug || !questions) return;
    S.loadLocalCourse(slug).then(function (data) {
      var byId = {};
      eligibleOf(data).forEach(function (q) { byId[q.id] = q; });
      var remapped = questions.map(function (q) { return byId[q.id] || q; });
      if (phase === "running" && exam) {
        exam.questions = remapped;
        renderExam();
      } else if (phase === "done" && result) {
        result.questions = remapped;
        var titles = lessonTitlesOf(data);
        result.lessonStats.forEach(function (st) {
          if (titles[st.lessonId]) st.title = titles[st.lessonId];
        });
        renderResult();
      }
    }).catch(function () {
      if (phase === "running") renderExam();
      else if (phase === "done") renderResult();
    });
  });

  loadBankCount();
})();

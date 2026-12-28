// ساينساوي — تقدمي وأخطائي: عدّادات الدروس المنجزة والأخطاء ومحاولات
// الامتحان وتقدم الخطة، وقسم أخطاء بإعادة حل فورية. كله محلي على الجهاز.
(function () {
  "use strict";

  var COURSES = ["molecular-biology", "entomology-2", "invertebrates-2", "plant-physiology-2", "tissue-culture-2", "genetics-2", "vertebrates-2", "bacteriology-2", "physical-chemistry-2", "organic-chemistry-2", "microbial-toxins"];
  var FINAL_TASK_COUNT = 4; // زي plan.js: مراجعة + أخطائي + امتحان تجريبي + بطاقات

  // ---------- منطق نقي (قابل للاختبار بـ node) ----------
  // محاولات الامتحان ممكن تكون مصفوفة أو كائن مربوط بالمقرر، وحقولها
  // بتختلف، فبنقرأها بمرونة من غير ما نفترض شكل واحد.
  function normalizeAttempts(raw) {
    var rows = [];
    function push(row, slugHint) {
      if (!row || typeof row !== "object") return;
      var slug = row.slug || row.courseSlug || row.course || slugHint || "";
      var total = Number(row.total != null ? row.total : row.totalQuestions);
      var score = Number(row.score != null ? row.score
        : row.correct != null ? row.correct : row.correctCount);
      var percent = Number(row.percent != null ? row.percent : row.percentage);
      if (!isFinite(percent) && isFinite(score) && isFinite(total) && total > 0) {
        percent = Math.round(score / total * 100);
      }
      var when = row.date || row.at || row.createdAt || row.timestamp || row.time || null;
      var ts = typeof when === "number" ? when : (when ? Date.parse(when) : NaN);
      rows.push({
        slug: slug,
        score: isFinite(score) ? score : null,
        total: isFinite(total) && total > 0 ? total : null,
        percent: isFinite(percent) ? Math.round(percent) : null,
        ts: isFinite(ts) ? ts : null
      });
    }
    if (Array.isArray(raw)) raw.forEach(function (row) { push(row); });
    else if (raw && typeof raw === "object") {
      Object.keys(raw).forEach(function (key) {
        var value = raw[key];
        if (Array.isArray(value)) value.forEach(function (row) { push(row, key); });
        else push(value, key);
      });
    }
    return rows.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }

  // إجمالي مهام الخطة المحفوظة من غير إعادة بناء التوزيع كله:
  // مهام الدروس والأسئلة والبطاقات + مهام اليوم الأخير + أيام المراجعة
  // الفاضية (أيام محتوى أكتر من الدروس). لازم يطابق plan.js.
  function planTaskTotal(data, examDateStr, today) {
    var lessons = (data && data.lessons) || [];
    var qLessons = {}, cLessons = {};
    ((data && data.questions) || []).forEach(function (q) { qLessons[q.lessonId] = true; });
    ((data && data.flashcards) || []).forEach(function (c) { cLessons[c.lessonId] = true; });
    var core = 0;
    lessons.forEach(function (lesson) {
      core += 1 + (qLessons[lesson.id] ? 1 : 0) + (cLessons[lesson.id] ? 1 : 0);
    });
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(examDateStr || ""));
    var reviewDays = 0;
    if (m) {
      var exam = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      var now = today || new Date();
      var todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      var daysUntil = Math.round((exam - todayDate) / 86400000);
      var studyDays = daysUntil <= 0 ? 1 : daysUntil;
      var contentDays = studyDays >= 2 ? studyDays - 1 : 1;
      reviewDays = Math.max(0, contentDays - lessons.length);
    }
    return core + FINAL_TASK_COUNT + reviewDays;
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { normalizeAttempts: normalizeAttempts, planTaskTotal: planTaskTotal };
  }
  if (typeof document === "undefined" || !window.Sciencawy) return;

  // ---------- واجهة الصفحة ----------
  var S = window.Sciencawy;
  var wrap = document.querySelector("[data-progress-page]");
  if (!wrap) return;

  var registry = [];
  var courseData = {};   // slug -> بيانات المقرر بلغة الواجهة الحالية
  var attempts = {};     // "slug:qid" -> {wrong:[idx], solved:bool, revealed:bool, q:نسخة السؤال}
  var loaded = false;

  function readJson(key, fallback) {
    try {
      var value = JSON.parse(localStorage.getItem(key) || "null");
      return value == null ? fallback : value;
    } catch (e) { return fallback; }
  }
  function courseTitle(slug) {
    var c = registry.filter(function (r) { return r.slug === slug; })[0];
    if (c) return S.lang() === "en" && c.title_en ? c.title_en : c.title;
    return slug === "entomology-2" ? S.t("علم الحشرات 2", "Entomology 2") : slug === "invertebrates-2" ? S.t("اللافقاريات 2", "Invertebrates 2") : slug === "plant-physiology-2" ? S.t("فسيولوجي النبات 2", "Plant Physiology 2") : slug === "tissue-culture-2" ? S.t("زراعة الأنسجة 2", "Tissue Culture 2") : slug === "genetics-2" ? S.t("الوراثة 2", "Genetics 2") : slug === "vertebrates-2" ? S.t("الفقاريات 2", "Vertebrates 2") : slug === "bacteriology-2" ? S.t("مدخل علم البكتيريا", "Introduction to Bacteriology") : slug === "physical-chemistry-2" ? S.t("الكيمياء الفيزيائية", "Physical Chemistry") : slug === "organic-chemistry-2" ? S.t("الكيمياء العضوية الأليفاتية", "Aliphatic Organic Chemistry") : slug === "microbial-toxins" ? S.t("السموم الميكروبية", "Microbial Toxins")
      : S.t("البيولوجيا الجزيئية", "Molecular Biology");
  }
  function fmtDate(ts) {
    if (!ts) return "";
    try {
      return new Date(ts).toLocaleDateString(S.lang() === "en" ? "en-GB" : "ar-EG",
        { day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return ""; }
  }
  function progressBar(pct, label) {
    return '<div class="progress-track" role="progressbar" aria-valuenow="' + pct +
      '" aria-valuemin="0" aria-valuemax="100" aria-label="' + S.escapeHtml(label) +
      '"><span style="width:' + pct + '%"></span></div>';
  }

  // سؤال الخطأ بلغة الواجهة الحالية لو لقيناه في بيانات المقرر،
  // وإلا النسخة المحفوظة وقت ما غلطت فيه.
  function enrich(slug, stored) {
    var data = courseData[slug];
    var fresh = data && (data.questions || []).filter(function (q) { return q.id === stored.id; })[0];
    if (!fresh) return stored;
    return {
      id: fresh.id, lessonId: fresh.lessonId || stored.lessonId,
      question: fresh.question, choices: fresh.choices || stored.choices || [],
      correctIndex: typeof fresh.correctIndex === "number" ? fresh.correctIndex : stored.correctIndex,
      explanation: fresh.explanation || stored.explanation || "",
      type: fresh.type || stored.type || "mcq",
      modelAnswer: fresh.modelAnswer || fresh.correctAnswer || fresh.answer || "",
      count: stored.count || 1
    };
  }
  function lessonTitle(slug, lessonId) {
    var data = courseData[slug];
    var lesson = data && (data.lessons || []).filter(function (l) { return l.id === lessonId; })[0];
    return lesson ? lesson.title : "";
  }

  function countersHtml() {
    var doneLessons = readJson("sciencawy_done_lessons", []);
    if (!Array.isArray(doneLessons)) doneLessons = [];
    var plan = readJson("sciencawy_plan", null);
    var examAttempts = normalizeAttempts(readJson("sciencawy_exam_attempts", []));
    var cards = [];

    COURSES.forEach(function (slug) {
      var data = courseData[slug];
      var lessons = (data && data.lessons) || [];
      var doneCount = lessons.filter(function (l) { return doneLessons.indexOf(l.id) !== -1; }).length;
      var pct = lessons.length ? Math.round(doneCount / lessons.length * 100) : 0;
      cards.push('<article class="card"><h3>' + S.escapeHtml(courseTitle(slug)) + "</h3>" +
        '<p class="form-status">' + S.t(
          "دروس منجزة: " + doneCount + " من " + lessons.length + " (" + pct + "٪)",
          "Lessons done: " + doneCount + " of " + lessons.length + " (" + pct + "%)") + "</p>" +
        progressBar(pct, S.t("تقدم الدروس", "Lesson progress")) +
        '<p class="form-status">' + S.t(
          "أخطاء محفوظة: " + S.mistakes.count(slug),
          "Saved mistakes: " + S.mistakes.count(slug)) + "</p>" +
        '<div class="hero-actions" style="margin-top:10px">' +
        '<a class="btn btn-secondary" href="course.html?slug=' + slug + '">' + S.t("الدروس", "Lessons") + "</a>" +
        '<a class="btn btn-secondary" href="questions.html?slug=' + slug + '">' + S.t("الأسئلة", "Questions") + "</a>" +
        '<a class="btn btn-secondary" href="flashcards.html?slug=' + slug + '">' + S.t("البطاقات", "Flashcards") + "</a>" +
        '<a class="btn btn-secondary" href="exam.html?slug=' + slug + '">' + S.t("امتحان تجريبي", "Mock exam") + "</a>" +
        "</div></article>");
    });

    // آخر محاولات الامتحان
    var attemptsBody;
    if (!examAttempts.length) {
      attemptsBody = "<p>" + S.t("لسه ما عملتش امتحان تجريبي على الجهاز ده.",
        "You have not taken a mock exam on this device yet.") + "</p>";
    } else {
      attemptsBody = examAttempts.slice(0, 5).map(function (a) {
        var score = a.score != null && a.total != null ? a.score + "/" + a.total
          : a.percent != null ? a.percent + "٪" : "—";
        var pctText = a.score != null && a.total != null && a.percent != null ? " (" + a.percent + "٪)" : "";
        return '<p class="form-status">' +
          S.escapeHtml(COURSES.indexOf(a.slug) !== -1 ? courseTitle(a.slug) : (a.slug || S.t("امتحان تجريبي", "Mock exam"))) +
          ": " + S.escapeHtml(score + pctText) +
          (a.ts ? " • " + S.escapeHtml(fmtDate(a.ts)) : "") + "</p>";
      }).join("");
    }
    cards.push('<article class="card"><h3>' + S.t("آخر محاولات الامتحان", "Latest mock exam attempts") +
      "</h3>" + attemptsBody +
      '<div class="hero-actions" style="margin-top:10px">' +
      COURSES.map(function (slug) {
        return '<a class="btn btn-secondary" href="exam.html?slug=' + slug + '">' +
          S.escapeHtml(courseTitle(slug)) + "</a>";
      }).join("") + "</div></article>");

    // تقدم خطة المذاكرة إن وجدت
    var planBody;
    if (plan && COURSES.indexOf(plan.slug) !== -1 && courseData[plan.slug]) {
      var total = planTaskTotal(courseData[plan.slug], plan.examDate);
      var doneMap = (plan.done && typeof plan.done === "object") ? plan.done : {};
      var doneCount = Object.keys(doneMap).filter(function (id) {
        return doneMap[id] && id.indexOf(plan.slug + ":") === 0;
      }).length;
      doneCount = Math.min(doneCount, total);
      var pct = total ? Math.round(doneCount / total * 100) : 0;
      planBody = '<p class="form-status">' + S.escapeHtml(courseTitle(plan.slug)) + " • " +
        S.t("الامتحان " + (plan.examDate || "") + " • " + (plan.hours || "") + " ساعة يوميًا",
            "Exam " + (plan.examDate || "") + " • " + (plan.hours || "") + " hour(s) a day") + "</p>" +
        progressBar(pct, S.t("تقدم الخطة", "Plan progress")) +
        '<p class="form-status">' + S.t(
          "أنجزت " + doneCount + " من " + total + " مهمة (" + pct + "٪)",
          "Done " + doneCount + " of " + total + " tasks (" + pct + "%)") + "</p>";
    } else {
      planBody = "<p>" + S.t("لسه ما عملتش خطة مذاكرة. اعمل واحدة وهنوزّع المقرر على أيامك لحد الامتحان.",
        "You have not made a study plan yet. Make one and we will spread the course over your days until the exam.") + "</p>";
    }
    cards.push('<article class="card"><h3>' + S.t("خطة المذاكرة", "Study plan") + "</h3>" + planBody +
      '<div class="hero-actions" style="margin-top:10px"><a class="btn btn-primary" href="plan.html">' +
      S.t("افتح الخطة", "Open the plan") + "</a></div></article>");

    return '<div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-bottom:28px">' +
      cards.join("") + "</div>";
  }

  function mistakeCard(slug, stored) {
    var q = enrich(slug, stored);
    var key = slug + ":" + q.id;
    var attempt = attempts[key] || {};
    var choices = Array.isArray(q.choices) ? q.choices : [];
    var hasChoices = choices.length > 1 && typeof q.correctIndex === "number" &&
      q.correctIndex >= 0 && q.correctIndex < choices.length;
    var title = lessonTitle(slug, q.lessonId);
    var tags = (title ? '<span class="tag">' + S.escapeHtml(title) + "</span> " : "") +
      '<span class="tag">' + S.t("غلطت فيه " + (q.count || 1) + " مرة",
        "Missed " + (q.count || 1) + " time(s)") + "</span> " +
      '<span class="tag">' + S.t("إتقان: " + (stored.streak || 0) + "/٣ صح متباعدة",
        "Mastery: " + (stored.streak || 0) + "/3 spaced correct") + "</span> " +
      '<span class="tag">' + (!stored.due || stored.due <= Date.now()
        ? S.t("مستحق دلوقتي", "Due now") : S.t("يرجع لاحقًا", "Returns later")) + "</span>";
    var body = "";
    if (hasChoices) {
      body += '<div class="choice-list">' + choices.map(function (choice, ci) {
        var cls = "choice";
        if ((attempt.solved || attempt.answeredCorrect) && ci === q.correctIndex) cls += " correct";
        if ((attempt.wrong || []).indexOf(ci) !== -1) cls += " wrong";
        var disabled = attempt.solved || attempt.answeredCorrect || (attempt.wrong || []).indexOf(ci) !== -1;
        return '<button type="button" class="' + cls + '" data-mistake-choice="' + ci +
          '" data-slug="' + S.escapeHtml(slug) + '" data-qid="' + S.escapeHtml(q.id) + '"' +
          (disabled ? " disabled" : "") + ">" + S.escapeHtml(choice) + "</button>";
      }).join("") + "</div>";
    } else if (!attempt.revealed && !attempt.solved) {
      body += '<div class="hero-actions" style="margin-top:10px"><button type="button" class="btn btn-secondary" ' +
        'data-mistake-reveal data-slug="' + S.escapeHtml(slug) + '" data-qid="' + S.escapeHtml(q.id) + '">' +
        S.t("اعرض الإجابة النموذجية", "Show the model answer") + "</button></div>";
    } else {
      body += '<div class="notice" style="margin-top:12px"><strong>' +
        S.t("الإجابة النموذجية:", "Model answer:") + "</strong> " +
        S.escapeHtml(q.modelAnswer || q.explanation || "") + "</div>";
      if (!attempt.solved) {
        body += '<div class="hero-actions" style="margin-top:10px">' +
          '<button type="button" class="btn btn-primary" data-mistake-known data-slug="' +
          S.escapeHtml(slug) + '" data-qid="' + S.escapeHtml(q.id) + '">' + S.t("عرفتها", "I knew it") + "</button>" +
          '<button type="button" class="btn btn-secondary" data-mistake-notyet data-slug="' +
          S.escapeHtml(slug) + '" data-qid="' + S.escapeHtml(q.id) + '">' + S.t("لسه", "Not yet") + "</button></div>";
      }
    }
    if (attempt.solved) {
      body += '<p class="form-status">' + S.t("صح! أتقنته واتشال من قائمتك. ",
        "Correct! Mastered and removed from your list. ") +
        S.escapeHtml(q.explanation || "") + "</p>";
    } else if (attempt.answeredCorrect) {
      body += '<p class="form-status">' + S.t(
        "صح! دي مرة " + (attempt.streak || 1) + " من ٣ مرات صح متباعدة، والسؤال هيرجع لك في موعده الجاي لحد ما تتقنه. ",
        "Correct! That is " + (attempt.streak || 1) + " of 3 spaced correct answers; it will return when due until mastered. ") +
        S.escapeHtml(q.explanation || "") + "</p>";
    } else if ((attempt.wrong || []).length || attempt.notYet) {
      body += '<p class="form-status">' + S.t("لسه مش صح، والخطأ باقي في قائمتك. جرّب تاني أو راجع الدرس.",
        "Not yet — this mistake stays on your list. Try again or review the lesson.") + "</p>";
    }
    body += '<div class="hero-actions" style="margin-top:10px">' +
      (q.lessonId ? '<a class="btn btn-secondary" href="course.html?slug=' + slug + "#lesson-" +
        S.escapeHtml(q.lessonId) + '">' + S.t("راجع الدرس", "Review the lesson") + "</a>" : "") +
      (!attempt.solved ? '<button type="button" class="btn btn-secondary" data-mistake-clear data-slug="' +
        S.escapeHtml(slug) + '" data-qid="' + S.escapeHtml(q.id) + '">' +
        S.t("امسح الخطأ يدويًا", "Remove this mistake") + "</button>" : "") +
      "</div>";
    return '<article class="card" style="margin-bottom:16px">' + tags +
      "<h3>" + S.escapeHtml(q.question || "") + "</h3>" + body + "</article>";
  }

  function mistakesHtml() {
    var html = "<h2>" + S.t("أخطائي", "My mistakes") + "</h2><p>" + S.t(
      "كل سؤال غلطت فيه محفوظ هنا ويرجع لك على فترات متباعدة. يتشال بس لما تحلّه صح ٣ مرات متباعدة، ولو غلطت تاني العداد يرجع صفر.",
      "Every missed question is saved here and returns at spaced intervals. It is removed only after three spaced correct answers; another miss resets the counter.") + "</p>";
    COURSES.forEach(function (slug) {
      var list = S.mistakes.list(slug).slice();
      // اللي اتصلح في الجلسة دي يفضل ظاهر بنتيجة صح بدل ما يختفي فجأة.
      Object.keys(attempts).forEach(function (key) {
        var attempt = attempts[key];
        if (attempt.solved && attempt.slug === slug &&
            !list.some(function (m) { return m.id === attempt.q.id; })) {
          list.push(attempt.q);
        }
      });
      html += "<h3>" + S.escapeHtml(courseTitle(slug)) + " (" + S.mistakes.count(slug) + ")</h3>";
      if (!list.length) {
        html += '<div class="empty-state" style="margin-top:12px;margin-bottom:20px"><h3>' +
          S.t("مفيش أخطاء محفوظة في المقرر ده", "No saved mistakes in this course") + "</h3><p>" +
          S.t("حل أسئلة أو اعمل امتحان تجريبي، وأي سؤال تغلط فيه هيظهر هنا.",
              "Solve questions or take a mock exam, and anything you miss will show up here.") +
          '</p><div class="hero-actions" style="margin-top:10px">' +
          '<a class="btn btn-secondary" href="questions.html?slug=' + slug + '">' + S.t("بنك الأسئلة", "Question bank") + "</a>" +
          '<a class="btn btn-secondary" href="exam.html?slug=' + slug + '">' + S.t("امتحان تجريبي", "Mock exam") + "</a>" +
          "</div></div>";
        return;
      }
      html += list.map(function (m) { return mistakeCard(slug, m); }).join("");
      if (S.mistakes.count(slug)) {
        html += '<p><button type="button" class="btn btn-secondary" data-mistakes-clear-all="' +
          S.escapeHtml(slug) + '">' + S.t("امسح كل أخطاء المقرر ده", "Clear all mistakes in this course") +
          "</button></p>";
      }
    });
    return html;
  }

  function favoritesHtml() {
    var list = S.favorites ? S.favorites.all() : [];
    var kindLabel = { lesson: S.t("درس", "Lesson"), question: S.t("سؤال", "Question"),
                      flashcard: S.t("بطاقة", "Flashcard") };
    var html = "<h2 style=\"margin:28px 0 14px\">" + S.t("مفضلتي", "My favorites") +
      " (" + list.length + ")</h2>";
    if (!list.length) {
      return html + '<div class="empty-state"><p>' +
        S.t("لسه ما علّمتش حاجة. دوس النجمة ☆ جنب أي درس أو سؤال وهتلاقيه هنا.",
            "Nothing starred yet. Tap the ☆ star next to any lesson or question and it will appear here.") +
        "</p></div>";
    }
    return html + list.map(function (f) {
      return '<article class="card" style="margin-bottom:12px"><span class="tag">' +
        S.escapeHtml(kindLabel[f.kind] || f.kind) + '</span> <span class="tag">' +
        S.escapeHtml(courseTitle(f.slug)) + "</span>" +
        '<h3 style="margin:10px 0"><a href="' + S.escapeHtml(f.href) + '">' +
        S.escapeHtml(f.title || f.id) + "</a></h3>" +
        '<button type="button" class="btn btn-secondary" data-fav-remove="' + S.escapeHtml(f.key) + '">' +
        S.t("شيل من المفضلة", "Remove from favorites") + "</button></article>";
    }).join("");
  }

  function dashboardHtml() {
    var profile = S.studentProfile ? S.studentProfile() : null;
    var doneLessons = readJson("sciencawy_done_lessons", []);
    if (!Array.isArray(doneLessons)) doneLessons = [];
    var last = readJson("sciencawy_last_lesson", null) || readJson("sciencawy_last_course", null);
    var due = 0, totalMistakes = 0;
    COURSES.forEach(function (slug) {
      S.mistakes.list(slug).forEach(function (m) {
        totalMistakes++; if (!m.due || m.due <= Date.now()) due++;
      });
    });
    var rows = COURSES.map(function (slug, i) {
      var lessons = (courseData[slug] && courseData[slug].lessons) || [];
      var done = lessons.filter(function (l) { return doneLessons.indexOf(l.id) !== -1 || doneLessons.indexOf(slug + ":" + l.id) !== -1; }).length;
      return { slug: slug, i: i, done: done, total: lessons.length,
               score: S.courseScore ? S.courseScore(slug, profile) : 0 };
    }).sort(function (a, b) { return (b.done > 0) - (a.done > 0) || b.score - a.score || a.i - b.i; });
    var started = rows.filter(function (r) { return r.done > 0; });
    var mine = (started.length ? started : rows.slice(0, 4));
    var totalDone = rows.reduce(function (n, r) { return n + r.done; }, 0);
    var totalLessons = rows.reduce(function (n, r) { return n + r.total; }, 0);
    var pct = totalLessons ? Math.round(totalDone / totalLessons * 100) : 0;
    var html = '<section class="card" style="margin-bottom:24px"><h2 style="margin-top:0">' +
      S.t("لوحة الطالب", "Student dashboard") + "</h2>";
    if (profile && (profile.name_ar || profile.academic_year)) {
      html += '<p class="form-status">' + S.escapeHtml([profile.name_ar, profile.academic_year,
        profile.department_other || profile.department].filter(Boolean).join(" • ")) + "</p>";
    }
    html += '<p class="form-status">' + S.t(
      "تقدمك الكلي: " + totalDone + " من " + totalLessons + " درسًا (" + pct + "٪) • أخطاء محتاجة مراجعة دلوقتي: " + due + " من " + totalMistakes,
      "Overall: " + totalDone + " of " + totalLessons + " lessons (" + pct + "%) • Mistakes due now: " + due + " of " + totalMistakes) + "</p>" +
      progressBar(pct, S.t("تقدمك الكلي", "Overall progress"));
    if (last && last.slug && COURSES.indexOf(last.slug) !== -1) {
      html += '<p class="form-status">' + S.t("آخر حاجة فتحتها: ", "Last opened: ") +
        S.escapeHtml(courseTitle(last.slug)) +
        (last.title ? " — " + S.escapeHtml(last.title) : "") + "</p>" +
        '<div class="hero-actions" style="margin:8px 0"><a class="btn btn-primary" href="course.html?slug=' +
        last.slug + (last.lessonId ? "#lesson-" + S.escapeHtml(last.lessonId) : "") + '">' +
        S.t("كمّل من آخر درس", "Continue where you left off") + "</a></div>";
    }
    html += "<h3>" + S.t(started.length ? "مقرراتي اللي بدأتها" : "مقررات فرقتك وقسمك",
      started.length ? "Courses I started" : "Courses for your year and department") + "</h3>" +
      mine.map(function (r) {
        var p = r.total ? Math.round(r.done / r.total * 100) : 0;
        return '<p class="form-status"><a href="course.html?slug=' + r.slug + '">' +
          S.escapeHtml(courseTitle(r.slug)) + "</a> — " +
          S.t(r.done + " من " + r.total + " درسًا (" + p + "٪)",
              r.done + " of " + r.total + " lessons (" + p + "%)") + "</p>" +
          progressBar(p, courseTitle(r.slug));
      }).join("") +
      '<div class="hero-actions" style="margin-top:12px">' +
      '<a class="btn btn-secondary" href="courses.html">' + S.t("كل المقررات مرتبة لفرقتك", "All courses sorted for you") + "</a>" +
      '<a class="btn btn-secondary" href="#mistakes">' + S.t("راجع أخطاءك", "Review your mistakes") + "</a></div></section>";
    return html;
  }

  function renderHero() {
    document.title = S.t("تقدمي وأخطائي | ساينساوي", "My Progress & Mistakes | Sciencawy");
    var eyebrow = document.querySelector("[data-hero-eyebrow]");
    var title = document.querySelector("[data-hero-title]");
    var sub = document.querySelector("[data-hero-sub]");
    if (eyebrow) eyebrow.textContent = S.t("لوحة الطالب", "Student dashboard");
    if (title) title.textContent = S.t("لوحتك: مقرراتك وتقدمك وأخطاؤك", "Your dashboard: courses, progress and mistakes");
    if (sub) sub.textContent = S.t(
      "دروسك المنجزة ومحاولات الامتحان وتقدم خطتك، وأخطاؤك محفوظة هنا ترجع تحلها لحد ما تتصلح.",
      "Your finished lessons, exam attempts and plan progress — and your mistakes saved here to retry until they are fixed.");
  }

  function render() {
    renderHero();
    if (!loaded) {
      wrap.innerHTML = '<div class="empty-state"><h2>' + S.t("بنحمّل تقدمك…", "Loading your progress…") +
        "</h2><p>" + S.t("لو ما ظهرش، حدّث الصفحة.", "If it does not appear, refresh the page.") + "</p></div>";
      return;
    }
    var quickLinks = '<div class="hero-actions" style="margin:0 0 24px">' +
      '<a class="btn btn-primary" href="plan.html">' + S.t("خطة المذاكرة", "Study plan") + "</a>" +
      '<a class="btn btn-secondary" href="courses.html">' + S.t("المقررات", "Courses") + "</a>" +
      '<a class="btn btn-secondary" href="questions.html">' + S.t("بنك الأسئلة", "Question bank") + "</a>" +
      '<a class="btn btn-secondary" href="flashcards.html">' + S.t("البطاقات", "Flashcards") + "</a>" +
      '<a class="btn btn-secondary" href="exam.html">' + S.t("امتحان تجريبي", "Mock exam") + "</a></div>";
    wrap.innerHTML = dashboardHtml() + quickLinks + countersHtml() + favoritesHtml() + '<div id="mistakes"></div>' + mistakesHtml();
  }

  function findStored(slug, qid) {
    var stored = S.mistakes.list(slug).filter(function (m) { return m.id === qid; })[0];
    if (stored) return enrich(slug, stored);
    var attempt = attempts[slug + ":" + qid];
    return attempt ? attempt.q : null;
  }

  wrap.addEventListener("click", function (event) {
    var favRemove = event.target.closest("[data-fav-remove]");
    if (favRemove && S.favorites) { S.favorites.remove(favRemove.dataset.favRemove); render(); return; }
    var choiceBtn = event.target.closest("[data-mistake-choice]");
    var reveal = event.target.closest("[data-mistake-reveal]");
    var known = event.target.closest("[data-mistake-known]");
    var notyet = event.target.closest("[data-mistake-notyet]");
    var clear = event.target.closest("[data-mistake-clear]");
    var clearAll = event.target.closest("[data-mistakes-clear-all]");

    if (choiceBtn && !choiceBtn.disabled) {
      var slug = choiceBtn.dataset.slug, qid = choiceBtn.dataset.qid;
      var q = findStored(slug, qid);
      if (!q) return;
      var key = slug + ":" + qid;
      var attempt = attempts[key] = attempts[key] || { slug: slug, q: q, wrong: [] };
      attempt.q = q;
      if (Number(choiceBtn.dataset.mistakeChoice) === q.correctIndex) {
        var res = S.mistakes.record(slug, q, true);
        attempt.solved = Boolean(res && res.mastered);
        attempt.answeredCorrect = true;
        attempt.streak = res ? res.streak : 0;
        attempt.due = res ? res.due : null;
      } else {
        attempt.wrong.push(Number(choiceBtn.dataset.mistakeChoice));
        S.mistakes.record(slug, q, false); // غلط: الخطأ يبقى ويتعدّ تاني
        attempt.q = findStored(slug, qid) || q;
      }
      render();
    } else if (reveal) {
      var rSlug = reveal.dataset.slug, rQid = reveal.dataset.qid;
      var rQ = findStored(rSlug, rQid);
      if (!rQ) return;
      attempts[rSlug + ":" + rQid] = { slug: rSlug, q: rQ, wrong: [], revealed: true };
      render();
    } else if (known || notyet) {
      var kSlug = (known || notyet).dataset.slug, kQid = (known || notyet).dataset.qid;
      var kQ = findStored(kSlug, kQid);
      if (!kQ) return;
      var kAttempt = attempts[kSlug + ":" + kQid] =
        attempts[kSlug + ":" + kQid] || { slug: kSlug, q: kQ, wrong: [], revealed: true };
      kAttempt.q = kQ;
      if (known) {
        var kRes = S.mistakes.record(kSlug, kQ, true);
        kAttempt.solved = Boolean(kRes && kRes.mastered);
        kAttempt.answeredCorrect = true;
        kAttempt.streak = kRes ? kRes.streak : 0;
        kAttempt.due = kRes ? kRes.due : null;
      } else if (!kAttempt.notYet) {
        kAttempt.notYet = true;
        S.mistakes.record(kSlug, kQ, false);
        kAttempt.q = findStored(kSlug, kQid) || kQ;
      }
      render();
    } else if (clear) {
      S.mistakes.clear(clear.dataset.slug, clear.dataset.qid);
      delete attempts[clear.dataset.slug + ":" + clear.dataset.qid];
      render();
    } else if (clearAll) {
      var cSlug = clearAll.dataset.mistakesClearAll;
      if (!window.confirm(S.t("تمسح كل أخطاء المقرر ده؟", "Clear all mistakes in this course?"))) return;
      S.mistakes.clear(cSlug);
      Object.keys(attempts).forEach(function (key) {
        if (attempts[key].slug === cSlug) delete attempts[key];
      });
      render();
    }
  });

  function load() {
    loaded = false;
    render();
    S.loadCourseRegistry().then(function (courses) {
      registry = courses || [];
    }).catch(function () {}).then(function () {
      return Promise.all(COURSES.map(function (slug) {
        return S.loadLocalCourse(slug).then(function (data) {
          courseData[slug] = data;
        }).catch(function () { courseData[slug] = null; });
      }));
    }).then(function () {
      loaded = true;
      render();
    });
  }
  document.addEventListener("sciencawy:langchange", load);
  load();
})();

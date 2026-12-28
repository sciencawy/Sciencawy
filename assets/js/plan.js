// ساينساوي — خطة مذاكرة: توزيع دروس وأسئلة وبطاقات المقرر على الأيام
// المتبقية من اليوم لليوم اللي قبل الامتحان، وآخر يوم مراجعة خفيفة
// وامتحان تجريبي. الحالة محفوظة محليًا في sciencawy_plan.
(function () {
  "use strict";

  var COURSES = ["molecular-biology", "entomology-2", "invertebrates-2", "plant-physiology-2", "tissue-culture-2", "genetics-2", "vertebrates-2", "bacteriology-2", "physical-chemistry-2", "organic-chemistry-2", "microbial-toxins", "industrial-biotechnology"];
  var DEFAULT_EXAM_DATE = "2027-01-02";
  var DEFAULT_HOURS = 3;
  // تقديرات وقت تقريبية بالدقائق لحساب حمل اليوم وتنبيه التكثيف.
  var MIN_PER_LESSON = 40, MIN_PER_QUESTION = 1, MIN_PER_CARD = 0.5;
  var FINAL_TASK_COUNT = 4; // مراجعة أخيرة + أخطائي + امتحان تجريبي + بطاقات

  // ---------- منطق نقي (قابل للاختبار بـ node) ----------
  function parseDate(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ""));
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return isNaN(d.getTime()) ? null : d;
  }
  function dateKey(d) {
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function addDays(d, n) {
    var c = new Date(d.getFullYear(), d.getMonth(), d.getDate());
    c.setDate(c.getDate() + n);
    return c;
  }
  function clampHours(h) {
    if (h == null || h === "") return DEFAULT_HOURS;
    h = Math.round(Number(h));
    return isFinite(h) && h > 0 ? Math.min(8, Math.max(1, h)) : DEFAULT_HOURS;
  }

  // data: {lessons:[{id,title}], questions:[{lessonId}], flashcards:[{lessonId}], examFocus:[]}
  // today: Date أو "YYYY-MM-DD" (للاختبار). بيرجع أيام بمهام {id,kind,lessonId,count}.
  function buildPlan(data, slug, examDateStr, hours, today) {
    hours = clampHours(hours);
    var lessons = (data && data.lessons) || [];
    var questions = (data && data.questions) || [];
    var cards = (data && data.flashcards) || [];
    var qByLesson = {}, cByLesson = {};
    questions.forEach(function (q) { qByLesson[q.lessonId] = (qByLesson[q.lessonId] || 0) + 1; });
    cards.forEach(function (c) { cByLesson[c.lessonId] = (cByLesson[c.lessonId] || 0) + 1; });

    var todayDate = typeof today === "string" ? parseDate(today)
      : new Date((today || new Date()).getFullYear(), (today || new Date()).getMonth(), (today || new Date()).getDate());
    var examDate = parseDate(examDateStr) || parseDate(DEFAULT_EXAM_DATE);
    var daysUntilExam = Math.round((examDate - todayDate) / 86400000);
    var past = daysUntilExam <= 0;
    // أيام المذاكرة: من اليوم لليوم اللي قبل الامتحان. لو الامتحان اليوم
    // أو عدى، بنعمل يوم طوارئ واحد مكثف النهاردة بدل ما نوقف الخطة.
    var studyDays = past ? 1 : daysUntilExam;
    var contentDays = studyDays >= 2 ? studyDays - 1 : 1;
    var hasFinalDay = studyDays >= 2;

    var days = [];
    for (var i = 0; i < contentDays; i++) {
      days.push({ date: dateKey(addDays(todayDate, i)), tasks: [], estMinutes: 0, final: false });
    }
    // توزيع متوازن مع الحفاظ على ترتيب الدروس: لو الأيام أكتر من الدروس
    // بنفردها عليها والأيام الفاضية تبقى مراجعة، ولو الدروس أكتر بنقسّمها
    // مجموعات متتالية بأقرب حمل يومي ممكن (درس تقيل الأسئلة ما يزحمش يومه).
    var lessonDay = [];
    if (contentDays >= lessons.length) {
      lessons.forEach(function (lesson, idx) {
        lessonDay[idx] = Math.min(contentDays - 1,
          Math.floor(idx * contentDays / Math.max(1, lessons.length)));
      });
    } else {
      var level = null;
      try { level = JSON.parse(localStorage.getItem("sciencawy_level_test") || "null"); } catch (e) {}
      var focusIds = level && level.slug === slug ? (level.focus || []) : [];
      var lightIds = level && level.slug === slug ? (level.light || []) : [];
      var pastByLesson = {};
      questions.forEach(function (q) {
        if (q.source) pastByLesson[q.lessonId] = (pastByLesson[q.lessonId] || 0) + 1;
      });
      var weights = lessons.map(function (lesson) {
        var w = MIN_PER_LESSON + (qByLesson[lesson.id] || 0) * MIN_PER_QUESTION +
          (cByLesson[lesson.id] || 0) * MIN_PER_CARD + (pastByLesson[lesson.id] || 0) * 2;
        if (focusIds.indexOf(lesson.id) !== -1) w *= 1.6;
        if (lightIds.indexOf(lesson.id) !== -1) w *= 0.55;
        return w;
      });
      var prefix = [0];
      weights.forEach(function (w) { prefix.push(prefix[prefix.length - 1] + w); });
      // dp[d][i]: [أقل حمل أقصى، أقل مجموع مربعات أحمال، أقل انحراف عن
      // التوزيع المنتظم] لتوزيع أول i درس على d يوم، وcut مكان آخر قطع.
      // العنصرين الأخيرين بيكسروا التعادل لصالح أيام أقرب لبعضها وأيام
      // تقيلة متفردة بدل ما تتكوم في الآخر.
      var dp = [], cut = [];
      for (var d = 0; d <= contentDays; d++) { dp.push([]); cut.push([]); }
      for (var i0 = 0; i0 <= lessons.length; i0++) {
        dp[0][i0] = i0 === 0 ? [0, 0, 0] : [Infinity, Infinity, Infinity];
      }
      for (var dd = 1; dd <= contentDays; dd++) {
        for (var ii = 0; ii <= lessons.length; ii++) {
          dp[dd][ii] = [Infinity, Infinity, Infinity]; cut[dd][ii] = -1;
          for (var k = dd - 1; k < ii; k++) {
            var seg = prefix[ii] - prefix[k];
            var drift = (k + ii) / 2 - (dd - 0.5) * lessons.length / contentDays;
            var cost = [Math.max(dp[dd - 1][k][0], seg),
                        dp[dd - 1][k][1] + seg * seg,
                        dp[dd - 1][k][2] + drift * drift];
            if (cost[0] < dp[dd][ii][0] ||
                (cost[0] === dp[dd][ii][0] && cost[1] < dp[dd][ii][1]) ||
                (cost[0] === dp[dd][ii][0] && cost[1] === dp[dd][ii][1] &&
                 cost[2] < dp[dd][ii][2])) {
              dp[dd][ii] = cost; cut[dd][ii] = k;
            }
          }
        }
      }
      var end = lessons.length;
      for (var dayNo = contentDays; dayNo >= 1; dayNo--) {
        var start = cut[dayNo][end];
        for (var li = start; li < end; li++) lessonDay[li] = dayNo - 1;
        end = start;
      }
    }
    lessons.forEach(function (lesson, idx) {
      var dayIdx = lessonDay[idx];
      var day = days[dayIdx];
      day.tasks.push({ id: slug + ":lesson:" + lesson.id, kind: "lesson", lessonId: lesson.id, title: lesson.title });
      day.estMinutes += MIN_PER_LESSON;
      var qn = qByLesson[lesson.id] || 0;
      if (qn) {
        day.tasks.push({ id: slug + ":questions:" + lesson.id, kind: "questions", lessonId: lesson.id, title: lesson.title, count: qn });
        day.estMinutes += qn * MIN_PER_QUESTION;
      }
      var cn = cByLesson[lesson.id] || 0;
      if (cn) {
        day.tasks.push({ id: slug + ":cards:" + lesson.id, kind: "cards", lessonId: lesson.id, title: lesson.title, count: cn });
        day.estMinutes += cn * MIN_PER_CARD;
      }
    });
    var reviewKinds = ["review-mistakes", "review-cards", "review-questions"];
    var reviewCount = 0;
    days.forEach(function (day, idx) {
      if (!day.tasks.length) {
        day.tasks.push({ id: slug + ":review:day" + idx, kind: reviewKinds[reviewCount % reviewKinds.length] });
        reviewCount += 1;
        day.estMinutes += 30;
      }
    });

    var finalTasks = [
      { id: slug + ":final:review", kind: "final-review" },
      { id: slug + ":final:mistakes", kind: "final-mistakes" },
      { id: slug + ":final:mock", kind: "final-mock" },
      { id: slug + ":final:cards", kind: "final-cards" }
    ];
    if (hasFinalDay) {
      days.push({
        date: dateKey(addDays(todayDate, studyDays - 1)),
        tasks: finalTasks, estMinutes: 90, final: true
      });
    } else {
      // يوم واحد بس: المحتوى المكثف والمراجعة الأخيرة والامتحان التجريبي مع بعض.
      days[0].tasks = days[0].tasks.concat(finalTasks);
      days[0].estMinutes += 90;
      days[0].final = true;
    }

    var totalEst = days.reduce(function (s, d) { return s + d.estMinutes; }, 0);
    var maxDayEst = days.reduce(function (s, d) { return Math.max(s, d.estMinutes); }, 0);
    var avgDayEst = studyDays ? totalEst / studyDays : totalEst;
    var intensive = past || daysUntilExam <= 3 || avgDayEst > hours * 60 ||
      (contentDays > 0 && lessons.length / contentDays >= 4);
    var taskCount = days.reduce(function (s, d) { return s + d.tasks.length; }, 0);

    return {
      slug: slug, examDate: dateKey(examDate), hours: hours,
      daysUntilExam: daysUntilExam, past: past, studyDays: studyDays,
      contentDays: contentDays, days: days, taskCount: taskCount,
      totals: { lessons: lessons.length, questions: questions.length, cards: cards.length },
      totalEstMinutes: Math.round(totalEst), avgDayEstMinutes: Math.round(avgDayEst),
      maxDayEstMinutes: Math.round(maxDayEst), intensive: intensive,
      overHours: avgDayEst > hours * 60
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = { buildPlan: buildPlan, parseDate: parseDate, dateKey: dateKey, clampHours: clampHours };
  }
  if (typeof document === "undefined" || !window.Sciencawy) return;

  // ---------- واجهة الصفحة ----------
  var S = window.Sciencawy;
  var wrap = document.querySelector("[data-plan]");
  if (!wrap) return;

  var registry = [];
  var courseData = null;
  var state = loadState();

  function loadState() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem("sciencawy_plan") || "null"); } catch (e) {}
    var fromUrl = new URLSearchParams(location.search).get("slug");
    var slug = COURSES.indexOf(fromUrl) !== -1 ? fromUrl
      : (saved && COURSES.indexOf(saved.slug) !== -1 ? saved.slug : COURSES[0]);
    return {
      slug: slug,
      examDate: saved && parseDate(saved.examDate) ? saved.examDate : DEFAULT_EXAM_DATE,
      hours: clampHours(saved && saved.hours),
      done: (saved && saved.done && typeof saved.done === "object") ? saved.done : {}
    };
  }
  function saveState() {
    try {
      localStorage.setItem("sciencawy_plan", JSON.stringify({
        slug: state.slug, examDate: state.examDate, hours: state.hours, done: state.done
      }));
    } catch (e) {}
  }
  function courseTitle(slug) {
    var c = registry.filter(function (r) { return r.slug === slug; })[0];
    if (c) return S.lang() === "en" && c.title_en ? c.title_en : c.title;
    return slug === "entomology-2" ? S.t("علم الحشرات 2", "Entomology 2") : slug === "invertebrates-2" ? S.t("اللافقاريات 2", "Invertebrates 2") : slug === "plant-physiology-2" ? S.t("فسيولوجي النبات 2", "Plant Physiology 2") : slug === "tissue-culture-2" ? S.t("زراعة الأنسجة 2", "Tissue Culture 2") : slug === "genetics-2" ? S.t("الوراثة 2", "Genetics 2") : slug === "vertebrates-2" ? S.t("الفقاريات 2", "Vertebrates 2") : slug === "bacteriology-2" ? S.t("مدخل علم البكتيريا", "Introduction to Bacteriology") : slug === "physical-chemistry-2" ? S.t("الكيمياء الفيزيائية", "Physical Chemistry") : slug === "organic-chemistry-2" ? S.t("الكيمياء العضوية الأليفاتية", "Aliphatic Organic Chemistry") : slug === "microbial-toxins" ? S.t("السموم الميكروبية", "Microbial Toxins") : slug === "industrial-biotechnology" ? S.t("التكنولوجيا الحيوية الصناعية والتخمير", "Industrial Biotechnology and Fermentation")
      : S.t("البيولوجيا الجزيئية", "Molecular Biology");
  }
  function fmtDate(key) {
    var d = parseDate(key);
    if (!d) return key;
    try {
      return d.toLocaleDateString(S.lang() === "en" ? "en-GB" : "ar-EG",
        { weekday: "long", day: "numeric", month: "long" });
    } catch (e) { return key; }
  }
  function fmtMinutes(min) {
    min = Math.round(min);
    if (min < 60) return min + S.t(" دقيقة", " min");
    var h = Math.floor(min / 60), m = min % 60;
    return h + S.t(" ساعة", " h") + (m ? S.t(" و", " ") + m + S.t(" دقيقة", " min") : "");
  }

  function taskLabel(task) {
    var slug = state.slug;
    switch (task.kind) {
      case "lesson":
        return { text: S.t("ذاكر درس: ", "Study lesson: ") + task.title,
                 href: "course.html?slug=" + slug + "#lesson-" + task.lessonId,
                 link: S.t("افتح الدرس", "Open lesson") };
      case "questions":
        return { text: S.t("حل " + task.count + " سؤالًا من درس: " + task.title,
                           "Solve " + task.count + " questions from: " + task.title),
                 href: "questions.html?slug=" + slug, link: S.t("بنك الأسئلة", "Question bank") };
      case "cards":
        return { text: S.t("راجع " + task.count + " بطاقة من درس: " + task.title,
                           "Review " + task.count + " flashcards from: " + task.title),
                 href: "flashcards.html?slug=" + slug, link: S.t("البطاقات", "Flashcards") };
      case "review-mistakes":
        return { text: S.t("مراجعة خفيفة: صلّح أخطاءك المحفوظة", "Light review: fix your saved mistakes"),
                 href: "progress.html", link: S.t("أخطائي", "My mistakes") };
      case "review-cards":
        return { text: S.t("مراجعة خفيفة: لفّة على بطاقات المقرر", "Light review: a pass over the course flashcards"),
                 href: "flashcards.html?slug=" + slug, link: S.t("البطاقات", "Flashcards") };
      case "review-questions":
        return { text: S.t("مراجعة خفيفة: أسئلة مختلطة من بنك الأسئلة", "Light review: mixed questions from the bank"),
                 href: "questions.html?slug=" + slug, link: S.t("بنك الأسئلة", "Question bank") };
      case "final-review": {
        var focus = (courseData && courseData.examFocus) || [];
        return { text: S.t("مراجعة أخيرة خفيفة على أهم نقاط الامتحان", "Final light review of the key exam points") +
                       (focus.length ? ": " + focus.join(S.t("، ", ", ")) : ""),
                 href: "course.html?slug=" + slug, link: S.t("الدروس", "Lessons") };
      }
      case "final-mistakes":
        return { text: S.t("راجع أخطاءك وصلّح اللي لسه باقي منها", "Review your mistakes and fix what is left"),
                 href: "progress.html", link: S.t("أخطائي", "My mistakes") };
      case "final-mock":
        return { text: S.t("امتحان تجريبي كامل بوقت حقيقي", "A full timed mock exam"),
                 href: "exam.html?slug=" + slug, link: S.t("امتحان تجريبي", "Mock exam") };
      case "final-cards":
        return { text: S.t("لفّة أخيرة سريعة على البطاقات", "One last quick pass over the flashcards"),
                 href: "flashcards.html?slug=" + slug, link: S.t("البطاقات", "Flashcards") };
      default:
        return { text: task.kind, href: "#", link: "" };
    }
  }

  function renderHero() {
    document.title = S.t("خطة المذاكرة | ساينساوي", "Study Plan | Sciencawy");
    var eyebrow = document.querySelector("[data-hero-eyebrow]");
    var title = document.querySelector("[data-hero-title]");
    var sub = document.querySelector("[data-hero-sub]");
    if (eyebrow) eyebrow.textContent = S.t("خطة المذاكرة", "Study Plan");
    if (title) title.textContent = S.t("خطتك لحد يوم الامتحان", "Your plan until exam day");
    if (sub) sub.textContent = S.t(
      "اختار المقرر وتاريخ الامتحان وساعاتك اليومية، وهنوزّع الدروس والأسئلة والبطاقات على الأيام المتبقية.",
      "Pick the course, exam date and your daily hours, and we will spread the lessons, questions and flashcards over the remaining days.");
  }

  function render() {
    renderHero();
    document.body.classList.toggle("course-theme-entomology", state.slug === "entomology-2");
    document.body.classList.toggle("course-theme-invertebrates", state.slug === "invertebrates-2"); document.body.classList.toggle("course-theme-plant", state.slug === "plant-physiology-2"); document.body.classList.toggle("course-theme-tissue", state.slug === "tissue-culture-2"); document.body.classList.toggle("course-theme-genetics", state.slug === "genetics-2"); document.body.classList.toggle("course-theme-vertebrates", state.slug === "vertebrates-2"); ;
    document.body.classList.toggle("course-theme-molecular", state.slug !== "entomology-2" && state.slug !== "invertebrates-2" && state.slug !== "plant-physiology-2" && state.slug !== "tissue-culture-2" && state.slug !== "genetics-2" && state.slug !== "vertebrates-2");
    if (!courseData) {
      wrap.innerHTML = '<div class="empty-state"><h2>' + S.t("بنجهّز خطتك…", "Preparing your plan…") +
        "</h2><p>" + S.t("لو الخطة ما ظهرتش، حدّث الصفحة.", "If the plan does not appear, refresh the page.") + "</p></div>";
      return;
    }
    var plan = buildPlan(courseData, state.slug, state.examDate, state.hours);
    var doneCount = 0;
    plan.days.forEach(function (day) {
      day.tasks.forEach(function (task) { if (state.done[task.id]) doneCount += 1; });
    });
    var pct = plan.taskCount ? Math.round(doneCount / plan.taskCount * 100) : 0;
    var todayKey = dateKey(new Date());

    var warnings = "";
    if (plan.past) {
      warnings += '<div class="notice">' + S.t(
        "تاريخ الامتحان اللي اخترته عدى أو هو النهاردة، فعملنا خطة طوارئ مكثفة لليوم واحد. لو التاريخ غلط، عدّله فوق وهنعيد التوزيع.",
        "The exam date you picked has passed or is today, so we made a one-day intensive emergency plan. If the date is wrong, change it above and we will redistribute.") + "</div>";
    } else if (plan.daysUntilExam <= 3) {
      warnings += '<div class="notice">' + S.t(
        "الامتحان قريب جدًا (باقي " + plan.daysUntilExam + " يوم)، فالمهام مكثفة. ركّز على الدروس والأسئلة الأول، وسيب البطاقات للمراجعة السريعة.",
        "The exam is very close (" + plan.daysUntilExam + " day(s) away), so the tasks are intensive. Focus on lessons and questions first, and keep flashcards for quick review.") + "</div>";
    }
    if (plan.overHours && !plan.past) {
      warnings += '<div class="notice">' + S.t(
        "الحمل اليومي المتوسط حوالي " + fmtMinutes(plan.avgDayEstMinutes) + "، وده أكتر من ساعاتك (" + state.hours +
          " ساعة). زوّد الساعات لو تقدر، أو ابدأ بالدروس والأسئلة وقلّل البطاقات.",
        "The average daily load is about " + fmtMinutes(plan.avgDayEstMinutes) + ", more than your " + state.hours +
          " hour(s). Add hours if you can, or start with lessons and questions and trim the flashcards.") + "</div>";
    }

    var controls =
      '<div class="filter-grid">' +
      '<div class="field"><label for="plan-course">' + S.t("المقرر", "Course") + '</label>' +
      '<select id="plan-course">' + COURSES.map(function (slug) {
        return '<option value="' + slug + '"' + (slug === state.slug ? " selected" : "") + ">" +
          S.escapeHtml(courseTitle(slug)) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label for="plan-exam-date">' + S.t("تاريخ الامتحان", "Exam date") + '</label>' +
      '<input type="date" id="plan-exam-date" value="' + S.escapeHtml(state.examDate) + '"></div>' +
      '<div class="field"><label for="plan-hours">' + S.t("ساعات مذاكرة يوميًا", "Study hours per day") + '</label>' +
      '<select id="plan-hours">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (h) {
        return '<option value="' + h + '"' + (h === state.hours ? " selected" : "") + ">" + h +
          S.t(" ساعة", h === 1 ? " hour" : " hours") + "</option>";
      }).join("") + "</select></div></div>";

    var summary =
      '<article class="card" style="margin-bottom:16px"><h3>' +
      S.escapeHtml(courseTitle(state.slug)) + " — " +
      S.t("الامتحان " + fmtDate(plan.examDate), "Exam on " + fmtDate(plan.examDate)) + "</h3>" +
      '<p class="form-status">' + S.t(
        plan.studyDays + " يوم مذاكرة • " + plan.totals.lessons + " درسًا • " + plan.totals.questions +
          " سؤالًا • " + plan.totals.cards + " بطاقة • الحمل اليومي المتوسط حوالي " +
          fmtMinutes(plan.avgDayEstMinutes) + " من " + state.hours + " ساعة متاحة",
        plan.studyDays + " study day(s) • " + plan.totals.lessons + " lessons • " + plan.totals.questions +
          " questions • " + plan.totals.cards + " flashcards • average daily load about " +
          fmtMinutes(plan.avgDayEstMinutes) + " of your " + state.hours + " hour(s)") + "</p>" +
      '<div class="progress-track" role="progressbar" aria-valuenow="' + pct +
      '" aria-valuemin="0" aria-valuemax="100" aria-label="' + S.t("تقدم الخطة", "Plan progress") +
      '"><span style="width:' + pct + '%"></span></div>' +
      '<p class="form-status">' + S.t(
        "أنجزت " + doneCount + " من " + plan.taskCount + " مهمة (" + pct + "٪)",
        "Done " + doneCount + " of " + plan.taskCount + " tasks (" + pct + "%)") + "</p>" +
      '<div class="hero-actions" style="margin-top:10px">' +
      '<a class="btn btn-secondary" href="course.html?slug=' + state.slug + '">' + S.t("الدروس", "Lessons") + "</a>" +
      '<a class="btn btn-secondary" href="questions.html?slug=' + state.slug + '">' + S.t("بنك الأسئلة", "Question bank") + "</a>" +
      '<a class="btn btn-secondary" href="flashcards.html?slug=' + state.slug + '">' + S.t("البطاقات", "Flashcards") + "</a>" +
      '<a class="btn btn-secondary" href="exam.html?slug=' + state.slug + '">' + S.t("امتحان تجريبي", "Mock exam") + "</a>" +
      '<a class="btn btn-secondary" href="progress.html">' + S.t("تقدمي وأخطائي", "My progress & mistakes") + "</a>" +
      (doneCount ? '<button type="button" class="btn btn-secondary" data-plan-reset>' +
        S.t("تصفير علامات الإنجاز", "Reset checkmarks") + "</button>" : "") +
      "</div></article>";

    var daysHtml = plan.days.map(function (day, idx) {
      var dayDone = day.tasks.filter(function (task) { return state.done[task.id]; }).length;
      var tags = '<span class="tag">' + S.t("اليوم " + (idx + 1), "Day " + (idx + 1)) + "</span> " +
        (day.date === todayKey ? '<span class="tag">' + S.t("النهاردة", "Today") + "</span> " : "") +
        (day.final ? '<span class="tag">' + S.t("مراجعة أخيرة وامتحان تجريبي", "Final review & mock exam") + "</span> " : "") +
        '<span class="tag">' + S.t("حوالي " + fmtMinutes(day.estMinutes), "About " + fmtMinutes(day.estMinutes)) + "</span> " +
        '<span class="tag">' + dayDone + "/" + day.tasks.length + "</span>";
      var tasks = day.tasks.map(function (task) {
        var label = taskLabel(task);
        var checked = state.done[task.id] ? " checked" : "";
        return '<label class="checkline"><input type="checkbox" data-plan-task="' + S.escapeHtml(task.id) + '"' +
          checked + '><span>' + S.escapeHtml(label.text) +
          (label.link ? ' <a href="' + S.escapeHtml(label.href) + '">' + S.escapeHtml(label.link) + "</a>" : "") +
          "</span></label>";
      }).join("");
      return '<article class="card" style="margin-bottom:16px">' + tags +
        "<h3>" + S.escapeHtml(fmtDate(day.date)) + "</h3>" + tasks + "</article>";
    }).join("");

    wrap.innerHTML = controls + warnings + summary + daysHtml;
  }

  function load() {
    render();
    S.loadCourseRegistry().then(function (courses) {
      registry = courses || [];
    }).catch(function () {}).then(function () {
      return S.loadLocalCourse(state.slug);
    }).then(function (data) {
      courseData = data;
      saveState();
      render();
    }).catch(function () {
      courseData = null;
      wrap.innerHTML = '<div class="empty-state"><h2>' +
        S.t("مش قادرين نحمّل بيانات المقرر دلوقتي.", "We could not load the course data right now.") +
        "</h2><p>" + S.t("حدّث الصفحة وجرّب تاني.", "Refresh the page and try again.") + "</p></div>";
    });
  }

  wrap.addEventListener("change", function (event) {
    var courseSel = event.target.closest("#plan-course");
    var dateInput = event.target.closest("#plan-exam-date");
    var hoursSel = event.target.closest("#plan-hours");
    var box = event.target.closest("[data-plan-task]");
    if (courseSel && COURSES.indexOf(courseSel.value) !== -1) {
      state.slug = courseSel.value;
      courseData = null;
      saveState();
      load();
    } else if (dateInput) {
      if (parseDate(dateInput.value)) {
        state.examDate = dateInput.value;
        saveState();
      }
      render(); // تاريخ فاضي/غلط: نرجّع القيمة المحفوظة بدل ما نسيبها فاضية
    } else if (hoursSel) {
      state.hours = clampHours(hoursSel.value);
      saveState();
      render();
    } else if (box) {
      if (box.checked) state.done[box.dataset.planTask] = true;
      else delete state.done[box.dataset.planTask];
      saveState();
      render();
    }
  });
  wrap.addEventListener("click", function (event) {
    if (event.target.closest("[data-plan-reset]")) {
      Object.keys(state.done).forEach(function (id) {
        if (id.indexOf(state.slug + ":") === 0) delete state.done[id];
      });
      saveState();
      render();
    }
  });
  document.addEventListener("sciencawy:langchange", load);
  load();
})();

// ساينساوي — جلسة تركيز: مؤقت ١٥/٢٥/٥٠ دقيقة (الافتراضي ٢٥)
// على مقرر يختاره الطالب، مع تقدمه الحقيقي من الدروس المعلّمة
// منجزة على الجهاز (sciencawy_done_lessons: مصفوفة معرّفات دروس،
// زي ما بيكتبها course.js وبيقراها progress.js).
// عدد جلسات النهاردة محفوظ محليًا في sciencawy_focus_sessions.
// مفيش صوت عند الانتهاء، والمؤقت شغال طول ما الصفحة مفتوحة بس.
(function () {
  "use strict";

  var DONE_KEY = "sciencawy_done_lessons";
  var SESSIONS_KEY = "sciencawy_focus_sessions";
  var DURATIONS = [15, 25, 50];
  var ALLOWED = ["molecular-biology", "entomology-2", "invertebrates-2",
    "plant-physiology-2", "tissue-culture-2", "genetics-2", "vertebrates-2", "bacteriology-2", "physical-chemistry-2", "organic-chemistry-2", "microbial-toxins", "industrial-biotechnology"];
  var FALLBACK_COURSES = [
    { slug: "molecular-biology", title: "البيولوجيا الجزيئية", title_en: "Molecular Biology", lessons: 18 },
    { slug: "entomology-2", title: "علم الحشرات 2", title_en: "Entomology 2", lessons: 17 },
    { slug: "invertebrates-2", title: "اللافقاريات 2", title_en: "Invertebrates 2", lessons: 23 },
    { slug: "plant-physiology-2", title: "فسيولوجي النبات 2", title_en: "Plant Physiology 2", lessons: 17 },
    { slug: "tissue-culture-2", title: "زراعة الأنسجة 2", title_en: "Tissue Culture 2", lessons: 16 },
    { slug: "genetics-2", title: "الوراثة 2", title_en: "Genetics 2", lessons: 16 },
    { slug: "vertebrates-2", title: "الفقاريات 2", title_en: "Vertebrates 2", lessons: 16 },
    { slug: "bacteriology-2", title: "مدخل علم البكتيريا", title_en: "Introduction to Bacteriology", lessons: 17 },
    { slug: "physical-chemistry-2", title: "الكيمياء الفيزيائية", title_en: "Physical Chemistry", lessons: 14 },
    { slug: "organic-chemistry-2", title: "الكيمياء العضوية الأليفاتية", title_en: "Aliphatic Organic Chemistry", lessons: 22 },
    { slug: "microbial-toxins", title: "السموم الميكروبية", title_en: "Microbial Toxins", lessons: 18 },
    { slug: "industrial-biotechnology", title: "التكنولوجيا الحيوية الصناعية والتخمير", title_en: "Industrial Biotechnology and Fermentation", lessons: 18 }
  ];

  // ---------- منطق نقي (قابل للاختبار بـ node) ----------
  function dateKey(d) {
    function p(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function formatClock(totalSec) {
    totalSec = Math.max(0, Math.ceil(totalSec));
    var m = Math.floor(totalSec / 60), s = totalSec % 60;
    return (m < 10 ? "0" : "") + m + ":" + (s < 10 ? "0" : "") + s;
  }
  // تقدم مقرر من معرّفات دروسه والدروس المعلّمة منجزة على الجهاز.
  function progressOf(lessonIds, doneIds) {
    var done = {};
    (Array.isArray(doneIds) ? doneIds : []).forEach(function (id) { done[id] = true; });
    var ids = Array.isArray(lessonIds) ? lessonIds : [];
    var doneCount = ids.filter(function (id) { return done[id]; }).length;
    return {
      done: doneCount,
      total: ids.length,
      percent: ids.length ? Math.round(doneCount / ids.length * 100) : 0
    };
  }
  // جلسات النهاردة من الشكل المحفوظ {date, count, minutes}.
  function sessionsToday(saved, today) {
    var key = dateKey(today || new Date());
    if (!saved || typeof saved !== "object" || saved.date !== key) {
      return { date: key, count: 0, minutes: 0 };
    }
    return {
      date: key,
      count: Math.max(0, Math.round(Number(saved.count) || 0)),
      minutes: Math.max(0, Math.round(Number(saved.minutes) || 0))
    };
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      dateKey: dateKey, formatClock: formatClock,
      progressOf: progressOf, sessionsToday: sessionsToday
    };
  }
  if (typeof document === "undefined" || !window.Sciencawy) return;

  // ---------- واجهة الصفحة ----------
  var S = window.Sciencawy;
  var root = document.querySelector("[data-focus]");
  if (!root) return;

  var courses = FALLBACK_COURSES.slice();
  var slugParam = new URLSearchParams(location.search).get("slug");
  var selectedSlug = ALLOWED.indexOf(slugParam) !== -1 ? slugParam : "molecular-biology";
  var durationMin = 25;
  var phase = "idle"; // idle | running | paused | done
  var deadline = 0;          // timestamp نهاية الجلسة وهي شغالة
  var remainingMs = durationMin * 60 * 1000;
  var timerId = null;
  var countedThisSession = false;
  var progress = null;       // {done,total,percent} أو null لسه بيتحمل
  var progressError = false;
  var progressToken = 0;
  var sessions = loadSessions();

  function esc(v) { return S.escapeHtml(v); }
  function courseTitle(course) {
    return S.lang() === "en" && course.title_en ? course.title_en : course.title;
  }
  function selectedCourse() {
    return courses.filter(function (c) { return c.slug === selectedSlug; })[0] ||
      FALLBACK_COURSES[0];
  }
  function loadSessions() {
    var saved = null;
    try { saved = JSON.parse(localStorage.getItem(SESSIONS_KEY) || "null"); } catch (e) {}
    return sessionsToday(saved);
  }
  function saveSessions() {
    try { localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions)); } catch (e) {}
  }
  function doneLessonIds() {
    try {
      var raw = JSON.parse(localStorage.getItem(DONE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch (e) { return []; }
  }
  function remainingSec() {
    if (phase === "running") return Math.max(0, (deadline - Date.now()) / 1000);
    return Math.max(0, remainingMs / 1000);
  }
  function elapsedPercent() {
    var total = durationMin * 60;
    return Math.min(100, Math.max(0, Math.round((total - remainingSec()) / total * 100)));
  }

  function loadProgress() {
    var token = ++progressToken;
    progress = null;
    progressError = false;
    if (!S.loadLocalCourse) { progressError = true; render(); return; }
    S.loadLocalCourse(selectedSlug).then(function (data) {
      if (token !== progressToken) return;
      var ids = ((data && data.lessons) || []).map(function (l) { return l.id; });
      progress = progressOf(ids, doneLessonIds());
      render();
    }).catch(function () {
      if (token !== progressToken) return;
      progressError = true;
      render();
    });
  }

  function progressHtml() {
    var course = selectedCourse();
    var html = "<h3>" + esc(S.t("تقدمك في ", "Your progress in ")) +
      esc(courseTitle(course)) + "</h3>";
    if (progressError) {
      return html + '<p class="notice">' + S.t(
        "مش قادرين نحمّل دروس المقرر دلوقتي، فمش هنعرض نسبة تقدم غير مؤكدة. المؤقت شغال عادي، وحدّث الصفحة لو عايز النسبة.",
        "We could not load this course's lessons right now, so we will not show an unconfirmed progress percentage. The timer still works; refresh the page if you want the percentage.") + "</p>";
    }
    if (!progress) {
      return html + '<p class="form-status">' + S.t(
        "بنحمّل تقدمك…", "Loading your progress…") + "</p>";
    }
    return html +
      '<div class="progress-track" role="progressbar" aria-valuenow="' + progress.percent +
      '" aria-valuemin="0" aria-valuemax="100" aria-label="' +
      esc(S.t("تقدم الدروس", "Lesson progress")) + '"><span style="width:' +
      progress.percent + '%"></span></div>' +
      '<p class="form-status">' + S.t(
        "أنجزت " + progress.done + " من " + progress.total + " درس (" + progress.percent +
          "٪) حسب الدروس المعلّمة منجزة على الجهاز ده.",
        "You finished " + progress.done + " of " + progress.total + " lessons (" +
          progress.percent + "%) based on lessons marked done on this device.") + "</p>" +
      '<div class="hero-actions" style="margin-top:8px">' +
      '<a class="btn btn-secondary" href="course.html?slug=' + esc(selectedSlug) + '">' +
      S.t("افتح دروس المقرر", "Open the course lessons") + "</a>" +
      '<a class="btn btn-secondary" href="calendar.html">' +
      S.t("تقويم الامتحانات", "Exam calendar") + "</a></div>";
  }

  function statusHtml() {
    if (phase === "done") {
      return '<p class="notice" role="status">' + S.t(
        "خلصت جلسة التركيز (" + durationMin + " دقيقة) في " +
          courseTitle(selectedCourse()) + ". خد استراحة قصيرة، وعلّم الدرس اللي خلصته منجَز في صفحة المقرر.",
        "Your focus session (" + durationMin + " minutes) in " +
          courseTitle(selectedCourse()) + " is done. Take a short break, and mark the lesson you finished as done on the course page.") + "</p>";
    }
    if (phase === "running") {
      return '<p class="form-status" role="status">' + S.t(
        "الجلسة شغالة. سيب الصفحة مفتوحة لحد ما تخلص، لأن المؤقت بيقف لو قفلتها.",
        "The session is running. Keep this page open until it ends, because the timer stops if you close it.") + "</p>";
    }
    if (phase === "paused") {
      return '<p class="form-status" role="status">' + S.t(
        "الجلسة واقفة مؤقتًا. دوس «كمّل» لما ترجع.",
        "The session is paused. Press “Resume” when you are back.") + "</p>";
    }
    return '<p class="form-status">' + S.t(
      "اختار المقرر والمدة ودوس «ابدأ». مفيش صوت عند الانتهاء، هتظهر رسالة هنا بس.",
      "Pick the course and duration, then press “Start”. There is no sound at the end, just a message here.") + "</p>";
  }

  function renderHero() {
    var eyebrow = document.querySelector("[data-hero-eyebrow]");
    var title = document.querySelector("[data-hero-title]");
    var sub = document.querySelector("[data-hero-sub]");
    if (eyebrow) eyebrow.textContent = S.t("جلسة تركيز", "Focus Session");
    if (title) title.textContent = S.t("ركّز على مقرر واحد", "Focus on one course");
    if (sub) sub.textContent = S.t(
      "مؤقت تركيز بسيط: اختار مقررك ومدة الجلسة، واشتغل لحد ما الوقت يخلص. جلسات النهاردة بتتحفظ على جهازك.",
      "A simple focus timer: pick your course and session length, and work until the time is up. Today's sessions are saved on your device.");
    document.title = S.t("جلسة تركيز | ساينساوي", "Focus Session | Sciencawy");
  }

  function render() {
    renderHero();
    var html = '<div class="card"><h2 style="margin-top:0">' +
      S.t("جهّز جلستك", "Set up your session") + "</h2>" +
      '<div class="filter-grid">' +
      '<div class="field"><label for="focus-course">' + S.t("المقرر", "Course") + "</label>" +
      '<select id="focus-course">' + courses.map(function (c) {
        return '<option value="' + esc(c.slug) + '"' +
          (c.slug === selectedSlug ? " selected" : "") + ">" +
          esc(courseTitle(c)) + "</option>";
      }).join("") + "</select></div>" +
      '<div class="field"><label>' + S.t("مدة الجلسة", "Session length") + "</label>" +
      '<div class="hero-actions" style="margin-top:0">' + DURATIONS.map(function (n) {
        var active = n === durationMin;
        return '<button type="button" class="btn ' +
          (active ? "btn-primary" : "btn-secondary") + '" data-focus-duration="' + n +
          '" aria-pressed="' + active + '">' +
          esc(S.t(n + " دقيقة", n + " min")) + "</button>";
      }).join("") + "</div></div></div>" +
      '<div data-focus-clock role="timer" aria-label="' +
      esc(S.t("الوقت المتبقي", "Time remaining")) +
      '" style="font-size:clamp(3rem,14vw,4.5rem);font-weight:900;line-height:1.1;text-align:center;font-variant-numeric:tabular-nums;direction:ltr;margin:10px 0">' +
      formatClock(remainingSec()) + "</div>" +
      '<div class="progress-track" role="progressbar" aria-valuenow="' + elapsedPercent() +
      '" aria-valuemin="0" aria-valuemax="100" aria-label="' +
      esc(S.t("تقدم الجلسة", "Session progress")) +
      '"><span data-focus-bar style="width:' + elapsedPercent() + '%"></span></div>' +
      statusHtml() +
      '<div class="hero-actions" style="margin-top:8px">' +
      '<button type="button" class="btn btn-primary" data-focus-start' +
      (phase === "running" ? " disabled" : "") + ">" +
      esc(phase === "paused" ? S.t("كمّل الجلسة", "Resume session")
        : phase === "done" ? S.t("ابدأ جلسة جديدة", "Start a new session")
        : S.t("ابدأ الجلسة", "Start session")) + "</button>" +
      '<button type="button" class="btn btn-secondary" data-focus-pause' +
      (phase === "running" ? "" : " disabled") + ">" +
      S.t("إيقاف مؤقت", "Pause") + "</button>" +
      '<button type="button" class="btn btn-secondary" data-focus-reset>' +
      S.t("إعادة", "Reset") + "</button></div>" +
      '<p class="form-status">' + S.t(
        "جلسات تركيز النهاردة: " + sessions.count +
          (sessions.minutes ? " (مجموعها " + sessions.minutes + " دقيقة)" : "") +
          ". العدد محفوظ على الجهاز ده بس.",
        "Focus sessions today: " + sessions.count +
          (sessions.minutes ? " (" + sessions.minutes + " minutes in total)" : "") +
          ". The count is saved on this device only.") + "</p></div>" +
      '<div class="card" style="margin-top:22px">' + progressHtml() + "</div>";
    root.innerHTML = html;
  }

  function tick() {
    if (phase !== "running") return;
    var left = remainingSec();
    var clock = root.querySelector("[data-focus-clock]");
    if (clock) clock.textContent = formatClock(left);
    var bar = root.querySelector("[data-focus-bar]");
    if (bar) bar.style.width = elapsedPercent() + "%";
    if (left <= 0) finish();
  }
  function startTimer() {
    if (timerId) clearInterval(timerId);
    timerId = setInterval(tick, 250);
  }
  function start() {
    if (phase === "running") return;
    if (phase === "done" || phase === "idle") {
      remainingMs = durationMin * 60 * 1000;
      countedThisSession = false;
    }
    deadline = Date.now() + remainingMs;
    phase = "running";
    startTimer();
    render();
  }
  function pause() {
    if (phase !== "running") return;
    remainingMs = Math.max(0, deadline - Date.now());
    phase = "paused";
    if (timerId) clearInterval(timerId);
    timerId = null;
    render();
  }
  function reset() {
    phase = "idle";
    remainingMs = durationMin * 60 * 1000;
    countedThisSession = false;
    if (timerId) clearInterval(timerId);
    timerId = null;
    render();
  }
  function finish() {
    if (phase !== "running") return;
    phase = "done";
    remainingMs = 0;
    if (timerId) clearInterval(timerId);
    timerId = null;
    if (!countedThisSession) {
      countedThisSession = true;
      sessions = sessionsToday(sessions); // لو اليوم اتغير أثناء الجلسة
      sessions.count += 1;
      sessions.minutes += durationMin;
      saveSessions();
    }
    render();
    var clock = root.querySelector("[data-focus-clock]");
    if (clock && clock.scrollIntoView) {
      clock.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  root.addEventListener("change", function (event) {
    if (event.target.id !== "focus-course") return;
    if (ALLOWED.indexOf(event.target.value) === -1) return;
    selectedSlug = event.target.value;
    render();
    loadProgress();
  });
  root.addEventListener("click", function (event) {
    if (!event.target.closest) return;
    var durationBtn = event.target.closest("[data-focus-duration]");
    if (durationBtn) {
      var n = Number(durationBtn.getAttribute("data-focus-duration"));
      if (DURATIONS.indexOf(n) !== -1 && n !== durationMin) {
        durationMin = n;
        reset(); // تغيير المدة بيبدأ المؤقت من الأول بالمدة الجديدة
      }
      return;
    }
    if (event.target.closest("[data-focus-start]")) start();
    else if (event.target.closest("[data-focus-pause]")) pause();
    else if (event.target.closest("[data-focus-reset]")) reset();
  });
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) tick();
  });
  document.addEventListener("sciencawy:langchange", function () {
    render();
    loadProgress(); // عناوين الدروس/النسبة بنفس اللغة، والمؤقت ما بيقفش
  });

  render();
  loadProgress();
  if (S.loadCourseRegistry) {
    S.loadCourseRegistry().then(function (list) {
      var filtered = (list || []).filter(function (c) {
        return ALLOWED.indexOf(c.slug) !== -1;
      });
      if (filtered.length) { courses = filtered; render(); }
    }).catch(function () { /* نكمل بالمقررات الاحتياطية */ });
  }
})();

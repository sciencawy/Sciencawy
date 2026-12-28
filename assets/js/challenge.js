(function () {
  "use strict";

  // ---------- منطق نقي (قابل للاختبار): التاريخ، البذرة، النقاط، السلسلة، الشارات ----------
  var QUESTION_COUNT = 10;
  var BASE_POINTS = 10;
  var MAX_SPEED_BONUS = 5;

  // تاريخ اليوم بتوقيت القاهرة بصيغة YYYY-MM-DD، عشان التحدي يتبدل عند نص الليل هناك
  function cairoDateStr(date) {
    var d = date || new Date();
    try {
      var parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(d);
      var out = {};
      parts.forEach(function (p) { out[p.type] = p.value; });
      if (out.year && out.month && out.day) return out.year + "-" + out.month + "-" + out.day;
    } catch (e) { /* نكمل بالتاريخ المحلي */ }
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }
  function addDays(dateStr, days) {
    var p = String(dateStr).split("-");
    var d = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])));
    d.setUTCDate(d.getUTCDate() + days);
    function pad(n) { return (n < 10 ? "0" : "") + n; }
    return d.getUTCFullYear() + "-" + pad(d.getUTCMonth() + 1) + "-" + pad(d.getUTCDate());
  }

  // بذرة ثابتة من النص (xmur3) ومولّد أرقام حتمي (mulberry32):
  // نفس التاريخ والمقرر = نفس ترتيب الأسئلة طول اليوم، على أي جهاز
  function hashSeed(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) {
      h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }
  function seededRandom(seedStr) {
    var a = hashSeed(seedStr)();
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function seededShuffle(arr, seedStr) {
    var rand = seededRandom(seedStr);
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rand() * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  // pool لازم يكون مرتب ترتيب ثابت قبل النداء (حسب المقرر ثم id)
  function pickDaily(pool, dateStr, scope, count) {
    return seededShuffle(pool, dateStr + "|" + scope).slice(0, count || QUESTION_COUNT);
  }

  // مكافأة سرعة معلنة: +5 لو الإجابة الصح في أول 10 ثواني، وتقل نقطة كل 10 ثواني لحد صفر بعد 50 ثانية
  function speedBonus(elapsedMs) {
    var sec = Math.max(0, Number(elapsedMs) || 0) / 1000;
    return Math.max(0, MAX_SPEED_BONUS - Math.floor(sec / 10));
  }

  // سلسلة الأيام: إكمال اليوم بعد إكمال امبارح يزوّدها، وفجوة يوم أو أكتر ترجعها لواحد،
  // وإكمال تاني في نفس اليوم ما يغيّرهاش
  function nextStreak(streak, todayStr) {
    var count = (streak && Number(streak.count)) || 0;
    var best = Math.max((streak && Number(streak.best)) || 0, count);
    var last = streak && streak.lastDate;
    if (last === todayStr) return { count: count, best: best, lastDate: last };
    var next = last === addDays(todayStr, -1) ? count + 1 : 1;
    return { count: next, best: Math.max(best, next), lastDate: todayStr };
  }
  // السلسلة المعروضة: لو آخر إكمال قبل امبارح، السلسلة انقطعت وتتعرض صفر
  function effectiveStreak(streak, todayStr) {
    if (!streak || !streak.lastDate) return 0;
    if (streak.lastDate === todayStr || streak.lastDate === addDays(todayStr, -1)) {
      return Number(streak.count) || 0;
    }
    return 0;
  }

  var BADGES = [
    { id: "first", ar: "أول تحدي", en: "First challenge",
      descAr: "كمّلت أول تحدي يومي", descEn: "Complete your first daily challenge" },
    { id: "streak3", ar: "3 أيام ورا بعض", en: "3-day streak",
      descAr: "حافظ على سلسلة 3 أيام متتالية", descEn: "Keep a 3-day streak" },
    { id: "streak7", ar: "7 أيام ورا بعض", en: "7-day streak",
      descAr: "حافظ على سلسلة 7 أيام متتالية", descEn: "Keep a 7-day streak" },
    { id: "perfect", ar: "علامة كاملة", en: "Perfect score",
      descAr: "جاوب الأسئلة العشرة كلها صح", descEn: "Answer all ten questions correctly" },
    { id: "points500", ar: "500 نقطة", en: "500 points",
      descAr: "اجمع 500 نقطة إجمالًا", descEn: "Reach 500 total points" }
  ];
  function earnedBadgeIds(stats) {
    var ids = [];
    if (stats.completed) ids.push("first");
    if ((stats.streak || 0) >= 3) ids.push("streak3");
    if ((stats.streak || 0) >= 7) ids.push("streak7");
    if (stats.total > 0 && stats.correct === stats.total) ids.push("perfect");
    if ((stats.totalPoints || 0) >= 500) ids.push("points500");
    return ids;
  }

  if (typeof window !== "undefined") {
    window.SciencawyDaily = {
      cairoDateStr: cairoDateStr, addDays: addDays, seededShuffle: seededShuffle,
      pickDaily: pickDaily, speedBonus: speedBonus, nextStreak: nextStreak,
      effectiveStreak: effectiveStreak, earnedBadgeIds: earnedBadgeIds, BADGES: BADGES
    };
  }

  var S = typeof window !== "undefined" ? window.Sciencawy : null;
  var root = typeof document !== "undefined" ? document.querySelector("[data-challenge]") : null;
  if (!S || !root) return;

  var POINTS_KEY = "sciencawy_daily_points";
  var STREAK_KEY = "sciencawy_daily_streak";
  var BADGES_KEY = "sciencawy_daily_badges";
  var RESULTS_KEY = "sciencawy_daily_results";
  var PROGRESS_KEY = "sciencawy_daily_progress";
  var ALLOWED = ["molecular-biology", "entomology-2", "invertebrates-2", "plant-physiology-2",
    "tissue-culture-2", "genetics-2", "vertebrates-2", "bacteriology-2", "physical-chemistry-2", "organic-chemistry-2", "microbial-toxins", "industrial-biotechnology"];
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

  var courses = FALLBACK_COURSES.slice();
  var slugParam = new URLSearchParams(location.search).get("slug");
  var scope = ALLOWED.indexOf(slugParam) !== -1 ? slugParam : "all"; // all أو slug مقرر
  var phase = "setup"; // setup | running | done | review
  var pool = null; // أسئلة النطاق المؤهلة مرتبة ترتيب ثابت
  var poolScope = null;
  var loading = true;
  var loadError = false;
  var loadToken = 0;

  var challenge = null; // {date, scope, questions, answers[], current, revealed, questionStartedAt}
  var result = null; // سجل النتيجة المعروضة في done/review
  var newBadgeIds = [];

  function esc(v) { return S.escapeHtml(v); }
  function today() { return cairoDateStr(new Date()); }
  function courseTitle(course) {
    if (!course) return "";
    return S.lang() === "en" && course.title_en ? course.title_en : course.title;
  }
  function titleOfSlug(slug) {
    var c = courses.filter(function (x) { return x.slug === slug; })[0];
    return c ? courseTitle(c) : slug;
  }
  function scopeTitle(sc) {
    return sc === "all" ? S.t("كل المقررات", "All courses") : titleOfSlug(sc);
  }
  function applyCourseTheme() {
    if (!document.body || !document.body.classList) return;
    document.body.classList.toggle("course-theme-entomology", scope === "entomology-2");
    document.body.classList.toggle("course-theme-invertebrates", scope === "invertebrates-2");
    document.body.classList.toggle("course-theme-plant", scope === "plant-physiology-2");
    document.body.classList.toggle("course-theme-tissue", scope === "tissue-culture-2");
    document.body.classList.toggle("course-theme-genetics", scope === "genetics-2");
    document.body.classList.toggle("course-theme-vertebrates", scope === "vertebrates-2");
    document.body.classList.toggle("course-theme-molecular",
      ["entomology-2", "invertebrates-2", "plant-physiology-2", "tissue-culture-2",
        "genetics-2", "vertebrates-2", "bacteriology-2", "physical-chemistry-2", "organic-chemistry-2", "microbial-toxins", "industrial-biotechnology"].indexOf(scope) === -1);
  }
  function renderHero() {
    var eyebrow = document.querySelector("[data-challenge-eyebrow]");
    var title = document.querySelector("[data-challenge-title]");
    var lead = document.querySelector("[data-challenge-lead]");
    if (eyebrow) eyebrow.textContent = S.t("التحدي اليومي", "Daily challenge");
    if (title) title.textContent = S.t("10 أسئلة كل يوم، ونقاط بتتجمع",
      "10 questions every day, points that add up");
    if (lead) lead.textContent = S.t(
      "نفس أسئلة اليوم ثابتة طول اليوم بتوقيت القاهرة. جاوب، شوف الشرح فورًا، وحافظ على سلسلة أيامك.",
      "Today's questions stay the same all day (Cairo time). Answer, see the explanation right away, and keep your streak going.");
    document.title = S.t("التحدي اليومي | ساينساوي", "Daily challenge | Sciencawy");
  }

  // ---------- الحفظ المحلي ----------
  function readJson(key, fallback) {
    try {
      var raw = JSON.parse(localStorage.getItem(key) || "null");
      return raw == null ? fallback : raw;
    } catch (e) { return fallback; }
  }
  function writeJson(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }
  function totalPoints() { return Number(readJson(POINTS_KEY, 0)) || 0; }
  function storedStreak() {
    var s = readJson(STREAK_KEY, null);
    return s && typeof s === "object" ? s : { count: 0, best: 0, lastDate: null };
  }
  function storedBadges() {
    var b = readJson(BADGES_KEY, []);
    return Array.isArray(b) ? b : [];
  }
  function storedResults() {
    var r = readJson(RESULTS_KEY, {});
    return r && typeof r === "object" && !Array.isArray(r) ? r : {};
  }
  function resultFor(dateStr, sc) { return storedResults()[dateStr + "|" + sc] || null; }
  function storedProgress() {
    var p = readJson(PROGRESS_KEY, {});
    return p && typeof p === "object" && !Array.isArray(p) ? p : {};
  }
  function progressFor(dateStr, sc) {
    var p = storedProgress()[sc];
    return p && p.date === dateStr && Array.isArray(p.answers) ? p : null;
  }
  function saveProgress() {
    if (!challenge) return;
    var all = storedProgress();
    all[challenge.scope] = {
      date: challenge.date, scope: challenge.scope,
      answers: challenge.answers, current: challenge.current,
      revealed: challenge.revealed, questionStartedAt: challenge.questionStartedAt
    };
    writeJson(PROGRESS_KEY, all);
  }
  function clearProgress(sc) {
    var all = storedProgress();
    delete all[sc];
    writeJson(PROGRESS_KEY, all);
  }

  // ---------- الأسئلة المؤهلة ----------
  function choicesOf(q) {
    if (Array.isArray(q.choices) && q.choices.length) return q.choices;
    if (q.type === "true-false") return [S.t("صح", "True"), S.t("غلط", "False")];
    return [];
  }
  function isEligible(q) {
    if (!q || (q.type !== "mcq" && q.type !== "true-false")) return false;
    if (!q.id || !q.question) return false;
    if (typeof q.correctIndex !== "number" || !isFinite(q.correctIndex)) return false;
    var choices = choicesOf(q);
    return choices.length >= 2 && q.correctIndex >= 0 && q.correctIndex < choices.length;
  }
  function eligibleOf(data, slug) {
    return ((data && data.questions) || []).filter(isEligible).map(function (q) {
      var copy = {};
      Object.keys(q).forEach(function (k) { copy[k] = q[k]; });
      copy.choices = choicesOf(q).slice();
      copy._slug = slug;
      return copy;
    });
  }
  function sortPool(list) {
    return list.sort(function (a, b) {
      if (a._slug !== b._slug) return a._slug < b._slug ? -1 : 1;
      return String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0;
    });
  }
  function loadPool(sc) {
    var slugs = sc === "all" ? courses.map(function (c) { return c.slug; }) : [sc];
    return Promise.all(slugs.map(function (slug) {
      return S.loadLocalCourse(slug).then(function (data) { return eligibleOf(data, slug); });
    })).then(function (lists) {
      var all = [];
      lists.forEach(function (list) { all = all.concat(list); });
      return sortPool(all);
    });
  }
  function refreshPool() {
    var token = ++loadToken;
    loading = true; loadError = false; pool = null;
    if (phase === "setup") renderSetup();
    var requestedScope = scope;
    return loadPool(requestedScope).then(function (list) {
      if (token !== loadToken) return;
      pool = list; poolScope = requestedScope; loading = false;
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
    }).catch(function () { /* نكمل بالمقررات الافتراضية */ });
  }

  // ---------- عرض النقاط والسلسلة والشارات ----------
  function statsHtml() {
    var streak = storedStreak();
    var current = effectiveStreak(streak, today());
    var badges = storedBadges();
    return '<div class="stat-grid">' +
      '<div class="stat-card"><b>' + esc(totalPoints()) + "</b><span>" +
        S.t("نقطة إجمالًا", "Total points") + "</span></div>" +
      '<div class="stat-card"><b>' + esc(current) + "</b><span>" +
        S.t(current === 1 ? "يوم في السلسلة الحالية" : "أيام في السلسلة الحالية",
            current === 1 ? "Day in your current streak" : "Days in your current streak") +
        "</span></div>" +
      '<div class="stat-card"><b>' + esc(Math.max(Number(streak.best) || 0, current)) + "</b><span>" +
        S.t("أطول سلسلة", "Longest streak") + "</span></div>" +
      '<div class="stat-card"><b>' + esc(badges.length) + " / " + BADGES.length + "</b><span>" +
        S.t("شارات محققة", "Badges earned") + "</span></div></div>";
  }
  function badgesHtml(highlightIds) {
    var earned = storedBadges();
    var html = '<div class="card" style="margin-top:22px"><h3 style="margin-top:0">' +
      S.t("الشارات", "Badges") + "</h3>" +
      '<div style="display:flex;flex-wrap:wrap;gap:10px">';
    BADGES.forEach(function (badge) {
      var has = earned.indexOf(badge.id) !== -1;
      var isNew = highlightIds && highlightIds.indexOf(badge.id) !== -1;
      html += '<span class="tag"' + (has ? "" : ' style="opacity:.55"') + ">" +
        (has ? "★ " : "○ ") + esc(S.t(badge.ar, badge.en)) +
        (isNew ? " — " + S.t("جديدة", "New") : "") + "</span>";
    });
    html += "</div><ul style=\"margin:14px 0 0;padding-inline-start:20px;line-height:2\">";
    BADGES.forEach(function (badge) {
      var has = earned.indexOf(badge.id) !== -1;
      html += "<li><strong>" + esc(S.t(badge.ar, badge.en)) + "</strong> — " +
        esc(S.t(badge.descAr, badge.descEn)) +
        (has ? " ✓" : "") + "</li>";
    });
    return html + "</ul></div>";
  }
  function rulesHtml() {
    return "<p>" + S.t(
      "10 أسئلة اختيار من متعدد وصح/غلط، ثابتة لليوم حسب المقرر اللي تختاره، والإجابة والشرح بيظهروا فورًا بعد كل سؤال. " +
      "كل إجابة صح بـ10 نقاط، ومكافأة سرعة لحد +5: +5 لو جاوبت صح في أول 10 ثواني، وبتقل نقطة كل 10 ثواني لحد صفر بعد 50 ثانية. " +
      "تحدي كل مقرر بيتحسب مرة واحدة في اليوم، وبعدها تقدر تراجع نتيجتك بس.",
      "10 multiple-choice and true/false questions, fixed for the day for the course you pick, with the answer and explanation shown right after each question. " +
      "Each correct answer is worth 10 points, plus a speed bonus of up to +5: +5 for a correct answer in the first 10 seconds, dropping by one point every 10 seconds to zero after 50 seconds. " +
      "Each course's challenge counts once per day; after that you can only review your result.") + "</p>";
  }

  // ---------- شاشة البداية ----------
  function renderSetup() {
    applyCourseTheme();
    renderHero();
    var dateStr = today();
    var saved = resultFor(dateStr, scope);
    var progress = saved ? null : progressFor(dateStr, scope);
    var html = '<div class="card"><h2 style="margin-top:0">' +
      S.t("تحدي النهارده", "Today's challenge") + "</h2>" + rulesHtml() +
      '<div class="filter-grid" style="margin-top:16px">' +
      '<div class="field"><label for="challenge-scope">' + S.t("المقرر", "Course") + "</label>" +
      '<select id="challenge-scope">' +
      '<option value="all"' + (scope === "all" ? " selected" : "") + ">" +
        esc(S.t("كل المقررات", "All courses")) + "</option>" +
      courses.map(function (c) {
        return '<option value="' + esc(c.slug) + '"' + (c.slug === scope ? " selected" : "") +
          ">" + esc(courseTitle(c)) + "</option>";
      }).join("") + "</select></div></div>";

    if (loadError) {
      html += '<p class="notice" style="margin-top:16px">' + S.t(
        "مش قادرين نحمّل أسئلة التحدي دلوقتي. حدّث الصفحة وجرّب تاني.",
        "We could not load the challenge questions right now. Refresh the page and try again.") + "</p>";
    } else if (saved) {
      html += '<p class="form-status" style="margin-top:16px">' + S.t(
        "خلصت تحدي النهارده في " + scopeTitle(scope) + ": " + saved.correct + " من " + saved.total +
          " صح، وكسبت " + saved.points + " نقطة. النتيجة اتحسبت خلاص، وتقدر تراجعها، وتحدي جديد هيظهر بكرة.",
        "You finished today's challenge in " + scopeTitle(scope) + ": " + saved.correct + " of " +
          saved.total + " correct, earning " + saved.points +
          " points. It is already counted; you can review it, and a new challenge appears tomorrow.") + "</p>" +
        '<div class="hero-actions" style="margin-top:8px">' +
        '<button type="button" class="btn btn-primary" data-challenge-review' +
        (loading ? " disabled" : "") + ">" +
        S.t("راجع نتيجة النهارده", "Review today's result") + "</button></div>";
    } else {
      if (progress && progress.answers.length) {
        html += '<p class="form-status" style="margin-top:16px">' + S.t(
          "بدأت تحدي النهارده في " + scopeTitle(scope) + " وجاوبت عن " + progress.answers.length +
            " من " + QUESTION_COUNT + ". إجاباتك محفوظة، وتقدر تكمل التحدي.",
          "You started today's challenge in " + scopeTitle(scope) + " and answered " +
            progress.answers.length + " of " + QUESTION_COUNT +
            ". Pick up where you left off; your answers are saved.") + "</p>";
      }
      html += '<div class="hero-actions" style="margin-top:8px">' +
        '<button type="button" class="btn btn-primary" data-challenge-start' +
        (loading || loadError ? " disabled" : "") + ">" +
        (loading ? S.t("بنحمّل الأسئلة…", "Loading questions…")
          : progress && progress.answers.length
            ? S.t("كمّل تحدي النهارده", "Continue today's challenge")
            : S.t("ابدأ تحدي النهارده", "Start today's challenge")) +
        "</button></div>";
    }
    html += "</div>" + statsHtml() + badgesHtml(null);
    root.innerHTML = html;
  }

  // ---------- التحدي ----------
  function scoreSoFar() {
    return challenge.answers.reduce(function (sum, a) { return sum + (a.points || 0); }, 0);
  }
  function startChallenge() {
    if (loading || loadError || !pool || !pool.length) return;
    var dateStr = today();
    if (resultFor(dateStr, scope)) { renderSetup(); return; }
    var questions = pickDaily(pool, dateStr, scope, QUESTION_COUNT);
    var progress = progressFor(dateStr, scope);
    var answers = [];
    var current = 0;
    var revealed = false;
    if (progress) {
      // نثق بس في إجابات الأسئلة نفسها وبنفس الترتيب
      answers = progress.answers.filter(function (a, i) {
        return questions[i] && a && a.id === questions[i].id && a.slug === questions[i]._slug;
      }).slice(0, questions.length);
      current = Math.min(Math.max(Number(progress.current) || 0, 0), questions.length - 1);
      if (current < answers.length - 1) current = answers.length - 1;
      if (answers.length && current === answers.length - 1) revealed = Boolean(progress.revealed);
      if (answers.length === questions.length && !revealed) {
        current = questions.length - 1; revealed = true;
      }
    }
    challenge = {
      date: dateStr, scope: scope, questions: questions, answers: answers,
      current: current, revealed: revealed,
      questionStartedAt: revealed ? Date.now() : Date.now()
    };
    result = null; newBadgeIds = [];
    phase = "running";
    saveProgress();
    renderQuestion();
    if (root.scrollIntoView) root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function renderQuestion() {
    applyCourseTheme();
    renderHero();
    var q = challenge.questions[challenge.current];
    var total = challenge.questions.length;
    var answer = challenge.answers[challenge.current] || null;
    var revealed = challenge.revealed && answer;
    var html = '<div class="card">' +
      '<div style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between">' +
      "<div><strong>" + esc(scopeTitle(challenge.scope)) + "</strong> • " +
      S.t("السؤال " + (challenge.current + 1) + " من " + total,
          "Question " + (challenge.current + 1) + " of " + total) +
      " • " + S.t("نقاطك لحد دلوقتي: " + scoreSoFar(), "Your points so far: " + scoreSoFar()) +
      "</div></div>" +
      '<div class="progress-track" aria-hidden="true" style="margin:14px 0 4px;max-width:none"><span style="width:' +
      Math.round(challenge.answers.length / total * 100) + '%"></span></div>' +
      '<p style="margin:16px 0 0"><span class="tag">' +
      esc(q.type === "true-false" ? S.t("صح / غلط", "True / False")
        : S.t("اختيار من متعدد", "Multiple choice")) + "</span>" +
      (challenge.scope === "all"
        ? ' <span class="tag">' + esc(titleOfSlug(q._slug)) + "</span>" : "") + "</p>" +
      "<h3>" + (challenge.current + 1) + ". " + esc(q.question) + "</h3>";
    var image = q.image || q.diagramUrl || q.diagram;
    if (image) {
      html += '<p><img src="' + esc(image) + '" alt="' +
        esc(S.t("رسم السؤال", "Question diagram")) + '" style="max-width:100%"></p>';
    }
    html += '<div class="choice-list">' + q.choices.map(function (choice, ci) {
      var cls = "choice";
      if (revealed && ci === q.correctIndex) cls += " correct";
      if (revealed && answer && ci === answer.choice && ci !== q.correctIndex) cls += " wrong";
      return '<button type="button" class="' + cls + '" data-challenge-choice="' + ci + '"' +
        (revealed ? " disabled" : "") + ">" + esc(choice) + "</button>";
    }).join("") + "</div>";

    if (revealed) {
      var right = answer.choice === q.correctIndex;
      html += '<p class="notice" style="margin-top:16px">' + (right
        ? S.t("صح! كسبت " + answer.points + " نقطة (" + answer.base + " أساسية + " +
              answer.bonus + " مكافأة سرعة).",
              "Correct! You earned " + answer.points + " points (" + answer.base +
              " base + " + answer.bonus + " speed bonus).")
        : S.t("غلط. الإجابة الصحيحة: " + q.choices[q.correctIndex] + ".",
              "Wrong. The correct answer is: " + q.choices[q.correctIndex] + ".")) + "</p>";
      if (q.explanation) {
        html += "<p><strong>" + S.t("الشرح: ", "Explanation: ") + "</strong>" +
          esc(q.explanation) + "</p>";
      }
      html += '<div class="hero-actions" style="margin-top:8px">' +
        '<button type="button" class="btn btn-primary" data-challenge-next>' +
        (challenge.current === total - 1
          ? S.t("شوف نتيجتك", "See your result")
          : S.t("السؤال اللي بعده", "Next question")) + "</button></div>";
    }
    html += "</div>";
    root.innerHTML = html;
  }

  function answerCurrent(choiceIndex) {
    if (phase !== "running" || !challenge || challenge.revealed) return;
    var q = challenge.questions[challenge.current];
    if (challenge.answers[challenge.current]) return;
    var right = choiceIndex === q.correctIndex;
    var bonus = right ? speedBonus(Date.now() - challenge.questionStartedAt) : 0;
    var base = right ? BASE_POINTS : 0;
    challenge.answers[challenge.current] = {
      slug: q._slug, id: q.id, choice: choiceIndex,
      correct: right, base: base, bonus: bonus, points: base + bonus
    };
    challenge.revealed = true;
    saveProgress();
    renderQuestion();
  }

  function nextQuestion() {
    if (phase !== "running" || !challenge || !challenge.revealed) return;
    if (challenge.current >= challenge.questions.length - 1) { finishChallenge(); return; }
    challenge.current += 1;
    challenge.revealed = false;
    challenge.questionStartedAt = Date.now();
    saveProgress();
    renderQuestion();
  }

  function finishChallenge() {
    var existing = resultFor(challenge.date, challenge.scope);
    if (existing) { // اتحسب قبل كده في نفس اليوم: مراجعة بس، من غير نقاط جديدة
      result = existing; newBadgeIds = [];
      phase = "review";
      clearProgress(challenge.scope);
      challenge = null;
      renderResult(true);
      return;
    }
    var total = challenge.questions.length;
    var correct = challenge.answers.filter(function (a) { return a && a.correct; }).length;
    var basePoints = challenge.answers.reduce(function (s, a) { return s + ((a && a.base) || 0); }, 0);
    var bonusPoints = challenge.answers.reduce(function (s, a) { return s + ((a && a.bonus) || 0); }, 0);
    var points = basePoints + bonusPoints;

    var newTotalPoints = totalPoints() + points;
    writeJson(POINTS_KEY, newTotalPoints);
    var streak = nextStreak(storedStreak(), challenge.date);
    writeJson(STREAK_KEY, streak);

    var before = storedBadges();
    var earnedNow = earnedBadgeIds({
      completed: true, streak: streak.count, correct: correct, total: total,
      totalPoints: newTotalPoints
    });
    newBadgeIds = earnedNow.filter(function (id) { return before.indexOf(id) === -1; });
    writeJson(BADGES_KEY, before.concat(newBadgeIds));

    result = {
      date: challenge.date, scope: challenge.scope, total: total, correct: correct,
      points: points, basePoints: basePoints, bonusPoints: bonusPoints,
      streak: streak.count, answers: challenge.answers.slice(),
      completedAt: new Date().toISOString()
    };
    var results = storedResults();
    results[result.date + "|" + result.scope] = result;
    var keys = Object.keys(results).sort();
    while (keys.length > 90) { delete results[keys.shift()]; }
    writeJson(RESULTS_KEY, results);
    clearProgress(challenge.scope);
    phase = "done";
    renderResult(false);
    if (root.scrollIntoView) root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- النتيجة والمراجعة ----------
  function questionsForResult(record) {
    if (challenge && phase === "done" && challenge.date === record.date &&
        challenge.scope === record.scope) return challenge.questions;
    if (!pool || poolScope !== record.scope) return [];
    var picked = pickDaily(pool, record.date, record.scope, QUESTION_COUNT);
    var byKey = {};
    pool.forEach(function (q) { byKey[q._slug + ":" + q.id] = q; });
    return record.answers.map(function (a, i) {
      return byKey[a.slug + ":" + a.id] || picked[i] || null;
    });
  }
  function renderResult(isSavedReview) {
    applyCourseTheme();
    renderHero();
    var r = result;
    if (!r) { phase = "setup"; renderSetup(); return; }
    var html = '<div class="card"><h2 style="margin-top:0">' +
      (isSavedReview
        ? S.t("نتيجة تحدي النهارده في ", "Today's challenge result in ")
        : S.t("خلصت تحدي النهارده في ", "You finished today's challenge in ")) +
      esc(scopeTitle(r.scope)) + "</h2>" +
      '<p class="result-score">' + r.correct + " / " + r.total + "</p>" +
      '<p class="form-status">' + S.t(
        "كسبت " + r.points + " نقطة (" + r.basePoints + " أساسية + " + r.bonusPoints +
          " مكافأة سرعة) • سلسلة أيامك: " + effectiveStreak(storedStreak(), today()) +
          " • نقاطك الإجمالية: " + totalPoints(),
        "You earned " + r.points + " points (" + r.basePoints + " base + " + r.bonusPoints +
          " speed bonus) • Your streak: " + effectiveStreak(storedStreak(), today()) +
          " • Total points: " + totalPoints()) + "</p>";
    if (newBadgeIds.length) {
      html += '<p class="notice">' + S.t("شارات جديدة: ", "New badges: ") +
        newBadgeIds.map(function (id) {
          var badge = BADGES.filter(function (b) { return b.id === id; })[0];
          return badge ? esc(S.t(badge.ar, badge.en)) : esc(id);
        }).join(" • ") + "</p>";
    }
    if (isSavedReview) {
      html += "<p>" + S.t(
        "النتيجة دي اتحسبت خلاص في نقاطك وسلسلتك، ومش هتتحسب تاني النهارده. تحدي جديد هيظهر بكرة.",
        "This result already counts toward your points and streak and will not be counted again today. A new challenge appears tomorrow.") + "</p>";
    }
    html += '<div class="hero-actions" style="margin-top:8px">' +
      '<button type="button" class="btn btn-primary" data-share-challenge>' +
      S.t("شارك نتيجتك مع زمايلك", "Share your result") + "</button>" +
      '<button type="button" class="btn btn-secondary" data-challenge-setup>' +
      S.t("غيّر المقرر أو شوف شاراتك", "Change course or see your badges") + "</button></div></div>";
    html += statsHtml() + badgesHtml(newBadgeIds);

    var questions = questionsForResult(r);
    html += '<h2 style="margin:28px 0 14px">' + S.t("مراجعة الأسئلة", "Question review") + "</h2>";
    html += r.answers.map(function (a, i) {
      var q = questions[i];
      if (!q) return "";
      var right = a.choice === q.correctIndex;
      var card = '<article class="card" style="margin-bottom:16px"><span class="tag">' +
        esc(right ? S.t("صح", "Correct") : S.t("غلط", "Wrong")) + "</span>" +
        (r.scope === "all" ? ' <span class="tag">' + esc(titleOfSlug(q._slug)) + "</span>" : "") +
        ' <span class="tag">' + esc(S.t(a.points + " نقطة", a.points + " points")) + "</span>" +
        "<h3>" + (i + 1) + ". " + esc(q.question) + "</h3>";
      var image = q.image || q.diagramUrl || q.diagram;
      if (image) {
        card += '<p><img src="' + esc(image) + '" alt="' +
          esc(S.t("رسم السؤال", "Question diagram")) + '" style="max-width:100%"></p>';
      }
      card += '<div class="choice-list">' + q.choices.map(function (choice, ci) {
        var cls = "choice";
        if (ci === q.correctIndex) cls += " correct";
        if (ci === a.choice && ci !== q.correctIndex) cls += " wrong";
        return '<button type="button" class="' + cls + '" disabled>' + esc(choice) + "</button>";
      }).join("") + "</div>";
      card += '<p class="form-status" style="margin-top:14px">' +
        S.t("إجابتك: ", "Your answer: ") + esc(q.choices[a.choice] || "") + "<br>" +
        S.t("الإجابة الصحيحة: ", "Correct answer: ") + esc(q.choices[q.correctIndex]) + "</p>";
      if (q.explanation) {
        card += "<p><strong>" + S.t("الشرح: ", "Explanation: ") + "</strong>" +
          esc(q.explanation) + "</p>";
      }
      return card + "</article>";
    }).join("");
    root.innerHTML = html;
  }

  function openReview() {
    var saved = resultFor(today(), scope);
    if (!saved) { renderSetup(); return; }
    result = saved; newBadgeIds = [];
    phase = "review";
    renderResult(true);
    if (root.scrollIntoView) root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ---------- الأحداث ----------
  root.addEventListener("change", function (event) {
    if (phase !== "setup" || event.target.id !== "challenge-scope") return;
    scope = event.target.value === "all" || ALLOWED.indexOf(event.target.value) !== -1
      ? event.target.value : "all";
    refreshPool();
  });
  root.addEventListener("click", function (event) {
    var t = event.target;
    if (!t.closest) return;
    if (t.closest("[data-share-challenge]") && result) {
      var btn = t.closest("[data-share-challenge]");
      S.share(S.t("تحدي ساينساوي اليومي", "Sciencawy daily challenge"),
        S.t("جبت " + result.correct + " من " + result.total + " في تحدي النهارده في " + scopeTitle(result.scope) + " على ساينساوي. جرّب تنافسني!",
            "I scored " + result.correct + " of " + result.total + " in today's " + scopeTitle(result.scope) + " challenge on Sciencawy. Try to beat me!"),
        location.origin + location.pathname)
        .then(function (how) { if (how === "copied") btn.textContent = S.t("اتنسخ الرابط ✓", "Link copied ✓"); });
      return;
    }
    if (t.closest("[data-challenge-start]")) { startChallenge(); return; }
    if (t.closest("[data-challenge-review]")) { openReview(); return; }
    if (t.closest("[data-challenge-setup]")) {
      phase = "setup"; challenge = null; result = null; newBadgeIds = [];
      refreshPool();
      return;
    }
    var choiceBtn = t.closest("[data-challenge-choice]");
    if (choiceBtn) { answerCurrent(Number(choiceBtn.getAttribute("data-challenge-choice"))); return; }
    if (t.closest("[data-challenge-next]")) nextQuestion();
  });

  // تبديل اللغة: نفس أسئلة اليوم بلغة العرض الجديدة، مع الحفاظ على الإجابات ووقت السؤال
  document.addEventListener("sciencawy:langchange", function () {
    renderHero();
    loadRegistry().then(function () {
      if (phase === "setup") { refreshPool(); return; }
      var sc = phase === "running" && challenge ? challenge.scope : result && result.scope;
      if (!sc) { refreshPool(); return; }
      loadPool(sc).then(function (list) {
        if (sc === scope) { pool = list; poolScope = sc; }
        var byKey = {};
        list.forEach(function (q) { byKey[q._slug + ":" + q.id] = q; });
        if (phase === "running" && challenge) {
          challenge.questions = challenge.questions.map(function (q) {
            return byKey[q._slug + ":" + q.id] || q;
          });
          renderQuestion();
        } else if ((phase === "done" || phase === "review") && result) {
          renderResult(phase === "review");
        }
      }).catch(function () {
        if (phase === "running") renderQuestion();
        else if (phase === "done" || phase === "review") renderResult(phase === "review");
      });
    });
  });

  renderHero();
  loadRegistry().then(refreshPool);
})();

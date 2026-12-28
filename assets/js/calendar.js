// ساينساوي — تقويم الامتحانات: الطالب يدخل تاريخ امتحان كل مقرر
// من السبعة (الافتراضي 2027-01-02)، وبيشوف عد تنازلي مرتب بالأقرب
// وخطة بسيطة: توزيع كل دروس المقرر على أيام المذاكرة الباقية،
// وآخر يوم قبل الامتحان (ليلة الامتحان) للمراجعة الخفيفة بس.
// التواريخ محفوظة محليًا في sciencawy_exam_dates بصيغة {slug: "YYYY-MM-DD"}
// وهي نفس الصيغة اللي بيقراها notify.js للتذكير.
(function () {
  "use strict";

  var DATES_KEY = "sciencawy_exam_dates";
  var DEFAULT_DATE = "2027-01-02";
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
  function parseDate(str) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ""));
    if (!m) return null;
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (isNaN(d.getTime()) || d.getFullYear() !== Number(m[1]) ||
        d.getMonth() !== Number(m[2]) - 1 || d.getDate() !== Number(m[3])) return null;
    return d;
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
  function daysUntil(dateStr, today) {
    var exam = parseDate(dateStr);
    if (!exam) return null;
    var now = today || new Date();
    var todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((exam - todayDate) / 86400000);
  }
  // خطة التوزيع البسيطة:
  // - فات: مفيش خطة، تنبيه صريح.
  // - النهاردة/بكرة: مراجعة خفيفة بس، مفيش دروس جديدة تتوزع.
  // - بعد كده: أيام المحتوى = الأيام الباقية ناقص ليلة الامتحان،
  //   والدروس تتوزع عليها بأقرب تساوي (base أو base+1 في اليوم).
  function planFor(lessons, dateStr, today) {
    var left = daysUntil(dateStr, today);
    var total = Math.max(0, Math.round(Number(lessons) || 0));
    if (left === null) return { kind: "invalid", daysLeft: null, lessons: total };
    if (left < 0) return { kind: "past", daysLeft: left, lessons: total };
    if (left === 0) return { kind: "today", daysLeft: 0, lessons: total };
    if (left === 1) return { kind: "eve", daysLeft: 1, lessons: total };
    var contentDays = left - 1;
    var base = Math.floor(total / contentDays);
    var remainder = total % contentDays;
    return {
      kind: "plan",
      daysLeft: left,
      lessons: total,
      contentDays: contentDays,
      perDay: total / contentDays,
      heavyDays: remainder,          // أيام فيها base+1 درس
      heavyPerDay: base + 1,
      lightDays: contentDays - remainder, // أيام فيها base درس (ممكن صفر = مراجعة)
      lightPerDay: base,
      eveDate: dateKey(addDays(parseDate(dateStr), -1)),
      intensive: total / contentDays >= 4
    };
  }
  // الأقرب الأول: اللي جاي مرتب تصاعديًا، واللي فات في الآخر.
  function sortByNearest(rows) {
    return rows.slice().sort(function (a, b) {
      var aPast = a.daysLeft === null || a.daysLeft < 0;
      var bPast = b.daysLeft === null || b.daysLeft < 0;
      if (aPast !== bPast) return aPast ? 1 : -1;
      if (!aPast) return a.daysLeft - b.daysLeft;
      return (b.daysLeft || 0) - (a.daysLeft || 0);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      parseDate: parseDate, dateKey: dateKey, daysUntil: daysUntil,
      planFor: planFor, sortByNearest: sortByNearest
    };
  }
  if (typeof document === "undefined" || !window.Sciencawy) return;

  // ---------- واجهة الصفحة ----------
  var S = window.Sciencawy;
  var root = document.querySelector("[data-calendar]");
  if (!root) return;

  var ACTUAL = {"molecular-biology":110,"entomology-2":67,"invertebrates-2":277,"plant-physiology-2":119,"tissue-culture-2":24,"genetics-2":90,"vertebrates-2":196,"bacteriology-2":0,"physical-chemistry-2":0,"organic-chemistry-2":0,"microbial-toxins":0,"industrial-biotechnology":78};
  var courses = FALLBACK_COURSES.slice();
  function hasActual(course){var n=course&&typeof course.actualQuestions==="number"?course.actualQuestions:ACTUAL[course&&course.slug];return n>0;}
  var dates = loadDates();
  var savedOnce = hasSavedDates();
  var statusKind = ""; // "" | saved | invalid، وبتتعاد صياغتها مع اللغة

  function esc(v) { return S.escapeHtml(v); }
  function courseTitle(course) {
    return S.lang() === "en" && course.title_en ? course.title_en : course.title;
  }
  function loadDates() {
    var out = {};
    var saved = {};
    try {
      var raw = JSON.parse(localStorage.getItem(DATES_KEY) || "null");
      if (raw && typeof raw === "object" && !Array.isArray(raw)) saved = raw;
    } catch (e) {}
    ALLOWED.forEach(function (slug) {
      out[slug] = parseDate(saved[slug]) ? saved[slug] : DEFAULT_DATE;
    });
    return out;
  }
  function hasSavedDates() {
    try {
      var raw = JSON.parse(localStorage.getItem(DATES_KEY) || "null");
      return Boolean(raw && typeof raw === "object" &&
        ALLOWED.some(function (slug) { return parseDate(raw[slug]); }));
    } catch (e) { return false; }
  }
  function saveDates() {
    try {
      localStorage.setItem(DATES_KEY, JSON.stringify(dates));
      savedOnce = true;
      statusKind = "saved";
    } catch (e) {
      statusKind = "invalid";
    }
    if (window.SciencawyNotify && window.SciencawyNotify.refresh) {
      window.SciencawyNotify.refresh();
    }
  }
  function fmtDate(dateStr) {
    var d = parseDate(dateStr);
    if (!d) return dateStr;
    try {
      return d.toLocaleDateString(S.lang() === "en" ? "en-GB" : "ar-EG",
        { weekday: "long", day: "numeric", month: "long", year: "numeric" });
    } catch (e) { return dateStr; }
  }
  function countdownText(left) {
    if (left === null) return S.t("اختار تاريخ صحيح", "Pick a valid date");
    if (left < 0) {
      var ago = -left;
      return ago === 1
        ? S.t("التاريخ ده فات من يوم", "This date passed 1 day ago")
        : S.t("التاريخ ده فات من " + ago + " يوم", "This date passed " + ago + " days ago");
    }
    if (left === 0) return S.t("الامتحان النهاردة", "The exam is today");
    if (left === 1) return S.t("الامتحان بكرة", "The exam is tomorrow");
    if (left === 2) return S.t("باقي يومين", "2 days left");
    return S.t("باقي " + left + " يوم", left + " days left");
  }
  function lessonsWord(n) {
    if (n === 0) return S.t("مفيش دروس جديدة", "no new lessons");
    if (n === 1) return S.t("درس واحد", "1 lesson");
    if (n === 2) return S.t("درسين", "2 lessons");
    return S.t(n + " دروس", n + " lessons");
  }
  function daysWord(n) {
    if (n === 1) return S.t("يوم واحد", "1 day");
    if (n === 2) return S.t("يومين", "2 days");
    return S.t(n + " أيام", n + " days");
  }

  function planHtml(course, plan) {
    var slug = course.slug;
    var links = '<div class="hero-actions" style="margin-top:12px">' +
      '<a class="btn btn-primary" href="plan.html?slug=' + esc(slug) + '">' +
      S.t("خطة المذاكرة اليومية", "Daily study plan") + "</a>" +
      '<a class="btn btn-secondary" href="course.html?slug=' + esc(slug) + '">' +
      S.t("افتح المقرر", "Open the course") + "</a>" +
      '<a class="btn btn-secondary" href="night.html?slug=' + esc(slug) + '">' +
      S.t("ليلة الامتحان", "Exam eve") + "</a>" +
      (hasActual(course) ? '<a class="btn btn-secondary" href="exam.html?slug=' + esc(slug) + '&mode=past">' +
      S.t("امتحان فعلي مؤقت", "Timed past-exam test") + "</a>" : "") + "</div>";

    if (plan.kind === "past") {
      return '<p class="notice">' + S.t(
        "التاريخ المدخل فات، فمفيش عد تنازلي ولا خطة ليه. لو الامتحان اتأجل أو التاريخ غلط، عدّله فوق وهيتحسب من جديد.",
        "The date you entered has passed, so there is no countdown or plan for it. If the exam moved or the date is wrong, fix it above and it will be recalculated.") +
        "</p>" + links;
    }
    if (plan.kind === "today") {
      return "<p>" + S.t(
        "الامتحان النهاردة. مفيش دروس جديدة النهاردة: مراجعة خفيفة بالبطاقات وأخطائك، وادخل هادي.",
        "The exam is today. No new lessons today: a light review with flashcards and your mistakes, then go in calm.") +
        "</p>" + links;
    }
    if (plan.kind === "eve") {
      return "<p>" + S.t(
        hasActual(course) ? "النهاردة ليلة الامتحان. ما تبدأش دروس جديدة: راجع البطاقات، وحل امتحان فعلي مؤقت، ونام بدري." : "النهاردة ليلة الامتحان. ما تبدأش دروس جديدة: راجع البطاقات وأخطائك، ونام بدري.",
        hasActual(course) ? "Tonight is exam eve. Do not start new lessons: review the flashcards, take a timed past-exam test, and sleep early." : "Tonight is exam eve. Do not start new lessons: review the flashcards and your mistakes, and sleep early.") +
        "</p>" + links;
    }
    var perDayText = (Math.round(plan.perDay * 10) / 10).toString();
    var distribution;
    if (plan.lightPerDay === 0) {
      distribution = S.t(
        lessonsWord(plan.heavyPerDay) + " في " + daysWord(plan.heavyDays) +
          "، وباقي " + daysWord(plan.lightDays) + " مراجعة وأسئلة.",
        lessonsWord(plan.heavyPerDay) + " on " + daysWord(plan.heavyDays) +
          ", and the other " + daysWord(plan.lightDays) + " for review and questions.");
    } else if (plan.heavyDays === 0) {
      distribution = S.t(
        lessonsWord(plan.lightPerDay) + " كل يوم بالتساوي.",
        lessonsWord(plan.lightPerDay) + " every day, evenly.");
    } else {
      distribution = S.t(
        lessonsWord(plan.heavyPerDay) + " في " + daysWord(plan.heavyDays) +
          "، و" + lessonsWord(plan.lightPerDay) + " في " + daysWord(plan.lightDays) + ".",
        lessonsWord(plan.heavyPerDay) + " on " + daysWord(plan.heavyDays) +
          ", and " + lessonsWord(plan.lightPerDay) + " on " + daysWord(plan.lightDays) + ".");
    }
    var html = "<p>" + S.t(
      "خطة بسيطة لكل دروس المقرر (" + plan.lessons + " درس) على " +
        daysWord(plan.contentDays) + " مذاكرة: المعدل " + perDayText + " درس/يوم — " + distribution,
      "A simple plan for all course lessons (" + plan.lessons + " lessons) over " +
        daysWord(plan.contentDays) + " of studying: about " + perDayText +
        " lessons/day — " + distribution) + "</p>" +
      "<p>" + S.t(
        hasActual(course) ? "ليلة الامتحان (" + fmtDate(plan.eveDate) + ") مراجعة خفيفة بس: بطاقات وأخطاء وامتحان فعلي مؤقت، من غير دروس جديدة." : "ليلة الامتحان (" + fmtDate(plan.eveDate) + ") مراجعة خفيفة بس: بطاقات وأخطاء، من غير دروس جديدة.",
        hasActual(course) ? "Exam eve (" + fmtDate(plan.eveDate) + ") is light review only: flashcards, mistakes and a timed past-exam test, with no new lessons." : "Exam eve (" + fmtDate(plan.eveDate) + ") is light review only: flashcards and mistakes, with no new lessons.") + "</p>";
    if (plan.intensive) {
      html += '<p class="notice">' + S.t(
        hasActual(course) ? "الحمل ده تقيل (" + perDayText + " درس/يوم). الخطة دي حسابية بس ومش وعد إنها تكفي؛ ركّز على الدروس الأعلى نقاطًا في الامتحانات الفعلية وافتح خطة المذاكرة اليومية للتفاصيل." : "الحمل ده تقيل (" + perDayText + " درس/يوم). الخطة دي حسابية بس ومش وعد إنها تكفي؛ ركّز على أهم نقاط كل درس وافتح خطة المذاكرة اليومية للتفاصيل.",
        hasActual(course) ? "This load is heavy (" + perDayText + " lessons/day). This plan is only arithmetic, not a promise it will be enough; focus on the highest-scoring lessons in past exams and open the daily study plan for details." : "This load is heavy (" + perDayText + " lessons/day). This plan is only arithmetic, not a promise it will be enough; focus on each lesson's key points and open the daily study plan for details.") + "</p>";
    }
    return html + links;
  }

  function renderHero() {
    var eyebrow = document.querySelector("[data-hero-eyebrow]");
    var title = document.querySelector("[data-hero-title]");
    var sub = document.querySelector("[data-hero-sub]");
    if (eyebrow) eyebrow.textContent = S.t("تقويم الامتحانات", "Exam Calendar");
    if (title) title.textContent = S.t("امتحاناتك قربت قد إيه؟", "How close are your exams?");
    if (sub) sub.textContent = S.t(
      "دخّل تاريخ امتحان كل مقرر، وشوف العد التنازلي وخطة توزيع الدروس على الأيام الباقية. التواريخ بتتحفظ على جهازك بس.",
      "Enter each course's exam date and see the countdown plus a plan spreading the lessons over the days left. Dates are saved on your device only.");
    document.title = S.t("تقويم الامتحانات | ساينساوي", "Exam Calendar | Sciencawy");
  }

  function render() {
    renderHero();
    var rows = courses.map(function (course) {
      var plan = planFor(course.lessons, dates[course.slug]);
      return { course: course, plan: plan, daysLeft: plan.daysLeft };
    });
    rows = sortByNearest(rows);

    var html = '<div class="card" style="margin-bottom:22px"><h2 style="margin-top:0">' +
      S.t("تواريخ امتحاناتك", "Your exam dates") + "</h2><p>" + S.t(
        "التاريخ الافتراضي لكل مقرر 2027-01-02 لحد ما تعدّله بتاريخ امتحانك الحقيقي. أي تعديل بيتحفظ على جهازك على طول، والكروت بتترتب بالأقرب.",
        "Every course defaults to 2027-01-02 until you change it to your real exam date. Any change is saved on your device right away, and the cards are sorted nearest first.") + "</p>";
    if (!savedOnce) {
      html += '<p class="form-status">' + S.t(
        "لسه ما حفظتش تواريخ. عدّل أي تاريخ، أو دوس «احفظ التواريخ دي» لو الافتراضية صح.",
        "You have not saved dates yet. Change any date, or press “Save these dates” if the defaults are right.") + "</p>";
    } else if (statusKind === "saved") {
      html += '<p class="form-status" role="status">' + S.t(
        "اتحفظت التواريخ على جهازك.", "Your dates were saved on your device.") + "</p>";
    } else if (statusKind === "invalid") {
      html += '<p class="notice" role="status">' + S.t(
        "التاريخ ده مش صحيح، فما اتحفظش ورجعنا للتاريخ اللي قبله.",
        "That date is not valid, so it was not saved and we kept the previous date.") + "</p>";
    }
    html += '<div class="hero-actions" style="margin-top:8px">' +
      '<button type="button" class="btn btn-primary" data-calendar-save>' +
      S.t("احفظ التواريخ دي", "Save these dates") + "</button>" +
      '<a class="btn btn-secondary" href="focus.html">' +
      S.t("ابدأ جلسة تركيز", "Start a focus session") + "</a></div></div>";

    html += '<div class="cards" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr))">';
    html += rows.map(function (row) {
      var course = row.course;
      var plan = row.plan;
      var inputId = "exam-date-" + course.slug;
      return '<article class="card"><span class="tag">' +
        esc(countdownText(plan.daysLeft)) + "</span>" +
        "<h3>" + esc(courseTitle(course)) + "</h3>" +
        '<div class="field"><label for="' + esc(inputId) + '">' +
        S.t("تاريخ الامتحان", "Exam date") + "</label>" +
        '<input type="date" id="' + esc(inputId) + '" data-exam-date="' +
        esc(course.slug) + '" value="' + esc(dates[course.slug]) + '"></div>' +
        '<p class="form-status">' + esc(fmtDate(dates[course.slug])) + " • " +
        esc(S.t(course.lessons + " درس في المقرر", course.lessons + " lessons in the course")) + "</p>" +
        planHtml(course, plan) + "</article>";
    }).join("");
    html += "</div>";
    root.innerHTML = html;
  }

  root.addEventListener("change", function (event) {
    var input = event.target.closest && event.target.closest("[data-exam-date]");
    if (!input) return;
    var slug = input.getAttribute("data-exam-date");
    if (ALLOWED.indexOf(slug) === -1) return;
    if (!parseDate(input.value)) {
      statusKind = "invalid";
      render();
      return;
    }
    dates[slug] = input.value;
    saveDates();
    render();
  });
  root.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest("[data-calendar-save]")) {
      saveDates();
      render();
    }
  });
  document.addEventListener("sciencawy:langchange", render);

  render();
  if (S.loadCourseRegistry) {
    S.loadCourseRegistry().then(function (list) {
      var filtered = (list || []).filter(function (c) {
        return ALLOWED.indexOf(c.slug) !== -1;
      });
      if (filtered.length) { courses = filtered; render(); }
    }).catch(function () { /* نكمل بالمقررات الاحتياطية */ });
  }
})();

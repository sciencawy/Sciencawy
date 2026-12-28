// ساينساوي — تذكيرات بموافقة الطالب فقط.
// الصدق أولًا: ده موقع ثابت من غير خادم إشعارات، فمفيش أي إشعار
// والصفحة مقفولة. اللي بيحصل فعليًا:
// - الطالب يدوس «فعّل التذكيرات» بنفسه، فبنطلب إذن Notification.
// - لو وافق: إشعار تأكيدي فوري واحد (من غير صوت)، وبعدها التذكير
//   بيظهر جوه الصفحة كل ما يفتح الموقع لو امتحان خلال ٣ أيام
//   (من sciencawy_exam_dates) أو التحدي اليومي لسه ما اتلعبش النهاردة
//   (من أي مفتاح sciencawy_daily_*).
// - لو رفض أو المتصفح مش بيدعم: رسالة صريحة إن التذكير جوه الموقع
//   بس، وبرضه بيظهر جوه الصفحة لأنه طلب التفعيل بنفسه.
// - من غير ما يدوس تفعيل أصلًا: مفيش أي تذكير بيظهر.
(function () {
  "use strict";

  var OPTIN_KEY = "sciencawy_notify_optin"; // "granted" | "inpage"
  var EXAM_DATES_KEY = "sciencawy_exam_dates";
  var DAILY_PREFIX = "sciencawy_daily_";

  var FALLBACK_TITLES = {
    "molecular-biology": ["البيولوجيا الجزيئية", "Molecular Biology"],
    "entomology-2": ["علم الحشرات 2", "Entomology 2"],
    "invertebrates-2": ["اللافقاريات 2", "Invertebrates 2"],
    "plant-physiology-2": ["فسيولوجي النبات 2", "Plant Physiology 2"],
    "tissue-culture-2": ["زراعة الأنسجة 2", "Tissue Culture 2"],
    "genetics-2": ["الوراثة 2", "Genetics 2"],
    "vertebrates-2": ["الفقاريات 2", "Vertebrates 2"],
    "bacteriology-2": ["مدخل علم البكتيريا", "Introduction to Bacteriology"],
    "physical-chemistry-2": ["الكيمياء الفيزيائية", "Physical Chemistry"],
    "organic-chemistry-2": ["الكيمياء العضوية الأليفاتية", "Aliphatic Organic Chemistry"],
    "microbial-toxins": ["السموم الميكروبية", "Microbial Toxins"],
    "industrial-biotechnology": ["التكنولوجيا الحيوية الصناعية والتخمير", "Industrial Biotechnology and Fermentation"]
  };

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
  function daysUntil(dateStr, today) {
    var exam = parseDate(dateStr);
    if (!exam) return null;
    var now = today || new Date();
    var todayDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.round((exam - todayDate) / 86400000);
  }
  // امتحانات مستحقة للتذكير: النهاردة لحد ٣ أيام، الأقرب الأول.
  function dueExams(examDates, today) {
    var out = [];
    if (!examDates || typeof examDates !== "object") return out;
    Object.keys(examDates).forEach(function (slug) {
      var left = daysUntil(examDates[slug], today);
      if (left !== null && left >= 0 && left <= 3) {
        out.push({ slug: slug, date: examDates[slug], daysLeft: left });
      }
    });
    return out.sort(function (a, b) { return a.daysLeft - b.daysLeft; });
  }
  // تاريخ النهاردة بتوقيت القاهرة زي صفحة التحدي اليومي نفسها.
  function cairoDateKey(today) {
    var d = today || new Date();
    try {
      var parts = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Cairo", year: "numeric", month: "2-digit", day: "2-digit"
      }).formatToParts(d);
      var out = {};
      parts.forEach(function (p) { out[p.type] = p.value; });
      if (out.year && out.month && out.day) return out.year + "-" + out.month + "-" + out.day;
    } catch (e) { /* نكمل بالتاريخ المحلي */ }
    return dateKey(d);
  }
  // التحدي اليومي اتلعب النهاردة؟ بنقرأ أي مفتاح sciencawy_daily_*
  // بصيغ مرنة: نص تاريخ، رقم timestamp، أو كائن/مصفوفة فيهم تاريخ
  // النهاردة في أي حقل أو مفتاح، أو مفتاح فيه تاريخ النهاردة وقيمته
  // مش فاضية. مفتاح التقدم المؤقت (sciencawy_daily_progress) مستثنى:
  // وجوده معناه بدأ بس لسه ما خلّصش، فالتذكير يفضل مستحق.
  // مفيش أي مفتاح أصلًا = لسه ما اتلعبش.
  function valuePlayedToday(value, todayKeyStr, depth) {
    if (value == null || depth > 4) return false;
    if (typeof value === "string") return value.indexOf(todayKeyStr) !== -1;
    if (typeof value === "number") {
      if (!isFinite(value) || value <= 0) return false;
      var d = new Date(value);
      return !isNaN(d.getTime()) && dateKey(d) === todayKeyStr;
    }
    if (Array.isArray(value)) {
      return value.some(function (v) { return valuePlayedToday(v, todayKeyStr, depth + 1); });
    }
    if (typeof value === "object") {
      return Object.keys(value).some(function (k) {
        return k.indexOf(todayKeyStr) !== -1 ||
          valuePlayedToday(value[k], todayKeyStr, depth + 1);
      });
    }
    return false;
  }
  function dailyPlayedToday(entries, today) {
    // entries: [[key, rawValue], ...]
    var todayKeyStr = cairoDateKey(today);
    return (entries || []).some(function (pair) {
      var key = String(pair[0] || "");
      if (key === "sciencawy_daily_progress") return false;
      var raw = pair[1];
      if (raw == null || raw === "" || raw === "0" || raw === "false") return false;
      if (key.indexOf(todayKeyStr) !== -1) return true;
      var parsed = raw;
      if (typeof raw === "string") {
        try { parsed = JSON.parse(raw); } catch (e) { parsed = raw; }
      }
      return valuePlayedToday(parsed, todayKeyStr, 0);
    });
  }

  if (typeof module !== "undefined" && module.exports) {
    module.exports = {
      parseDate: parseDate, dateKey: dateKey, daysUntil: daysUntil,
      dueExams: dueExams, dailyPlayedToday: dailyPlayedToday
    };
  }
  if (typeof document === "undefined" || !window.Sciencawy) return;

  // ---------- واجهة الصفحة ----------
  var S = window.Sciencawy;
  var mount = document.querySelector("[data-notify]");
  if (!mount) {
    // لو الصفحة ما فيهاش مكان مخصص، نحط الكارت آخر المحتوى عشان ما يزحمش أول الشاشة.
    var host = document.querySelector("main .container");
    if (!host) return;
    mount = document.createElement("div");
    mount.setAttribute("data-notify", "");
    mount.setAttribute("data-no-i18n", "");
    host.appendChild(mount);
  }

  var registryTitles = null; // slug -> {ar, en}
  var statusKind = ""; // "" | granted | denied | unsupported | failed | off
  var busy = false;

  function esc(v) { return S.escapeHtml(v); }
  function optin() {
    try { return localStorage.getItem(OPTIN_KEY) || ""; } catch (e) { return ""; }
  }
  function setOptin(value) {
    try {
      if (value) localStorage.setItem(OPTIN_KEY, value);
      else localStorage.removeItem(OPTIN_KEY);
    } catch (e) {}
  }
  function supported() {
    return "Notification" in window && window.isSecureContext !== false;
  }
  function courseTitle(slug) {
    if (registryTitles && registryTitles[slug]) {
      return S.lang() === "en" ? registryTitles[slug].en : registryTitles[slug].ar;
    }
    var pair = FALLBACK_TITLES[slug];
    if (pair) return S.lang() === "en" ? pair[1] : pair[0];
    return slug;
  }
  function readExamDates() {
    try {
      var value = JSON.parse(localStorage.getItem(EXAM_DATES_KEY) || "null");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (e) { return {}; }
  }
  function readDailyEntries() {
    var entries = [];
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var key = localStorage.key(i);
        if (key && key.indexOf(DAILY_PREFIX) === 0) {
          entries.push([key, localStorage.getItem(key)]);
        }
      }
    } catch (e) {}
    return entries;
  }
  function daysLeftText(left) {
    if (left === 0) return S.t("امتحانه النهاردة", "its exam is today");
    if (left === 1) return S.t("امتحانه بكرة", "its exam is tomorrow");
    if (left === 2) return S.t("امتحانه بعد يومين", "its exam is in 2 days");
    return S.t("امتحانه بعد " + left + " أيام", "its exam is in " + left + " days");
  }

  function remindersHtml() {
    if (!optin()) return ""; // من غير موافقة صريحة مفيش تذكير
    var items = dueExams(readExamDates()).map(function (exam) {
      return "<li><strong>" + esc(courseTitle(exam.slug)) + "</strong> — " +
        esc(daysLeftText(exam.daysLeft)) + " (" + esc(exam.date) + "). " +
        '<a href="calendar.html">' + S.t("افتح تقويم الامتحانات", "Open the exam calendar") + "</a></li>";
    });
    if (!dailyPlayedToday(readDailyEntries())) {
      items.push("<li>" + S.t(
        "التحدي اليومي لسه ما اتسجلش النهاردة. ",
        "Today's daily challenge is not recorded yet. ") +
        '<a href="challenge.html">' + S.t("العب التحدي اليومي", "Play the daily challenge") +
        "</a></li>");
    }
    if (!items.length) {
      return '<p class="form-status">' + S.t(
        "مفيش تذكير مستحق النهاردة: مفيش امتحان محفوظ خلال ٣ أيام، والتحدي اليومي متسجل النهاردة.",
        "No reminder is due today: no saved exam within 3 days, and today's daily challenge is recorded.") + "</p>";
    }
    return '<div class="notice" role="status"><strong>' +
      S.t("تذكير النهاردة:", "Today's reminder:") + "</strong>" +
      '<ul style="margin:8px 0 0;padding-inline-start:20px;line-height:1.9">' +
      items.join("") + "</ul></div>";
  }

  function statusHtml() {
    var mode = optin();
    if (statusKind === "granted" || (mode === "granted" && !statusKind)) {
      return '<p class="form-status">' + S.t(
        "التذكيرات مفعّلة. هنفكّرك جوه الصفحة لما تفتح الموقع، ومفيش إشعارات هتوصلك والصفحة مقفولة.",
        "Reminders are on. We will remind you inside the page when you open the site; no notifications will reach you while the page is closed.") + "</p>";
    }
    if (statusKind === "denied" || (mode === "inpage" && supported() &&
        window.Notification && Notification.permission === "denied")) {
      return '<p class="notice">' + S.t(
        "إذن الإشعارات مرفوض، فالتذكير هيظهر جوه الموقع بس لما تفتحه، ومفيش إشعارات والصفحة مقفولة. لو غيّرت رأيك، فعّل الإذن من إعدادات المتصفح للموقع ده وبعدين دوس تفعيل تاني.",
        "Notification permission is denied, so reminders will appear inside the site only when you open it, with no notifications while the page is closed. If you change your mind, allow notifications for this site in your browser settings, then press enable again.") + "</p>";
    }
    if (statusKind === "unsupported" || (mode === "inpage" && !supported())) {
      return '<p class="notice">' + S.t(
        "المتصفح ده مش بيدعم إشعارات المواقع، فالتذكير هيظهر جوه الموقع بس لما تفتحه، ومفيش إشعارات والصفحة مقفولة.",
        "This browser does not support website notifications, so reminders will appear inside the site only when you open it, with no notifications while the page is closed.") + "</p>";
    }
    if (statusKind === "failed") {
      return '<p class="notice">' + S.t(
        "الإذن اتوافق عليه بس الإشعار التأكيدي ما ظهرش على الجهاز ده. التذكير جوه الصفحة شغال، ومفيش إشعارات والصفحة مقفولة.",
        "Permission was granted but the confirmation notification did not appear on this device. In-page reminders still work, with no notifications while the page is closed.") + "</p>";
    }
    if (statusKind === "off") {
      return '<p class="form-status">' + S.t(
        "التذكيرات اتقفلت. مش هنفكّرك بحاجة لحد ما تفعّلها تاني بنفسك.",
        "Reminders are off. We will not remind you about anything until you enable them again yourself.") + "</p>";
    }
    if (mode === "inpage") {
      return '<p class="form-status">' + S.t(
        "التذكير شغال جوه الموقع بس لما تفتحه، ومفيش إشعارات والصفحة مقفولة.",
        "Reminders work inside the site only when you open it, with no notifications while the page is closed.") + "</p>";
    }
    return "";
  }

  function render() {
    var mode = optin();
    var html = '<div class="card" style="margin-bottom:22px"><h2 style="margin-top:0">' +
      S.t("تذكيرات الامتحان والتحدي اليومي", "Exam and daily-challenge reminders") + "</h2>" +
      "<p>" + S.t(
        "لو فعّلت التذكيرات، هنفكّرك جوه الصفحة لما تفتح الموقع لو امتحانك خلال ٣ أيام أو التحدي اليومي لسه ما اتلعبش. بصراحة: مفيش إشعارات هتوصلك والصفحة مقفولة، لأن الموقع ثابت ومن غير خادم إشعارات.",
        "If you enable reminders, we will remind you inside the page when you open the site if your exam is within 3 days or the daily challenge is still unplayed. Honestly: no notifications will reach you while the page is closed, because this is a static site with no notification server.") + "</p>" +
      remindersHtml() + statusHtml() +
      '<div class="hero-actions" style="margin-top:8px">';
    if (!mode) {
      html += '<button type="button" class="btn btn-primary" data-notify-enable' +
        (busy ? " disabled" : "") + ">" +
        S.t("فعّل التذكيرات", "Enable reminders") + "</button>";
    } else {
      html += '<button type="button" class="btn btn-secondary" data-notify-disable>' +
        S.t("اقفل التذكيرات", "Turn reminders off") + "</button>";
      if (mode === "inpage" && supported() && window.Notification &&
          Notification.permission !== "denied") {
        html += '<button type="button" class="btn btn-primary" data-notify-enable' +
          (busy ? " disabled" : "") + ">" +
          S.t("جرّب تفعيل إشعارات المتصفح", "Try enabling browser notifications") + "</button>";
      }
    }
    html += "</div></div>";
    mount.innerHTML = html;
  }

  function showConfirmation() {
    var title = S.t("تذكيرات ساينساوي اتفعّلت", "Sciencawy reminders are on");
    var options = {
      body: S.t(
        "هنفكّرك جوه الموقع لما تفتحه لو امتحانك قرّب أو التحدي اليومي لسه ما اتلعبش. مفيش إشعارات والصفحة مقفولة.",
        "We will remind you inside the site when you open it if your exam is near or the daily challenge is unplayed. No notifications while the page is closed."),
      icon: "assets/icon-192.png",
      silent: true,
      tag: "sciencawy-reminders-on"
    };
    function viaConstructor() {
      var n = new Notification(title, options);
      n.onclick = function () { window.focus(); n.close(); };
    }
    // على موبايلات كتير الإشعار لازم يطلع من الـService Worker.
    if ("serviceWorker" in navigator && navigator.serviceWorker.ready) {
      return navigator.serviceWorker.ready.then(function (reg) {
        if (reg && reg.showNotification) return reg.showNotification(title, options);
        viaConstructor();
      }).catch(function () { viaConstructor(); });
    }
    viaConstructor();
    return Promise.resolve();
  }

  function onGranted() {
    setOptin("granted");
    statusKind = "granted";
    render();
    Promise.resolve().then(showConfirmation).catch(function () {
      statusKind = "failed";
      render();
    });
  }
  function onDenied() {
    setOptin("inpage");
    statusKind = "denied";
    render();
  }
  function enable() {
    if (busy) return;
    if (!supported()) {
      setOptin("inpage");
      statusKind = "unsupported";
      render();
      return;
    }
    if (Notification.permission === "granted") { onGranted(); return; }
    if (Notification.permission === "denied") { onDenied(); return; }
    busy = true;
    render();
    var settled = false;
    function done(permission) {
      if (settled) return;
      settled = true;
      busy = false;
      if (permission === "granted") onGranted();
      else onDenied();
    }
    try {
      var result = Notification.requestPermission(done);
      if (result && typeof result.then === "function") {
        result.then(done).catch(function () { done(Notification.permission); });
      }
    } catch (e) {
      busy = false;
      setOptin("inpage");
      statusKind = "unsupported";
      render();
    }
  }

  mount.addEventListener("click", function (event) {
    if (!event.target.closest) return;
    if (event.target.closest("[data-notify-enable]")) enable();
    else if (event.target.closest("[data-notify-disable]")) {
      setOptin("");
      statusKind = "off";
      render();
    }
  });
  document.addEventListener("sciencawy:langchange", render);
  window.addEventListener("storage", function (event) {
    if (!event.key || event.key === EXAM_DATES_KEY ||
        event.key.indexOf(DAILY_PREFIX) === 0) render();
  });

  // عناوين المقررات من السجل لو متاح، وإلا العناوين الاحتياطية فوق.
  if (S.loadCourseRegistry) {
    S.loadCourseRegistry().then(function (courses) {
      registryTitles = {};
      (courses || []).forEach(function (c) {
        registryTitles[c.slug] = { ar: c.title, en: c.title_en || c.title };
      });
      render();
    }).catch(function () {});
  }

  window.SciencawyNotify = { refresh: render };
  render();
})();

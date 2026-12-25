(function () {
  "use strict";

  // ---------- منطق نقي للمراجعة المتباعدة (قابل للاختبار) ----------
  // «عرفتها» بترجع بعد فترات متزايدة حسب مرات النجاح المتتالية
  var KNOWN_INTERVALS = [3, 7, 14, 30];
  var SRS_KEY = "sciencawy_srs_cards";

  // تاريخ اليوم بتوقيت القاهرة بصيغة YYYY-MM-DD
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
  function knownInterval(successes) {
    var i = Math.min(Math.max(successes, 1), KNOWN_INTERVALS.length) - 1;
    return KNOWN_INTERVALS[i];
  }
  // rating: "forgot" | "hard" | "known" — بيرجع سجل جديد من غير ما يعدّل القديم
  function rateCard(entry, rating, todayStr) {
    var prev = entry && typeof entry === "object" ? entry : {};
    var successes = Number(prev.successes) || 0;
    var lapses = Number(prev.lapses) || 0;
    if (rating === "forgot") {
      // ترجع في نفس الجلسة (الطابور بيعيد إدخالها بعد بطاقات)، وعدّاد النجاح بيتصفّر
      return { due: todayStr, successes: 0, lapses: lapses + 1, last: todayStr, interval: 0 };
    }
    if (rating === "hard") {
      return { due: addDays(todayStr, 1), successes: successes, lapses: lapses,
        last: todayStr, interval: 1 };
    }
    var nextSuccesses = successes + 1;
    var interval = knownInterval(nextSuccesses);
    return { due: addDays(todayStr, interval), successes: nextSuccesses, lapses: lapses,
      last: todayStr, interval: interval };
  }
  // البطاقة الجديدة (من غير سجل) مستحقة، واللي موعدها النهارده أو فات مستحقة
  function isDue(entry, todayStr) {
    if (!entry || !entry.due) return true;
    return entry.due <= todayStr;
  }

  if (typeof window !== "undefined") {
    window.SciencawySrs = {
      cairoDateStr: cairoDateStr, addDays: addDays, knownInterval: knownInterval,
      rateCard: rateCard, isDue: isDue, KNOWN_INTERVALS: KNOWN_INTERVALS
    };
  }

  var S = window.Sciencawy;
  var empty = document.querySelector("[data-flash-empty]");
  var wrap = document.querySelector("[data-flashcards]");
  var rows = []; // كل بطاقات المقرر
  var queue = []; // بطاقات جلسة المراجعة الحالية حسب الوضع
  var mode = "due"; // due = المستحقة اليوم (الافتراضي) | all = عرض الكل
  var courseSelect = document.querySelector("#course-select");
  var courseSlug = new URLSearchParams(location.search).get("slug") || "molecular-biology";
  var index = 0, flipped = false;
  var cardParamApplied = false; // ?card بيطبق مرة واحدة عند فتح الصفحة
  function applyCourseTheme(){document.body.classList.toggle("course-theme-entomology",courseSlug==="entomology-2");document.body.classList.toggle("course-theme-invertebrates",courseSlug==="invertebrates-2");document.body.classList.toggle("course-theme-plant",courseSlug==="plant-physiology-2");document.body.classList.toggle("course-theme-tissue",courseSlug==="tissue-culture-2");document.body.classList.toggle("course-theme-genetics",courseSlug==="genetics-2");document.body.classList.toggle("course-theme-vertebrates",courseSlug==="vertebrates-2");;document.body.classList.toggle("course-theme-molecular",courseSlug!=="entomology-2"&&courseSlug!=="invertebrates-2"&&courseSlug!=="plant-physiology-2"&&courseSlug!=="tissue-culture-2"&&courseSlug!=="genetics-2"&&courseSlug!=="vertebrates-2");}
  applyCourseTheme();

  function today() { return cairoDateStr(new Date()); }
  function srsAll() {
    try {
      var raw = JSON.parse(localStorage.getItem(SRS_KEY) || "{}");
      return raw && typeof raw === "object" && !Array.isArray(raw) ? raw : {};
    } catch (e) { return {}; }
  }
  function srsEntry(card) { return srsAll()[courseSlug + ":" + card.id] || null; }
  function saveSrsEntry(card, entry) {
    var all = srsAll();
    all[courseSlug + ":" + card.id] = entry;
    try { localStorage.setItem(SRS_KEY, JSON.stringify(all)); } catch (e) {}
  }
  function knownIds() {
    try { return JSON.parse(localStorage.getItem("sciencawy_known_cards") || "[]"); }
    catch (e) { return []; }
  }
  function syncKnownList(card, rating) {
    // توافق مع قائمة «عرفتها» القديمة
    var known = knownIds();
    var at = known.indexOf(card.id);
    if (rating === "known" && at === -1) known.push(card.id);
    if (rating === "forgot" && at !== -1) known.splice(at, 1);
    try { localStorage.setItem("sciencawy_known_cards", JSON.stringify(known)); } catch (e) {}
  }
  function dueCards() {
    var all = srsAll();
    var dateStr = today();
    return rows.filter(function (card) {
      return isDue(all[courseSlug + ":" + card.id], dateStr);
    });
  }
  function knownCount() {
    var all = srsAll();
    return rows.filter(function (card) {
      var entry = all[courseSlug + ":" + card.id];
      return entry && (Number(entry.successes) || 0) > 0;
    }).length;
  }
  function nextDueDate() {
    var all = srsAll();
    var dateStr = today();
    var upcoming = rows.map(function (card) {
      var entry = all[courseSlug + ":" + card.id];
      return entry && entry.due > dateStr ? entry.due : null;
    }).filter(Boolean).sort();
    return upcoming.length ? upcoming[0] : null;
  }
  function buildQueue() {
    if (mode === "all") { queue = rows.slice(); return; }
    var all = srsAll();
    var dateStr = today();
    queue = rows.map(function (card, i) { return { card: card, order: i }; })
      .filter(function (item) {
        return isDue(all[courseSlug + ":" + item.card.id], dateStr);
      })
      .sort(function (a, b) {
        var entryA = all[courseSlug + ":" + a.card.id];
        var entryB = all[courseSlug + ":" + b.card.id];
        var dueA = entryA && entryA.due ? entryA.due : dateStr;
        var dueB = entryB && entryB.due ? entryB.due : dateStr;
        if (dueA !== dueB) return dueA < dueB ? -1 : 1; // الأقدم استحقاقًا الأول
        return a.order - b.order;
      })
      .map(function (item) { return item.card; });
  }
  function formatDate(dateStr) {
    var p = String(dateStr).split("-");
    var d = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2]), 12));
    try {
      return d.toLocaleDateString(S.lang() === "en" ? "en-GB" : "ar-EG",
        { day: "numeric", month: "long", timeZone: "UTC" });
    } catch (e) { return dateStr; }
  }
  function cardStatusTag(card) {
    var entry = srsEntry(card);
    if (!entry) return S.t("بطاقة جديدة", "New card");
    if (isDue(entry, today())) return S.t("مستحقة اليوم", "Due today");
    return S.t("ترجع يوم " + formatDate(entry.due), "Returns on " + formatDate(entry.due));
  }
  function modeToggleHtml(dueCount) {
    return '<div class="hero-actions" style="justify-content:center;margin-top:8px">' +
      '<button class="btn ' + (mode === "due" ? "btn-primary" : "btn-secondary") +
      '" type="button" data-mode-due aria-pressed="' + (mode === "due") + '">' +
      S.t("المستحقة اليوم (" + dueCount + ")", "Due today (" + dueCount + ")") + "</button>" +
      '<button class="btn ' + (mode === "all" ? "btn-primary" : "btn-secondary") +
      '" type="button" data-mode-all aria-pressed="' + (mode === "all") + '">' +
      S.t("عرض الكل (" + rows.length + ")", "Show all (" + rows.length + ")") + "</button></div>";
  }
  function render() {
    if (!wrap) return;
    if (!rows.length) {
      if (empty) empty.hidden = true;
      wrap.innerHTML = '<div class="empty-state"><h2>' +
        S.t("مفيش بطاقات في المقرر ده لسه.", "No flashcards in this course yet.") +
        "</h2></div>";
      return;
    }
    if (empty) empty.hidden = true;
    if (index >= queue.length) index = Math.max(queue.length - 1, 0);
    var dueCount = dueCards().length;
    var known = knownCount();
    var html =
      '<p class="form-status" style="text-align:center">' + S.t(
        "المستحقة اليوم: " + dueCount + " من " + rows.length +
          " بطاقة • عرفتها قبل كده: " + known + " على هذا الجهاز.",
        "Due today: " + dueCount + " of " + rows.length +
          " flashcards • Known before: " + known + " on this device.") + "</p>" +
      modeToggleHtml(dueCount) +
      '<div class="progress-track" aria-hidden="true" style="margin-top:18px"><span style="width:' +
      (rows.length ? Math.round(known / rows.length * 100) : 0) + '%"></span></div>';

    if (!queue.length) {
      var upcoming = nextDueDate();
      html += '<div class="empty-state" style="margin-inline:auto"><h2>' +
        (mode === "due"
          ? S.t("خلصت المستحقة اليوم.", "You finished today's due cards.")
          : S.t("خلصت بطاقات الجلسة دي.", "You finished this session's cards.")) + "</h2><p>" +
        (upcoming
          ? S.t("أقرب بطاقة هترجع يوم " + formatDate(upcoming) +
                ". تقدر تراجع الكل دلوقتي لو حابب.",
                "The next card returns on " + formatDate(upcoming) +
                ". You can review all cards now if you like.")
          : S.t("تقدر تراجع الكل دلوقتي لو حابب.",
                "You can review all cards now if you like.")) + "</p>" +
        '<div class="hero-actions"><button class="btn btn-primary" type="button" data-mode-all>' +
        S.t("عرض الكل", "Show all") + "</button></div></div>";
      wrap.innerHTML = html;
      bindModeButtons();
      return;
    }

    var card = queue[index];
    var entry = srsEntry(card);
    var nextKnownInterval = knownInterval((entry && Number(entry.successes) || 0) + 1);
    html +=
      '<div class="flashcard" role="button" tabindex="0" aria-label="' +
      S.t("اقلب البطاقة", "Flip the card") + '">' +
      '<span class="tag">' + S.t("بطاقة " + (index + 1) + " من " + queue.length,
                                 "Card " + (index + 1) + " of " + queue.length) + "</span>" +
      ' <span class="tag">' + S.escapeHtml(cardStatusTag(card)) + "</span>" +
      "<h2 style='margin-top:18px'>" + S.escapeHtml(flipped ? card.back : card.front) + "</h2>" +
      "<p>" + (flipped
        ? S.t("اضغط علشان ترجع للوجه الأول، أو قيّم نفسك تحت",
              "Click to go back to the front, or rate yourself below")
        : S.t("اضغط علشان تشوف الإجابة", "Click to see the answer")) + "</p></div>";

    if (flipped) {
      html += '<div class="hero-actions" style="justify-content:center">' +
        '<button class="btn btn-secondary" type="button" data-rate="forgot">' +
        S.t("نسيتها", "I forgot it") + "</button>" +
        '<button class="btn btn-secondary" type="button" data-rate="hard">' +
        S.t("صعبة", "Hard") + "</button>" +
        '<button class="btn btn-primary" type="button" data-rate="known">' +
        S.t("عرفتها", "I knew it") + "</button></div>" +
        '<p class="form-status" style="text-align:center">' + S.t(
          "نسيتها: ترجع لك في نفس الجلسة بعد بطاقات • صعبة: ترجع بكرة • عرفتها: ترجع بعد " +
            nextKnownInterval + " أيام، وبتزيد 7 ثم 14 ثم 30 مع كل مرة تعرفها.",
          "Forgot: it returns later in this session • Hard: it returns tomorrow • " +
            "Knew it: it returns in " + nextKnownInterval +
            " days, growing to 7, then 14, then 30 each time you know it.") + "</p>";
    }
    html += '<div class="hero-actions" style="justify-content:center">' +
      '<button class="btn btn-secondary" type="button" data-prev>' + S.t("اللي قبلها", "Previous") + "</button>" +
      '<button class="btn btn-secondary" type="button" data-next>' + S.t("اللي بعدها", "Next") + "</button></div>";
    wrap.innerHTML = html;

    var el = wrap.querySelector(".flashcard");
    el.addEventListener("click", function () { flipped = !flipped; render(); });
    el.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipped = !flipped; render(); }
    });
    wrap.querySelector("[data-prev]").addEventListener("click", function () {
      index = (index - 1 + queue.length) % queue.length; flipped = false; render();
    });
    wrap.querySelector("[data-next]").addEventListener("click", function () {
      index = (index + 1) % queue.length; flipped = false; render();
    });
    wrap.querySelectorAll("[data-rate]").forEach(function (btn) {
      btn.addEventListener("click", function () { rateCurrent(btn.getAttribute("data-rate")); });
    });
    bindModeButtons();
  }
  function bindModeButtons() {
    var dueBtn = wrap.querySelector("[data-mode-due]");
    var allBtns = wrap.querySelectorAll("[data-mode-all]");
    if (dueBtn) dueBtn.addEventListener("click", function () { setMode("due"); });
    allBtns.forEach(function (btn) {
      btn.addEventListener("click", function () { setMode("all"); });
    });
  }
  function setMode(nextMode) {
    mode = nextMode;
    index = 0; flipped = false;
    buildQueue();
    render();
  }
  function rateCurrent(rating) {
    if (!queue.length || !flipped) return;
    var card = queue[index];
    saveSrsEntry(card, rateCard(srsEntry(card), rating, today()));
    syncKnownList(card, rating);
    queue.splice(index, 1);
    if (rating === "forgot") {
      // ترجع في نفس الجلسة بعد 3 بطاقات، أو في الآخر لو الجلسة أقصر من كده
      var at = Math.min(index + 3, queue.length);
      queue.splice(at, 0, card);
    }
    if (index >= queue.length) index = 0;
    flipped = false;
    render();
  }
  function load(preserveCardId) {
    S.loadLocalCourse(courseSlug).then(function (data) {
      rows = data.flashcards || [];
      buildQueue();
      if (preserveCardId) {
        var kept = queue.findIndex(function (c) { return c.id === preserveCardId; });
        if (kept !== -1) index = kept;
        else if (index >= queue.length) index = 0;
      } else {
        var wanted = new URLSearchParams(location.search).get("card");
        if (wanted && !cardParamApplied) {
          cardParamApplied = true;
          var at = rows.findIndex(function (c) { return c.id === wanted; });
          if (at !== -1) { mode = "all"; buildQueue(); index = at; }
        }
        if (index >= queue.length) index = 0;
      }
      render();
    }).catch(function () {
      if (!S.supabaseReady) {
        S.showNotice(S.t("مش قادرين نحمّل البطاقات دلوقتي.",
                         "We could not load the flashcards right now."));
        return;
      }
      S.supabaseSelect("flashcards", "select=id,front,back&status=eq.published&order=created_at.asc")
        .then(function (data) { rows = data; buildQueue(); render(); }).catch(function () {});
    });
  }
  function fillCourses(preserveCardId) {
    if (!courseSelect) { load(preserveCardId); return; }
    S.loadCourseRegistry().then(function (courses) {
      courseSelect.innerHTML = courses.map(function (c) {
        return '<option value="' + S.escapeHtml(c.slug) + '">' +
          S.escapeHtml(S.lang() === "en" && c.title_en ? c.title_en : c.title) + "</option>";
      }).join("");
      courseSelect.value = courseSlug;
      load(preserveCardId);
    }).catch(function () { load(preserveCardId); });
  }
  if (courseSelect) courseSelect.addEventListener("change", function () {
    courseSlug = courseSelect.value; applyCourseTheme();
    mode = "due"; index = 0; flipped = false; load();
  });
  fillCourses();
  document.addEventListener("sciencawy:langchange", function () {
    var current = queue[index];
    fillCourses(current ? current.id : null);
  });
})();

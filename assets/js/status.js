// صفحة حالة الخدمة: فحص /health وحد اليوم للطالب المسجل.
(function () {
  "use strict";
  var S = window.Sciencawy;
  var wrap = document.querySelector("[data-status-page]");
  if (!wrap) return;

  function card(label, value, note) {
    return '<div class="stat-card"><span>' + S.escapeHtml(label) + "</span><b>" +
      S.escapeHtml(value) + "</b>" + (note ? "<p class=\"form-note\">" + S.escapeHtml(note) + "</p>" : "") + "</div>";
  }
  function render(html) { wrap.innerHTML = html; }
  render('<div class="empty-state"><h2>' + S.t("بنفحص الخدمة…", "Checking the service…") + "</h2></div>");

  function usageHtml(limit) {
    var session = S.session();
    if (!session || !session.access_token) {
      return Promise.resolve(card(S.t("أسئلتك النهاردة", "Your questions today"),
        S.t("سجّل دخولك", "Log in"),
        S.t("حد اليوم بيتحسب لحسابك، سجّل دخولك عشان تشوف استخدمت كام.",
            "The daily limit counts against your account; log in to see how many you used.")));
    }
    // حد اليوم بيتحسب بتوقيت القاهرة في قاعدة البيانات
    var cairo = new Date(new Date().toLocaleString("en-US", { timeZone: "Africa/Cairo" }));
    cairo.setHours(0, 0, 0, 0);
    var since = new Date(cairo.getTime() - 2 * 3600 * 1000).toISOString();
    return S.supabaseSelect("usage_logs",
      "select=id,action,created_at&action=eq.ask&created_at=gte." + encodeURIComponent(since))
      .then(function (rows) {
        var used = Array.isArray(rows) ? rows.length : 0;
        var left = typeof limit === "number" ? Math.max(0, limit - used) : null;
        return card(S.t("أسئلتك النهاردة", "Your questions today"),
          used + (typeof limit === "number" ? " / " + limit : ""),
          left === null ? "" : S.t("فاضل لك " + left + " سؤال ذكي النهاردة.",
                                   "You have " + left + " smart questions left today."));
      }).catch(function () {
        return card(S.t("أسئلتك النهاردة", "Your questions today"),
          S.t("مش متاح", "Unavailable"),
          S.t("مش قادرين نقرأ استخدامك دلوقتي، بس حد اليوم شغال زي ما هو.",
              "We cannot read your usage right now, but the daily limit still applies."));
      });
  }

  function load() {
    if (!S.config.API_BASE_URL) {
      render('<div class="empty-state"><h2>' +
        S.t("خدمة المساعد مش مفعّلة", "Assistant service is not enabled") + "</h2><p>" +
        S.t("الدروس والأسئلة والبطاقات شغالة عادي من الموقع.",
            "Lessons, questions and flashcards still work on the site.") + "</p></div>");
      return;
    }
    fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/health")
      .then(function (r) { if (!r.ok) throw new Error("health " + r.status); return r.json(); })
      .then(function (h) {
        var ok = Boolean(h.ok && h.configured && h.ai_binding);
        var limit = h.daily_limits && typeof h.daily_limits.ask === "number" ? h.daily_limits.ask : null;
        return usageHtml(limit).then(function (usage) {
          render('<div class="stat-grid">' +
            card(S.t("حالة المساعد", "Assistant status"),
              ok ? S.t("شغال", "Working") : S.t("فيه مشكلة", "Problem"),
              ok ? S.t("المساعد بيجاوب من دروس مقررك بالمصدر.",
                       "The assistant answers from your course lessons with sources.")
                 : S.t("جرّب بعد شوية، والدروس والأسئلة شغالة عادي.",
                       "Try again shortly; lessons and questions still work.")) +
            card(S.t("النموذج الحالي", "Current model"),
              (h.models && h.models.llm) || S.t("مش معلن", "Not reported"), "") +
            card(S.t("حد أسئلة اليوم", "Daily question limit"),
              limit === null ? S.t("مش معلن", "Not reported") : String(limit),
              S.t("لكل طالب في اليوم، وبيتجدد مع يوم جديد بتوقيت القاهرة.",
                  "Per student per day, resetting on a new Cairo day.")) +
            usage + "</div>" +
            '<p><a class="btn btn-primary" href="assistant.html">' +
            S.t("افتح المساعد", "Open the assistant") + "</a></p>");
        });
      })
      .catch(function () {
        render('<div class="empty-state"><h2>' +
          S.t("مش قادرين نوصل لخدمة المساعد", "We cannot reach the assistant service") + "</h2><p>" +
          S.t("ممكن تكون واقفة مؤقتًا. الدروس والأسئلة والبطاقات والامتحان شغالين عادي، والمساعد المحلي بيجاوب من الدروس.",
              "It may be temporarily down. Lessons, questions, flashcards and the exam still work, and the local assistant answers from the lessons.") +
          "</p></div>");
      });
  }
  load();
  document.addEventListener("sciencawy:langchange", load);
})();

(function () {
  "use strict";
  var cfg = window.SCIENCAWY_CONFIG || {};

  // ---------- اللغة: عربي افتراضيًا، والإنجليزية اختيار محفوظ ----------
  function currentLang() {
    try { return localStorage.getItem("sciencawy_lang") === "en" ? "en" : "ar"; }
    catch (e) { return "ar"; }
  }
  function t(ar, en) { return currentLang() === "en" ? en : ar; }

  var originalText = new WeakMap();   // عقدة نصية -> نصها العربي الأصلي
  var originalAttrs = new WeakMap();  // عنصر -> {attr: القيمة العربية الأصلية}
  var SKIP_SELECTOR = "script, style, [data-no-i18n], [data-lessons], [data-quiz], " +
    "[data-flashcards], [data-published-courses], [data-exam], [data-plan], [data-progress-page], [data-admin-dash], [data-status-page], .header-tools, .search-overlay, .continue-card, .install-banner, #quiz-filter, #lesson-filter, #difficulty-filter, #type-filter, #source-filter, #exam-course, #plan-course";

  function isSkipped(node) {
    var el = node.nodeType === 1 ? node : node.parentElement;
    if (!el) return true;
    if (el.closest(SKIP_SELECTOR)) return true;
    return false;
  }

  function translateStatic() {
    var dict = window.SCIENCAWY_I18N || {};
    var en = currentLang() === "en";
    document.documentElement.lang = en ? "en" : "ar";
    document.documentElement.dir = en ? "ltr" : "rtl";

    if (document.title) {
      if (!translateStatic._title) translateStatic._title = document.title;
      var arTitle = translateStatic._title;
      document.title = en && dict[arTitle] ? dict[arTitle] : arTitle;
    }

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    var node;
    while ((node = walker.nextNode())) {
      if (isSkipped(node)) continue;
      if (!originalText.has(node)) originalText.set(node, node.nodeValue);
      var original = originalText.get(node);
      var key = original.trim();
      if (en && dict[key]) {
        node.nodeValue = original.replace(key, dict[key]);
      } else if (node.nodeValue !== original) {
        node.nodeValue = original;
      }
    }

    document.querySelectorAll("[aria-label], [placeholder], [title], meta[name='description']").forEach(function (el) {
      if (isSkipped(el)) return;
      var attr = el.tagName === "META" ? "content"
        : el.hasAttribute("aria-label") ? "aria-label"
        : el.hasAttribute("placeholder") ? "placeholder" : "title";
      ["aria-label", "placeholder", "title", "content"].forEach(function (name) {
        if (!el.hasAttribute(name)) return;
        var store = originalAttrs.get(el) || {};
        if (!(name in store)) { store[name] = el.getAttribute(name); originalAttrs.set(el, store); }
        var original = store[name];
        el.setAttribute(name, en && dict[original] ? dict[original] : original);
      });
    });

    var btn = document.querySelector(".lang-toggle");
    if (btn) {
      // على الهاتف الزر مختصر (EN / ع) عشان الهيدر ما يزحمش ولا يتقص
      var narrow = window.matchMedia && window.matchMedia("(max-width:760px)").matches;
      btn.textContent = narrow ? (en ? "ع" : "EN") : (en ? "العربية" : "English");
      btn.setAttribute("aria-label", en ? "التبديل إلى العربية" : "Switch to English");
      btn.setAttribute("lang", en ? "ar" : "en");
    }
  }

  function setLang(lang) {
    try { localStorage.setItem("sciencawy_lang", lang === "en" ? "en" : "ar"); } catch (e) {}
    translateStatic();
    document.dispatchEvent(new CustomEvent("sciencawy:langchange", {
      detail: { lang: currentLang() }
    }));
  }

  window.Sciencawy = {
    config: cfg,
    supabaseReady: Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY),
    apiReady: Boolean(cfg.API_BASE_URL),
    lang: currentLang,
    t: t,
    setLang: setLang,
    session: function () {
      try { return JSON.parse(localStorage.getItem("sciencawy_session") || "null"); }
      catch (e) { return null; }
    },
    saveSession: function (session) {
      if (session) localStorage.setItem("sciencawy_session", JSON.stringify(session));
      else localStorage.removeItem("sciencawy_session");
    },
    // تحديث جلسة Supabase قبل الطلبات المحمية.
    // - جلسة صالحة لسه (expires_at بعد أكثر من دقيقة): ترجع كما هي من غير شبكة.
    // - تجديد ناجح: تحفظ التوكن الجديد وترجّع الجلسة.
    // - refresh token مرفوض (400/401): تمسح الجلسة القديمة وترجّع null.
    // - خطأ شبكة/خادم: ترفض (reject) والجلسة القديمة تفضل محفوظة للمحاولة بها.
    refreshSession: function () {
      var S = window.Sciencawy;
      var session = S.session();
      if (!session || !session.access_token) return Promise.resolve(null);
      if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) return Promise.resolve(session);
      var expiresAt = Number(session.expires_at || 0);
      if (expiresAt && expiresAt * 1000 > Date.now() + 60000) return Promise.resolve(session);
      if (!session.refresh_token) {
        S.saveSession(null);
        return Promise.resolve(null);
      }
      return fetch(cfg.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/token?grant_type=refresh_token", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: cfg.SUPABASE_ANON_KEY },
        body: JSON.stringify({ refresh_token: session.refresh_token })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (r.ok && data.access_token) {
            var fresh = {
              access_token: data.access_token,
              refresh_token: data.refresh_token || session.refresh_token,
              user: data.user || session.user,
              expires_at: data.expires_at ||
                (data.expires_in ? Math.floor(Date.now() / 1000) + Number(data.expires_in) : null)
            };
            S.saveSession(fresh);
            return fresh;
          }
          if (r.status === 400 || r.status === 401) {
            S.saveSession(null);
            return null;
          }
          var err = new Error("refresh " + r.status);
          err.status = r.status;
          throw err;
        });
      });
    },
    escapeHtml: function (value) {
      return String(value == null ? "" : value).replace(/[&<>\"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c];
      });
    },
    // قراءة من جداول Supabase العامة (RLS بيحمي الصفوف غير المنشورة)
    supabaseSelect: function (table, query) {
      var url = cfg.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" + table + "?" + query;
      var headers = { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY };
      var session = window.Sciencawy.session();
      if (session && session.access_token) headers.Authorization = "Bearer " + session.access_token;
      return fetch(url, { headers: headers }).then(function (r) {
        if (!r.ok) throw new Error("supabase " + r.status);
        return r.json();
      });
    },
    localCourse: null,
    localCourseCache: {},
    loadLocalCourse: function (slug) {
      slug = slug || "molecular-biology";
      var lang = currentLang();
      var cache = window.Sciencawy.localCourseCache;
      var key = slug + ":" + lang;
      if (cache[key]) {
        window.Sciencawy.localCourse = cache[key];
        return Promise.resolve(cache[key]);
      }
      return window.Sciencawy.loadCourseRegistry()
        .then(function (courses) {
          var course = courses.filter(function (c) { return c.slug === slug; })[0];
          if (!course) throw new Error("unknown course " + slug);
          var file = lang === "en" && course.data_en ? course.data_en : course.data;
          return fetch(file);
        })
        .then(function (r) { if (!r.ok) throw new Error("local data " + r.status); return r.json(); })
        .then(function (data) {
          cache[key] = data;
          window.Sciencawy.localCourse = data;
          return data;
        });
    },
    _registryPromise: null,
    loadCourseRegistry: function () {
      var S = window.Sciencawy;
      if (!S._registryPromise) {
        S._registryPromise = fetch("data/courses.json")
          .then(function (r) { if (!r.ok) throw new Error("courses " + r.status); return r.json(); })
          .then(function (reg) { return reg.courses || []; })
          .catch(function (err) { S._registryPromise = null; throw err; });
      }
      return S._registryPromise;
    },
    voiceRate: function () {
      var r = parseFloat(localStorage.getItem("sciencawy_voice_rate") || "1");
      return isFinite(r) && r >= 0.6 && r <= 1.6 ? r : 1;
    },
    setVoiceRate: function (r) {
      r = Math.min(1.6, Math.max(0.6, parseFloat(r) || 1));
      try { localStorage.setItem("sciencawy_voice_rate", String(r)); } catch (e) {}
      return r;
    },
    bestVoice: function (en) {
      if (!("speechSynthesis" in window)) return null;
      var prefix = en ? "en" : "ar";
      var scored = speechSynthesis.getVoices().filter(function (v) {
        return v.lang && v.lang.toLowerCase().indexOf(prefix) === 0;
      }).map(function (v) {
        var name = (v.name || "").toLowerCase(), lang = (v.lang || "").toLowerCase(), score = 0;
        if (!en && lang.indexOf("ar-eg") === 0) score += 40;
        if (en && lang.indexOf("en-us") === 0) score += 20;
        if (/natural|neural|premium|enhanced/.test(name)) score += 30;
        if (/google/.test(name)) score += 25;
        if (/microsoft/.test(name)) score += 20;
        if (!v.localService) score += 10;
        if (v.default) score += 5;
        return { v: v, score: score };
      }).sort(function (a, b) { return b.score - a.score; });
      return scored.length ? scored[0].v : null;
    },
    speak: function (text) {
      if (!("speechSynthesis" in window) || !text) return false;
      speechSynthesis.cancel();
      var en = currentLang() === "en";
      var voice = window.Sciencawy.bestVoice(en);
      var rate = window.Sciencawy.voiceRate();
      // تقسيم النص الطويل لجمل حتى لا يقطع المتصفح النطق
      var chunks = String(text).match(/[^.!؟?\n]+[.!؟?]?/g) || [String(text)];
      chunks.forEach(function (chunk) {
        chunk = chunk.trim();
        if (!chunk) return;
        var u = new SpeechSynthesisUtterance(chunk);
        u.lang = en ? "en-US" : "ar-EG";
        if (voice) { u.voice = voice; u.lang = voice.lang; }
        u.rate = rate;
        speechSynthesis.speak(u);
      });
      return true;
    },
    pauseSpeech: function () { if ("speechSynthesis" in window) speechSynthesis.pause(); },
    resumeSpeech: function () { if ("speechSynthesis" in window) speechSynthesis.resume(); },
    stopSpeech: function () { if ("speechSynthesis" in window) speechSynthesis.cancel(); },
    // ---------- تتبع أخطاء الطالب محليًا لكل مقرر ----------
    mistakes: {
      all: function () {
        try { return JSON.parse(localStorage.getItem("sciencawy_mistakes") || "{}"); }
        catch (e) { return {}; }
      },
      save: function (all) {
        try { localStorage.setItem("sciencawy_mistakes", JSON.stringify(all)); } catch (e) {}
      },
      record: function (slug, q, correct) {
        if (!slug || !q || !q.id) return;
        var all = this.all();
        all[slug] = all[slug] || {};
        if (correct) { delete all[slug][q.id]; }
        else {
          var prev = all[slug][q.id] || {};
          all[slug][q.id] = {
            id: q.id, lessonId: q.lessonId || prev.lessonId || "",
            question: q.question || prev.question || "",
            choices: q.choices || prev.choices || [],
            correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : prev.correctIndex,
            explanation: q.explanation || prev.explanation || "",
            type: q.type || prev.type || "mcq",
            count: (prev.count || 0) + 1, last: Date.now()
          };
        }
        this.save(all);
      },
      list: function (slug) {
        var all = this.all();
        if (slug) return Object.values(all[slug] || {});
        return all;
      },
      count: function (slug) { return this.list(slug).length; },
      clear: function (slug, id) {
        var all = this.all();
        if (all[slug]) { if (id) delete all[slug][id]; else delete all[slug]; }
        this.save(all);
      }
    },
    showNotice: function (message) {
      document.querySelectorAll("[data-service-notice]").forEach(function (el) {
        el.hidden = false;
        el.textContent = message;
      });
    }
  };

  // زر تبديل اللغة في الهيدر بكل الصفحات
  var headerInner = document.querySelector(".header-inner");
  if (headerInner && !headerInner.querySelector(".lang-toggle")) {
    var langBtn = document.createElement("button");
    langBtn.type = "button";
    langBtn.className = "lang-toggle";
    langBtn.addEventListener("click", function () {
      setLang(currentLang() === "en" ? "ar" : "en");
    });
    var navToggle = headerInner.querySelector(".nav-toggle");
    if (navToggle) headerInner.insertBefore(langBtn, navToggle);
    else headerInner.appendChild(langBtn);
  }

  // لو ملف القاموس مش محمّل في الصفحة (زي صفحة المساعد) حمّله ثم طبّق اللغة
  if (window.SCIENCAWY_I18N) {
    translateStatic();
  } else {
    var script = document.createElement("script");
    script.src = "assets/js/i18n.js";
    script.onload = translateStatic;
    document.head.appendChild(script);
    document.documentElement.lang = currentLang() === "en" ? "en" : "ar";
    document.documentElement.dir = currentLang() === "en" ? "ltr" : "rtl";
    translateStatic();
  }

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }


  // تنقل سفلي للموبايل: نفس روابط الهيدر الأساسية بأيقونات
  var BOTTOM_LINKS = [
    ["index.html", "الرئيسية", "Home", '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/>'],
    ["courses.html", "المقررات", "Courses", '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>'],
    ["exam.html", "امتحان", "Exam", '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>'],
    ["plan.html", "خطة", "Plan", '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>'],
    ["assistant.html", "المساعد", "Assistant", '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>']
  ];
  function buildBottomNav() {
    var old = document.querySelector(".bottom-nav");
    if (old) old.remove();
    var navEl = document.querySelector(".main-nav");
    if (!navEl) return;
    var bar = document.createElement("nav");
    bar.className = "bottom-nav";
    bar.setAttribute("aria-label", navEl.getAttribute("aria-label") || "");
    BOTTOM_LINKS.forEach(function (item) {
      var src = navEl.querySelector('a[href="' + item[0] + '"]');
      if (!src) return;
      var a = document.createElement("a");
      a.href = item[0];
      if (src.hasAttribute("aria-current")) a.setAttribute("aria-current", "page");
      a.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
        'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + item[3] + "</svg><span></span>";
      a.querySelector("span").textContent = t(item[1], item[2]);
      bar.appendChild(a);
    });
    document.body.appendChild(bar);
  }
  buildBottomNav();
  document.addEventListener("sciencawy:langchange", buildBottomNav);
  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(translateStatic, 150);
  });

  // نموذج رأي/اهتمام الطلاب: محلي بالكامل، بينسخ ملخص بس
  var form = document.querySelector("#interest-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var missing = t("مش محدد", "Not specified");
      var lines = [
        t("رأيي في موقع ساينساوي", "My feedback on Sciencawy"),
        t("المقرر اللي محتاجه: ", "Course I need: ") + (String(data.get("course") || "").trim() || missing),
        t("الفرقة / القسم: ", "Year / Department: ") + (String(data.get("cohort") || "").trim() || missing),
        t("الاستعداد للدفع لمقررات بعد تجربة المحتوى: ", "Willing to pay for courses after trying the content: ") +
          (String(data.get("payment") || "").trim() || missing),
        t("أهم ميزة محتاجها: ", "Feature I need most: ") + (String(data.get("feature") || "").trim() || missing)
      ];
      var notes = String(data.get("notes") || "").trim();
      if (notes) lines.push(t("ملاحظات: ", "Notes: ") + notes);
      copyText(lines.join("\n"), document.querySelector("#form-status"));
    });
  }

  window.Sciencawy.copyText = copyText;
  function copyText(text, status) {
    function done() {
      if (status) status.textContent = t(
        "اتنسخ الملخص. الصقه في الرسالة اللي هتبعتها لنا.",
        "Summary copied. Paste it into the message you send us.");
    }
    function fallback() {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); done(); }
      catch (e) { if (status) status.textContent = text; }
      area.remove();
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }
})();

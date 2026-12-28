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
    "[data-flashcards], [data-published-courses], [data-exam], [data-plan], [data-progress-page], [data-admin-students], [data-status-page], .header-tools, .search-overlay, .install-banner, #quiz-filter, #lesson-filter, #difficulty-filter, #type-filter, #source-filter, #exam-course, #plan-course";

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

    // ---------- مشاركة + ترتيب المقررات حسب فرقة الطالب وقسمه ----------
    share: function (title, text, url) {
      var data = { title: title, text: text, url: url };
      if (navigator.share) return navigator.share(data).then(function(){return "shared";}).catch(function(){return "cancelled";});
      var full = text + " " + url;
      if (navigator.clipboard && navigator.clipboard.writeText)
        return navigator.clipboard.writeText(full).then(function(){return "copied";}).catch(function(){return "failed";});
      window.open("https://wa.me/?text=" + encodeURIComponent(full), "_blank");
      return Promise.resolve("whatsapp");
    },
    courseMeta: {
      "molecular-biology": { year: "الفرقة الثانية", depts: ["علم الحيوان","الميكروبيولوجي","الكيمياء الحيوية","البيوتكنولوجي","الوراثة","شعبة عامة"] },
      "entomology-2": { year: "الفرقة الثانية", depts: ["علم الحيوان","علم الحشرات","شعبة عامة"] },
      "invertebrates-2": { year: "الفرقة الثانية", depts: ["علم الحيوان","شعبة عامة"] },
      "plant-physiology-2": { year: "الفرقة الثانية", depts: ["علم النبات","شعبة عامة"] },
      "tissue-culture-2": { year: "الفرقة الثانية", depts: ["علم النبات","البيوتكنولوجي","شعبة عامة"] },
      "genetics-2": { year: "الفرقة الثانية", depts: ["علم الحيوان","علم النبات","الوراثة","الميكروبيولوجي","شعبة عامة"] },
      "vertebrates-2": { year: "الفرقة الثانية", depts: ["علم الحيوان","شعبة عامة"] },
      "bacteriology-2": { year: "الفرقة الثانية", depts: ["الميكروبيولوجي","علم النبات","علم الحيوان","شعبة عامة"] },
      "physical-chemistry-2": { year: "الفرقة الثانية", depts: ["الكيمياء","الكيمياء الفيزيائية","شعبة عامة"] },
      "organic-chemistry-2": { year: "الفرقة الثانية", depts: ["الكيمياء","الكيمياء العضوية","شعبة عامة"] },
      "microbial-toxins": { year: "الفرقة الثالثة", depts: ["الميكروبيولوجي","الكيمياء الحيوية","شعبة عامة"] },
      "industrial-biotechnology": { year: "الفرقة الثالثة", depts: ["البيوتكنولوجي","الميكروبيولوجي","الكيمياء الحيوية","شعبة عامة"] }
    },
    studentProfile: function () {
      try {
        var session = JSON.parse(localStorage.getItem("sciencawy_session") || "null");
        var uid = session && session.user && session.user.id;
        if (!uid) return null;
        var cached = JSON.parse(localStorage.getItem("sciencawy_profile_" + uid) || "null");
        return cached && cached.profile ? cached.profile : null;
      } catch (e) { return null; }
    },
    courseScore: function (slug, profile) {
      var meta = this.courseMeta[slug]; if (!meta || !profile) return 0;
      var score = 0;
      if (profile.academic_year && profile.academic_year === meta.year) score += 2;
      var dept = profile.department_other || profile.department || "";
      if (dept && meta.depts.some(function(d){ return dept.indexOf(d) !== -1 || d.indexOf(dept) !== -1; })) score += 3;
      return score;
    },
    sortCoursesForStudent: function (courses) {
      var profile = this.studentProfile(); var self = this;
      if (!profile) return courses.slice();
      return courses.map(function(c,i){ return {c:c,i:i,s:self.courseScore(c.slug,profile)}; })
        .sort(function(a,b){ return b.s-a.s || a.i-b.i; }).map(function(x){ return x.c; });
    },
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
        if (!slug || !q || !q.id) return null;
        var all = this.all();
        all[slug] = all[slug] || {};
        var prev = all[slug][q.id];
        if (correct) {
          if (!prev) return { mastered: true, streak: 0 };
          var streak = (prev.streak || 0) + 1;
          if (streak >= 3) {
            delete all[slug][q.id];
            this.save(all);
            return { mastered: true, streak: streak };
          }
          var intervals = [4 * 3600e3, 24 * 3600e3, 3 * 24 * 3600e3];
          prev.streak = streak;
          prev.due = Date.now() + intervals[Math.min(streak - 1, intervals.length - 1)];
          prev.last = Date.now();
          this.save(all);
          return { mastered: false, streak: streak, due: prev.due };
        }
        prev = prev || {};
        all[slug][q.id] = {
          id: q.id, lessonId: q.lessonId || prev.lessonId || "",
          question: q.question || prev.question || "",
          choices: q.choices || prev.choices || [],
          correctIndex: typeof q.correctIndex === "number" ? q.correctIndex : prev.correctIndex,
          explanation: q.explanation || prev.explanation || "",
          type: q.type || prev.type || "mcq",
          count: (prev.count || 0) + 1, last: Date.now(), streak: 0, due: Date.now()
        };
        this.save(all);
        return { mastered: false, streak: 0, due: all[slug][q.id].due };
      },
      dueCount: function (slug) {
        var now = Date.now();
        return this.list(slug).filter(function (m) { return !m.due || m.due <= now; }).length;
      },
      list: function (slug) {
        var all = this.all();
        if (slug) return Object.values(all[slug] || {}).sort(function (a, b) {
          return (a.due || 0) - (b.due || 0);
        });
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
    var more = nav.querySelector(".nav-more");
    var moreBtn = nav.querySelector(".nav-more-btn");
    if (more && moreBtn) {
      moreBtn.addEventListener("click", function (event) {
        event.stopPropagation();
        var open = more.classList.toggle("open");
        moreBtn.setAttribute("aria-expanded", String(open));
      });
      document.addEventListener("click", function (event) {
        if (!more.contains(event.target)) {
          more.classList.remove("open");
          moreBtn.setAttribute("aria-expanded", "false");
        }
      });
    }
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
  // زر الهيدر الأخضر: للزائر «دخول»، وللمسجل «لوحة الطالب».
  // الإدارة بالإيميلين ليها كمان زر «لوحة الإدارة» جنبه للتنقل بين اللوحتين،
  // والطالب العادي لوحة الطالب بس.
  function updateNavLogin() {
    var btn = document.querySelector(".nav-login");
    if (!btn) return;
    var session = window.Sciencawy.session();
    var loggedIn = Boolean(session && session.access_token);
    btn.textContent = loggedIn ? t("لوحة الطالب", "Student Dashboard") : t("دخول", "Login");
    // زر تسجيل الدخول بجوجل للزائر بس، يتشال من عند المسجل في كل مكان
    document.querySelectorAll(".courses-login-cta, .hero-google, a.btn-google[href='login.html']")
      .forEach(function (el) { el.style.display = loggedIn ? "none" : ""; });
    btn.href = loggedIn ? "progress.html" : "login.html";
    var page = location.pathname.split("/").pop() || "index.html";
    if ((loggedIn && page === "progress.html") || (!loggedIn && page === "login.html"))
      btn.setAttribute("aria-current", "page");
    else btn.removeAttribute("aria-current");
    var guard = window.SciencawyGuard;
    var isAdmin = Boolean(loggedIn && session.user && guard && guard.isAdminEmail &&
      guard.isAdminEmail(session.user.email));
    var adminBtn = document.querySelector(".nav-admin");
    if (isAdmin && !adminBtn) {
      adminBtn = document.createElement("a");
      adminBtn.className = "nav-admin";
      adminBtn.href = "admin.html";
      btn.parentNode.insertBefore(adminBtn, btn.nextSibling);
    }
    if (adminBtn) {
      if (!isAdmin) { adminBtn.remove(); }
      else {
        adminBtn.textContent = t("لوحة الإدارة", "Admin Dashboard");
        if (page === "admin.html") adminBtn.setAttribute("aria-current", "page");
        else adminBtn.removeAttribute("aria-current");
      }
    }
  }
  updateNavLogin();
  document.addEventListener("sciencawy:langchange", updateNavLogin);

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(translateStatic, 150);
  });

  // نموذج رأي/اهتمام الطلاب: إرسال حقيقي للإدارة.
  // الطريق الأساسي: خدمة الـWorker (POST /feedback) بتحقق وحد معدل.
  // ملحوظة أمان 2026-12-26: الـWorker الحي لسه ما اتنشرش بتحديث /feedback
  // (بيرد 404)، فالبديل المؤقت إدخال مباشر في جدول feedback علشان رأي
  // الطالب ما يضيعش. أول ما الـWorker يتنشر: احذف directInsert وشغّل
  // supabase/upgrade-security-2026-12-26.sql لسد تجاوز حدود المعدل.
  var form = document.querySelector("#interest-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var status = document.querySelector("#form-status");
      var button = form.querySelector("button[type=submit]");
      var data = new FormData(form);
      if (String(data.get("website") || "").trim()) return; // مصيدة سبام
      var payload = {
        course: String(data.get("course") || "").trim().slice(0, 120),
        cohort: String(data.get("cohort") || "").trim().slice(0, 120),
        payment: String(data.get("payment") || "").trim().slice(0, 80),
        feature: String(data.get("feature") || "").trim().slice(0, 80),
        notes: String(data.get("notes") || "").trim().slice(0, 1000),
        website: "",
        lang: currentLang()
      };
      if (!payload.course && !payload.notes) {
        if (status) status.textContent = t(
          "اكتب اسم المقرر اللي محتاجه الأول.",
          "Type the course you need first.");
        return;
      }
      try {
        var last = Number(localStorage.getItem("sciencawy_feedback_last") || 0);
        if (Date.now() - last < 60000) {
          if (status) status.textContent = t(
            "رأيك اتبعت من شوية. استنى دقيقة لو عايز تبعت رأي تاني.",
            "Your feedback was just sent. Wait a minute to send another.");
          return;
        }
      } catch (e) {}
      if (button) button.disabled = true;
      if (status) status.textContent = t("بنبعت رأيك…", "Sending your feedback…");

      function sent() {
        try { localStorage.setItem("sciencawy_feedback_last", String(Date.now())); } catch (e) {}
        form.reset();
        if (status) status.textContent = t(
          "وصلنا رأيك، شكرًا ليك. هنرتّب المقررات الجاية حسب طلب الطلاب.",
          "We received your feedback, thank you. Upcoming courses will be prioritized by student demand.");
        if (button) button.disabled = false;
      }
      function failed(message) {
        if (status) status.textContent = message || t(
          "مش قادرين نبعت رأيك دلوقتي. حاول تاني بعد شوية.",
          "We could not send your feedback right now. Try again in a bit.");
        if (button) button.disabled = false;
      }
      function directInsert() {
        if (!cfg.SUPABASE_URL || !cfg.SUPABASE_ANON_KEY) { failed(); return; }
        fetch(cfg.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/feedback", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            apikey: cfg.SUPABASE_ANON_KEY,
            Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY,
            Prefer: "return=minimal"
          },
          body: JSON.stringify({
            user_id: null,
            message: JSON.stringify({
              v: 1, type: "opinion",
              course: payload.course, cohort: payload.cohort,
              payment: payload.payment, feature: payload.feature,
              notes: payload.notes, lang: payload.lang,
              ip: null, read: false, via: "direct"
            })
          })
        }).then(function (r) { if (r.ok) sent(); else failed(); })
          .catch(function () { failed(); });
      }
      if (cfg.API_BASE_URL) {
        fetch(cfg.API_BASE_URL.replace(/\/$/, "") + "/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        }).then(function (r) {
          if (r.ok) { sent(); return; }
          if (r.status === 404 || r.status >= 500) { directInsert(); return; }
          r.json().catch(function () { return {}; }).then(function (d) {
            failed(d.detail || null);
          });
        }).catch(directInsert);
      } else {
        directInsert();
      }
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

/* بحث المقررات في الرئيسية: يفلتر فهرس المقررات أثناء الكتابة */
(function () {
  var input = document.getElementById("course-search");
  if (!input) return;
  var rows = Array.prototype.slice.call(document.querySelectorAll(".course-index .index-row"));
  var status = document.getElementById("course-search-status");
  input.addEventListener("input", function () {
    var q = input.value.trim().toLowerCase();
    var shown = 0;
    rows.forEach(function (row) {
      var hit = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
      (row.closest(".course-row-wrap") || row).style.display = hit ? "" : "none";
      if (hit) shown++;
    });
    if (status) status.textContent = q && !shown
      ? (window.Sciencawy && window.Sciencawy.lang() === "en" ? "No course matches your search." : "مفيش مقرر مطابق لبحثك.")
      : "";
  });
})();

/* زر «أضفها للوحتي» جنب كل مقرر في الرئيسية وصفحة المقررات:
   بيضيف المادة لمواد لوحة الطالب من غير ما يشيل اللي قبلها،
   ولو مضافة يبان «في لوحتي». */
(function () {
  var S = window.Sciencawy;
  if (!S) return;
  function dashboardSlugs() {
    try {
      var v = JSON.parse(localStorage.getItem("sciencawy_dashboard_courses") || "null");
      if (v && Array.isArray(v.slugs)) return v.slugs;
      // ترحيل الاختيار القديم (مادة واحدة) لقائمة المواد
      var old = JSON.parse(localStorage.getItem("sciencawy_dashboard_course") || "null");
      return old && old.slug ? [old.slug] : [];
    } catch (e) { return []; }
  }
  function saveDashboardSlugs(slugs) {
    try { localStorage.setItem("sciencawy_dashboard_courses",
      JSON.stringify({ slugs: slugs, at: Date.now() })); } catch (e) {}
  }
  function label(btn) {
    var added = dashboardSlugs().indexOf(btn.dataset.addDashboard) !== -1;
    btn.classList.toggle("is-added", added);
    btn.setAttribute("aria-pressed", added ? "true" : "false");
    btn.textContent = added ? S.t("✓ في لوحتي", "✓ On my dashboard")
      : S.t("＋ أضفها للوحتي", "＋ Add to my dashboard");
    btn.title = added ? S.t("المادة دي في لوحتك، دوس عشان تفتح اللوحة", "This course is on your dashboard — tap to open it")
      : S.t("خلي المادة دي تظهر في لوحة الطالب", "Show this course on your student dashboard");
  }
  function makeBtn(slug) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn btn-secondary add-dashboard-btn";
    btn.dataset.addDashboard = slug;
    label(btn);
    return btn;
  }
  function slugOf(a) {
    var m = /[?&]slug=([^&#]+)/.exec(a.getAttribute("href") || "");
    return m ? decodeURIComponent(m[1]) : null;
  }
  function decorate() {
    document.querySelectorAll('.index-row[href*="course.html?slug="]').forEach(function (row) {
      if (row.parentElement.classList.contains("course-row-wrap")) return;
      var slug = slugOf(row); if (!slug) return;
      var wrap = document.createElement("div");
      wrap.className = "course-row-wrap";
      row.parentNode.insertBefore(wrap, row);
      wrap.appendChild(row);
      wrap.appendChild(makeBtn(slug));
    });
    document.querySelectorAll('.course-card a.btn[href*="course.html?slug="]').forEach(function (a) {
      if (a.parentElement.classList.contains("course-card-actions")) return;
      var slug = slugOf(a); if (!slug) return;
      var actions = document.createElement("div");
      actions.className = "course-card-actions";
      a.parentNode.insertBefore(actions, a);
      actions.appendChild(a);
      actions.appendChild(makeBtn(slug));
    });
    document.querySelectorAll("[data-add-dashboard]").forEach(label);
  }
  document.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-add-dashboard]");
    if (!btn) return;
    var slug = btn.dataset.addDashboard;
    var slugs = dashboardSlugs();
    if (slugs.indexOf(slug) !== -1) { location.href = "progress.html?slug=" + slug; return; }
    slugs.push(slug);
    saveDashboardSlugs(slugs);
    document.querySelectorAll("[data-add-dashboard]").forEach(label);
  });
  decorate();
  document.addEventListener("sciencawy:langchange", decorate);
  // كروت المقررات الديناميكية بتوصل بعد التحميل
  if (window.MutationObserver) {
    var timer;
    new MutationObserver(function () {
      clearTimeout(timer); timer = setTimeout(decorate, 60);
    }).observe(document.body, { childList: true, subtree: true });
  }
})();

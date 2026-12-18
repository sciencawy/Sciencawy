// ساينساوي — ميزات الموقع: بحث موحد، وضع ليلي، حجم خط، مفضلة،
// رجوع لآخر مكان، بلاغ خطأ، وتثبيت كتطبيق (PWA).
(function () {
  "use strict";
  var S = window.Sciencawy;
  if (!S) return;
  var t = S.t, esc = S.escapeHtml;

  function store(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key) || "null"); return v == null ? fallback : v; }
    catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) {}
  }

  // ---------- الوضع الليلي ----------
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#10201a" : "#17604a");
    document.querySelectorAll(".theme-toggle").forEach(function (btn) {
      var label = btn.querySelector("[data-theme-label]");
      if (label) label.textContent = theme === "dark" ? t("نهاري", "Light") : t("ليلي", "Dark");
      else btn.textContent = theme === "dark" ? "☀" : "☾";
      btn.setAttribute("aria-label", theme === "dark"
        ? t("الوضع النهاري", "Light mode") : t("الوضع الليلي", "Dark mode"));
      btn.setAttribute("aria-pressed", String(theme === "dark"));
    });
  }
  function initTheme() {
    var saved = null;
    try { saved = localStorage.getItem("sciencawy_theme"); } catch (e) {}
    var theme = saved === "dark" || saved === "light" ? saved
      : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    applyTheme(theme);
    return theme;
  }
  S.toggleTheme = function () {
    var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    try { localStorage.setItem("sciencawy_theme", next); } catch (e) {}
    applyTheme(next);
    return next;
  };


  try { localStorage.removeItem("sciencawy_font_scale"); } catch (e) {}

  // ---------- المفضلة ----------
  S.favorites = {
    all: function () { return store("sciencawy_favorites", []); },
    key: function (kind, slug, id) { return kind + ":" + slug + ":" + id; },
    has: function (kind, slug, id) {
      var k = this.key(kind, slug, id);
      return this.all().some(function (f) { return f.key === k; });
    },
    toggle: function (item) {
      var list = this.all();
      var k = this.key(item.kind, item.slug, item.id);
      var exists = list.some(function (f) { return f.key === k; });
      list = exists ? list.filter(function (f) { return f.key !== k; })
        : [{ key: k, kind: item.kind, slug: item.slug, id: item.id,
             title: item.title || "", href: item.href || "", ts: Date.now() }].concat(list);
      save("sciencawy_favorites", list.slice(0, 200));
      return !exists;
    },
    remove: function (key) {
      save("sciencawy_favorites", this.all().filter(function (f) { return f.key !== key; }));
    },
    starHtml: function (kind, slug, id, title, href) {
      var on = this.has(kind, slug, id);
      return '<button type="button" class="fav-star' + (on ? " on" : "") + '" data-fav ' +
        'data-fav-kind="' + esc(kind) + '" data-fav-slug="' + esc(slug) + '" data-fav-id="' + esc(id) +
        '" data-fav-title="' + esc(title || "") + '" data-fav-href="' + esc(href || "") +
        '" aria-pressed="' + on + '" aria-label="' +
        esc(on ? t("شيل من المفضلة", "Remove from favorites") : t("ضيف للمفضلة", "Add to favorites")) +
        '" title="' + esc(t("المفضلة", "Favorite")) + '">' + (on ? "★" : "☆") + "</button>";
    }
  };
  document.addEventListener("click", function (event) {
    var btn = event.target.closest && event.target.closest("[data-fav]");
    if (!btn) return;
    event.preventDefault(); event.stopPropagation();
    var on = S.favorites.toggle({
      kind: btn.dataset.favKind, slug: btn.dataset.favSlug, id: btn.dataset.favId,
      title: btn.dataset.favTitle, href: btn.dataset.favHref
    });
    btn.classList.toggle("on", on);
    btn.textContent = on ? "★" : "☆";
    btn.setAttribute("aria-pressed", String(on));
    btn.setAttribute("aria-label", on ? t("شيل من المفضلة", "Remove from favorites")
                                      : t("ضيف للمفضلة", "Add to favorites"));
    document.dispatchEvent(new CustomEvent("sciencawy:favchange"));
  }, true);

  // ---------- رجوع لآخر مكان ----------
  S.rememberPlace = function (href, title, kind) {
    if (!href || /index\.html$/.test(href)) return;
    save("sciencawy_last_place", { href: href, title: title || document.title, kind: kind || "page", ts: Date.now() });
  };
  S.lastPlace = function () { return store("sciencawy_last_place", null); };

  // ---------- بلاغ خطأ بضغطة واحدة ----------
  S.reportError = function (payload, btn) {
    var done = function (msg) {
      if (btn) { btn.disabled = true; btn.textContent = msg; }
    };
    var localSave = function () {
      var queue = store("sciencawy_error_reports_local", []);
      queue.push({ slug: payload.slug || "", question: payload.question || "",
                   answer: payload.answer || "", ts: Date.now() });
      save("sciencawy_error_reports_local", queue.slice(-50));
      done(t("اتحفظ البلاغ على جهازك، هيتبعت لما الخدمة ترجع",
             "Report saved on your device; it will be sent when the service is back"));
    };
    if (!S.config.API_BASE_URL) { localSave(); return Promise.resolve(false); }
    if (btn) { btn.disabled = true; btn.textContent = t("بيتبعت…", "Sending…"); }
    return S.refreshSession().catch(function () { return S.session(); }).then(function (session) {
      var headers = { "Content-Type": "application/json" };
      if (session && session.access_token) headers.Authorization = "Bearer " + session.access_token;
      return fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/error-reports", {
        method: "POST", headers: headers,
        body: JSON.stringify({
          course_slug: payload.slug || "",
          question: String(payload.question || "").slice(0, 2000),
          answer: String(payload.answer || "").slice(0, 4000)
        })
      });
    }).then(function (r) {
      if (!r.ok) throw new Error("report " + r.status);
      done(t("وصل البلاغ، شكرًا", "Report sent, thank you"));
      return true;
    }).catch(function () { localSave(); return false; });
  };
  S.reportBtnHtml = function (slug, question) {
    return '<button type="button" class="report-btn" data-report data-report-slug="' + esc(slug) +
      '" data-report-q="' + esc(String(question || "").slice(0, 500)) + '">' +
      esc(t("بلّغ عن خطأ", "Report an error")) + "</button>";
  };
  document.addEventListener("click", function (event) {
    var btn = event.target.closest && event.target.closest("[data-report]");
    if (!btn || btn.disabled) return;
    S.reportError({ slug: btn.dataset.reportSlug, question: btn.dataset.reportQ,
                    answer: t("بلاغ من سؤال في الموقع", "Report from a site question") }, btn);
  });

  // ---------- بحث موحد ----------
  function normalize(text) {
    return String(text || "").toLowerCase()
      .replace(/[ً-ٰٟ]/g, "").replace(/إ|أ|آ/g, "ا").replace(/ة/g, "ه")
      .replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").trim();
  }
  var searchIndex = null, searchLoading = null;
  function buildIndex() {
    if (searchIndex) return Promise.resolve(searchIndex);
    if (searchLoading) return searchLoading;
    searchLoading = S.loadCourseRegistry().then(function (courses) {
      return Promise.all(courses.map(function (c) {
        return S.loadLocalCourse(c.slug).then(function (data) {
          return { slug: c.slug, title: S.lang() === "en" && c.title_en ? c.title_en : c.title, data: data };
        }).catch(function () { return null; });
      }));
    }).then(function (loaded) {
      var items = [];
      loaded.filter(Boolean).forEach(function (entry) {
        var d = entry.data;
        (d.lessons || []).forEach(function (l) {
          items.push({ kind: "lesson", slug: entry.slug, course: entry.title, id: l.id,
            title: l.title, text: normalize(l.title + " " + (l.keywords || "") + " " + (l.objective || "") + " " + (l.summary || "")),
            href: "course.html?slug=" + entry.slug + "#lesson-" + l.id });
        });
        (d.questions || []).forEach(function (q) {
          items.push({ kind: "question", slug: entry.slug, course: entry.title, id: q.id,
            title: q.question, text: normalize(q.question + " " + (q.topic || "")),
            href: "questions.html?slug=" + entry.slug + "&q=" + encodeURIComponent(q.id) });
        });
        (d.flashcards || []).forEach(function (c) {
          items.push({ kind: "flashcard", slug: entry.slug, course: entry.title, id: c.id,
            title: c.front, text: normalize(c.front + " " + c.back),
            href: "flashcards.html?slug=" + entry.slug + "&card=" + encodeURIComponent(c.id) });
        });
      });
      searchIndex = items;
      return items;
    });
    return searchLoading;
  }
  S.searchSite = function (query) {
    var q = normalize(query);
    if (q.length < 2) return Promise.resolve([]);
    return buildIndex().then(function (items) {
      return items.filter(function (i) { return i.text.indexOf(q) !== -1; })
        .sort(function (a, b) {
          var order = { lesson: 0, question: 1, flashcard: 2 };
          return order[a.kind] - order[b.kind];
        });
    });
  };
  document.addEventListener("sciencawy:langchange", function () {
    searchIndex = null; searchLoading = null; buildHeaderTools(); buildFooterTools(); renderContinueCard();
  });

  function openSearch() {
    var old = document.querySelector(".search-overlay");
    if (old) { old.remove(); return; }
    var overlay = document.createElement("div");
    overlay.className = "search-overlay";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-label", t("بحث في الموقع", "Search the site"));
    overlay.innerHTML = '<div class="search-box">' +
      '<div class="search-head"><input type="search" class="search-input" placeholder="' +
      esc(t("دوّر في الدروس والأسئلة والبطاقات…", "Search lessons, questions and flashcards…")) +
      '" aria-label="' + esc(t("بحث", "Search")) + '">' +
      '<button type="button" class="search-close" aria-label="' + esc(t("إغلاق", "Close")) + '">×</button></div>' +
      '<div class="search-results"><p class="form-note">' +
      esc(t("اكتب كلمتين على الأقل وهنبحث في المقررين.", "Type at least two characters and we will search both courses.")) +
      "</p></div></div>";
    document.body.appendChild(overlay);
    var input = overlay.querySelector(".search-input");
    var results = overlay.querySelector(".search-results");
    input.focus();
    overlay.querySelector(".search-close").addEventListener("click", function () { overlay.remove(); });
    overlay.addEventListener("click", function (e) { if (e.target === overlay) overlay.remove(); });
    document.addEventListener("keydown", function escKey(e) {
      if (e.key === "Escape") { overlay.remove(); document.removeEventListener("keydown", escKey); }
    });
    var timer = null;
    input.addEventListener("input", function () {
      clearTimeout(timer);
      timer = setTimeout(function () {
        var q = input.value.trim();
        if (q.length < 2) return;
        results.innerHTML = '<p class="form-note">' + esc(t("بنبحث…", "Searching…")) + "</p>";
        S.searchSite(q).then(function (found) {
          if (!found.length) {
            results.innerHTML = '<p class="form-note">' +
              esc(t("مفيش نتيجة مطابقة. جرّب كلمة أبسط.", "No matching result. Try a simpler word.")) + "</p>";
            return;
          }
          var groups = { lesson: [], question: [], flashcard: [] };
          found.forEach(function (i) { if (groups[i.kind].length < 8) groups[i.kind].push(i); });
          var labels = { lesson: t("دروس", "Lessons"), question: t("أسئلة", "Questions"),
                         flashcard: t("بطاقات", "Flashcards") };
          results.innerHTML = Object.keys(groups).filter(function (k) { return groups[k].length; })
            .map(function (k) {
              return '<h3 class="search-group">' + esc(labels[k]) + "</h3>" + groups[k].map(function (i) {
                return '<a class="search-hit" href="' + esc(i.href) + '"><strong>' + esc(i.title) +
                  "</strong><small>" + esc(i.course) + "</small></a>";
              }).join("");
            }).join("");
        }).catch(function () {
          results.innerHTML = '<p class="form-note">' +
            esc(t("البحث مش متاح دلوقتي.", "Search is not available right now.")) + "</p>";
        });
      }, 220);
    });
  }

  // ---------- أدوات الهيدر ----------
  function buildHeaderTools() {
    var headerInner = document.querySelector(".header-inner");
    if (!headerInner) return;
    var old = headerInner.querySelector(".header-tools");
    if (old) old.remove();
    var tools = document.createElement("div");
    tools.className = "header-tools";
    tools.innerHTML =
      '<button type="button" class="tool-btn search-btn" aria-label="' + esc(t("بحث في الموقع", "Search the site")) +
        '" title="' + esc(t("بحث", "Search")) + '">⌕</button>' +
      '<button type="button" class="tool-btn theme-toggle" aria-label="' + esc(t("الوضع الليلي", "Dark mode")) + '">☾</button>';
    var langBtn = headerInner.querySelector(".lang-toggle");
    var navToggle = headerInner.querySelector(".nav-toggle");
    if (langBtn) headerInner.insertBefore(tools, langBtn);
    else if (navToggle) headerInner.insertBefore(tools, navToggle);
    else headerInner.appendChild(tools);
    tools.querySelector(".search-btn").addEventListener("click", openSearch);
    tools.querySelector(".theme-toggle").addEventListener("click", S.toggleTheme);
    applyTheme(document.documentElement.getAttribute("data-theme") || initTheme());
  }

  // ---------- أدوات التذييل المدمجة (من غير تكرار روابط الهيدر) ----------
  function buildFooterTools() {
    var footer = document.querySelector(".footer-compact");
    if (!footer) return;
    var old = footer.querySelector(".footer-tools");
    if (old) old.remove();
    var tools = document.createElement("div");
    tools.className = "footer-tools";
    tools.setAttribute("aria-label", t("أدوات سريعة", "Quick tools"));
    tools.innerHTML =
      '<button type="button" class="footer-tool footer-search">⌕ <span>' + esc(t("بحث", "Search")) + "</span></button>" +
      '<button type="button" class="footer-tool theme-toggle">☾ <span data-theme-label>' + esc(t("ليلي", "Dark")) + "</span></button>" +
      '<button type="button" class="footer-tool footer-lang">' + esc(S.lang() === "en" ? "العربية" : "English") + "</button>" +
      '<button type="button" class="footer-tool footer-install">⤓ <span>' + esc(t("تثبيت التطبيق", "Install app")) + "</span></button>";
    var copy = footer.querySelector(".footer-copy");
    if (copy) footer.insertBefore(tools, copy); else footer.appendChild(tools);
    tools.querySelector(".footer-search").addEventListener("click", openSearch);
    tools.querySelector(".theme-toggle").addEventListener("click", S.toggleTheme);
    tools.querySelector(".footer-lang").addEventListener("click", function () {
      S.setLang(S.lang() === "en" ? "ar" : "en");
    });
    tools.querySelector(".footer-install").addEventListener("click", function () {
      var btn = this;
      if (deferredPrompt) {
        deferredPrompt.prompt();
        deferredPrompt.userChoice.then(function () { deferredPrompt = null; });
      } else {
        btn.querySelector("span").textContent =
          t("من قائمة المتصفح: تثبيت التطبيق", "Browser menu: Install app");
      }
    });
    applyTheme(document.documentElement.getAttribute("data-theme") || initTheme());
  }

  // ---------- بطاقة «كمّل من حيث وقفت» في الرئيسية ----------
  function renderContinueCard() {
    var main = document.querySelector("main#main");
    var page = location.pathname.split("/").pop() || "index.html";
    if (!main || (page !== "index.html" && page !== "")) return;
    var old = main.querySelector(".continue-card");
    if (old) old.remove();
    var last = S.lastPlace();
    if (!last || !last.href) return;
    var card = document.createElement("section");
    card.className = "section continue-wrap";
    card.innerHTML = '<div class="container"><a class="continue-card" href="' + esc(last.href) + '">' +
      '<span class="continue-kicker">' + esc(t("كمّل من حيث وقفت", "Continue where you left off")) + "</span>" +
      "<strong>" + esc(last.title || last.href) + "</strong>" +
      '<span class="text-link">' + esc(t("كمّل ←", "Continue →")) + "</span></a></div>";
    main.insertBefore(card, main.firstChild);
  }

  // ---------- PWA: تثبيت كتطبيق ----------
  var deferredPrompt = null;
  window.addEventListener("beforeinstallprompt", function (e) {
    e.preventDefault();
    deferredPrompt = e;
    showInstallBanner();
  });
  function showInstallBanner() {
    if (document.querySelector(".install-banner")) return;
    try { if (localStorage.getItem("sciencawy_install_dismissed")) return; } catch (e) {}
    var bar = document.createElement("div");
    bar.className = "install-banner";
    bar.innerHTML = "<span>" + esc(t("ثبّت ساينساوي كتطبيق على موبايلك",
      "Install Sciencawy as an app on your phone")) + "</span>" +
      '<button type="button" class="btn btn-primary install-btn">' + esc(t("تثبيت", "Install")) + "</button>" +
      '<button type="button" class="install-close" aria-label="' + esc(t("إغلاق", "Close")) + '">×</button>';
    document.body.appendChild(bar);
    bar.querySelector(".install-btn").addEventListener("click", function () {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function () { deferredPrompt = null; bar.remove(); });
    });
    bar.querySelector(".install-close").addEventListener("click", function () {
      try { localStorage.setItem("sciencawy_install_dismissed", "1"); } catch (e) {}
      bar.remove();
    });
  }
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js?v=20261218c", { updateViaCache: "none" }).catch(function () {});
    });
  }

  initTheme();
  buildHeaderTools();
  buildFooterTools();
  renderContinueCard();
  // حفظ الصفحة الحالية كآخر مكان (ما عدا الرئيسية والإدارة والدخول)
  var page = location.pathname.split("/").pop() || "index.html";
  if (["index.html", "", "admin.html", "login.html", "404.html"].indexOf(page) === -1) {
    S.rememberPlace(page + location.search + location.hash, document.title.replace(/\s*\|\s*ساينساوي.*$/, ""), "page");
  }
})();

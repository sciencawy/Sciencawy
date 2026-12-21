(function () {
  "use strict";
  var S = window.Sciencawy;
  var slug = new URLSearchParams(location.search).get("slug") || "molecular-biology";
  var titleEl = document.querySelector("[data-course-title]");
  var descEl = document.querySelector("[data-course-description]");
  var statusEl = document.querySelector("[data-course-status]");
  var accessEl = document.querySelector("[data-course-access]");
  var countsEl = document.querySelector("[data-course-counts]");
  var emptyEl = document.querySelector("[data-course-empty]");
  var lessonsEl = document.querySelector("[data-lessons]");
  var searchEl = document.querySelector("#lesson-search");
  var progressEl = document.querySelector("[data-lesson-progress]");
  var allLessons = [];
  document.body.classList.add(slug === "entomology-2" ? "course-theme-entomology" : slug === "invertebrates-2" ? "course-theme-invertebrates" : "course-theme-molecular");

  function doneIds() {
    try { return JSON.parse(localStorage.getItem("sciencawy_done_lessons") || "[]"); } catch (e) { return []; }
  }
  function renderProgress() {
    if (!progressEl) return;
    progressEl.style.setProperty("--progress", (allLessons.length ? Math.round(doneIds().length / allLessons.length * 100) : 0) + "%");
    progressEl.textContent = S.t(
      "أنهيت " + doneIds().length + " من " + allLessons.length + " درسًا على هذا الجهاز.",
      "You have finished " + doneIds().length + " of " + allLessons.length + " lessons on this device.");
  }
  function lessonText(lesson) {
    return lesson.title + ". " + lesson.objective + " " +
      lesson.sections.map(function (s) { return s[0] + ". " + s[1]; }).join(" ") +
      " " + S.t("الخلاصة: ", "Summary: ") + lesson.summary;
  }
  function lessonView() {
    try { return localStorage.getItem("sciencawy_lesson_view") === "written" ? "written" : "visual"; }
    catch (e) { return "visual"; }
  }
  function gist(text) {
    var clean = String(text || "").replace(/^[\s•\-–]+/, "").trim();
    var first = clean.split(/(?<=[.!؟])\s/)[0] || clean;
    if (first.length > 170) {
      var cut = first.slice(0, 170);
      first = cut.slice(0, Math.max(cut.lastIndexOf(" "), 80)).trim() + "…";
    }
    return first;
  }
  var VISUAL_FORM = {
    "molecular-biology": {intro:"mindmap", "genetic-material":"timeline", "nucleic-acids":"comparison",
      "double-helix":"diagram", replication:"flow", "repair-chromatin":"mindmap",
      "gene-to-protein":"flow", transcription:"flow", "rna-processing":"flow", translation:"sites",
      "protein-targeting":"comparison", mutations:"comparison", "cloning-extraction":"plasmid",
      pcr:"cycle", "electrophoresis-page":"comparison", blotting:"gallery",
      "microarray-sequencing":"comparison", restriction:"diagram"},
    "entomology-2": {intro:"mindmap", integument:"layers", "body-regions":"diagram", antennae:"gallery",
      "mouthparts-1":"columns", "mouthparts-2":"columns", eyes:"columns", "thorax-wings":"gallery",
      legs:"gallery", abdomen:"diagram", metamorphosis:"flow", "larvae-pupae":"gallery",
      digestive:"flow", circulatory:"cycle", respiratory:"flow", reproductive:"columns", nervous:"diagram"},
    "invertebrates-2": {classification:"hierarchy", "annelida-general":"mindmap", polychaeta:"diagram",
      oligochaeta:"mindmap", hirudinea:"mindmap", "arthropoda-general":"flow",
      "trilobita-onychophora":"columns", myriapoda:"columns", "arachnida-spider":"diagram",
      scorpion:"diagram", "crustacea-general":"mindmap", "crustacea-classes":"gallery",
      "mollusca-general":"diagram", "chitons-monoplacophora":"columns", "gastropoda-torsion":"flow",
      "gastropod-example":"mindmap", bivalvia:"flow", cephalopoda:"columns",
      "echinodermata-general":"mindmap", asteroidea:"flow", "ophiuroidea-echinoidea":"columns",
      "holothuroidea-crinoidea":"columns"}
  };
  function esc(x) { return S.escapeHtml(x); }
  function formMindmap(lesson) {
    return '<div class="mm-center">' + esc(lesson.title) + "</div>" +
      '<div class="mm-branches">' + lesson.sections.map(function (s, i) {
        return '<div class="mm-branch"><span class="mm-no">' + (i + 1) + "</span><div><strong>" +
          esc(s[0]) + "</strong><p>" + esc(gist(s[1])) + "</p></div></div>";
      }).join("") + "</div>";
  }
  function formTimeline(lesson) {
    return '<div class="vs-timeline">' + lesson.sections.map(function (s) {
      var year = (s[0].match(/\b(1[89]\d\d|20\d\d)\b/) || [])[0] || "";
      return '<div class="vs-tl-item"><span class="vs-tl-dot"></span>' +
        (year ? '<span class="vs-tl-year">' + year + "</span>" : "") +
        "<strong>" + esc(s[0]) + "</strong><p>" + esc(gist(s[1])) + "</p></div>";
    }).join("") + "</div>";
  }
  function formFlow(lesson) {
    return '<div class="vs-steps">' + lesson.sections.map(function (s, i) {
      return (i ? '<div class="vs-step-arrow" aria-hidden="true">↓</div>' : "") +
        '<div class="vs-step"><span class="vs-step-no">' + (i + 1) + "</span><div><strong>" +
        esc(s[0]) + "</strong><p>" + esc(gist(s[1])) + "</p></div></div>";
    }).join("") + "</div>";
  }
  function formCycle(lesson) {
    var items = (lesson.table && lesson.table.rows.length >= 3 && lesson.table.rows.length <= 4)
      ? lesson.table.rows.map(function (r) { return [r[0], r.slice(1).join(" — ")]; })
      : lesson.sections.map(function (s) { return [s[0], gist(s[1])]; });
    return '<div class="vs-cycle"><div class="vs-cycle-center" aria-hidden="true">↻</div>' +
      items.map(function (it, i) {
        return '<div class="vs-cycle-item"><span class="vs-card-no">' + (i + 1) + "</span><strong>" +
          esc(it[0]) + "</strong><p>" + esc(it[1]) + "</p></div>";
      }).join("") + "</div>";
  }
  function formComparison(lesson) {
    var t = lesson.table;
    if (t && t.headers.length >= 3) {
      return '<div class="vs-compare"><div class="vs-compare-head"><span></span><strong>' +
        esc(t.headers[1]) + "</strong><strong>" + esc(t.headers[2]) + "</strong></div>" +
        t.rows.map(function (r) {
          return '<div class="vs-compare-row"><span class="vs-compare-label">' + esc(r[0]) +
            "</span><span>" + esc(r[1]) + "</span><span>" + esc(r[2]) + "</span></div>";
        }).join("") + "</div>";
    }
    return '<div class="vs-pairs">' + (t ? t.rows : []).map(function (r) {
      return '<div class="vs-pair"><strong>' + esc(r[0]) + '</strong><span class="vs-arrow" aria-hidden="true">' +
        S.t("←", "→") + "</span><span>" + esc(r[1]) + "</span></div>";
    }).join("") + "</div>";
  }
  function formColumns(lesson) {
    return '<div class="vs-columns">' + lesson.sections.map(function (s) {
      return '<div class="vs-column"><strong>' + esc(s[0]) + "</strong><p>" +
        esc(gist(s[1])) + "</p></div>";
    }).join("") + "</div>";
  }
  function formGallery(lesson) {
    return '<div class="vs-gallery">' + lesson.terms.slice(0, 8).map(function (t) {
      return '<div class="vs-gcard"><span class="vs-gicon" aria-hidden="true">' +
        esc(String(t[0]).replace(/[^A-Za-z\u0600-\u06FF]/g, "").charAt(0) || "•") +
        "</span><strong>" + esc(t[0]) + "</strong><p>" + esc(t[1]) + "</p></div>";
    }).join("") + "</div>";
  }
  function formLayers(lesson) {
    return '<div class="vs-layers">' + lesson.terms.slice(0, 5).map(function (t, i) {
      return '<div class="vs-layer" style="margin-inline:' + (i * 14) + 'px"><strong>' +
        esc(t[0]) + "</strong><span>" + esc(t[1]) + "</span></div>";
    }).join("") + "</div>";
  }
  function formDiagram(lesson) {
    var labels = (lesson.table && lesson.table.rows.length >= 2)
      ? lesson.table.rows.map(function (r) { return [r[0], r.slice(1).join(" — ")]; })
      : lesson.terms.slice(0, 5);
    return '<div class="vs-diagram"><div class="vs-diagram-core">' + esc(lesson.title) + "</div>" +
      '<div class="vs-callouts">' + labels.map(function (t) {
        return '<div class="vs-callout"><span class="vs-callout-dot" aria-hidden="true"></span><div><strong>' +
          esc(t[0]) + "</strong><p>" + esc(t[1]) + "</p></div></div>";
      }).join("") + "</div></div>";
  }
  function formSites(lesson) {
    return '<div class="vs-sites">' + lesson.table.rows.map(function (r, i) {
      return (i ? '<span class="vs-arrow" aria-hidden="true">' + S.t("←", "→") + "</span>" : "") +
        '<div class="vs-site"><span class="vs-site-letter">' + esc(r[0]) + "</span><p>" +
        esc(r[1]) + "</p></div>";
    }).join("") + "</div>" + formFlow(lesson);
  }
  function formPlasmid(lesson) {
    var labels = lesson.table.rows.map(function (r) {
      return '<div class="vs-callout"><span class="vs-callout-dot" aria-hidden="true"></span><div><strong>' +
        esc(r[0]) + "</strong><p>" + esc(r[1]) + "</p></div></div>";
    }).join("");
    return '<div class="vs-plasmid"><svg viewBox="0 0 120 120" role="img" aria-label="' +
      esc(lesson.title) + '"><circle cx="60" cy="60" r="44" fill="none" stroke="var(--course)" stroke-width="7"/>' +
      '<circle cx="60" cy="16" r="7" fill="var(--teal)"/><circle cx="104" cy="60" r="7" fill="var(--accent)"/>' +
      '<circle cx="60" cy="104" r="7" fill="var(--plum)"/><circle cx="16" cy="60" r="7" fill="var(--blue)"/>' +
      '<text x="60" y="65" text-anchor="middle" font-size="13" font-weight="700" fill="var(--ink)">DNA</text></svg>' +
      '<div class="vs-callouts">' + labels + "</div></div>";
  }
  function formHierarchy(lesson) {
    return '<div class="vs-tree"><div class="mm-center">' + esc(lesson.title) + "</div>" +
      lesson.sections.map(function (s) {
        return '<div class="vs-tree-branch"><strong>' + esc(s[0]) + "</strong><p>" +
          esc(gist(s[1])) + "</p></div>";
      }).join("") +
      '<div class="vs-tree-leaves">' + lesson.terms.slice(0, 6).map(function (t) {
        return '<span class="vs-chip" title="' + esc(t[1]) + '">' + esc(t[0]) + "</span>";
      }).join("") + "</div></div>";
  }
  function statCards(lesson) {
    var seen = {}, stats = [];
    (lesson.key.join(" ") + " " + lesson.sections.map(function (s) { return s[1]; }).join(" "))
      .replace(/(\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+)?\s*(?:%|°م|°C|bp|kb|nm|µm|mm|cm|ساعة|دقيقة|ثانية|hour|minute|second)?)/g,
        function (m) {
          var v = m.trim();
          var num = parseFloat(v.replace(/[^0-9.]/g, ""));
          if (v.length > 1 && !seen[v] && stats.length < 4 &&
              (/%|bp|kb|nm|µm|mm|cm|ساعة|دقيقة|ثانية|hour|minute|second/.test(v) || num >= 100)) {
            seen[v] = 1; stats.push(v);
          }
          return m;
        });
    if (stats.length < 3) return "";
    return '<div class="vs-stats">' + stats.map(function (v) {
      return '<div class="vs-stat"><strong>' + esc(v) + "</strong></div>";
    }).join("") + "</div>";
  }
  function visualSummary(lesson) {
    var drawn = window.SciencawyVisuals ? window.SciencawyVisuals.render(slug, lesson) : null;
    var body = drawn || ('<div class="vd-wrap">' +
      (lesson.images && lesson.images.length
        ? '<figure class="vd-fig"><img src="' + esc(lesson.images[0].src) + '" alt="' +
          esc(lesson.images[0].alt || "") + '" loading="lazy"><figcaption>' +
          esc(lesson.images[0].caption || "") + "</figcaption></figure>" : "") + "</div>");
    return '<section class="visual-summary" aria-label="' +
      S.t("المحاضرة كاملة بالصور", "The whole lecture, visually") + '">' +
      '<p class="vs-eyebrow">' + S.t("المحاضرة كاملة بالصور: امشِ مع المشاهد قسمًا قسمًا", "The whole lecture in pictures: walk the scenes section by section") + "</p>" +
      body + "</section>";
  }
  function ensureVisual(card) {
    if (!card) return;
    var pane = card.querySelector('[data-pane="visual"]');
    if (!pane || pane.dataset.rendered) return;
    var lesson = allLessons.find(function (item) { return item.id === pane.dataset.visualLesson; });
    if (!lesson) return;
    pane.innerHTML = visualSummary(lesson);
    pane.dataset.rendered = "1";
  }
  function render(lessons) {
    if (!lessons.length) {
      lessonsEl.innerHTML = '<div class="empty-state"><h2>' +
        S.t("مفيش درس مطابق لبحثك", "No lesson matches your search") + "</h2><p>" +
        S.t("جرّب كلمة أبسط أو مصطلحًا إنجليزيًا.", "Try a simpler word or an English term.") + "</p></div>";
      return;
    }
    var done = doneIds();
    lessonsEl.innerHTML = lessons.map(function (lesson) {
      var sections = lesson.sections.map(function (s) {
        return "<h4>" + S.escapeHtml(s[0]) + "</h4><p>" + S.escapeHtml(s[1]) + "</p>";
      }).join("");
      var table = "";
      if (lesson.table) {
        table = '<div class="table-wrap"><table class="lesson-table"><thead><tr>' +
          lesson.table.headers.map(function (h) { return "<th>" + S.escapeHtml(h) + "</th>"; }).join("") +
          "</tr></thead><tbody>" + lesson.table.rows.map(function (row) {
            return "<tr>" + row.map(function (c) { return "<td>" + S.escapeHtml(c) + "</td>"; }).join("") + "</tr>";
          }).join("") + "</tbody></table></div>";
      }
      return '<details class="lesson-card" id="lesson-' + S.escapeHtml(lesson.id) + '">' +
        "<summary>" + lesson.order + ". " + S.escapeHtml(lesson.title) + "</summary>" +
        '<div class="lesson-meta"><span class="tag">' + S.escapeHtml(lesson.priority) + "</span>" +
        '<span class="tag">' + S.escapeHtml(lesson.chapter) + "</span>" +
        (S.favorites ? S.favorites.starHtml("lesson", slug, lesson.id, lesson.title,
          "course.html?slug=" + slug + "#lesson-" + lesson.id) : "") + "</div>" +
        '<div class="view-toggle" role="tablist" aria-label="' +
        S.t("طريقة عرض الدرس", "Lesson view") + '">' +
        '<button type="button" role="tab" data-view-btn="visual" aria-selected="' +
        (lessonView() === "visual") + '">' + S.t("👁 مرئي", "👁 Visual") + "</button>" +
        '<button type="button" role="tab" data-view-btn="written" aria-selected="' +
        (lessonView() === "written") + '">' + S.t("✎ مكتوب", "✎ Written") + "</button></div>" +
        '<div class="lesson-pane" data-pane="visual" data-visual-lesson="' + S.escapeHtml(lesson.id) + '"' +
        (lessonView() === "visual" ? "" : " hidden") +
        '><div class="vd-loading">' + S.t("بنجهز مشاهد المحاضرة…", "Preparing the lecture scenes…") + "</div></div>" +
        '<div class="lesson-pane" data-pane="written"' +
        (lessonView() === "written" ? "" : " hidden") + ">" +
        '<div class="lesson-body"><p><strong>' + S.t("هدف الدرس:", "Lesson objective:") + "</strong> " +
        S.escapeHtml(lesson.objective) + "</p>" +
        sections + (lesson.images && lesson.images.length ? '<div class="lesson-figures">' + lesson.images.map(function (im) {
          return '<figure class="lesson-figure"><img src="' + S.escapeHtml(im.src) + '" alt="' + S.escapeHtml(im.alt || im.caption || "") + '" loading="lazy" decoding="async"' + (im.width ? ' width="' + im.width + '"' : "") + (im.height ? ' height="' + im.height + '"' : "") + '><figcaption>' + S.escapeHtml(im.caption || "") + "</figcaption></figure>";
        }).join("") + "</div>" : "") + table +
        "<h4>" + S.t("نقاط مفتاحية", "Key points") + "</h4><ul>" +
        lesson.key.map(function (k) { return "<li>" + S.escapeHtml(k) + "</li>"; }).join("") + "</ul>" +
        "<h4>" + S.t("مصطلحات", "Terms") + '</h4><div class="term-grid">' + lesson.terms.map(function (t) {
          return "<div><strong>" + S.escapeHtml(t[0]) + "</strong><br>" + S.escapeHtml(t[1]) + "</div>";
        }).join("") + "</div>" +
        "<h4>" + S.t("أخطاء شائعة", "Common mistakes") + "</h4><ul>" +
        lesson.mistakes.map(function (m) { return "<li>" + S.escapeHtml(m) + "</li>"; }).join("") + "</ul>" +
        "<h4>" + S.t("الخلاصة", "Summary") + "</h4><p>" + S.escapeHtml(lesson.summary) + "</p>" +
        "<h4>" + S.t("أسئلة سريعة", "Quick questions") + "</h4>" + lesson.quick.map(function (q) {
          return "<p><strong>" + S.escapeHtml(q[0]) + "</strong><br>" + S.escapeHtml(q[1]) + "</p>";
        }).join("") +
        '<p class="source-note"><strong>' + S.t("مصدر الدرس:", "Lesson source:") + "</strong> " +
        S.escapeHtml(lesson.source) + "<br>" +
        S.t("ملخص أصلي للمراجعة مبني على مادة المقرر.",
            "An original review summary based on the course material.") + "</p></div></div>" +
        '<div class="hero-actions">' +
        '<label class="checkline"><input type="checkbox" data-done="' + S.escapeHtml(lesson.id) + '"' +
        (done.indexOf(lesson.id) !== -1 ? " checked" : "") + "> " +
        S.t("أنهيت الدرس", "I finished this lesson") + "</label></div>" +
        "</details>";
    }).join("");
  }
  function applySearch() {
    var q = searchEl ? searchEl.value.trim().toLowerCase() : "";
    if (!q) { render(allLessons); return; }
    render(allLessons.filter(function (lesson) {
      return (lesson.title + " " + lesson.keywords + " " + lessonText(lesson)).toLowerCase().indexOf(q) !== -1;
    }));
  }
  lessonsEl.addEventListener("change", function (event) {
    var box = event.target.closest("[data-done]");
    if (!box) return;
    var done = doneIds();
    if (box.checked && done.indexOf(box.dataset.done) === -1) done.push(box.dataset.done);
    if (!box.checked) done = done.filter(function (id) { return id !== box.dataset.done; });
    localStorage.setItem("sciencawy_done_lessons", JSON.stringify(done));
    renderProgress();
  });
  if (searchEl) searchEl.addEventListener("input", applySearch);
  lessonsEl.addEventListener("click", function (event) {
    var btn = event.target.closest("[data-view-btn]");
    if (!btn) return;
    var view = btn.dataset.viewBtn === "written" ? "written" : "visual";
    try { localStorage.setItem("sciencawy_lesson_view", view); } catch (e) {}
    lessonsEl.querySelectorAll("[data-view-btn]").forEach(function (b) {
      b.setAttribute("aria-selected", String(b.dataset.viewBtn === view));
    });
    lessonsEl.querySelectorAll("[data-pane]").forEach(function (pane) {
      pane.hidden = pane.dataset.pane !== view;
    });
    if (view === "visual") ensureVisual(btn.closest("details"));
  });

  lessonsEl.addEventListener("toggle", function (event) {
    if (event.target.open && lessonView() === "visual") ensureVisual(event.target);
  }, true);
  function load() {
    if (true) {
      var openIds = Array.prototype.map.call(
        lessonsEl.querySelectorAll("details[open]"), function (el) { return el.id; });
      S.loadLocalCourse(slug).then(function (data) {
        titleEl.textContent = data.course.title;
        descEl.textContent = data.course.description + " " + data.course.coverage;
        statusEl.textContent = S.t("متاح الآن", "Available now");
        accessEl.textContent = data.course.access;
        if (countsEl) countsEl.textContent = S.t(
          data.lessons.length + " درسًا • " + data.questions.length + " سؤالًا • " + data.flashcards.length + " بطاقة",
          data.lessons.length + " lessons • " + data.questions.length + " questions • " + data.flashcards.length + " flashcards");
        allLessons = data.lessons;
        emptyEl.hidden = true;
        applySearch();
        renderProgress();
        openIds.forEach(function (id) {
          var el = document.getElementById(id);
          if (el) { el.open = true; if (lessonView() === "visual") ensureVisual(el); }
        });
        var hash = location.hash.replace("#lesson-", "");
        if (hash && !openIds.length) {
          var target = document.getElementById("lesson-" + hash);
          if (target) { target.open = true; if (lessonView() === "visual") ensureVisual(target); target.scrollIntoView(); }
        }
      }).catch(function () {
        emptyEl.hidden = false;
        emptyEl.innerHTML = "<h2>" + S.t("مش قادرين نحمّل الدروس", "We could not load the lessons") +
          "</h2><p>" + S.t("حدّث الصفحة أو جرّب بعد قليل.", "Refresh the page or try again shortly.") + "</p>";
      });
      return;
    }
    if (!S.supabaseReady) return;
    S.supabaseSelect("courses", "select=id,slug,title,description,status,is_free&slug=eq." + encodeURIComponent(slug))
      .then(function (rows) {
        if (!rows.length) return;
        var course = rows[0];
        titleEl.textContent = course.title;
        if (course.description) descEl.textContent = course.description;
        statusEl.textContent = course.status === "published"
          ? S.t("منشور", "Published") : S.t("قيد الإعداد", "In preparation");
        accessEl.textContent = course.is_free ? S.t("مجاني", "Free") : S.t("مدفوع", "Paid");
      }).catch(function () {});
  }
  load();
  document.addEventListener("sciencawy:langchange", load);
})();

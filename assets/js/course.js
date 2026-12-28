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
  try { localStorage.setItem("sciencawy_last_course", JSON.stringify({ slug: slug, at: Date.now() })); localStorage.setItem("sciencawy_dashboard_course", JSON.stringify({ slug: slug, at: Date.now() })); } catch (e) {}
  var allQuestions = [];
  document.body.classList.add(slug === "entomology-2" ? "course-theme-entomology" : slug === "invertebrates-2" ? "course-theme-invertebrates" : slug === "plant-physiology-2" ? "course-theme-plant" : slug === "tissue-culture-2" ? "course-theme-tissue" : slug === "genetics-2" ? "course-theme-genetics" : slug === "vertebrates-2" ? "course-theme-vertebrates" : "course-theme-molecular");

  function doneIds() {
    try { return JSON.parse(localStorage.getItem("sciencawy_done_lessons") || "[]"); } catch (e) { return []; }
  }
  function renderProgress() {
    if (!progressEl) return;
    var done = doneIds();
    var mine = allLessons.filter(function (l) {
      return done.indexOf(l.id) !== -1 || done.indexOf(slug + ":" + l.id) !== -1;
    }).length;
    var pct = allLessons.length ? Math.round(mine / allLessons.length * 100) : 0;
    progressEl.style.setProperty("--progress", pct + "%");
    progressEl.textContent = S.t(
      "خلصت " + mine + " من " + allLessons.length + " درسًا (" + pct + "٪).",
      "Finished " + mine + " of " + allLessons.length + " lessons (" + pct + "%).");
    try {
      var map = JSON.parse(localStorage.getItem("sciencawy_course_progress") || "{}");
      map[slug] = { done: mine, total: allLessons.length };
      localStorage.setItem("sciencawy_course_progress", JSON.stringify(map));
    } catch (e) {}
  }
  function lessonText(lesson) {
    return lesson.title + ". " + lesson.objective + " " +
      lesson.sections.map(function (s) { return s[0] + ". " + s[1]; }).join(" ") +
      " " + S.t("الخلاصة: ", "Summary: ") + lesson.summary;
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
  /* درس هادئ: مقدمة قصيرة، رسم أساسي واحد، ثم الأقسام بالترتيب.
     لا نرسم مشهدًا لكل قسم؛ المشهد الإضافي واحد فقط حيث يفيد فعلًا. */
  function visualScore(section) {
    var text = (section[0] + " " + section[1]).toLowerCase(), score = 0;
    if (/\b(1[89]\d\d|20\d\d)\b/.test(text)) score += 5;
    if (/دورة|cycle|تتكرر|repeats|مراحل|خطوات|stages|steps|آلية|mechanism|يتحول|ينتقل|then/.test(text)) score += 4;
    if (/مقابل|بينما|الفرق|مقارنة|versus|whereas|difference|compared/.test(text)) score += 4;
    if (/أنواع|تصنيف|طوائف|شعب|types|classification|classes|phyla/.test(text)) score += 3;
    if (/طبقات|layers|تركيب|أجزاء|structure|parts/.test(text)) score += 3;
    return score;
  }
  function ensureIntegrated(card) {
    if (!card) return;
    var body = card.querySelector("[data-integrated-lesson]");
    if (!body || body.dataset.rendered) return;
    var lesson = allLessons.find(function (item) { return item.id === body.dataset.integratedLesson; });
    if (!lesson || !window.SciencawyVisuals || !window.SciencawyVisuals.renderParts) return;
    var parts = window.SciencawyVisuals.renderParts(slug, lesson);
    if (!parts) return;
    function fill(slot, html) {
      var el = body.querySelector('[data-visual-slot="' + slot + '"]');
      if (el && html) { el.innerHTML = html; el.hidden = false; }
    }
    /* الرسم الأساسي فقط: من غير شريط أرقام أو تنبيه أو صورة مكررة حوله */
    var heroSvg = (parts.hero || "").match(/<svg[\s\S]*?<\/svg>/);
    if (heroSvg) {
      fill("hero", '<figure class="lesson-main-visual" data-visual-block>' + heroSvg[0] +
        '<figcaption><strong>' + S.t("لاحظ:", "Notice:") + "</strong> " +
        S.escapeHtml(gist((lesson.key || [])[0] || lesson.summary)) + "</figcaption></figure>");
    }
    /* مشهد إضافي واحد كحد أقصى، في القسم الأقوى بصريًا وبلا صورة مادة */
    var best = -1, bestScore = 3;
    lesson.sections.forEach(function (section, i) {
      if ((lesson.images || [])[i]) return;
      var score = visualScore(section);
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0 && parts.sections[best]) {
      var part = parts.sections[best];
      fill("section-" + best, '<div class="integrated-visual" data-visual-block>' +
        part.scene + (part.caption || "") + "</div>");
    }
    body.dataset.rendered = "1";
  }

  function stepperHtml(lesson, sectionIndex, steps) {
    var id = lesson.id + "-" + sectionIndex;
    return '<div class="vd-stepper" data-stepper="' + S.escapeHtml(id) + '" data-step-index="0">' +
      '<div class="vd-stepper-head"><strong>' + S.t("امشِ في العملية خطوة خطوة", "Walk the process step by step") +
      '</strong><span data-step-count></span></div>' +
      '<div class="vd-stepper-track" aria-hidden="true">' + steps.map(function (_, i) {
        return '<span data-step-dot="' + i + '">' + (i + 1) + "</span>";
      }).join('<i></i>') + "</div>" +
      '<p class="vd-stepper-text" data-step-text aria-live="polite"></p>' +
      '<div class="vd-stepper-actions"><button type="button" class="btn btn-secondary" data-step-prev>' +
      S.t("السابق", "Previous") + '</button><button type="button" class="btn btn-primary" data-step-next>' +
      S.t("التالي", "Next") + "</button></div>" +
      '<script type="application/json" data-step-data>' +
      JSON.stringify(steps).replace(/</g, "\\u003c") + "</" + "script></div>";
  }
  function paintStepper(box) {
    var steps;
    try { steps = JSON.parse(box.querySelector("[data-step-data]").textContent); } catch (e) { return; }
    var idx = Math.max(0, Math.min(steps.length - 1, Number(box.dataset.stepIndex || 0)));
    box.dataset.stepIndex = idx;
    box.querySelector("[data-step-text]").textContent = steps[idx];
    box.querySelector("[data-step-count]").textContent =
      S.t("خطوة " + (idx + 1) + " من " + steps.length, "Step " + (idx + 1) + " of " + steps.length);
    box.querySelectorAll("[data-step-dot]").forEach(function (dot, i) {
      dot.classList.toggle("active", i === idx);
      dot.classList.toggle("done", i < idx);
    });
    box.querySelector("[data-step-prev]").disabled = idx === 0;
    box.querySelector("[data-step-next]").disabled = idx === steps.length - 1;
  }
  function quickCheckHtml(lesson, sectionIndex) {
    var pool = allQuestions.filter(function (q) {
      return q.lessonId === lesson.id && q.choices && q.choices.length >= 2 &&
        typeof q.correctIndex === "number";
    });
    if (!pool.length) return "";
    var q = pool[(sectionIndex * 7 + (lesson.order || 0)) % pool.length];
    return '<details class="vd-quickcheck" data-quickcheck="' + S.escapeHtml(q.id) + '">' +
      "<summary>✓ " + S.t("سؤال سريع للتثبيت", "Quick check") + "</summary>" +
      "<p>" + S.escapeHtml(q.question) + '</p><div class="choice-list">' +
      q.choices.map(function (choice, ci) {
        return '<button type="button" class="choice" data-quick-choice="' + ci + '">' +
          S.escapeHtml(choice) + "</button>";
      }).join("") + '</div><p class="vd-quick-feedback" data-quick-feedback aria-live="polite"></p></details>';
  }
  function trapIndex(lesson) {
    var mistakes = lesson.mistakes || [];
    for (var i = 0; i < mistakes.length; i++) {
      if (/≠|لا |ليس|ليست|فقط|not |no |only|never/i.test(mistakes[i])) return i;
    }
    return -1;
  }
  function trapHtml(lesson) {
    var i = trapIndex(lesson);
    if (i < 0) return "";
    return '<div class="vd-trap" role="note"><span aria-hidden="true">⚠</span><p><strong>' +
      S.t("خد بالك:", "Watch out:") + "</strong> " + S.escapeHtml(lesson.mistakes[i]) + "</p></div>";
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
      function figure(im, i, section) {
        var notice = section ? gist(section[1]) : gist(lesson.summary);
        var caption = (im.caption || "") + S.t(" — لاحظ: ", " — Notice: ") + notice;
        return '<figure class="lesson-figure" data-lesson-figure="' + i + '"><img src="' +
          S.escapeHtml(im.src) + '" alt="' + S.escapeHtml(im.alt || im.caption || "") +
          '" loading="lazy" decoding="async"' + (im.width ? ' width="' + im.width + '"' : "") +
          (im.height ? ' height="' + im.height + '"' : "") + '><figcaption>' +
          S.escapeHtml(caption) + ' <span class="vd-zoom-hint">' +
          S.t("(اضغط الصورة لتكبيرها)", "(Tap the image to enlarge)") + "</span></figcaption></figure>";
      }
      function slot(name) {
        return '<div class="visual-slot" data-visual-slot="' + name + '" hidden></div>';
      }
      var trapAt = trapIndex(lesson);
      var sections = lesson.sections.map(function (sec, i) {
        var im = (lesson.images || [])[i];
        return '<section class="integrated-section" id="' + S.escapeHtml(lesson.id) + "-sec-" + (i + 1) + '">' +
          '<p class="section-progress">' + S.t("القسم " + (i + 1) + " من " + lesson.sections.length,
            "Section " + (i + 1) + " of " + lesson.sections.length) + "</p>" +
          "<h4>" + S.escapeHtml(sec[0]) + "</h4>" + slot("section-" + i) +
          (im ? figure(im, i, sec) : "") + "<p>" + S.escapeHtml(sec[1]) + "</p>" +
          (i === Math.min(1, lesson.sections.length - 1) ? trapHtml(lesson) : "") +
          (i === lesson.sections.length - 1 ? quickCheckHtml(lesson, i) : "") + "</section>";
      }).join("");
      var extraFigures = (lesson.images || []).slice(lesson.sections.length).map(function (im, i) {
        return figure(im, lesson.sections.length + i);
      }).join("");
      var table = "";
      if (lesson.table) {
        table = '<div class="table-wrap"><table class="lesson-table"><thead><tr>' +
          lesson.table.headers.map(function (h) { return "<th>" + S.escapeHtml(h) + "</th>"; }).join("") +
          "</tr></thead><tbody>" + lesson.table.rows.map(function (row) {
            return "<tr>" + row.map(function (c) { return "<td>" + S.escapeHtml(c) + "</td>"; }).join("") + "</tr>";
          }).join("") + "</tbody></table></div>";
      }
      var intro = '<section class="lesson-intro">' +
        "<h4>" + S.t("الدرس ده عن إيه؟", "What is this lesson about?") + "</h4>" +
        "<p>" + S.escapeHtml(lesson.objective) + "</p>" +
        "<h5>" + S.t("هيمشي إزاي؟", "How will it flow?") + "</h5>" +
        '<ol class="lesson-flow">' + lesson.sections.map(function (sec, i) {
          return '<li><a href="#' + S.escapeHtml(lesson.id) + "-sec-" + (i + 1) + '">' +
            S.escapeHtml(sec[0]) + "</a></li>";
        }).join("") + "</ol>" +
        "<h5>" + S.t("لو أول مرة تذاكره", "If this is your first time") + "</h5>" +
        "<p>" + S.t("اقرأ الأقسام بالترتيب، وبص على الرسم أو الصورة قبل شرح كل قسم، وبعد آخر قسم جاوب السؤال السريع. في الآخر راجع الخلاصة والمصطلحات والأخطاء الشائعة، وبعدين اتدرب على أسئلة المقرر.",
          "Read the sections in order, look at the diagram or figure before each explanation, then answer the quick check after the last section. Finish with the summary, terms and common mistakes, then train on course questions.") + "</p>" +
        "<p class=\"lesson-revise\">" + S.t("لو بتراجع: ابدأ من «الخلاصة وأهم النقاط» و«أخطاء شائعة»، وارجع لأي قسم ناقصك بس.",
          "If you are revising: start with the summary and common mistakes, and return only to any section you still need.") + "</p></section>";
      var review = '<section class="lesson-review"><h4>' + S.t("مراجعة الدرس", "Lesson review") + "</h4>" +
        (table ? "<h5>" + S.t("جدول الدرس", "Lesson table") + "</h5>" + table : "") +
        "<h5>" + S.t("مصطلحات مهمة", "Key terms") + '</h5><dl class="term-list">' +
        lesson.terms.map(function (t) {
          return "<div><dt>" + S.escapeHtml(t[0]) + "</dt><dd>" + S.escapeHtml(t[1]) + "</dd></div>";
        }).join("") + "</dl>" +
        "<h5>" + S.t("أخطاء شائعة", "Common mistakes") + "</h5><ul>" +
        lesson.mistakes.filter(function (_, i) { return i !== trapAt; })
          .map(function (m) { return "<li>" + S.escapeHtml(m) + "</li>"; }).join("") + "</ul>" +
        "<h5>" + S.t("الخلاصة وأهم النقاط", "Summary and key points") + "</h5>" +
        "<p>" + S.escapeHtml(lesson.summary) + "</p><ol>" +
        (lesson.key || []).slice(0, 5).map(function (k) {
          return "<li>" + S.escapeHtml(k) + "</li>";
        }).join("") + "</ol></section>";
      return '<details class="lesson-card" id="lesson-' + S.escapeHtml(lesson.id) + '">' +
        "<summary>" + lesson.order + ". " + S.escapeHtml(lesson.title) + "</summary>" +
        '<div class="lesson-meta"><span class="tag">' + S.escapeHtml(lesson.priority) + "</span>" +
        '<span class="tag">' + S.escapeHtml(lesson.chapter) + "</span>" +
        (S.favorites ? S.favorites.starHtml("lesson", slug, lesson.id, lesson.title,
          "course.html?slug=" + slug + "#lesson-" + lesson.id) : "") + "</div>" +
        '<div class="lesson-body integrated-lesson" data-integrated-lesson="' +
        S.escapeHtml(lesson.id) + '">' +
        intro + slot("hero") + sections + extraFigures + review +
        "<h4>" + S.t("أسئلة سريعة", "Quick questions") + "</h4>" + lesson.quick.map(function (q) {
          return "<p><strong>" + S.escapeHtml(q[0]) + "</strong><br>" + S.escapeHtml(q[1]) + "</p>";
        }).join("") +
        '<p class="source-note"><strong>' + S.t("مصدر الدرس:", "Lesson source:") + "</strong> " +
        S.escapeHtml(lesson.source) + "<br>" +
        S.t("ملخص أصلي للمراجعة مبني على مادة المقرر.",
            "An original review summary based on the course material.") + "</p></div>" +
        '<div class="hero-actions">' +
        '<a class="btn btn-secondary" href="assistant.html?slug=' + slug + "&q=" +
        encodeURIComponent(S.t("اشرح لي درس: " + lesson.title, "Explain this lesson: " + lesson.title)) +
        '">' + S.t("اسأل المساعد عن الدرس ده", "Ask the assistant about this lesson") + "</a>" +
        '<a class="btn btn-secondary" href="questions.html?slug=' + slug + '">' +
        S.t("اتدرب على أسئلة المقرر", "Train on course questions") + "</a>" +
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

  lessonsEl.addEventListener("click", function (event) {
    var next = event.target.closest("[data-step-next]");
    var prev = event.target.closest("[data-step-prev]");
    if (next || prev) {
      var box = (next || prev).closest("[data-stepper]");
      box.dataset.stepIndex = Number(box.dataset.stepIndex || 0) + (next ? 1 : -1);
      paintStepper(box);
      return;
    }
    var choiceBtn = event.target.closest("[data-quick-choice]");
    if (choiceBtn) {
      var wrap = choiceBtn.closest("[data-quickcheck]");
      var q = allQuestions.filter(function (item) { return item.id === wrap.dataset.quickcheck; })[0];
      if (!q) return;
      var picked = Number(choiceBtn.dataset.quickChoice);
      var ok = picked === q.correctIndex;
      wrap.querySelectorAll("[data-quick-choice]").forEach(function (btn, i) {
        btn.classList.toggle("correct", i === q.correctIndex);
        btn.classList.toggle("wrong", i === picked && !ok);
        btn.disabled = true;
      });
      wrap.querySelector("[data-quick-feedback]").textContent = ok
        ? S.t("صح ✓ ", "Correct ✓ ") + (q.explanation || "")
        : S.t("مش دي. الصح: ", "Not this one. Correct: ") + q.choices[q.correctIndex] +
          (q.explanation ? " — " + q.explanation : "");
      if (S.mistakes) S.mistakes.record(slug, q, ok);
    }
  });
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
  lessonsEl.addEventListener("toggle", function (event) {
    if (!event.target.open) return;
    ensureIntegrated(event.target);
    var lid = (event.target.id || "").replace(/^lesson-/, "");
    var lesson = allLessons.filter(function (l) { return l.id === lid; })[0];
    try { localStorage.setItem("sciencawy_last_lesson", JSON.stringify({
      slug: slug, lessonId: lid, title: lesson ? lesson.title : "", at: Date.now() })); } catch (e) {}
  }, true);
  function load() {
    if (true) {
      var openIds = Array.prototype.map.call(
        lessonsEl.querySelectorAll("details[open]"), function (el) { return el.id; });
      S.loadLocalCourse(slug).then(function (data) {
        titleEl.textContent = data.course.title;
        if (!document.querySelector("[data-share-course]")) {
          var shareBtn = document.createElement("button");
          shareBtn.type = "button"; shareBtn.className = "btn btn-secondary";
          shareBtn.setAttribute("data-share-course", "");
          shareBtn.textContent = S.t("شارك المقرر مع زمايلك", "Share this course");
          shareBtn.addEventListener("click", function () {
            S.share(data.course.title,
              S.t("ذاكر مقرر " + data.course.title + " على ساينساوي: شرح وأسئلة وبطاقات ومساعد.",
                  "Study " + data.course.title + " on Sciencawy: lessons, questions, flashcards and an assistant."),
              location.origin + location.pathname + "?slug=" + slug)
              .then(function (how) { if (how === "copied") shareBtn.textContent = S.t("اتنسخ الرابط ✓", "Link copied ✓"); });
          });
          countsEl.parentNode.appendChild(shareBtn);
        }
        descEl.textContent = data.course.description + " " + data.course.coverage;
        statusEl.textContent = S.t("متاح الآن", "Available now");
        accessEl.textContent = data.course.access;
        if (countsEl) countsEl.textContent = S.t(
          data.lessons.length + " درسًا • " + data.questions.length + " سؤالًا • " + data.flashcards.length + " بطاقة",
          data.lessons.length + " lessons • " + data.questions.length + " questions • " + data.flashcards.length + " flashcards");
        allLessons = data.lessons;
        document.querySelectorAll("[data-exam-guidance]").forEach(function (el) {
          el.dataset.examGuidance = slug;
          if (window.Sciencawy.training) window.Sciencawy.training.mountGuidance(el, slug);
        });
        document.querySelectorAll("[data-level-test]").forEach(function (el) {
          el.dataset.levelTest = slug;
          if (window.Sciencawy.training) window.Sciencawy.training.mountLevelTest(el, slug);
        });
        document.querySelectorAll("[data-course-assistant-link]").forEach(function (a) {
          a.href = "assistant.html?slug=" + slug;
        });
        var qLink = document.querySelector("[data-course-questions-link]");
        if (qLink) qLink.href = "questions.html?slug=" + slug;
        var cLink = document.querySelector("[data-course-cards-link]");
        if (cLink) cLink.href = "flashcards.html?slug=" + slug;
        document.querySelectorAll("[data-course-tool-link]").forEach(function (a) {
          a.href = a.dataset.courseToolLink + "?slug=" + slug;
        });
        allQuestions = data.questions || [];
        emptyEl.hidden = true;
        applySearch();
        renderProgress();
        openIds.forEach(function (id) {
          var el = document.getElementById(id);
          if (el) { el.open = true; ensureIntegrated(el); }
        });
        var hash = location.hash.replace("#lesson-", "");
        if (hash && !openIds.length) {
          var target = document.getElementById("lesson-" + hash);
          if (target) { target.open = true; ensureIntegrated(target); target.scrollIntoView(); }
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

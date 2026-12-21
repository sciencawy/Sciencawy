/* ساينساوي — محرك الرسومات المرئية للدروس: رسم SVG حقيقي بتسميات قصيرة */
(function () {
  "use strict";
  var S = window.Sciencawy;
  var registry = {};
  var uid = 0;
  var C = {
    a: "var(--course)", b: "var(--teal)", c: "var(--accent)", d: "var(--plum)",
    e: "var(--rose)", f: "var(--blue)", ink: "var(--ink)", mut: "var(--muted)",
    soft: "var(--course-soft)", softB: "var(--teal-soft)", softC: "var(--amber-soft)",
    softD: "var(--plum-soft)", softE: "var(--rose-soft)", softF: "var(--blue-soft)",
    surf: "var(--surface)", line: "var(--border-dark)"
  };
  function esc(x) { return S.escapeHtml(x == null ? "" : x); }
  function t(ar, en) { return S.t(ar, en == null ? ar : en); }
  function attrs(o) {
    return Object.keys(o || {}).filter(function (k) { return o[k] != null && o[k] !== false; })
      .map(function (k) { return " " + k + '="' + esc(o[k]) + '"'; }).join("");
  }
  var H = {
    C: C, t: t, esc: esc,
    svg: function (w, h, inner, label) {
      uid += 1;
      return '<svg class="vd-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' +
        esc(label || "") + '" xmlns="http://www.w3.org/2000/svg">' +
        '<defs><marker id="vd-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse">' +
        '<path d="M0 0L10 5L0 10z" fill="context-stroke"/></marker></defs>' + inner + "</svg>";
    },
    txt: function (x, y, ar, en, o) {
      o = o || {};
      return "<text" + attrs({ x: x, y: y, "text-anchor": o.anchor || "middle",
        "font-size": o.size || 13, "font-weight": o.weight || 700,
        fill: o.fill || C.ink, "font-family": "inherit" }) + ">" + esc(t(ar, en)) + "</text>";
    },
    raw: function (x, y, s, o) { return H.txt(x, y, s, s, o); },
    line: function (x1, y1, x2, y2, o) {
      o = o || {};
      return "<line" + attrs({ x1: x1, y1: y1, x2: x2, y2: y2, stroke: o.stroke || C.mut,
        "stroke-width": o.w || 2, "stroke-dasharray": o.dash, "stroke-linecap": "round" }) + "/>";
    },
    arrow: function (x1, y1, x2, y2, o) {
      o = o || {};
      return "<line" + attrs({ x1: x1, y1: y1, x2: x2, y2: y2, stroke: o.stroke || C.a,
        "stroke-width": o.w || 2.6, "stroke-linecap": "round",
        "marker-end": "url(#vd-arrow)" }) + "/>";
    },
    path: function (d, o) {
      o = o || {};
      return "<path" + attrs({ d: d, fill: o.fill || "none", stroke: o.stroke,
        "stroke-width": o.w, "stroke-dasharray": o.dash, "stroke-linecap": "round",
        "stroke-linejoin": "round", opacity: o.opacity }) + "/>";
    },
    circ: function (cx, cy, r, o) {
      o = o || {};
      return "<circle" + attrs({ cx: cx, cy: cy, r: r, fill: o.fill || C.soft,
        stroke: o.stroke, "stroke-width": o.w, "stroke-dasharray": o.dash, opacity: o.opacity }) + "/>";
    },
    ell: function (cx, cy, rx, ry, o) {
      o = o || {};
      return "<ellipse" + attrs({ cx: cx, cy: cy, rx: rx, ry: ry, fill: o.fill || C.soft,
        stroke: o.stroke, "stroke-width": o.w, "stroke-dasharray": o.dash, opacity: o.opacity,
        transform: o.rot ? "rotate(" + o.rot + " " + cx + " " + cy + ")" : null }) + "/>";
    },
    rect: function (x, y, w, h, o) {
      o = o || {};
      return "<rect" + attrs({ x: x, y: y, width: w, height: h, rx: o.rx == null ? 10 : o.rx,
        fill: o.fill || C.soft, stroke: o.stroke, "stroke-width": o.w,
        "stroke-dasharray": o.dash, opacity: o.opacity }) + "/>";
    },
    poly: function (pts, o) {
      o = o || {};
      return "<polygon" + attrs({ points: pts, fill: o.fill || C.soft, stroke: o.stroke,
        "stroke-width": o.w, "stroke-linejoin": "round", opacity: o.opacity }) + "/>";
    },
    /* شارة تسمية: نقطة ملونة + كلمة أو كلمتين */
    tag: function (x, y, ar, en, color, anchor) {
      var w = Math.max(46, t(ar, en).length * 8.4 + 26);
      var x0 = anchor === "start" ? x : anchor === "end" ? x - w : x - w / 2;
      return H.rect(x0, y - 13, w, 26, { rx: 13, fill: C.surf, stroke: color || C.a, w: 1.6 }) +
        H.circ(x0 + 14, y, 5, { fill: color || C.a }) +
        H.txt(x0 + w / 2 + 8, y + 4.5, ar, en, { size: 12.5 });
    },
    /* رقم كبير */
    big: function (x, y, num, ar, en, color) {
      return H.circ(x, y, 34, { fill: C.surf, stroke: color || C.a, w: 2.4 }) +
        H.raw(x, y + 7, num, { size: 19, weight: 800, fill: color || C.a }) +
        H.txt(x, y + 56, ar, en, { size: 12.5 });
    },
    /* صورة من مادة المقرر داخل الإطار المرئي */
    fig: function (lesson, i, captionAr, captionEn) {
      var im = (lesson.images || [])[i || 0];
      if (!im) return "";
      var base = captionAr ? t(captionAr, captionEn) : (im.caption || "");
      return '<figure class="vd-fig" data-figure-index="' + (i || 0) + '"><img src="' + esc(im.src) + '" alt="' +
        esc(im.alt || im.caption || "") + '" loading="lazy" decoding="async">' +
        '<figcaption class="vd-fig-caption">' + esc(figureCaption(lesson, i || 0, base)) +
        "</figcaption></figure>";
    },
    /* شريط أرقام كبيرة */
    stats: function (items) {
      return '<div class="vd-stats">' + items.map(function (it) {
        return '<div class="vd-stat"><strong>' + esc(it[0]) + "</strong><span>" +
          esc(t(it[1], it[2])) + "</span></div>";
      }).join("") + "</div>";
    },
    /* تنبيه قصير واحد */
    warn: function (ar, en) {
      return '<div class="vd-warn"><span aria-hidden="true">⚠</span><p>' + esc(t(ar, en)) + "</p></div>";
    }
  };
  /* ===== جولة مرئية كاملة: النظري نفسه مرسومًا قسمًا قسمًا ===== */
  var PALETTE = [C.a, C.b, C.c, C.d, C.e, C.f];
  var SOFTS = [C.soft, C.softB, C.softC, C.softD, C.softE, C.softF];
  function isArabicText(x) { return /[\u0600-\u06FF]/.test(String(x || "")); }
  function cleanText(x) {
    return String(x || "").replace(/\s+/g, " ").replace(/^[\s•\-–—]+/, "").trim();
  }
  function wrapLines(text, maxChars) {
    var words = cleanText(text).split(" "), lines = [], line = "";
    words.forEach(function (word) {
      if (!line) { line = word; return; }
      if ((line + " " + word).length <= maxChars) line += " " + word;
      else { lines.push(line); line = word; }
    });
    if (line) lines.push(line);
    return lines.length ? lines : [""];
  }
  function textBlock(x, y, text, width, o) {
    o = o || {};
    var size = o.size || 12.5;
    var maxChars = Math.max(12, Math.floor(width / (isArabicText(text) ? size * 0.68 : size * 0.58)));
    var lines = wrapLines(text, maxChars);
    var lh = o.lineHeight || size * 1.45;
    var out = '<text x="' + x + '" y="' + y + '" text-anchor="' + (o.anchor || "middle") +
      '" font-size="' + size + '" font-weight="' + (o.weight || 650) + '" fill="' +
      (o.fill || C.ink) + '" font-family="inherit">';
    lines.forEach(function (line, i) {
      out += '<tspan x="' + x + '" dy="' + (i ? lh : 0) + '">' + esc(line) + "</tspan>";
    });
    return { svg: out + "</text>", lines: lines.length, height: lines.length * lh };
  }
  function bubbleHeight(text, width, size) {
    size = size || 12.5;
    var maxChars = Math.max(12, Math.floor((width - 46) / (isArabicText(text) ? size * 0.68 : size * 0.58)));
    return Math.max(62, wrapLines(text, maxChars).length * size * 1.58 + 50);
  }
  function icon(kind, x, y, color, s) {
    s = s || 1; color = color || C.a;
    var p = {
      dna: "M-8-13C8-5-8 5 8 13M8-13C-8-5 8 5-8 13M-6-7h12M-6 7h12",
      flask: "M-4-14h8M-2-14v8L-11 9a4 4 0 0 0 4 6h14a4 4 0 0 0 4-6L2-6v-8M-7 6h14",
      scissors: "M-8 8L9-12M8 8L-9-12M-10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8",
      temp: "M0-14v18M-5 10a7 7 0 1 0 10 0M0-8v14",
      eye: "M-15 0Q0-13 15 0Q0 13-15 0M0-6a6 6 0 1 0 0 12 6 6 0 0 0 0-12",
      wing: "M-14 12C-4-10 8-14 15-13C13 2 2 12-14 12M-14 12C-4 4 5-3 14-11",
      leg: "M-8-13l7 10-8 4 10 12M-1-3l12-4M-9 1l-6 8",
      antenna: "M0 14V-2M0-2C-8-12-14-10-15-14M0-2C8-12 14-10 15-14M-15-14h.1M15-14h.1",
      shell: "M-13 10a14 14 0 1 1 24-8 10 10 0 1 1-17 6 6 6 0 1 0 8-5",
      star: "M0-15l4 10 11 1-8 7 3 11L0 8l-10 6 3-11-8-7 11-1z",
      worm: "M-15 7q6-14 13-5t13-4M-9 3v7M-2-1v8M6-3v8",
      spider: "M0-8a7 8 0 1 0 0 16 7 8 0 0 0 0-16M-6-3L-15-10M-7 2H-16M-6 7l-9 7M6-3l9-7M7 2h9M6 7l9 7",
      insect: "M0-12a6 7 0 1 0 0 14 6 7 0 0 0 0-14M0 2v13M-5 4L-15-2M-5 9H-16M-4 13l-9 6M5 4l10-6M5 9h11M4 13l9 6M-3-11l-7-6M3-11l7-6",
      egg: "M0-15C8-7 11 2 11 7a11 9 0 1 1-22 0c0-5 3-14 11-22z",
      cycle: "M-11-4a12 12 0 0 1 20-5M11 4a12 12 0 0 1-20 5M10-13v7H3M-10 13v-7h7",
      chart: "M-14 13h28M-9 13V2M-2 13V-6M5 13V-11M12 13V-2",
      shield: "M0-15l12 4v8c0 9-5 14-12 18C-7 11-12 6-12-3v-8zM-5 0l4 4 7-8",
      bolt: "M3-16L-9 3h8l-3 13L9-4H1z",
      drop: "M0-15C7-6 12 1 12 7a12 10 0 1 1-24 0c0-6 5-13 12-22z",
      leaf: "M-13 13C-12-5 0-14 14-14c0 15-8 27-27 27M-13 13C-5 4 3-4 13-13",
      scope: "M-4-14l7 3-8 16-7-3zM-9 8h15M-13 15h25M2-8l9-5",
      target: "M0-14a14 14 0 1 0 0 28 14 14 0 0 0 0-28M0-8a8 8 0 1 0 0 16 8 8 0 0 0 0-16M0-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4",
      layers: "M0-14l15 7-15 7-15-7zM-15 1l15 7 15-7M-15 9l15 7 15-7",
      tree: "M0 15V2M0 2L-11-7M0 2l11-9M0-4V-15M-11-7h.1M11-7h.1M0-15h.1",
      check: "M-13 1l8 9L14-12",
      x: "M-10-10L10 10M10-10L-10 10",
      gear: "M0-6a6 6 0 1 0 0 12 6 6 0 0 0 0-12M0-15v6M0 9v6M-15 0h6M9 0h6M-11-11l4 4M7 7l4 4M11-11l-4 4M-7 7l-4 4",
      link: "M-4 4a7 7 0 0 1 0-10l4-4a7 7 0 0 1 10 10l-2 2M4-4a7 7 0 0 1 0 10l-4 4a7 7 0 0 1-10-10l2-2",
      book: "M-12-13h9a5 5 0 0 1 5 5v21a5 5 0 0 0-5-5h-9zM12-13H3a5 5 0 0 0-5 5v21a5 5 0 0 1 5-5h9z"
    }[kind] || "M0-13a13 13 0 1 0 0 26 13 13 0 0 0 0-26M0-4v8M0 8h.1";
    return '<g transform="translate(' + x + " " + y + ") scale(" + s + ')" fill="none" stroke="' +
      color + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + p + '"/></g>';
  }
  function iconFor(text, course) {
    var s = String(text || "").toLowerCase();
    var rules = [
      [/primer|بادئ/, "link"], [/taq|بوليميراز ثابت|thermostable/, "temp"],
      [/master mix|المزيج الرئيسي/, "flask"], [/\btm\b|درجة انصهار|melting temperature/, "temp"],
      [/rt-pcr|نسخ عكسي|reverse transcription/, "cycle"], [/qpcr|real-time|قياس لحظي|quantitative/, "chart"],
      [/polymerase|بوليميراز/, "gear"], [/عين|eye|بصر|vision/, "eye"], [/جناح|wing|طيران|flight/, "wing"],
      [/رجل|أرجل|leg|قدم|feet|foot/, "leg"], [/قرن|antenna|استشعار/, "antenna"],
      [/صدف|shell|قوقع|snail|رخوي|mollusc/, "shell"], [/نجم|star|شوكيات|echinoderm/, "star"],
      [/دود|worm|حلقي|annelid|علقة|leech/, "worm"], [/عنكبوت|spider|عقرب|scorpion/, "spider"],
      [/بيض|egg|يرقة|larva|عذراء|pupa/, "egg"], [/حرارة|temperature|°|تسخين|heat/, "temp"],
      [/قطع|restriction|scissors|إنزيم.*قص|cleav/, "scissors"],
      [/dna|rna|جين|gene|كروموسوم|chromosome|نيوكليوتيد|nucleotide/, "dna"],
      [/ماء|water|هيموليمف|hemolymph|دم|blood|دوري|circulat/, "drop"],
      [/طاقة|energy|atp|فلورة|fluorescen/, "bolt"], [/حماية|protect|مناعة|immune|دفاع|defen/, "shield"],
      [/عدد|حساب|قياس|measure|count|نسبة|percent/, "chart"],
      [/دورة|cycle|تكرار|repeat|انسلاخ|molt/, "cycle"], [/طبق|layer|جدار|wall|كيوتيكل|cuticle/, "layers"],
      [/تصنيف|classif|شعبة|phylum|طائفة|class/, "tree"], [/رابط|ارتباط|bind|bond|زوج|pair/, "link"],
      [/مختبر|lab|تجربة|experiment|أنبوب|tube/, "flask"], [/مجهر|microscope|فحص|examin/, "scope"],
      [/هدف|target|وظيفة|function/, "target"], [/حشرة|insect|مفصلي|arthropod/, "insect"],
      [/نبات|plant|ورقة|leaf/, "leaf"], [/آلية|mechanism|عملية|process|جهاز|system/, "gear"]
    ];
    for (var i = 0; i < rules.length; i++) if (rules[i][0].test(s)) return rules[i][1];
    return course === "entomology-2" ? "insect" : course === "invertebrates-2" ? "shell" : "dna";
  }
  function clauses(body) {
    var sentences = cleanText(body).split(/(?<=[.!؟])\s+/).filter(Boolean);
    var out = [];
    sentences.forEach(function (sentence) {
      var parts = sentence.split(/\s*[؛;]\s*/).filter(Boolean);
      parts.forEach(function (part) {
        if (part.length > 95) {
          var sub = part.split(/\s*،\s*|\s*,\s+(?=[A-Z])|\s+ثم\s+|\s+و(?=[\u0600-\u06FF]{3,})/).filter(function (x) { return x.length > 12; });
          if (sub.length > 1) { out.push.apply(out, sub); return; }
        }
        out.push(part.replace(/[.!؟]$/, ""));
      });
    });
    out = out.map(cleanText).filter(function (x) { return x.length > 5; });
    if (out.length > 8) {
      var head = out.slice(0, 7);
      head.push(out.slice(7).join("؛ "));
      out = head;
    }
    return out.length ? out : [cleanText(body)];
  }
  function shortText(text, max) {
    var clean = cleanText(text);
    if (clean.length <= max) return clean;
    var cut = clean.slice(0, max);
    var stop = Math.max(cut.lastIndexOf("؛"), cut.lastIndexOf(";"), cut.lastIndexOf("،"),
      cut.lastIndexOf(","), cut.lastIndexOf(" "));
    return cut.slice(0, stop > max * 0.55 ? stop : max).trim() + "…";
  }
  function noticeClause(text) {
    var parts = clauses(text), best = parts[0] || cleanText(text), bestScore = -1;
    parts.forEach(function (part) {
      var score = 0;
      if (/\d|%|°/.test(part)) score += 3;
      if (/بينما|مقابل|لكن|الفرق|whereas|but|difference|compared/i.test(part)) score += 3;
      if (/وظيفة|مسؤول|يؤدي|ينتج|يمنع|يسمح|function|responsible|produces|prevents|allows/i.test(part)) score += 2;
      if (/لأن|بسبب|لذلك|because|therefore|so that/i.test(part)) score += 2;
      if (part.length >= 30 && part.length <= 150) score += 1;
      if (score > bestScore) { bestScore = score; best = part; }
    });
    return shortText(best, 150);
  }
  function captionHtml(text) {
    return text ? '<p class="vd-caption"><strong>' + esc(t("لاحظ:", "Notice:")) +
      "</strong> " + esc(text) + "</p>" : "";
  }
  function figureCaption(lesson, i, base) {
    var sections = lesson.sections || [];
    var section = sections[Math.min(i, Math.max(sections.length - 1, 0))];
    var notice = section ? noticeClause(section[1]) : shortText(lesson.summary, 150);
    return base + t(" — لاحظ: ", " — Notice: ") + notice;
  }
  function shortLabel(text) {
    var clean = cleanText(text).split(/[:：؛;]/)[0];
    return shortText(clean, 30);
  }
  function nodeBubble(x, y, w, item, index, size) {
    var color = PALETTE[index % PALETTE.length], soft = SOFTS[index % SOFTS.length];
    var h = bubbleHeight(item.text, w, size || 12.5);
    var tb = textBlock(x + w / 2 + 10, y + 29, item.text, w - 56, { size: size || 12.5, weight: 650 });
    var svg = H.rect(x, y, w, h, { rx: 18, fill: soft, stroke: color, w: 1.8 }) +
      H.circ(x + 24, y + 24, 17, { fill: C.surf, stroke: color, w: 1.8 }) +
      icon(item.icon, x + 24, y + 24, color, 0.72) + tb.svg;
    return { svg: svg, h: h };
  }
  function sceneSvg(height, inner, label) {
    return H.svg(360, Math.ceil(height), inner, label);
  }
  function itemsFrom(texts, course) {
    var fallback = course === "entomology-2" ? "insect" : course === "invertebrates-2" ? "shell" : "dna";
    var rotate = ["target", "gear", "layers", "chart", "link", "book", "shield", "bolt"];
    return texts.map(function (text, i) {
      var kind = iconFor(text, course);
      if (kind === fallback && !/dna|rna|جين|gene|حشرة|insect|صدف|shell|قوقع|snail/.test(String(text).toLowerCase())) {
        kind = rotate[i % rotate.length];
      }
      return { text: cleanText(text), icon: kind };
    });
  }
  function sceneFlow(items, course, label) {
    var y = 18, s = "", pos = [];
    items.forEach(function (item, i) {
      var left = i % 2 === 0;
      var bx = left ? 58 : 34, bw = 268;
      var node = nodeBubble(bx, y, bw, item, i);
      var cx = left ? 30 : 330, cy = y + Math.min(42, node.h / 2);
      pos.push([cx, cy]);
      s += node.svg + H.circ(cx, cy, 19, { fill: PALETTE[i % 6], stroke: C.surf, w: 2 }) +
        H.raw(cx, cy + 5, String(i + 1), { size: 14, weight: 800, fill: "#fff" });
      y += node.h + 30;
    });
    var path = "";
    for (var i = 1; i < pos.length; i++) {
      path += H.path("M" + pos[i - 1][0] + " " + (pos[i - 1][1] + 20) +
        " C " + pos[i - 1][0] + " " + (pos[i][1] - 34) + ", " + pos[i][0] + " " +
        (pos[i][1] - 34) + ", " + pos[i][0] + " " + (pos[i][1] - 21),
        { stroke: PALETTE[i % 6], w: 3, dash: "2 7" });
    }
    return sceneSvg(y - 8, path + s, label);
  }
  function sceneGrid(items, course, label, form) {
    var cols = items.length === 1 ? 1 : 2, colW = cols === 1 ? 312 : 164;
    var rows = Math.ceil(items.length / cols), y = form === "tree" ? 118 : 18, s = "";
    if (form === "tree" || form === "radial") {
      var centerColor = form === "tree" ? C.a : C.c;
      s += H.circ(180, 38, 29, { fill: form === "tree" ? C.soft : C.softC, stroke: centerColor, w: 2.4 }) +
        icon(iconFor(label, course), 180, 38, centerColor, 1.1) +
        textBlock(180, 84, shortLabel(label), 300, { size: 13.5, weight: 800, fill: centerColor }).svg;
      y = 118;
    }
    for (var r = 0; r < rows; r++) {
      var rowItems = items.slice(r * cols, r * cols + cols);
      var heights = rowItems.map(function (it) { return bubbleHeight(it.text, colW, 11.8); });
      var rowH = Math.max.apply(null, heights);
      rowItems.forEach(function (item, c) {
        var idx = r * cols + c;
        var x = cols === 1 ? 24 : 14 + c * 176;
        if (form === "tree" || form === "radial") {
          s += H.path("M180 98 C180 " + (y - 12) + ", " +
            (x + colW / 2) + " " + (y - 16) + ", " + (x + colW / 2) + " " + y,
            { stroke: PALETTE[idx % 6], w: 2.2, dash: "3 6" });
        }
        s += nodeBubble(x, y, colW, item, idx, 11.8).svg;
      });
      y += rowH + 18;
    }
    return sceneSvg(y, s, label);
  }
  function sceneColumns(items, course, label) {
    var mid = Math.ceil(items.length / 2);
    var groups = [items.slice(0, mid), items.slice(mid)];
    var colHeights = groups.map(function (g) {
      return 58 + g.reduce(function (a, it) { return a + bubbleHeight(it.text, 164, 11.8) + 12; }, 0);
    });
    var height = Math.max.apply(null, colHeights) + 18, s = "";
    groups.forEach(function (group, gi) {
      var x = 14 + gi * 176, y = 66, color = PALETTE[gi * 2 % 6];
      s += H.rect(x, 14, 164, 42, { rx: 21, fill: SOFTS[gi * 2 % 6], stroke: color, w: 2 }) +
        icon(group[0] ? group[0].icon : "target", x + 24, 35, color, 0.8) +
        textBlock(x + 94, 40, group[0] ? shortLabel(group[0].text) : "", 118,
          { size: 11.5, weight: 800, fill: color }).svg;
      group.forEach(function (item, i) {
        var node = nodeBubble(x, y, 164, item, gi * 3 + i, 11.8);
        s += node.svg; y += node.h + 12;
      });
    });
    s += H.line(180, 24, 180, height - 22, { stroke: C.line, w: 2, dash: "4 7" }) +
      H.circ(180, 35, 17, { fill: C.surf, stroke: C.mut, w: 1.8 }) +
      H.raw(180, 40, "VS", { size: 11, weight: 800, fill: C.mut });
    return sceneSvg(height, s, label);
  }
  function sceneLayers(items, course, label) {
    var y = 16, s = "";
    items.forEach(function (item, i) {
      var inset = (i % 3) * 14, w = 332 - inset * 2;
      var node = nodeBubble(14 + inset, y, w, item, i);
      s += node.svg;
      if (i < items.length - 1) s += H.arrow(180, y + node.h + 2, 180, y + node.h + 18, { stroke: PALETTE[(i + 1) % 6], w: 2.6 });
      y += node.h + 22;
    });
    return sceneSvg(y, s, label);
  }
  function sceneCycle(items, course, label) {
    if (items.length < 3 || items.length > 6 || items.some(function (it) { return it.text.length > 45; })) return sceneFlow(items, course, label);
    var cx = 180, cy = 190, rx = 112, ry = 128, s = "";
    s += H.ell(cx, cy, rx, ry, { fill: "none", stroke: C.line, w: 3, dash: "3 9" }) +
      H.circ(cx, cy, 42, { fill: C.soft, stroke: C.a, w: 2.4 }) + icon("cycle", cx, cy - 8, C.a, 1.25) +
      H.txt(cx, cy + 30, "تتكرر", "Repeats", { size: 12, fill: C.a });
    var maxBottom = 0;
    items.forEach(function (item, i) {
      var ang = -Math.PI / 2 + i * Math.PI * 2 / items.length;
      var nx = cx + Math.cos(ang) * rx, ny = cy + Math.sin(ang) * ry;
      var w = 154, h = bubbleHeight(item.text, w, 11.4);
      var x = Math.max(8, Math.min(360 - w - 8, nx - w / 2));
      var y = Math.max(8, ny - h / 2);
      maxBottom = Math.max(maxBottom, y + h);
      s += nodeBubble(x, y, w, item, i, 11.4).svg +
        H.circ(nx, ny, 15, { fill: PALETTE[i % 6], stroke: C.surf, w: 2 }) +
        H.raw(nx, ny + 5, String(i + 1), { size: 12, weight: 800, fill: "#fff" });
    });
    return sceneSvg(maxBottom + 18, s, label);
  }
  function sceneTimeline(items, course, label) {
    var y = 18, s = "", centers = [];
    items.forEach(function (item, i) {
      var year = (item.text.match(/\b(1[89]\d\d|20\d\d)\b/) || [])[0] || String(i + 1);
      var node = nodeBubble(76, y, 268, item, i);
      centers.push(y + 28);
      s += node.svg + H.circ(38, y + 28, 25, { fill: SOFTS[i % 6], stroke: PALETTE[i % 6], w: 2.2 }) +
        H.raw(38, y + 33, year, { size: year.length > 2 ? 11 : 15, weight: 800, fill: PALETTE[i % 6] });
      y += node.h + 24;
    });
    if (centers.length > 1) s = H.line(38, centers[0] + 27, 38, centers[centers.length - 1] - 27,
      { stroke: C.line, w: 3, dash: "3 8" }) + s;
    return sceneSvg(y, s, label);
  }
  function motif(course, x, y, color) {
    if (course === "entomology-2") {
      return H.ell(x, y + 18, 34, 58, { fill: C.soft, stroke: color, w: 2.6 }) +
        H.circ(x, y - 48, 24, { fill: C.softB, stroke: C.b, w: 2.4 }) +
        H.ell(x - 58, y - 8, 48, 20, { fill: C.softF, stroke: C.f, w: 2, rot: -28, opacity: 0.8 }) +
        H.ell(x + 58, y - 8, 48, 20, { fill: C.softF, stroke: C.f, w: 2, rot: 28, opacity: 0.8 }) +
        H.path("M" + (x - 28) + " " + (y + 5) + "l-42-24M" + (x - 32) + " " + (y + 30) + "h-48M" +
          (x - 26) + " " + (y + 55) + "l-38 30M" + (x + 28) + " " + (y + 5) + "l42-24M" +
          (x + 32) + " " + (y + 30) + "h48M" + (x + 26) + " " + (y + 55) + "l38 30",
          { stroke: color, w: 3 }) +
        H.path("M" + (x - 10) + " " + (y - 68) + "q-24-24-38-20M" + (x + 10) + " " + (y - 68) +
          "q24-24 38-20", { stroke: C.b, w: 3 });
    }
    if (course === "invertebrates-2") {
      var s = H.circ(x, y, 34, { fill: C.soft, stroke: color, w: 2.6 });
      for (var i = 0; i < 5; i++) {
        var a = -Math.PI / 2 + i * Math.PI * 2 / 5;
        s += H.path("M" + x + " " + y + " L" + (x + Math.cos(a) * 92) + " " + (y + Math.sin(a) * 82),
          { stroke: color, w: 25 }) +
          H.circ(x + Math.cos(a) * 92, y + Math.sin(a) * 82, 13, { fill: SOFTS[i % 6], stroke: PALETTE[i % 6], w: 2 });
      }
      return s + H.circ(x, y, 17, { fill: C.surf, stroke: color, w: 2.4 }) + icon("target", x, y, color, 0.8);
    }
    var d1 = "", d2 = "", rungs = "";
    for (var j = 0; j <= 36; j++) {
      var yy = y - 78 + j * 4.4, tt = j / 36 * Math.PI * 3;
      var x1 = x + Math.sin(tt) * 42, x2 = x - Math.sin(tt) * 42;
      d1 += (j ? "L" : "M") + x1.toFixed(1) + " " + yy.toFixed(1);
      d2 += (j ? "L" : "M") + x2.toFixed(1) + " " + yy.toFixed(1);
      if (j % 4 === 0) rungs += H.line(x1, yy, x2, yy, { stroke: PALETTE[(j / 4) % 6], w: 6 });
    }
    return rungs + H.path(d1, { stroke: C.a, w: 4 }) + H.path(d2, { stroke: C.d, w: 4 });
  }
  function sceneAnatomy(items, course, label) {
    var s = H.rect(54, 14, 252, 196, { rx: 28, fill: C.surf, stroke: C.line, w: 1.8 }) +
      motif(course, 180, 112, C.a) +
      H.circ(82, 42, 21, { fill: C.softC, stroke: C.c, w: 2 }) +
      icon(iconFor(label, course), 82, 42, C.c, 0.9) +
      textBlock(196, 47, shortLabel(label), 190, { size: 13, weight: 800, fill: C.a }).svg;
    [[112, 78], [248, 78], [112, 150], [248, 150]].slice(0, Math.min(items.length, 4))
      .forEach(function (pos, i) {
        s += H.circ(pos[0], pos[1], 14, { fill: PALETTE[i % 6], stroke: C.surf, w: 2 }) +
          H.raw(pos[0], pos[1] + 5, String(i + 1), { size: 12, weight: 800, fill: "#fff" });
      });
    var y = 228;
    for (var r = 0; r < Math.ceil(items.length / 2); r++) {
      var row = items.slice(r * 2, r * 2 + 2);
      var hs = row.map(function (it) { return bubbleHeight(it.text, 164, 11.8); });
      row.forEach(function (item, c) {
        var idx = r * 2 + c, x = 14 + c * 176;
        var anchor = [[112, 78], [248, 78], [112, 150], [248, 150]][idx % 4];
        s += H.path("M" + anchor[0] + " " + anchor[1] + " C" + anchor[0] + " " + (y - 18) + ", " + (x + 82) + " " + (y - 16) + ", " + (x + 82) + " " + y,
          { stroke: PALETTE[idx % 6], w: 2.2, dash: "3 6" }) + nodeBubble(x, y, 164, item, idx, 11.8).svg +
          H.circ(x + 164, y, 13, { fill: PALETTE[idx % 6], stroke: C.surf, w: 2 }) +
          H.raw(x + 164, y + 5, String(idx + 1), { size: 11.5, weight: 800, fill: "#fff" });
      });
      y += Math.max.apply(null, hs) + 18;
    }
    return sceneSvg(y, s, label);
  }
  function chooseForm(section, index, lesson) {
    var text = (section[0] + " " + section[1]).toLowerCase();
    if (/\b(1[89]\d\d|20\d\d)\b/.test(text)) return "timeline";
    if (/دورة|cycle|تتكرر|repeats|circular/.test(text)) return "cycle";
    if (/مقابل|بينما|الفرق|مقارنة|versus|whereas|difference|compared/.test(text)) return "columns";
    if (/أنواع|تصنيف|طوائف|شعب|types|classification|classes|phyla/.test(text)) return "tree";
    if (/طبقات|layers|تركيب|أجزاء|structure|parts|سطح|surface/.test(text)) return index % 2 ? "layers" : "anatomy";
    if (/ثم|يدخل|ينتقل|يتحول|خطوات|مراحل|then|steps|stages|process|آلية|mechanism/.test(text)) return "flow";
    return ["radial", "flow", "anatomy", "layers", "tree", "columns"][(index + (lesson.order || 0)) % 6];
  }
  function formGuide(form) {
    return {
      flow: t("تابع الأسهم خطوة خطوة", "Follow the arrows step by step"),
      cycle: t("امشِ مع الدورة وارجع للبداية", "Walk the cycle back to the start"),
      columns: t("قارن الجانبين بصريًا", "Compare the two sides visually"),
      tree: t("تفرّع من الفكرة الأم", "Branch out from the parent idea"),
      layers: t("انزل طبقة طبقة", "Move down layer by layer"),
      anatomy: t("اربط كل تسمية بالرسم", "Connect each label to the drawing"),
      timeline: t("امشِ مع الزمن", "Walk through time"),
      radial: t("كل فرع حوالين الفكرة المركزية", "Every branch around the central idea")
    }[form] || "";
  }
  function block(no, title, guide, body, kind, caption) {
    return '<section class="vd-block vd-block--' + kind + '" data-visual-block>' +
      '<header class="vd-block-head"><span class="vd-block-no">' + no + "</span><div><h4>" +
      esc(title) + "</h4>" + (guide ? "<p>" + esc(guide) + "</p>" : "") + "</div></header>" +
      body + captionHtml(caption) + "</section>";
  }
  function roadmapBlock(lesson, course, no) {
    var items = itemsFrom([lesson.objective].concat(lesson.sections.map(function (s) { return s[0]; })), course);
    return block(no, t("خريطة المحاضرة", "Lecture map"),
      t("الهدف ثم محطات النظري بالترتيب", "The objective, then the theory stops in order"),
      sceneFlow(items, course, lesson.title), "roadmap",
      t("دي خريطة «" + lesson.title + "» من الهدف لآخر قسم؛ ابدأ بالهدف: ",
        "This maps “" + lesson.title + "” from the objective to the last section; start with the objective: ") +
      shortText(lesson.objective, 140));
  }
  function sectionScene(section, index, lesson, course) {
    var items = itemsFrom(clauses(section[1]), course);
    var form = chooseForm(section, index, lesson);
    var scene = form === "flow" ? sceneFlow(items, course, section[0]) :
      form === "cycle" ? sceneCycle(items, course, section[0]) :
      form === "columns" ? sceneColumns(items, course, section[0]) :
      form === "layers" ? sceneLayers(items, course, section[0]) :
      form === "timeline" ? sceneTimeline(items, course, section[0]) :
      form === "anatomy" ? sceneAnatomy(items, course, section[0]) :
      sceneGrid(items, course, section[0], form);
    var intro = {
      flow: t("المشهد بيحوّل «" + section[0] + "» لخطوات مرتبة؛ امشِ مع الأرقام من أول خطوة لآخرها.",
        "This scene turns “" + section[0] + "” into ordered steps; follow the numbers from first to last."),
      cycle: t("المشهد بيوريك «" + section[0] + "» كدورة بترجع لبدايتها؛ تتبّع الأرقام حوالين المركز.",
        "This scene shows “" + section[0] + "” as a loop returning to its start; trace the numbers around the centre."),
      columns: t("المشهد بيقسم «" + section[0] + "» لجانبين عشان تقارن بينهم عينك بسرعة.",
        "This scene splits “" + section[0] + "” into two sides so your eye can compare them quickly."),
      tree: t("المشهد بيفرّع «" + section[0] + "» من الفكرة الأم اللي فوق لفروعها اللي تحت.",
        "This scene branches “" + section[0] + "” from the parent idea at the top to its branches below."),
      layers: t("المشهد بيرتب «" + section[0] + "» طبقات فوق بعض؛ انزل من الطبقة الأولى للأخيرة.",
        "This scene stacks “" + section[0] + "” in layers; move from the first layer to the last."),
      anatomy: t("النموذج اللي في النص بيمثل «" + section[0] + "»، والأرقام عليه مربوطة ببطاقات التسمية اللي تحته.",
        "The central model represents “" + section[0] + "”, and its numbers match the label cards below."),
      timeline: t("المشهد بيرتب «" + section[0] + "» على خط زمني؛ امشِ من الأقدم للأحدث.",
        "This scene puts “" + section[0] + "” on a timeline; move from oldest to newest."),
      radial: t("المشهد بيحط «" + section[0] + "» في النص وفروعها حواليها؛ اربط كل فرع بالعنوان المركزي.",
        "This scene puts “" + section[0] + "” in the centre with its branches around it; connect each branch to the central title.")
    }[form] || t("المشهد بيشرح «" + section[0] + "» بصريًا.",
      "This scene explains “" + section[0] + "” visually.");
    return { form: form, guide: formGuide(form), scene: scene, steps: items.map(function (it) { return it.text; }),
      caption: captionHtml(intro + t(" أهم نقطة: ", " Key point: ") + noticeClause(section[1])) };
  }
  function sectionBlock(section, index, lesson, course, no) {
    var part = sectionScene(section, index, lesson, course);
    return block(no, section[0], part.guide, part.scene + part.caption, part.form);
  }
  function tableBlock(lesson, course, no) {
    if (!lesson.table || !lesson.table.rows.length) return "";
    var headers = lesson.table.headers, rows = lesson.table.rows;
    var y = 16, s = "";
    rows.forEach(function (row, ri) {
      var label = row[0], cells = row.slice(1);
      var cellW = cells.length > 1 ? 154 : 312;
      var heights = cells.map(function (cell) { return bubbleHeight(cell, cellW, 11.8); });
      var cellsH = Math.max.apply(null, heights);
      var labelLines = wrapLines(label, 24).length;
      var headerH = Math.max(72, 38 + labelLines * 20);
      var h = headerH + cellsH + 18;
      var color = PALETTE[ri % 6];
      s += H.rect(12, y, 336, h, { rx: 20, fill: C.surf, stroke: color, w: 1.8 }) +
        H.circ(42, y + 30, 20, { fill: SOFTS[ri % 6], stroke: color, w: 2 }) +
        icon(iconFor(label, course), 42, y + 30, color, 0.85);
      s += textBlock(196, y + 36, label, 250, { size: 13.5, weight: 800, fill: color }).svg;
      cells.forEach(function (cell, ci) {
        var x = cells.length > 1 ? 18 + ci * 166 : 24;
        if (headers[ci + 1]) {
          s += H.txt(x + cellW / 2, y + headerH - 8, headers[ci + 1], headers[ci + 1],
            { size: 11, weight: 800, fill: PALETTE[(ri + ci + 1) % 6] });
        }
        s += nodeBubble(x, y + headerH + 2, cellW, { text: cell, icon: iconFor(cell, course) }, ri + ci + 1, 11.8).svg;
      });
      y += h + 16;
    });
    return block(no, t("الجدول مرئيًا", "The table, visually"),
      t("كل صف مشهد وكل خلية بطاقة مرسومة", "Each row a scene, each cell a drawn card"),
      sceneSvg(y, s, t("جدول الدرس", "Lesson table")), "table",
      t("كل صف في المشهد بيقارن " + headers.slice(1).join(" و") +
        "؛ ابدأ بصف «" + rows[0][0] + "» ولاحظ: ",
        "Each row in the scene compares " + headers.slice(1).join(" and ") +
        "; start with the “" + rows[0][0] + "” row and notice: ") +
      noticeClause(rows[0].slice(1).join("؛ ")));
  }
  function termsBlock(lesson, course, no) {
    if (!lesson.terms || !lesson.terms.length) return "";
    var tiles = lesson.terms.map(function (term, i) {
      var color = PALETTE[i % 6];
      return '<div class="vd-term" style="--vd-color:' + color + ';--vd-soft:' + SOFTS[i % 6] + '">' +
        '<span class="vd-term-icon">' + H.svg(44, 44, icon(itemsFrom([term.join(" ")], course)[0].icon === (course === "entomology-2" ? "insect" : course === "invertebrates-2" ? "shell" : "dna") ? ["target","gear","layers","chart","link","book","shield","bolt"][i % 8] : itemsFrom([term.join(" ")], course)[0].icon, 22, 22, color, 1), term[0]) +
        "</span><strong>" + esc(term[0]) + "</strong><p>" + esc(term[1]) + "</p></div>";
    }).join("");
    return block(no, t("المصطلحات بالصور", "Terms in pictures"),
      t("رمز لكل مصطلح وتعريفه في سطر", "A symbol for each term and its one-line meaning"),
      '<div class="vd-terms">' + tiles + "</div>", "terms",
      t("كل بلاطة فيها رمز ومصطلح وتعريفه؛ ركّز خصوصًا على " +
        lesson.terms.slice(0, 3).map(function (term) { return "«" + term[0] + "»"; }).join(" و") +
        " واربط كل مصطلح برمزه.",
        "Each tile has a symbol, a term and its meaning; focus especially on " +
        lesson.terms.slice(0, 3).map(function (term) { return "“" + term[0] + "”"; }).join(", ") +
        " and connect each term to its symbol."));
  }
  function keyBlock(lesson, course, no) {
    if (!lesson.key || !lesson.key.length) return "";
    return block(no, t("نقاط التثبيت", "Anchor points"),
      t("المحطات اللي لازم تفضل في دماغك", "The stops that must stay in your head"),
      sceneFlow(itemsFrom(lesson.key, course), course, t("نقاط مفتاحية", "Key points")), "key",
      t("دي أهم محطات الدرس مرسومة كطريق مرقم؛ أول محطة تثبتها: ",
        "These are the lesson's main stops drawn as a numbered path; anchor the first one: ") +
      shortText(lesson.key[0], 150));
  }
  function mistakesBlock(lesson, course, no) {
    if (!lesson.mistakes || !lesson.mistakes.length) return "";
    var panels = lesson.mistakes.map(function (m, i) {
      return '<div class="vd-mistake"><span class="vd-mistake-x">' +
        H.svg(44, 44, icon("x", 22, 22, C.e, 1.05), t("خطأ", "Mistake")) +
        "</span><p>" + esc(m) + '</p><span class="vd-mistake-check">' +
        H.svg(36, 36, icon("check", 18, 18, C.b, 0.85), t("انتبه", "Watch out")) + "</span></div>";
    }).join("");
    return block(no, t("خد بالك", "Watch out"),
      t("أخطاء شائعة مرسومة بعلامة الخطر", "Common mistakes marked with a danger sign"),
      '<div class="vd-mistakes">' + panels + "</div>", "mistakes",
      t("علامة × الحمرا معناها غلطة تتجنبها؛ أهم واحدة هنا: ",
        "The red × marks a mistake to avoid; the most important one here: ") +
      shortText(lesson.mistakes[0], 150));
  }
  function summaryBlock(lesson, course, no) {
    var s = H.circ(180, 66, 46, { fill: C.softC, stroke: C.c, w: 2.6 }) +
      icon("target", 180, 66, C.c, 1.45);
    var tb = textBlock(180, 142, lesson.summary, 300, { size: 14, weight: 750 });
    s += tb.svg;
    var chipsY = 142 + tb.height + 24;
    var chipY = chipsY;
    for (var r = 0; r < Math.ceil(lesson.sections.length / 2); r++) {
      var row = lesson.sections.slice(r * 2, r * 2 + 2);
      var rowH = Math.max.apply(null, row.map(function (section) { return bubbleHeight(section[0], 148, 11.5); }));
      row.forEach(function (section, c) {
        var i = r * 2 + c, x = 24 + c * 164;
        s += H.path("M180 112 C180 " + (chipY - 14) + ", " + (x + 74) + " " + (chipY - 16) + ", " + (x + 74) + " " + chipY,
          { stroke: PALETTE[i % 6], w: 2.2, dash: "3 6" }) +
          nodeBubble(x, chipY, 148, { text: section[0], icon: iconFor(section[0], course) }, i, 11.5).svg;
      });
      chipY += rowH + 16;
    }
    var height = chipY + 8;
    return block(no, t("الخلاصة في مشهد", "The summary as a scene"),
      t("كل أقسام المحاضرة بتتجمع هنا", "Every lecture section gathers here"),
      sceneSvg(height, s, t("خلاصة الدرس", "Lesson summary")), "summary",
      t("المشهد الأخير بيجمع أقسام «" + lesson.title + "» حوالين الخلاصة؛ افتكر منها: ",
        "The final scene gathers the sections of “" + lesson.title + "” around the summary; remember: ") +
      shortText(lesson.summary, 150));
  }

  function mindmapBlock(lesson, course, no) {
    var items = itemsFrom(lesson.sections.map(function (sec) { return sec[0]; }), course);
    return block(no, t("خريطة ذهنية للدرس", "Lesson mind map"),
      t("الدرس كله في صورة واحدة قبل التفاصيل", "The whole lesson in one picture before the details"),
      sceneGrid(items, course, lesson.title, "radial"), "mindmap",
      t("العنوان في النص وأقسام «" + lesson.title + "» فروع حواليه؛ الهدف: ",
        "The title sits in the centre and the sections of “" + lesson.title + "” branch around it; the objective: ") +
      shortText(lesson.objective, 140));
  }
  function extractStats(lesson) {
    var text = [lesson.objective, lesson.summary].concat(lesson.key || [],
      lesson.sections.map(function (sec) { return sec[0] + " " + sec[1]; })).join(" ");
    var seen = {}, out = [];
    var re = /(\d+(?:[.,]\d+)?(?:\s*[–-]\s*\d+(?:[.,]\d+)?)?\s*(?:%|٪|°م|°C|bp|kb|Mb|nm|µm|μm|mm|cm|ساعة|دقيقة|ثانية|يوم|أيام|زوج|أزواج|hour|minute|second|day|pairs?)?)/g;
    var m;
    while ((m = re.exec(text)) && out.length < 4) {
      var v = m[1].trim();
      if (!v || seen[v]) continue;
      var num = parseFloat(v.replace(/[^0-9.]/g, ""));
      var hasUnit = /%|٪|°|bp|kb|Mb|nm|µm|μm|mm|cm|ساعة|دقيقة|ثانية|يوم|أيام|زوج|أزواج|hour|minute|second|day|pair/.test(v);
      if (!hasUnit && !(num >= 20 && num <= 100000)) continue;
      if (/^(19|20)\d\d$/.test(v)) continue;
      seen[v] = 1;
      var ctx = text.slice(Math.max(0, m.index - 42), m.index + v.length + 42);
      out.push([v, shortText(ctx.replace(v, " "), 44), shortText(ctx.replace(v, " "), 44)]);
    }
    if (out.length < 2) {
      out.push([String(lesson.sections.length), t("أقسام في الدرس", "sections in the lesson"), t("أقسام في الدرس", "sections in the lesson")]);
      out.push([String((lesson.terms || []).length), t("مصطلحات أساسية", "key terms"), t("مصطلحات أساسية", "key terms")]);
    }
    return out.slice(0, 4);
  }
  function statsBlock(lesson, course, no) {
    var stats = extractStats(lesson);
    return block(no, t("أرقام الدرس الكبيرة", "The lesson's big numbers"),
      t("الأرقام اللي بتتسأل في الامتحان", "The figures exams ask about"),
      H.stats(stats), "stats",
      t("ثبّت الأرقام دي مع وحداتها؛ أولها " + stats[0][0] + " وآخرها " + stats[stats.length - 1][0] + ".",
        "Anchor these figures with their units; from " + stats[0][0] + " to " + stats[stats.length - 1][0] + "."));
  }
  function timelineBlock(lesson, course, no) {
    var dated = [];
    lesson.sections.forEach(function (sec) {
      clauses(sec[1]).forEach(function (c) {
        if (/\b(1[89]\d\d|20\d\d)\b/.test(c)) dated.push(sec[0] + ": " + c);
      });
    });
    var stageLike = /تحول|metamorphosis|يرقة|larva|عذراء|pupa|انسلاخ|molt|مراحل|stages/i.test(
      lesson.title + " " + lesson.sections.map(function (sec) { return sec[0]; }).join(" "));
    if (!dated.length && !stageLike) return "";
    var items = dated.length ? dated.slice(0, 6)
      : lesson.sections.map(function (sec) { return sec[0] + ": " + noticeClause(sec[1]); });
    return block(no, t("الخط الزمني", "Timeline"),
      t("الأحداث والمراحل بترتيبها", "Events and stages in order"),
      sceneTimeline(itemsFrom(items, course), course, lesson.title), "timeline",
      t("امشِ من أول محطة لآخر محطة واربط كل مرحلة باللي بعدها.",
        "Walk from the first stop to the last and link each stage to the next."));
  }
  function comparisonBlock(lesson, course, no) {
    var tbl = lesson.table;
    if (!tbl || !tbl.rows.length) return "";
    if (tbl.headers.length < 3) {
      var pairs = [];
      for (var pi = 0; pi + 1 < tbl.rows.length && pairs.length < 3; pi += 2) {
        pairs.push([tbl.rows[pi], tbl.rows[pi + 1]]);
      }
      if (!pairs.length) return "";
      var pairRows = pairs.map(function (pair) {
        return '<div class="vd-vs-row"><div class="vd-vs-cell vd-vs-left"><strong>' + esc(pair[0][0]) +
          "</strong><p>" + esc(pair[0][1]) + '</p></div><div class="vd-vs-mid"><span>' +
          esc(t("قارن بينهما", "Compare them")) + '</span><b aria-hidden="true">VS</b></div>' +
          '<div class="vd-vs-cell vd-vs-right"><strong>' + esc(pair[1][0]) + "</strong><p>" +
          esc(pair[1][1]) + "</p></div></div>";
      }).join("");
      return block(no, t("مفاهيم متقاربة جنب بعض", "Paired concepts side by side"),
        t("ميّز بين كل مفهومين متجاورين", "Tell each neighbouring pair apart"),
        '<div class="vd-vs">' + pairRows + "</div>", "comparison",
        t("اقرأ كل زوج أفقيًا وحدد الفرق الجوهري بين المفهومين قبل ما تكمل.",
          "Read each pair across and name the essential difference before moving on."));
    }
    var left = tbl.headers[1], right = tbl.headers[2];
    var rows = tbl.rows.slice(0, 5).map(function (row, i) {
      return '<div class="vd-vs-row"><div class="vd-vs-cell vd-vs-left"><strong>' + esc(left) +
        "</strong><p>" + esc(row[1]) + '</p></div><div class="vd-vs-mid"><span>' + esc(row[0]) +
        '</span><b aria-hidden="true">VS</b></div><div class="vd-vs-cell vd-vs-right"><strong>' +
        esc(right) + "</strong><p>" + esc(row[2]) + "</p></div></div>";
    }).join("");
    return block(no, t("مقارنة جنب بعض: " + left + " و" + right, "Side by side: " + left + " vs " + right),
      t("نفس وجه المقارنة في الصف الواحد", "The same comparison point in each row"),
      '<div class="vd-vs">' + rows + "</div>", "comparison",
      t("اقرأ كل صف أفقيًا: " + left + " قصاد " + right + " في نفس النقطة، وده أكتر شكل بييجي في الأسئلة.",
        "Read each row across: " + left + " against " + right + " on the same point — the shape questions love."));
  }
  function topFiveBlock(lesson, course, no) {
    var points = (lesson.key || []).slice(0, 5);
    lesson.sections.forEach(function (sec) {
      if (points.length < 5) points.push(sec[0] + ": " + noticeClause(sec[1]));
    });
    var cards = points.slice(0, 5).map(function (point, i) {
      return '<div class="vd-top5-card"><span class="vd-top5-no">' + (i + 1) + "</span><p>" +
        esc(point) + "</p></div>";
    }).join("");
    return block(no, t("ملخص ليلة الامتحان: أهم خمس نقاط", "Exam-night summary: the top five"),
      t("شاشة واحدة للمراجعة الأخيرة", "One screen for the final review"),
      '<div class="vd-top5">' + cards + "</div>", "top5",
      t("لو الوقت ضيق راجع الخمسة دول واربطهم بخلاصة الدرس: ",
        "If time is tight, review these five and tie them to the lesson summary: ") +
      shortText(lesson.summary, 130));
  }
  function walkthrough(course, lesson, hero) {
    var blocks = [], no = 1;
    function next() { return String(no++).padStart(2, "0"); }
    if (hero) {
      blocks.push(block(next(), t("الصورة الكاملة", "The big picture"),
        t("المشهد الرئيسي للمحاضرة", "The lecture's main scene"), hero, "hero", heroCaption(lesson)));
    }
    blocks.push(roadmapBlock(lesson, course, next()));
    var heroHasFigure = hero && hero.indexOf("vd-fig") !== -1;
    lesson.sections.forEach(function (section, i) {
      blocks.push(sectionBlock(section, i, lesson, course, next()));
      var image = (lesson.images || [])[i];
      if (image && !(i === 0 && heroHasFigure)) {
        blocks.push(block(next(), t("صورة من مادة المقرر", "Figure from the course material"),
          t("اربط الصورة بالقسم اللي قبلها", "Connect the figure to the section before it"),
          H.fig(lesson, i), "figure",
          t("الصورة دي بتدعم قسم «" + section[0] + "»؛ قارن أجزاءها بالتسميات اللي في الشرح اللي قبلها.",
            "This figure supports the “" + section[0] + "” section; compare its parts with the labels in the explanation before it.")));
      }
    });
    (lesson.images || []).slice(lesson.sections.length).forEach(function (image, i) {
      blocks.push(block(next(), t("صورة من مادة المقرر", "Figure from the course material"),
        t("اربط الصورة بخلاصة الدرس", "Connect the figure to the lesson summary"),
        H.fig(lesson, lesson.sections.length + i), "figure",
        t("الصورة دي بتلخص جانب من «" + lesson.title + "»؛ اربطها بالخلاصة: ",
          "This figure summarises one side of “" + lesson.title + "”; connect it to the summary: ") +
        shortText(lesson.summary, 130)));
    });
    [tableBlock(lesson, course, next()), termsBlock(lesson, course, next()),
     keyBlock(lesson, course, next()), mistakesBlock(lesson, course, next()),
     summaryBlock(lesson, course, next())].forEach(function (b) { if (b) blocks.push(b); });
    return '<div class="vd-walkthrough" data-visual-blocks="' + blocks.length + '">' + blocks.join("") + "</div>";
  }
  function heroCaption(lesson) {
    return t("ده المشهد الرئيسي لدرس «" + lesson.title +
      "»؛ شوف التسميات والأسهم الأول، وأهم نقطة تطلع بيها: ",
      "This is the main scene for “" + lesson.title +
      "”; read the labels and arrows first, and take away this key point: ") +
      shortText((lesson.key || [])[0] || lesson.summary, 150);
  }
  /* أجزاء مرئية منفصلة للدمج مع النص قسمًا قسمًا في صفحة واحدة */
  function renderParts(course, lesson) {
    var fn = (registry[course] || {})[lesson.id];
    var hero = null;
    if (fn) { try { hero = fn(H, lesson); } catch (e) { hero = null; } }
    var no = 1;
    function next() { return String(no++).padStart(2, "0"); }
    var parts = {
      hero: hero ? block(next(), t("الصورة الكاملة", "The big picture"),
        t("المشهد الرئيسي للمحاضرة", "The lecture's main scene"), hero, "hero", heroCaption(lesson)) : "",
      heroHasFigure: !!(hero && hero.indexOf("vd-fig") !== -1),
      heroFigureIndex: hero ? Number((hero.match(/data-figure-index="(\d+)"/) || [])[1] || 0) : -1,
      roadmap: mindmapBlock(lesson, course, next()),
      stats: statsBlock(lesson, course, next()),
      timeline: timelineBlock(lesson, course, next()),
      comparison: comparisonBlock(lesson, course, next()),
      sections: lesson.sections.map(function (section, i) {
        return sectionScene(section, i, lesson, course);
      }),
      table: "", terms: "", key: "", mistakes: "", summary: ""
    };
    /* أرقام الكتل الإضافية تكمل بعد أقسام المحاضرة */
    no += lesson.sections.length;
    parts.table = tableBlock(lesson, course, next());
    parts.terms = termsBlock(lesson, course, next());
    parts.key = keyBlock(lesson, course, next());
    parts.mistakes = mistakesBlock(lesson, course, next());
    parts.summary = topFiveBlock(lesson, course, next());
    return parts;
  }
  window.SciencawyVisuals = {
    H: H,
    register: function (course, map) { registry[course] = map; },
    render: function (course, lesson) {
      var fn = (registry[course] || {})[lesson.id];
      var hero = null;
      if (fn) { try { hero = fn(H, lesson); } catch (e) { hero = null; } }
      try { return walkthrough(course, lesson, hero); } catch (e) { return hero; }
    },
    renderParts: function (course, lesson) {
      try { return renderParts(course, lesson); } catch (e) { return null; }
    }
  };
})();

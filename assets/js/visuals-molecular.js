/* ساينساوي — رسومات البيولوجيا الجزيئية: مخططات SVG حقيقية بتسميات قصيرة، مصممة للموبايل (360) */
(function () {
  "use strict";

  /* غلاف: نبني المحتوى بعد إنشاء الـsvg حتى تشير الأسهم لعلامة هذا الرسم نفسه */
  function wrap(H, h, label, fn) {
    return H.svg(360, h, "@@INNER@@", label).replace("@@INNER@@", fn(H));
  }
  function out(svg, extra) {
    return '<div class="vd-wrap">' + svg + (extra || "") + "</div>";
  }
  /* ألوان القواعد ثابتة في كل الدروس */
  function bc(H, L) {
    return { A: H.C.b, T: H.C.e, U: H.C.d, G: H.C.c, C: H.C.f }[L] || H.C.a;
  }
  function base(H, x, y, L, r) {
    r = r || 13;
    return H.circ(x, y, r, { fill: bc(H, L) }) +
      H.raw(x, y + 5, L, { size: 14, weight: 800, fill: "#fff" });
  }
  function chip(H, x, y, w, h, fill, stroke) {
    return H.rect(x - w / 2, y - h / 2, w, h, { rx: 14, fill: fill, stroke: stroke, w: 2 });
  }
  /* لولب عمودي: شريطان جيبيان + درجات ملوّنة */
  function helix(H, cx, y0, y1, amp, pairs) {
    var s = "", i, y, t, x1, x2, d1 = "", d2 = "", n = 44;
    for (i = 0; i <= n; i++) {
      y = y0 + (y1 - y0) * i / n;
      t = (y - y0) / 34 * Math.PI;
      x1 = cx + amp * Math.sin(t); x2 = cx - amp * Math.sin(t);
      d1 += (i ? "L" : "M") + x1.toFixed(1) + " " + y.toFixed(1);
      d2 += (i ? "L" : "M") + x2.toFixed(1) + " " + y.toFixed(1);
    }
    for (i = 0; i < pairs.length; i++) {
      y = y0 + (y1 - y0) * (i + 0.5) / pairs.length;
      t = (y - y0) / 34 * Math.PI;
      x1 = cx + amp * Math.sin(t); x2 = cx - amp * Math.sin(t);
      var p = pairs[i], mx = (x1 + x2) / 2;
      s += H.line(x1, y, mx, y, { stroke: bc(H, p[0]), w: 7 }) +
           H.line(mx, y, x2, y, { stroke: bc(H, p[1]), w: 7 });
    }
    return s + H.path(d1, { stroke: H.C.a, w: 4 }) + H.path(d2, { stroke: H.C.d, w: 4 });
  }
  /* شريط قواعد أفقي: دوائر ملوّنة على خط */
  function strip(H, x, y, seq, gap, r) {
    var s = H.line(x - 8, y, x + gap * (seq.length - 1) + 8, y, { stroke: H.C.line, w: 3 });
    for (var i = 0; i < seq.length; i++) s += base(H, x + gap * i, y, seq[i], r || 12);
    return s;
  }
  /* سلسلة أحماض أمينية: خرز ملوّن */
  function chain(H, x, y, cols, gap, r) {
    var s = "";
    for (var i = 0; i < cols.length; i++) {
      if (i) s += H.line(x + gap * (i - 1), y, x + gap * i, y, { stroke: H.C.mut, w: 2.5 });
      s += H.circ(x + gap * i, y, r || 10, { fill: cols[i], stroke: H.C.surf, w: 1.5 });
    }
    return s;
  }
  function flask(H, x, y, fill) {
    return H.path("M" + (x - 9) + " " + (y - 42) + "h18v16l20 34a8 8 0 0 1-7 12h-44a8 8 0 0 1-7-12l20-34z",
      { fill: fill, stroke: H.C.mut, w: 2 });
  }
  function mouse(H, x, y, dead) {
    var s = H.ell(x, y, 30, 17, { fill: H.C.soft, stroke: H.C.mut, w: 2 }) +
      H.circ(x + 28, y - 8, 12, { fill: H.C.soft, stroke: H.C.mut, w: 2 }) +
      H.circ(x + 24, y - 19, 6, { fill: H.C.softE, stroke: H.C.mut, w: 1.6 }) +
      H.path("M" + (x - 30) + " " + y + "q-22 4-26-12", { stroke: H.C.mut, w: 2.5 }) +
      H.circ(x + 40, y - 4, 2.6, { fill: H.C.ink });
    if (dead) s += H.line(x + 26, y - 13, x + 34, y - 5, { stroke: H.C.e, w: 2.6 }) +
      H.line(x + 34, y - 13, x + 26, y - 5, { stroke: H.C.e, w: 2.6 });
    else s += H.circ(x + 30, y - 10, 2.4, { fill: H.C.ink });
    return s;
  }
  function scissors(H, x, y, color) {
    return H.circ(x - 7, y + 9, 5, { fill: "none", stroke: color || H.C.e, w: 2.4 }) +
      H.circ(x + 7, y + 9, 5, { fill: "none", stroke: color || H.C.e, w: 2.4 }) +
      H.line(x - 5, y + 5, x + 8, y - 13, { stroke: color || H.C.e, w: 2.6 }) +
      H.line(x + 5, y + 5, x - 8, y - 13, { stroke: color || H.C.e, w: 2.6 });
  }
  function ribosome(H, x, y, s) {
    s = s || 1;
    return H.ell(x, y - 16 * s, 44 * s, 26 * s, { fill: H.C.softD, stroke: H.C.d, w: 2.2 }) +
      H.ell(x, y + 14 * s, 38 * s, 17 * s, { fill: H.C.softB, stroke: H.C.b, w: 2.2 });
  }
  function trna(H, x, y, aaColor, anti) {
    var s = H.path("M" + x + " " + (y - 34) + "v26M" + (x - 13) + " " + (y - 12) +
      "q13 10 26 0M" + x + " " + (y - 8) + "v16", { stroke: H.C.b, w: 4 }) +
      H.circ(x, y - 44, 11, { fill: aaColor, stroke: H.C.surf, w: 1.5 });
    if (anti) s += H.raw(x, y + 24, anti, { size: 12, weight: 800, fill: H.C.b });
    return s;
  }

  window.SciencawyVisuals.register("molecular-biology", {

    /* 1) تكبير: خلية ← نواة ← كروموسوم ← جين + العقيدة المركزية */
    "intro": function (H, lesson) {
      return out(wrap(H, 392, "من الخلية إلى الجين", function (H) {
        var C = H.C, s = "";
        s += H.circ(58, 84, 46, { fill: C.softB, stroke: C.b, w: 2.4 });
        s += H.circ(58, 84, 21, { fill: C.softD, stroke: C.d, w: 2.2 });
        s += H.path("M48 76q6-8 12 0q7 8 12 1M47 92q7 7 13 0q6-6 12 0", { stroke: C.d, w: 2.4 });
        [[34, 56], [84, 52], [88, 112], [30, 110]].forEach(function (p) {
          s += H.circ(p[0], p[1], 4.5, { fill: C.b, opacity: 0.55 });
        });
        s += H.txt(58, 152, "خلية ونواة", "Cell + nucleus", { size: 13 });
        s += H.arrow(110, 84, 132, 84, { stroke: C.mut });
        s += H.ell(168, 84, 14, 40, { fill: C.soft, stroke: C.a, w: 2.2, rot: 26 });
        s += H.ell(168, 84, 14, 40, { fill: C.soft, stroke: C.a, w: 2.2, rot: -26 });
        s += H.circ(168, 84, 7, { fill: C.a });
        s += H.txt(168, 152, "كروموسوم", "Chromosome", { size: 13 });
        s += H.arrow(202, 84, 224, 84, { stroke: C.mut });
        s += H.rect(226, 58, 66, 52, { rx: 12, fill: C.softC, stroke: C.c, w: 2, dash: "5 4" });
        s += helix(H, 258, 34, 134, 24, ["AT", "GC", "TA", "CG", "AT"]);
        s += H.txt(259, 152, "جين", "Gene", { size: 13, fill: C.c });
        s += H.tag(180, 186, "الجينوم = الكل", "Genome = all", C.d);
        /* العقيدة المركزية */
        s += chip(H, 62, 272, 96, 56, C.soft, C.a) + H.raw(62, 280, "DNA", { size: 19, weight: 800, fill: C.a });
        s += chip(H, 180, 272, 96, 56, C.softB, C.b) + H.raw(180, 280, "RNA", { size: 19, weight: 800, fill: C.b });
        s += chip(H, 298, 272, 104, 56, C.softE, C.e) +
          H.txt(298, 280, "بروتين", "Protein", { size: 17, weight: 800, fill: C.e });
        s += H.arrow(114, 262, 126, 262, { stroke: C.b, w: 3.4 });
        s += H.arrow(232, 262, 244, 262, { stroke: C.e, w: 3.4 });
        s += H.txt(120, 238, "نسخ", "Transcription", { size: 12, fill: C.b });
        s += H.txt(238, 238, "ترجمة", "Translation", { size: 12, fill: C.e });
        s += H.path("M34 244q28-30 56 0", { stroke: C.a, w: 2.6 }) +
          H.arrow(88, 240, 92, 246, { stroke: C.a, w: 2.6 });
        s += H.txt(62, 222, "تضاعف", "Replication", { size: 12, fill: C.a });
        s += H.path("M168 306q-48 34-94 8", { stroke: C.d, w: 2.4, dash: "6 5" }) +
          H.arrow(80, 316, 72, 313, { stroke: C.d, w: 2.4 });
        s += H.txt(122, 344, "نسخ عكسي (فيروسات)", "Reverse transcription", { size: 12, fill: C.d });
        s += H.tag(180, 374, "حفظ ← نسخ ← تعبير", "Store → copy → express", C.a);
        return s;
      }));
    },

    /* 2) جريفيث + هيرشي–تشيس */
    "genetic-material": function (H, lesson) {
      return out(wrap(H, 424, "جريفيث وهيرشي تشيس", function (H) {
        var C = H.C, s = "", i;
        s += H.raw(76, 28, "Griffith 1928", { size: 14, weight: 800, fill: C.a });
        s += flask(H, 52, 92, C.softB) + flask(H, 138, 92, C.softE);
        for (i = 0; i < 5; i++) { /* R خشنة: نجوم */
          var x = 36 + (i % 3) * 16, y = 88 + Math.floor(i / 3) * 18;
          s += H.poly(x + "," + (y - 7) + " " + (x + 2) + "," + (y - 2) + " " + (x + 7) + "," + y +
            " " + (x + 2) + "," + (y + 2) + " " + x + "," + (y + 7) + " " + (x - 2) + "," + (y + 2) +
            " " + (x - 7) + "," + y + " " + (x - 2) + "," + (y - 2), { fill: C.b });
        }
        for (i = 0; i < 5; i++) {
          var x2 = 122 + (i % 3) * 16, y2 = 88 + Math.floor(i / 3) * 18;
          s += H.circ(x2, y2, 7.5, { fill: C.e, opacity: 0.45 });
        }
        s += H.line(122, 74, 154, 112, { stroke: C.e, w: 3 }) + H.line(154, 74, 122, 112, { stroke: C.e, w: 3 });
        s += H.raw(95, 92, "+", { size: 22, weight: 800, fill: C.mut });
        s += H.txt(52, 140, "R حيّ", "R live", { size: 12.5, fill: C.b });
        s += H.txt(138, 140, "S ميت بالحرارة", "S heat-killed", { size: 12.5, fill: C.e });
        s += H.arrow(178, 92, 206, 92, { stroke: C.a, w: 3.2 });
        for (i = 0; i < 6; i++) {
          s += H.circ(226 + (i % 3) * 17, 66 + Math.floor(i / 3) * 19, 8, { fill: C.e });
        }
        s += H.txt(243, 112, "S حيّ!", "S alive!", { size: 13, weight: 800, fill: C.e });
        s += mouse(H, 306, 92, true);
        s += H.txt(308, 140, "الفأر يموت", "Mouse dies", { size: 12.5 });
        s += H.tag(180, 168, "تحوّل وراثي", "Transformation", C.a);
        s += H.line(16, 192, 344, 192, { stroke: C.line, w: 1.6, dash: "4 5" });
        s += H.raw(104, 218, "Hershey–Chase 1952", { size: 14, weight: 800, fill: C.d });
        /* عاثية على بكتيريا */
        s += H.ell(58, 322, 44, 25, { fill: C.softB, stroke: C.b, w: 2.2 });
        s += H.poly("58,238 76,249 76,271 58,282 40,271 40,249", { fill: C.softD, stroke: C.d, w: 2.2 });
        s += H.path("M58 260q8-10 0-16q-8 6 0 16", { stroke: C.d, w: 2.4 });
        s += H.line(58, 282, 58, 302, { stroke: C.d, w: 4 });
        s += H.path("M58 302l-16 12M58 302l16 12M58 302v14", { stroke: C.d, w: 2.4 });
        s += H.txt(58, 366, "عاثية + بكتيريا", "Phage + bacterium", { size: 12.5 });
        s += H.arrow(108, 306, 130, 306, { stroke: C.mut });
        /* خلاط */
        s += H.path("M146 262h44l-6 66a8 8 0 0 1-8 7h-16a8 8 0 0 1-8-7z", { fill: C.soft, stroke: C.mut, w: 2 });
        s += H.line(142, 262, 194, 262, { stroke: C.mut, w: 4 });
        s += H.path("M168 282v34M152 300h32M157 289l22 22M179 289l-22 22", { stroke: C.a, w: 2.6 });
        s += H.txt(168, 366, "خلّاط", "Blender", { size: 12.5 });
        s += H.arrow(200, 306, 222, 306, { stroke: C.mut });
        /* أنبوب الطرد */
        s += H.path("M240 252h52v64q0 26-26 26t-26-26z", { fill: C.surf, stroke: C.mut, w: 2 });
        s += H.rect(243, 256, 46, 40, { rx: 4, fill: C.softE });
        s += H.path("M243 316h46v2q0 21-23 21t-23-21z", { fill: C.softD });
        s += H.raw(266, 281, "³⁵S", { size: 14, weight: 800, fill: C.e });
        s += H.raw(266, 332, "³²P", { size: 14, weight: 800, fill: C.d });
        s += H.txt(322, 281, "بروتين", "Protein", { size: 12.5, fill: C.e });
        s += H.txt(322, 332, "DNA", { size: 12.5, fill: C.d });
        s += H.txt(266, 366, "طرد مركزي", "Centrifuge", { size: 12.5 });
        s += H.tag(118, 400, "DNA هو الداخل", "DNA enters", C.d);
        s += H.raw(268, 405, "A=T · G=C", { size: 14, weight: 800, fill: C.a });
        s += H.txt(268, 388, "تشارجاف", "Chargaff", { size: 12, fill: C.mut });
        return s;
      }));
    },

    /* 3) النيوكليوتيد + بيورين/بيريميدين + DNA مقابل RNA */
    "nucleic-acids": function (H, lesson) {
      return out(wrap(H, 424, "النيوكليوتيد", function (H) {
        var C = H.C, s = "";
        s += H.path("M30 34h300M30 34v12M330 34v12", { stroke: C.a, w: 2.2 });
        s += H.txt(180, 24, "نيوكليوتيد", "Nucleotide", { size: 14, weight: 800, fill: C.a });
        s += H.circ(66, 92, 31, { fill: C.softC, stroke: C.c, w: 2.4 });
        s += H.raw(66, 100, "P", { size: 22, weight: 800, fill: C.c });
        [[48, 70], [84, 70], [48, 114], [84, 114]].forEach(function (p) {
          s += H.circ(p[0], p[1], 7, { fill: C.e });
        });
        s += H.line(97, 92, 122, 92, { stroke: C.mut, w: 3.4 });
        s += H.poly("158,58 192,84 179,124 137,124 124,84", { fill: C.softB, stroke: C.b, w: 2.4 });
        s += H.raw(158, 100, "5C", { size: 15, weight: 800, fill: C.b });
        s += H.line(190, 88, 216, 88, { stroke: C.mut, w: 3.4 });
        s += H.poly("252,56 288,56 306,88 288,120 252,120 234,88", { fill: C.softD, stroke: C.d, w: 2.4 });
        s += H.poly("288,56 322,72 322,104 288,120 306,88", { fill: C.softD, stroke: C.d, w: 2.4 });
        s += H.raw(278, 96, "N", { size: 20, weight: 800, fill: C.d });
        s += H.txt(66, 146, "فوسفات", "Phosphate", { size: 13, fill: C.c });
        s += H.txt(158, 146, "سكر", "Sugar", { size: 13, fill: C.b });
        s += H.txt(278, 146, "قاعدة نيتروجينية", "Nitrogen base", { size: 13, fill: C.d });
        s += H.path("M124 164h198M124 164v-8M322 164v-8", { stroke: C.mut, w: 2 });
        s += H.txt(223, 186, "نيوكليوسيد (بلا فوسفات)", "Nucleoside (no phosphate)", { size: 12.5, fill: C.mut });
        /* بيورين / بيريميدين */
        s += chip(H, 92, 248, 164, 96, C.surf, C.line);
        s += H.poly("56,224 84,224 98,248 84,272 56,272 42,248", { fill: C.softB, stroke: C.b, w: 2.2 });
        s += H.poly("84,224 112,238 112,258 84,272 98,248", { fill: C.softC, stroke: C.c, w: 2.2 });
        s += H.raw(63, 254, "A", { size: 15, weight: 800, fill: C.b });
        s += H.raw(101, 254, "G", { size: 15, weight: 800, fill: C.c });
        s += H.txt(140, 242, "بيورين", "Purine", { size: 13.5, weight: 800 });
        s += H.txt(140, 264, "حلقتان", "2 rings", { size: 12.5, fill: C.mut });
        s += chip(H, 268, 248, 164, 96, C.surf, C.line);
        s += H.poly("222,224 252,224 267,248 252,272 222,272 207,248", { fill: C.softF, stroke: C.f, w: 2.2 });
        s += H.raw(237, 254, "C", { size: 15, weight: 800, fill: C.f });
        s += H.txt(308, 242, "بيريميدين", "Pyrimidine", { size: 13.5, weight: 800 });
        s += H.txt(308, 264, "حلقة واحدة", "1 ring", { size: 12.5, fill: C.mut });
        /* DNA مقابل RNA */
        s += chip(H, 92, 356, 164, 104, C.soft, C.a);
        s += strip(H, 40, 336, "ATGC", 30, 12);
        s += strip(H, 40, 368, "TACG", 30, 12);
        [40, 70, 100, 130].forEach(function (x) {
          s += H.line(x, 348, x, 356, { stroke: C.mut, w: 2.4, dash: "2 3" });
        });
        s += H.raw(92, 398, "DNA · T", { size: 14, weight: 800, fill: C.a });
        s += chip(H, 268, 356, 164, 104, C.softB, C.b);
        s += H.path("M204 352q16-26 32 0q16 26 32 0q16-26 32 0q14 22 28 4",
          { stroke: C.b, w: 3.4 });
        s += strip(H, 216, 352, "AUGC", 30, 12);
        s += H.raw(268, 398, "RNA · U", { size: 14, weight: 800, fill: C.b });
        s += H.txt(92, 318, "ديوكسي ريبوز", "Deoxyribose", { size: 12, fill: C.mut });
        s += H.txt(268, 318, "ريبوز", "Ribose", { size: 12, fill: C.mut });
        return s;
      }));
    },

    /* 4) اللولب المزدوج */
    "double-helix": function (H, lesson) {
      return out(wrap(H, 408, "اللولب المزدوج", function (H) {
        var C = H.C, s = "";
        s += H.raw(180, 26, "Watson–Crick 1953", { size: 13.5, weight: 800, fill: C.mut });
        s += helix(H, 104, 52, 316, 44, ["AT", "GC", "CG", "TA", "GC", "AT", "CG"]);
        s += H.raw(48, 52, "5′", { size: 15, weight: 800, fill: C.a });
        s += H.raw(160, 52, "3′", { size: 15, weight: 800, fill: C.d });
        s += H.raw(48, 326, "3′", { size: 15, weight: 800, fill: C.a });
        s += H.raw(160, 326, "5′", { size: 15, weight: 800, fill: C.d });
        s += H.arrow(36, 80, 36, 290, { stroke: C.a, w: 2.6 });
        s += H.arrow(172, 290, 172, 80, { stroke: C.d, w: 2.6 });
        /* الأخاديد */
        s += H.path("M148 128q26 8 34 26", { stroke: C.c, w: 2.2, dash: "4 4" });
        s += H.txt(238, 128, "أخدود كبير", "Major groove", { size: 12.5, fill: C.c });
        s += H.path("M146 216q24-2 36-14", { stroke: C.b, w: 2.2, dash: "4 4" });
        s += H.txt(238, 222, "أخدود صغير", "Minor groove", { size: 12.5, fill: C.b });
        /* أزواج القواعد */
        s += chip(H, 268, 292, 152, 118, C.surf, C.line);
        s += base(H, 226, 262, "A", 14) + base(H, 310, 262, "T", 14);
        s += H.line(244, 256, 292, 256, { stroke: C.mut, w: 2.2, dash: "4 4" });
        s += H.line(244, 268, 292, 268, { stroke: C.mut, w: 2.2, dash: "4 4" });
        s += H.raw(268, 266, "2", { size: 14, weight: 800, fill: C.ink });
        s += base(H, 226, 318, "G", 14) + base(H, 310, 318, "C", 14);
        [310, 318, 326].forEach(function (y) {
          s += H.line(244, y, 292, y, { stroke: C.mut, w: 2.2, dash: "4 4" });
        });
        s += H.raw(268, 323, "3", { size: 14, weight: 800, fill: C.ink });
        s += H.txt(268, 346, "روابط هيدروجينية", "H-bonds", { size: 12, fill: C.mut });
        s += H.tag(104, 366, "متعاكسا الاتجاه", "Antiparallel", C.a);
        s += H.tag(262, 380, "متكاملان", "Complementary", C.d);
        s += H.txt(104, 394, "كل شريط قالب", "Each strand = template", { size: 12.5, fill: C.mut });
        return s;
      }));
    },

    /* 5) شوكة التضاعف */
    "replication": function (H, lesson) {
      return out(wrap(H, 412, "شوكة التضاعف", function (H) {
        var C = H.C, s = "", i;
        /* الأبوي يمينًا */
        for (i = 0; i < 5; i++) {
          var x = 262 + i * 19;
          s += H.line(x, 128, x, 172, { stroke: C.line, w: 5 });
        }
        s += H.path("M250 128h98M250 172h98", { stroke: C.a, w: 4.5 });
        s += H.txt(302, 108, "DNA الأبوي", "Parental DNA", { size: 12.5, fill: C.mut });
        /* القالبان ينفرجان يسارًا */
        s += H.path("M250 128L64 44", { stroke: C.a, w: 4.5 });
        s += H.path("M250 172L64 256", { stroke: C.a, w: 4.5 });
        /* هيليكاز عند الشوكة */
        s += H.circ(250, 150, 17, { fill: C.softC, stroke: C.c, w: 2.4 });
        s += H.path("M241 142q9-9 18 0M241 158q9 9 18 0", { stroke: C.c, w: 2.6 });
        s += H.txt(250, 196, "هيليكاز", "Helicase", { size: 12.5, fill: C.c });
        /* SSB نقاط على المفرد */
        [[196, 100], [158, 82], [196, 200], [120, 224]].forEach(function (p) {
          s += H.circ(p[0], p[1], 6, { fill: C.f, opacity: 0.75 });
        });
        s += H.raw(150, 108, "SSB", { size: 12, weight: 800, fill: C.f });
        /* القائد: مستمر نحو الشوكة (أسفل) */
        s += H.path("M84 240L232 176", { stroke: C.b, w: 6 });
        s += H.arrow(196, 192, 228, 178, { stroke: C.b, w: 3.4 });
        s += H.circ(238, 172, 13, { fill: C.softB, stroke: C.b, w: 2.2 });
        s += H.txt(128, 282, "القائد: مستمر", "Leading: continuous", { size: 13, weight: 800, fill: C.b });
        s += H.raw(84, 232, "5′", { size: 13, weight: 800, fill: C.b });
        /* المتأخر: قطع أوكازاكي (أعلى) */
        s += H.path("M222 116L186 100", { stroke: C.e, w: 6 });
        s += H.path("M172 94L136 78", { stroke: C.e, w: 6 });
        s += H.path("M122 72L86 56", { stroke: C.e, w: 6 });
        s += H.path("M80 53L64 46", { stroke: C.d, w: 6 });
        s += H.arrow(150, 66, 118, 52, { stroke: C.e, w: 3 });
        s += H.txt(140, 30, "المتأخر: قطع أوكازاكي", "Lagging: Okazaki fragments", { size: 13, weight: 800, fill: C.e });
        s += H.txt(52, 76, "بادئ", "Primer", { size: 12, fill: C.d });
        s += H.tag(298, 248, "ليجاز يصل القطع", "Ligase joins", C.e);
        s += H.tag(96, 322, "البناء 5′←3′ دائمًا", "Always 5′→3′", C.a);
        /* شبه محافظ */
        s += H.path("M196 330h128M196 352h128", { stroke: C.a, w: 4.5 });
        s += H.path("M196 374h128M196 396h128", { stroke: C.b, w: 4.5 });
        s += H.path("M196 352h128", { stroke: C.b, w: 4.5 });
        s += H.path("M196 374h128", { stroke: C.a, w: 4.5 });
        s += H.txt(272, 314, "شبه محافظ: قديم+جديد", "Semiconservative", { size: 12.5, fill: C.mut });
        s += H.txt(96, 368, "يحتاج بادئًا", "Needs a primer", { size: 12.5, fill: C.d });
        return s;
      }));
    },

    /* 6) الإصلاح والتيلومير والكروماتين */
    "repair-chromatin": function (H, lesson) {
      return out(wrap(H, 424, "الإصلاح والكروماتين", function (H) {
        var C = H.C, s = "", i;
        /* ثلاث آليات إصلاح */
        var panels = [[62, "تدقيق", "Proofreading", C.b], [180, "عدم تطابق", "Mismatch", C.c],
          [298, "استئصال", "Excision", C.e]];
        panels.forEach(function (p, k) {
          s += chip(H, p[0], 74, 106, 104, C.surf, C.line);
          s += strip(H, p[0] - 34, 58, "ATG", 34, 12);
          s += strip(H, p[0] - 34, 92, k === 1 ? "TAC" : "TAA", 34, 12);
          if (k === 0) {
            s += H.circ(p[0] + 34, 92, 17, { fill: "none", stroke: C.e, w: 2.6, dash: "4 3" });
            s += H.arrow(p[0] + 34, 118, p[0] + 34, 110, { stroke: C.b, w: 2.8 });
          } else if (k === 1) {
            s += H.line(p[0] - 12, 70, p[0] + 12, 82, { stroke: C.e, w: 3 });
            s += H.line(p[0] + 12, 70, p[0] - 12, 82, { stroke: C.e, w: 3 });
          } else {
            s += H.path("M" + (p[0] - 6) + " 44q14-16 28 0", { stroke: C.e, w: 3.4 });
            s += scissors(H, p[0] + 34, 118, C.e);
          }
          s += H.txt(p[0], 148, p[1], p[2], { size: 12.5, weight: 800, fill: p[3] });
        });
        s += H.txt(298, 168, "ثنائي ثايمين (UV)", "Thymine dimer", { size: 12, fill: C.mut });
        /* التيلومير يقصر */
        s += H.line(16, 186, 344, 186, { stroke: C.line, w: 1.6, dash: "4 5" });
        [0, 1, 2].forEach(function (r) {
          var y = 212 + r * 30, len = 210 - r * 42;
          s += H.rect(30, y - 9, len, 18, { rx: 9, fill: C.soft, stroke: C.a, w: 1.8 });
          s += H.rect(30 + len - 52, y - 9, 52, 18, { rx: 9, fill: C.c });
          for (i = 1; i < 4; i++) {
            s += H.line(30 + len - 52 + i * 13, y - 9, 30 + len - 52 + i * 13, y + 9,
              { stroke: C.surf, w: 2.4 });
          }
          if (r < 2) s += H.arrow(292, y + 4, 292, y + 22, { stroke: C.mut, w: 2.4 });
        });
        s += H.txt(96, 216, "جينات", "Genes", { size: 12, fill: C.a });
        s += H.txt(306, 216, "تيلومير", "Telomere", { size: 12.5, weight: 800, fill: C.c });
        s += H.txt(306, 276, "يقصر كل دورة", "Shortens", { size: 12, fill: C.mut });
        s += H.tag(96, 306, "تيلوميراز يطيله", "Telomerase extends", C.c);
        /* الكروماتين: خرز على خيط ← ليف */
        s += H.path("M20 356q30-22 60 0t60 0", { stroke: C.a, w: 3 });
        [34, 72, 110].forEach(function (x) {
          s += H.circ(x, 350, 15, { fill: C.softD, stroke: C.d, w: 2.2 });
          s += H.circ(x - 5, 345, 4, { fill: C.d }) + H.circ(x + 5, 355, 4, { fill: C.d });
        });
        s += H.txt(72, 388, "نيوكليوسوم: هيستونات", "Nucleosome: histones", { size: 12, fill: C.d });
        s += H.arrow(150, 350, 176, 350, { stroke: C.mut });
        for (i = 0; i < 5; i++) {
          s += H.ell(196 + i * 17, 350, 12, 19, { fill: C.softD, stroke: C.d, w: 2 });
        }
        s += H.txt(230, 388, "ليف كروماتين", "Chromatin fiber", { size: 12, fill: C.d });
        s += H.arrow(288, 350, 308, 350, { stroke: C.mut });
        s += H.ell(330, 350, 8, 24, { fill: C.soft, stroke: C.a, w: 2, rot: 24 });
        s += H.ell(330, 350, 8, 24, { fill: C.soft, stroke: C.a, w: 2, rot: -24 });
        s += H.txt(330, 388, "كروموسوم", "Chromosome", { size: 12, fill: C.a });
        s += H.txt(180, 414, "مفتوح = تعبير أكثر", "Open = more expression",
          { size: 12, fill: C.mut });
        return s;
      }));
    },

    /* 7) من الجين إلى البروتين والشفرة */
    "gene-to-protein": function (H, lesson) {
      var C = H.C;
      var svg = wrap(H, 356, "الشفرة الوراثية", function (H) {
        var s = "";
        s += chip(H, 56, 56, 88, 52, C.soft, C.a) + H.raw(56, 64, "DNA", { size: 18, weight: 800, fill: C.a });
        s += H.arrow(104, 56, 128, 56, { stroke: C.b, w: 3.4 });
        s += H.txt(116, 36, "نسخ", "Transcribe", { size: 12, fill: C.b });
        s += chip(H, 176, 56, 88, 52, C.softB, C.b) + H.raw(176, 64, "mRNA", { size: 18, weight: 800, fill: C.b });
        s += H.arrow(224, 56, 248, 56, { stroke: C.e, w: 3.4 });
        s += H.txt(236, 36, "ترجمة", "Translate", { size: 12, fill: C.e });
        s += chain(H, 272, 56, [C.e, C.c, C.b], 26, 12);
        s += H.txt(298, 92, "بروتين", "Protein", { size: 12.5, fill: C.e });
        /* الكودونات */
        s += H.txt(180, 126, "الكودون = 3 قواعد", "Codon = 3 bases",
          { size: 13, weight: 800 });
        var codons = [["AUG", C.b, "بدء", "Start"], ["UUU", C.c, "حمض أميني", "Amino acid"],
          ["UAA", C.e, "وقف", "Stop"]];
        codons.forEach(function (cd, i) {
          var x = 66 + i * 114;
          s += chip(H, x, 168, 100, 56, C.surf, cd[1]);
          s += strip(H, x - 28, 160, cd[0], 28, 12.5);
          s += H.txt(x, 190, cd[2], cd[3], { size: 12, fill: cd[1] });
          if (i < 2) s += H.arrow(x + 52, 168, x + 60, 168, { stroke: C.mut, w: 2.6 });
        });
        /* التكرار */
        s += chip(H, 104, 262, 176, 92, C.softC, C.c);
        s += H.raw(66, 248, "UUU", { size: 15, weight: 800, fill: C.c });
        s += H.raw(66, 282, "UUC", { size: 15, weight: 800, fill: C.c });
        s += H.path("M94 244q26 10 34 18M94 278q26-8 34-14", { stroke: C.c, w: 2.6 });
        s += H.circ(146, 262, 15, { fill: C.c });
        s += H.txt(146, 300, "نفس الحمض", "Same amino acid", { size: 12, fill: C.c });
        s += H.txt(272, 248, "تكرار الشفرة", "Degeneracy", { size: 13.5, weight: 800, fill: C.c });
        s += H.txt(272, 274, "≠ غموضها", "≠ ambiguity", { size: 13, fill: C.mut });
        s += H.tag(180, 334, "AUG = بدء + ميثيونين", "AUG = start + Met", C.b);
        return s;
      });
      return out(svg, H.stats([["64", "كودونًا", "Codons"], ["61", "لحمض أميني", "Amino acids"],
        ["3", "وقف", "Stop"]]));
    },

    /* 8) النسخ: فقاعة النسخ */
    "transcription": function (H, lesson) {
      return out(wrap(H, 404, "فقاعة النسخ", function (H) {
        var C = H.C, s = "", i;
        /* المحفز */
        s += H.rect(18, 96, 66, 64, { rx: 12, fill: C.softC, stroke: C.c, w: 2.2 });
        s += H.raw(51, 124, "TATA", { size: 14, weight: 800, fill: C.c });
        s += H.txt(51, 146, "محفّز", "Promoter", { size: 12.5, fill: C.c });
        /* الشريطان مع فقاعة */
        s += H.path("M84 108h52q44-34 88 0h118", { stroke: C.a, w: 4.5 });
        s += H.path("M84 148h52q44 34 88 0h118", { stroke: C.d, w: 4.5 });
        for (i = 0; i < 4; i++) {
          s += H.line(232 + i * 26, 108, 232 + i * 26, 148, { stroke: C.line, w: 5 });
        }
        s += H.raw(96, 96, "5′", { size: 13, weight: 800, fill: C.a });
        s += H.raw(334, 96, "3′", { size: 13, weight: 800, fill: C.a });
        s += H.raw(96, 170, "3′", { size: 13, weight: 800, fill: C.d });
        s += H.raw(334, 170, "5′", { size: 13, weight: 800, fill: C.d });
        s += H.txt(282, 88, "المشفّر", "Coding", { size: 12.5, fill: C.a });
        s += H.txt(282, 182, "القالب", "Template", { size: 12.5, fill: C.d });
        /* البوليميراز */
        s += H.ell(180, 128, 52, 58, { fill: C.softB, stroke: C.b, w: 2.6, opacity: 0.92 });
        s += H.raw(180, 196, "RNA polymerase", { size: 13, weight: 800, fill: C.b });
        /* RNA النامي يخرج أعلى */
        s += H.path("M196 96q10-34 44-40q30-5 44 12", { stroke: C.b, w: 4 });
        s += strip(H, 196, 62, "AUGC", 24, 11);
        s += H.raw(292, 56, "5′", { size: 13, weight: 800, fill: C.b });
        s += H.txt(240, 32, "RNA جديد 5′←3′", "New RNA 5′→3′", { size: 12.5, fill: C.b });
        s += H.arrow(240, 128, 316, 128, { stroke: C.b, w: 3.2 });
        s += H.txt(282, 142, "اتجاه النسخ", "Direction", { size: 12, fill: C.b });
        s += H.tag(104, 238, "بلا بادئ!", "No primer!", C.e);
        s += H.tag(262, 238, "مكمّل للقالب", "Complements template", C.d);
        /* المراحل الثلاث */
        var stages = [[62, "١", "بدء", "Initiation", C.c], [180, "٢", "إطالة", "Elongation", C.b],
          [298, "٣", "إنهاء", "Termination", C.e]];
        stages.forEach(function (st, k) {
          s += chip(H, st[0], 330, 106, 108, C.surf, C.line);
          s += H.circ(st[0], 300, 15, { fill: st[4] }) +
            H.raw(st[0], 306, String(k + 1), { size: 15, weight: 800, fill: "#fff" });
          if (k === 0) {
            s += H.path("M" + (st[0] - 34) + " 338h68", { stroke: C.a, w: 4 });
            s += H.ell(st[0], 338, 20, 15, { fill: C.softB, stroke: C.b, w: 2.2 });
          } else if (k === 1) {
            s += H.path("M" + (st[0] - 36) + " 344q18-20 36 0t36 0", { stroke: C.b, w: 3.6 });
            s += strip(H, st[0] - 24, 332, "AUG", 24, 10.5);
          } else {
            s += H.path("M" + (st[0] - 30) + " 352q15-26 30 0q15 20 30-6", { stroke: C.b, w: 3.6 });
            s += H.line(st[0] + 26, 330, st[0] + 38, 342, { stroke: C.e, w: 3 });
            s += H.line(st[0] + 38, 330, st[0] + 26, 342, { stroke: C.e, w: 3 });
          }
          s += H.txt(st[0], 372, st[2], st[3], { size: 12.5, weight: 800, fill: st[4] });
        });
        return s;
      }));
    },

    /* 9) معالجة RNA */
    "rna-processing": function (H, lesson) {
      return out(wrap(H, 412, "معالجة RNA", function (H) {
        var C = H.C, s = "", i;
        s += H.raw(54, 30, "pre-mRNA", { size: 14, weight: 800, fill: C.mut });
        /* النسخ الأولي */
        s += H.circ(34, 66, 15, { fill: C.c }) + H.raw(34, 71, "5′", { size: 12, weight: 800, fill: "#fff" });
        s += H.rect(52, 52, 52, 28, { rx: 8, fill: C.b });
        s += H.raw(78, 71, "E1", { size: 13, weight: 800, fill: "#fff" });
        s += H.path("M104 66q22-34 44 0", { stroke: C.e, w: 3.4, dash: "6 4" });
        s += H.rect(148, 52, 52, 28, { rx: 8, fill: C.f });
        s += H.raw(174, 71, "E2", { size: 13, weight: 800, fill: "#fff" });
        s += H.path("M200 66q22-34 44 0", { stroke: C.e, w: 3.4, dash: "6 4" });
        s += H.rect(244, 52, 52, 28, { rx: 8, fill: C.d });
        s += H.raw(270, 71, "E3", { size: 13, weight: 800, fill: "#fff" });
        for (i = 0; i < 4; i++) s += base(H, 298 + i * 14, 66, "A", 8.5);
        s += H.txt(174, 102, "إكسون يبقى", "Exon stays", { size: 12, fill: C.b });
        s += H.txt(222, 30, "إنترون يُزال", "Intron removed", { size: 12, fill: C.e });
        s += H.txt(322, 102, "ذيل Poly-A", "Poly-A tail", { size: 12, fill: C.c });
        s += H.txt(34, 102, "قبعة", "Cap", { size: 12, fill: C.c });
        /* الجسيم التضفيري + مقص */
        s += H.ell(126, 140, 54, 26, { fill: C.softE, stroke: C.e, w: 2.2 });
        s += H.txt(126, 145, "جسيم تضفيري", "Spliceosome", { size: 12, fill: C.e });
        s += scissors(H, 222, 138, C.e);
        s += H.arrow(180, 168, 180, 196, { stroke: C.b, w: 3.2 });
        /* mRNA ناضج */
        s += H.raw(64, 222, "mRNA", { size: 14, weight: 800, fill: C.b });
        s += H.circ(34, 252, 15, { fill: C.c }) + H.raw(34, 257, "5′", { size: 12, weight: 800, fill: "#fff" });
        s += H.rect(52, 238, 52, 28, { rx: 8, fill: C.b }) + H.raw(78, 257, "E1", { size: 13, weight: 800, fill: "#fff" });
        s += H.rect(106, 238, 52, 28, { rx: 8, fill: C.f }) + H.raw(132, 257, "E2", { size: 13, weight: 800, fill: "#fff" });
        s += H.rect(160, 238, 52, 28, { rx: 8, fill: C.d }) + H.raw(186, 257, "E3", { size: 13, weight: 800, fill: "#fff" });
        for (i = 0; i < 5; i++) s += base(H, 226 + i * 16, 252, "A", 9);
        s += H.raw(322, 257, "3′", { size: 13, weight: 800, fill: C.c });
        s += H.tag(180, 296, "حماية + ثبات + خروج", "Protect · stable · export", C.b);
        /* التضفير البديل */
        s += H.txt(180, 336, "جين واحد ← بروتينات كثيرة", "1 gene → many proteins", { size: 12.5, weight: 800, fill: C.d });
        s += H.rect(30, 356, 40, 22, { rx: 7, fill: C.b }) + H.rect(72, 356, 40, 22, { rx: 7, fill: C.f }) +
          H.rect(114, 356, 40, 22, { rx: 7, fill: C.d });
        s += H.arrow(162, 367, 186, 367, { stroke: C.mut });
        s += chain(H, 206, 367, [C.b, C.f, C.d, C.c], 24, 11);
        s += H.rect(30, 386, 40, 22, { rx: 7, fill: C.b }) + H.rect(72, 386, 40, 22, { rx: 7, fill: C.d });
        s += H.line(76, 384, 108, 410, { stroke: C.e, w: 2.6 });
        s += H.arrow(162, 397, 186, 397, { stroke: C.mut });
        s += chain(H, 206, 397, [C.b, C.d, C.e], 24, 11);
        return s;
      }));
    },

    /* 10) الترجمة: الريبوسوم A/P/E */
    "translation": function (H, lesson) {
      return out(wrap(H, 424, "الريبوسوم ومواقع A P E", function (H) {
        var C = H.C, s = "";
        s += ribosome(H, 180, 140, 1.55);
        s += H.txt(180, 34, "ريبوسوم", "Ribosome", { size: 13, weight: 800, fill: C.d });
        /* mRNA */
        s += H.line(16, 168, 344, 168, { stroke: C.b, w: 4 });
        s += strip(H, 68, 168, "UUUAUGAAA", 28, 12);
        s += H.raw(28, 160, "5′", { size: 13, weight: 800, fill: C.b });
        s += H.raw(332, 160, "3′", { size: 13, weight: 800, fill: C.b });
        s += H.txt(180, 196, "كودونات mRNA", "mRNA codons", { size: 12, fill: C.b });
        /* المواقع E P A */
        var sites = [[96, "E", "خروج", "Exit", C.mut], [180, "P", "السلسلة", "Chain", C.c],
          [264, "A", "استقبال", "Entry", C.b]];
        sites.forEach(function (st) {
          s += H.rect(st[0] - 34, 96, 68, 86, { rx: 12, fill: "none", stroke: st[4], w: 2, dash: "5 4" });
          s += H.raw(st[0], 88, st[1], { size: 17, weight: 800, fill: st[4] });
          s += H.txt(st[0], 218, st[2], st[3], { size: 12.5, weight: 800, fill: st[4] });
        });
        /* tRNA في P مع السلسلة، وفي A قادم، وE يخرج */
        s += trna(H, 180, 152, C.c, "UAC");
        s += H.path("M116 50L140 64L160 80L176 100", { stroke: C.mut, w: 2.4 });
        s += H.circ(116, 50, 10, { fill: C.e }) + H.circ(140, 64, 10, { fill: C.f }) +
          H.circ(160, 80, 10, { fill: C.b });
        s += trna(H, 264, 152, C.e, "UUU");
        s += H.path("M70 128q-24-6-34-26", { stroke: C.mut, w: 3.4 });
        s += H.arrow(44, 108, 34, 98, { stroke: C.mut, w: 2.8 });
        s += H.txt(264, 246, "أنتيكودون", "Anticodon", { size: 12, fill: C.b });
        s += H.arrow(252, 196, 292, 196, { stroke: C.d, w: 2.8 });
        s += H.tag(112, 272, "الوقف: عامل إطلاق لا tRNA", "Stop: release factor", C.e);
        s += H.tag(282, 272, "دقة: synthetase", "Accuracy: synthetase", C.b);
        /* تعدد الريبوسومات */
        s += H.line(24, 348, 336, 348, { stroke: C.b, w: 3.6 });
        [80, 180, 280].forEach(function (x, i) {
          s += ribosome(H, x, 340, 0.72);
          s += chain(H, x - 34, 300 - i * 4, [C.e, C.c, C.f, C.b].slice(0, 2 + i), 20, 9);
        });
        s += H.txt(180, 392, "تعدد الريبوسومات على mRNA واحد", "Polyribosome on one mRNA",
          { size: 12.5, weight: 800, fill: C.d });
        s += H.raw(28, 340, "5′", { size: 12, weight: 800, fill: C.b });
        s += H.raw(332, 340, "3′", { size: 12, weight: 800, fill: C.b });
        return s;
      }));
    },

    /* 11) توجيه البروتين */
    "protein-targeting": function (H, lesson) {
      return out(wrap(H, 412, "توجيه البروتين", function (H) {
        var C = H.C, s = "", i;
        /* حر في السيتوسول */
        s += chip(H, 92, 118, 164, 196, C.softB, C.b);
        s += ribosome(H, 92, 96, 0.85);
        s += H.line(34, 112, 150, 112, { stroke: C.b, w: 3.4 });
        s += chain(H, 62, 152, [C.e, C.c, C.f], 26, 11);
        s += H.path("M62 176q16-16 30 0q14 16 30 0", { stroke: C.e, w: 3.6 });
        s += H.txt(92, 52, "ريبوسوم حر", "Free ribosome", { size: 13, weight: 800, fill: C.b });
        s += H.txt(92, 206, "بروتين سيتوسولي", "Cytosolic protein", { size: 12.5, fill: C.b });
        /* SRP إلى الشبكة */
        s += chip(H, 268, 118, 164, 196, C.softD, C.d);
        s += H.path("M196 168q24-18 48 0t48 0t48 0", { stroke: C.d, w: 5 });
        s += H.path("M196 184q24-18 48 0t48 0t48 0", { stroke: C.d, w: 5, opacity: 0.55 });
        for (i = 0; i < 5; i++) s += H.circ(212 + i * 28, 156, 6, { fill: C.d, opacity: 0.7 });
        s += ribosome(H, 268, 104, 0.85);
        s += H.line(210, 120, 326, 120, { stroke: C.b, w: 3.4 });
        s += H.path("M268 128v40q0 14 16 16", { stroke: C.e, w: 4.4 });
        s += H.circ(268, 140, 15, { fill: C.c, stroke: C.surf, w: 2 });
        s += H.raw(268, 145, "SRP", { size: 12, weight: 800, fill: "#fff" });
        s += H.txt(268, 52, "ببتيد إشارة + SRP", "Signal peptide + SRP", { size: 13, weight: 800, fill: C.d });
        s += H.txt(268, 206, "شبكة إندوبلازمية خشنة", "Rough ER", { size: 12.5, fill: C.d });
        s += H.arrow(176, 118, 188, 118, { stroke: C.d, w: 3 });
        /* تعديلات بعد الترجمة */
        s += H.txt(180, 248, "تعديلات بعد الترجمة", "Post-translational modifications",
          { size: 13.5, weight: 800, fill: C.a });
        var mods = [[62, "طيّ (مرافق)", "Folding", C.b], [180, "قصّ", "Cutting", C.e],
          [298, "إضافة مجموعات", "Groups added", C.c]];
        mods.forEach(function (m, k) {
          s += chip(H, m[0], 306, 106, 84, C.surf, C.line);
          if (k === 0) {
            s += H.path("M" + (m[0] - 32) + " 292q12-20 26-6q16 14 30-2", { stroke: C.b, w: 3.6 });
            s += H.path("M" + (m[0] - 36) + " 316a38 22 0 0 0 72 0", { stroke: C.d, w: 3.4 });
          } else if (k === 1) {
            s += chain(H, m[0] - 36, 300, [C.e, C.c, C.f, C.b], 24, 10);
            s += scissors(H, m[0] + 2, 322, C.e);
          } else {
            s += chain(H, m[0] - 30, 308, [C.c, C.b, C.e], 28, 11);
            s += H.circ(m[0] - 30, 284, 11, { fill: C.f }) +
              H.raw(m[0] - 30, 289, "P", { size: 12, weight: 800, fill: "#fff" });
            s += H.path("M" + (m[0] + 26) + " 297v-14M" + (m[0] + 26) + " 283l-10-8M" +
              (m[0] + 26) + " 283l10-8", { stroke: C.b, w: 3 });
            s += H.circ(m[0] + 16, 272, 6, { fill: C.b }) + H.circ(m[0] + 36, 272, 6, { fill: C.b });
          }
          s += H.txt(m[0], 372, m[1], m[2], { size: 12.5, weight: 800, fill: m[3] });
        });
        s += H.tag(180, 398, "مثال: الإنسولين يُعالج من طليعة", "Example: insulin processing", C.a);
        return s;
      }));
    },

    /* 12) الطفرات */
    "mutations": function (H, lesson) {
      return out(wrap(H, 424, "أنواع الطفرات", function (H) {
        var C = H.C, s = "";
        s += H.txt(92, 28, "الأصلي", "Original", { size: 12.5, fill: C.mut });
        s += H.raw(196, 30, "AUG AAA", { size: 15, weight: 800, fill: C.mut });
        s += chain(H, 292, 24, [C.b, C.c], 26, 11);
        var panels = [
          [92, 118, "صامتة", "Silent", C.b, "AUG", "AAG", [C.b, C.c]],
          [268, 118, "مغلطة", "Missense", C.c, "AUG", "AGA", [C.b, C.e]],
          [92, 278, "هرائية", "Nonsense", C.e, "AUG", "UAA", [C.b]],
          [268, 278, "انزياح إطار", "Frameshift", C.d, "AUG", "A+AA", [C.d, C.f, C.e]]
        ];
        panels.forEach(function (p, k) {
          s += chip(H, p[0], p[1], 164, 140, C.surf, p[4]);
          s += H.txt(k === 3 ? p[0] - 34 : p[0], p[1] - 52, p[2], p[3], { size: 14, weight: 800, fill: p[4] });
          s += strip(H, p[0] - 62, p[1] - 22, p[5], 26, 12);
          s += strip(H, p[0] + 16, p[1] - 22, p[6].replace("+", ""), 26, 12);
          if (k === 3) {
            s += base(H, p[0] + 3, p[1] - 44, "A", 10.5);
            s += H.arrow(p[0] + 3, p[1] - 34, p[0] + 3, p[1] - 30, { stroke: C.d, w: 2.6 });
            s += H.txt(p[0], p[1] + 58, "كل ما بعدها يتغير", "All downstream changes",
              { size: 12, fill: C.d });
          }
          s += H.arrow(p[0], p[1] + 2, p[0], p[1] + 16, { stroke: C.mut, w: 2.6 });
          s += chain(H, p[0] - 26 * (p[7].length - 1) / 2, p[1] + 34, p[7], 26, 11);
          if (k === 0) s += H.txt(p[0], p[1] + 58, "نفس الحمض", "Same amino acid", { size: 12, fill: C.b });
          if (k === 1) s += H.txt(p[0], p[1] + 58, "حمض مختلف · منجلي", "Different · sickle", { size: 12, fill: C.c });
          if (k === 2) {
            s += H.line(p[0] + 22, p[1] + 26, p[0] + 38, p[1] + 42, { stroke: C.e, w: 3 });
            s += H.line(p[0] + 38, p[1] + 26, p[0] + 22, p[1] + 42, { stroke: C.e, w: 3 });
            s += H.txt(p[0], p[1] + 58, "وقف مبكر", "Early stop", { size: 12, fill: C.e });
          }
        });
        s += H.tag(180, 404, "مطفرات: UV وكيميائيات", "Mutagens: UV, chemicals", C.e);
        return s;
      }), H.warn("انزياح الإطار أخطر غالبًا من استبدال واحد",
        "Frameshift is usually worse than one substitution"));
    },

    /* 13) البلازميد والاستخلاص */
    "cloning-extraction": function (H, lesson) {
      return out(wrap(H, 424, "خريطة البلازميد", function (H) {
        var C = H.C, s = "", i;
        /* البلازميد: أقواس ملونة */
        function arc(a0, a1, color, w) {
          var cx = 128, cy = 128, r = 78;
          var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
          var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
          return H.path("M" + x0.toFixed(1) + " " + y0.toFixed(1) + "A" + r + " " + r +
            " 0 0 1 " + x1.toFixed(1) + " " + y1.toFixed(1), { stroke: color, w: w || 17 });
        }
        s += arc(-2.6, -1.2, C.b);            /* origin */
        s += arc(-1.05, 0.55, C.c);           /* marker */
        s += arc(0.7, 1.55, C.e);             /* MCS */
        s += arc(1.7, 3.45, C.soft);          /* backbone */
        s += arc(2.05, 2.95, C.d, 21);        /* insert */
        for (i = 0; i < 4; i++) {             /* مواقع قطع في MCS */
          var a = 0.82 + i * 0.2;
          s += H.line(128 + 64 * Math.cos(a), 128 + 64 * Math.sin(a),
            128 + 92 * Math.cos(a), 128 + 92 * Math.sin(a), { stroke: C.surf, w: 3 });
        }
        s += H.txt(128, 122, "بلازميد", "Plasmid", { size: 15, weight: 800, fill: C.a });
        s += H.txt(128, 144, "ناقل دائري", "Circular vector", { size: 12, fill: C.mut });
        s += H.txt(56, 38, "أصل تضاعف", "Origin", { size: 12.5, weight: 800, fill: C.b });
        s += H.txt(254, 62, "انتقاء: مقاومة", "Selection marker", { size: 12.5, weight: 800, fill: C.c });
        s += H.raw(252, 168, "MCS", { size: 14, weight: 800, fill: C.e });
        s += H.txt(252, 188, "مواقع قطع", "Cut sites", { size: 12, fill: C.e });
        s += H.txt(70, 226, "جين مُدخل", "Inserted gene", { size: 12.5, weight: 800, fill: C.d });
        /* الاستخلاص: 4 خطوات */
        s += H.line(16, 248, 344, 248, { stroke: C.line, w: 1.6, dash: "4 5" });
        s += H.txt(180, 272, "استخلاص DNA", "DNA extraction", { size: 13.5, weight: 800, fill: C.a });
        var steps = [[48, "تحليل", "Lysis", C.e], [136, "تنقية", "Purify", C.c],
          [224, "ترسيب", "Precipitate", C.f], [312, "إذابة", "Dissolve", C.b]];
        steps.forEach(function (st, k) {
          var x = st[0];
          if (k === 0) {
            s += H.circ(x, 316, 21, { fill: C.softE, stroke: C.e, w: 2.2, dash: "5 4" });
            s += H.path("M" + (x - 12) + " 306q12 10 24 0M" + (x - 10) + " 326q10-8 20 0",
              { stroke: C.e, w: 2.6 });
          } else if (k === 1) {
            s += H.path("M" + (x - 13) + " 292h26v34q0 13-13 13t-13-13z",
              { fill: C.surf, stroke: C.mut, w: 2 });
            s += H.rect(x - 10, 318, 20, 16, { rx: 4, fill: C.softC });
            s += H.line(x - 18, 300, x + 18, 300, { stroke: C.e, w: 3 });
          } else if (k === 2) {
            s += H.path("M" + (x - 13) + " 292h26v34q0 13-13 13t-13-13z",
              { fill: C.surf, stroke: C.mut, w: 2 });
            for (i = 0; i < 6; i++) {
              s += H.circ(x - 7 + (i % 3) * 7, 322 + Math.floor(i / 3) * 9, 3, { fill: C.f });
            }
          } else {
            s += H.path("M" + x + " 290q16 22 16 34a16 16 0 1 1-32 0q0-12 16-34z",
              { fill: C.softB, stroke: C.b, w: 2.2 });
            s += H.path("M" + (x - 8) + " 322q8-8 16 0", { stroke: C.b, w: 2.6 });
          }
          if (k < 3) s += H.arrow(x + 30, 316, x + 56, 316, { stroke: C.mut, w: 2.6 });
          s += H.txt(x, 364, st[1], st[2], { size: 12.5, weight: 800, fill: st[3] });
        });
        s += H.tag(180, 398, "النقاء A260/A280 ≈ 1.8", "Purity A260/A280 ≈ 1.8", C.b);
        return s;
      }));
    },

    /* 14) PCR: دورة دائرية */
    "pcr": function (H, lesson) {
      var C = H.C;
      var svg = wrap(H, 424, "دورة PCR", function (H) {
        var s = "", i, cx = 150, cy = 168, r = 104;
        function arc(a0, a1, color) {
          var x0 = cx + r * Math.cos(a0), y0 = cy + r * Math.sin(a0);
          var x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
          return H.path("M" + x0.toFixed(1) + " " + y0.toFixed(1) + "A" + r + " " + r +
            " 0 0 1 " + x1.toFixed(1) + " " + y1.toFixed(1), { stroke: color, w: 13 });
        }
        s += arc(-2.35, -0.75, C.e);   /* فصل */
        s += arc(-0.55, 1.05, C.c);    /* ارتباط */
        s += arc(1.25, 3.65, C.b);     /* إطالة */
        [[-0.65, C.e], [1.15, C.c], [3.75, C.b]].forEach(function (p) {
          var x = cx + r * Math.cos(p[0]), y = cy + r * Math.sin(p[0]);
          var tx = cx + r * Math.cos(p[0] + 0.16), ty = cy + r * Math.sin(p[0] + 0.16);
          s += H.arrow(x, y, tx, ty, { stroke: p[1], w: 4 });
        });
        /* أنبوب في المنتصف */
        s += H.path("M132 116h36v62q0 20-18 20t-18-20z", { fill: C.surf, stroke: C.mut, w: 2.2 });
        s += H.rect(135, 140, 30, 40, { rx: 5, fill: C.softB });
        s += H.path("M140 162q10-12 20 0", { stroke: C.b, w: 3 });
        s += H.raw(150, 222, "Taq", { size: 14, weight: 800, fill: C.b });
        /* أيقونات الخطوات */
        s += H.path("M96 30h52M96 46h52", { stroke: C.e, w: 4 });
        s += H.path("M110 38l-6-6M134 38l6-6", { stroke: C.e, w: 2.6 });
        s += H.txt(206, 44, "94–95° فصل", "94–95° Denature", { size: 13, weight: 800, fill: C.e });
        s += H.path("M268 128h44M268 146h44", { stroke: C.c, w: 4 });
        s += H.path("M268 128h18M294 146h18", { stroke: C.d, w: 6 });
        s += H.txt(290, 112, "50–65° ارتباط", "50–65° Anneal", { size: 13, weight: 800, fill: C.c });
        s += H.txt(290, 168, "بادئات", "Primers", { size: 12, fill: C.d });
        s += H.path("M96 300h64M96 318h40", { stroke: C.b, w: 4 });
        s += H.arrow(140, 318, 162, 318, { stroke: C.b, w: 3 });
        s += H.txt(238, 306, "72° إطالة", "72° Extend", { size: 13, weight: 800, fill: C.b });
        /* المكونات */
        var comps = ["قالب|Template", "بادئان|2 primers", "dNTPs|dNTPs", "Mg²⁺|Mg²⁺"];
        comps.forEach(function (cp, k) {
          var x = 52 + k * 86, parts = cp.split("|");
          s += H.circ(x, 348, 17, { fill: C.soft, stroke: C.a, w: 2 });
          s += H.raw(x, 354, String(k + 1), { size: 14, weight: 800, fill: C.a });
          s += H.txt(x, 382, parts[0], parts[1], { size: 12, fill: C.a });
        });
        s += H.tag(180, 406, "RT-PCR · qPCR · Multiplex", "RT-PCR · qPCR · Multiplex", C.d);
        return s;
      });
      return out(svg, H.stats([["1→2→4→8", "تضاعف أسي", "Exponential"],
        ["72°", "إطالة بـTaq", "Taq extension"]]));
    },

    /* 15) الفصل الكهربائي */
    "electrophoresis-page": function (H, lesson) {
      return out(wrap(H, 416, "جل الفصل الكهربائي", function (H) {
        var C = H.C, s = "", i, j;
        /* خزان الجل */
        s += H.rect(66, 58, 228, 252, { rx: 16, fill: C.softF, stroke: C.f, w: 2.4 });
        s += H.raw(46, 84, "−", { size: 26, weight: 800, fill: C.e });
        s += H.raw(46, 300, "+", { size: 24, weight: 800, fill: C.b });
        s += H.txt(180, 28, "DNA سالب ← نحو الموجب", "DNA (−) → toward (+)",
          { size: 13, weight: 800, fill: C.f });
        var lanes = [104, 152, 200, 248];
        lanes.forEach(function (x) {
          s += H.rect(x - 15, 70, 30, 16, { rx: 4, fill: C.surf, stroke: C.f, w: 1.8 });
        });
        s += H.txt(104, 50, "سلم", "Ladder", { size: 12, fill: C.f });
        /* حزم السلم */
        for (i = 0; i < 7; i++) {
          s += H.rect(90, 100 + i * 27, 28, 7, { rx: 3, fill: C.f, opacity: 0.45 + i * 0.07 });
        }
        /* عينات: الكبير أعلى، الصغير أبعد */
        [[152, [112, 168]], [200, [196, 262]], [248, [132, 224, 282]]].forEach(function (ln) {
          ln[1].forEach(function (y) {
            s += H.rect(ln[0] - 14, y, 28, 8, { rx: 4, fill: C.a });
          });
        });
        s += H.arrow(318, 96, 318, 286, { stroke: C.a, w: 3 });
        s += H.txt(318, 84, "كبير", "Large", { size: 12, fill: C.a });
        s += H.txt(318, 308, "صغير أبعد", "Small: farther", { size: 12, fill: C.a });
        s += H.txt(180, 334, "حزم = قطع بأحجام مختلفة", "Bands = fragments by size",
          { size: 12.5, fill: C.mut });
        /* مقارنة */
        s += chip(H, 92, 378, 164, 56, C.soft, C.a);
        s += H.txt(92, 372, "أجاروز: DNA كبير", "Agarose: large DNA", { size: 12.5, weight: 800, fill: C.a });
        s += H.path("M52 392q14-14 28 0t28 0t28 0", { stroke: C.a, w: 3.4 });
        s += chip(H, 268, 378, 164, 56, C.softE, C.e);
        s += H.txt(268, 372, "SDS-PAGE: بروتين", "SDS-PAGE: protein", { size: 12.5, weight: 800, fill: C.e });
        for (j = 0; j < 6; j++) {
          s += H.circ(222 + j * 18, 392, 7, { fill: C.e });
          s += H.raw(222 + j * 18, 396, "−", { size: 12, weight: 800, fill: "#fff" });
        }
        return s;
      }), H.warn("SDS: شحنة سالبة موحّدة ← الفصل بالحجم فقط · APS بادئ وTEMED محفّز للبلمرة",
        "SDS: uniform negative charge → size only · APS starts, TEMED catalyzes"));
    },

    /* 16) اللطخات */
    "blotting": function (H, lesson) {
      return out(wrap(H, 424, "أنواع اللطخات", function (H) {
        var C = H.C, s = "", i;
        /* النقل: جل ← غشاء */
        s += H.rect(36, 44, 92, 104, { rx: 12, fill: C.softF, stroke: C.f, w: 2.2 });
        [66, 92, 118].forEach(function (y, k) {
          s += H.rect(58, y, 48 - k * 8, 8, { rx: 4, fill: C.f, opacity: 0.8 });
        });
        s += H.txt(82, 170, "جل", "Gel", { size: 12.5, fill: C.f });
        s += H.arrow(136, 96, 176, 96, { stroke: C.a, w: 3.6 });
        s += H.txt(156, 80, "نقل", "Transfer", { size: 12.5, weight: 800, fill: C.a });
        s += H.rect(184, 44, 92, 104, { rx: 12, fill: C.surf, stroke: C.a, w: 2.4 });
        [66, 92, 118].forEach(function (y, k) {
          s += H.rect(206, y, 48 - k * 8, 8, { rx: 4, fill: C.a });
        });
        s += H.txt(230, 170, "غشاء", "Membrane", { size: 12.5, fill: C.a });
        s += H.path("M306 62l5 12 13 2-9 9 2 13-11-6-11 6 2-13-9-9 13-2z",
          { fill: C.c, stroke: C.c, w: 1.6 });
        s += H.txt(310, 132, "كشف نوعي", "Specific detection", { size: 12.5, weight: 800, fill: C.c });
        /* الأربع لطخات */
        var blots = [
          [50, "Southern", "DNA", "DNA", C.b],
          [137, "Northern", "RNA", "RNA", C.f],
          [223, "Western", "بروتين", "Protein", C.e],
          [310, "Eastern", "تعديل", "Modification", C.d]
        ];
        blots.forEach(function (b, k) {
          s += chip(H, b[0], 246, 80, 104, C.surf, b[4]);
          if (k < 2) {
            s += strip(H, b[0] - 26, 222, k ? "AUG" : "ATG", 26, 11);
            s += H.path("M" + (b[0] - 26) + " 240q26 12 52 0", { stroke: b[4], w: 3, dash: "5 4" });
          } else {
            s += chain(H, b[0] - 26, 228, [b[4], C.c, b[4]], 26, 10);
            s += H.path("M" + b[0] + " 252v-12M" + b[0] + " 240l-12-12M" + b[0] + " 240l12-12",
              { stroke: b[4], w: 3.4 });
            if (k === 3) {
              s += H.path("M" + (b[0] + 24) + " 210l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z",
                { fill: C.c });
            }
          }
          s += H.raw(b[0], 272, b[1], { size: 13, weight: 800, fill: b[4] });
          s += H.txt(b[0], 290, b[2], b[3], { size: 12, fill: C.mut });
        });
        /* خطوات Western */
        s += H.txt(104, 330, "حجب ← أولي ← ثانوي", "Block → 1° → 2°", { size: 12.5, weight: 800, fill: C.e });
        s += H.rect(40, 356, 280, 34, { rx: 10, fill: C.surf, stroke: C.line, w: 2 });
        for (i = 0; i < 9; i++) s += H.circ(58 + i * 30, 373, 4.5, { fill: C.line });
        s += H.rect(158, 366, 44, 9, { rx: 4, fill: C.e });
        s += H.path("M180 366v-14M180 352l-14-14M180 352l14-14", { stroke: C.e, w: 3.6 });
        s += H.path("M196 340q14-12 26-4M222 336l10-12M222 336l16-2", { stroke: C.c, w: 3.4 });
        s += H.txt(96, 404, "حجب يقلل الضوضاء", "Blocking cuts noise", { size: 12, fill: C.mut });
        s += H.txt(268, 404, "الثانوي يرتبط بالأولي", "2° binds 1°", { size: 12, fill: C.c });
        return s;
      }));
    },

    /* 17) المصفوفة وسانجر */
    "microarray-sequencing": function (H, lesson) {
      return out(wrap(H, 424, "المصفوفة وتسلسل سانجر", function (H) {
        var C = H.C, s = "", i, j;
        /* شريحة المصفوفة */
        s += H.rect(24, 40, 140, 140, { rx: 14, fill: C.softD, stroke: C.d, w: 2.4 });
        var cols = [C.b, C.c, C.e, C.f, C.d];
        for (i = 0; i < 5; i++) for (j = 0; j < 5; j++) {
          var on = (i * 7 + j * 3) % 4 !== 0;
          s += H.circ(48 + j * 24, 64 + i * 24, 8,
            { fill: cols[(i + j) % 5], opacity: on ? 1 : 0.18 });
        }
        s += H.txt(94, 204, "مصفوفة دقيقة", "Microarray", { size: 13, weight: 800, fill: C.d });
        s += H.txt(94, 224, "تهجين متوازٍ", "Parallel hybridization", { size: 12, fill: C.mut });
        s += H.tag(94, 252, "ASO: 20–25 قاعدة", "ASO: 20–25 nt", C.d);
        /* سلم سانجر */
        s += H.rect(196, 40, 140, 190, { rx: 14, fill: C.surf, stroke: C.line, w: 2 });
        var lanes = [["A", C.b], ["C", C.f], ["G", C.c], ["T", C.e]];
        var bands = [[0, 196], [2, 172], [1, 148], [3, 124], [0, 100], [2, 80], [1, 72]];
        lanes.forEach(function (ln, k) {
          s += H.raw(222 + k * 30, 62, ln[0], { size: 14, weight: 800, fill: ln[1] });
          s += H.line(222 + k * 30, 70, 222 + k * 30, 216, { stroke: C.line, w: 1.6, dash: "3 5" });
        });
        bands.forEach(function (bd) {
          s += H.rect(222 + bd[0] * 30 - 11, bd[1], 22, 7, { rx: 3.5, fill: lanes[bd[0]][1] });
        });
        s += H.arrow(188, 210, 188, 66, { stroke: C.a, w: 2.8 });
        s += H.txt(266, 252, "سانجر: اقرأ من الأقصر", "Sanger: read shortest first",
          { size: 12.5, weight: 800, fill: C.a });
        s += H.raw(266, 274, "A G C T A G C", { size: 13, weight: 800, fill: C.mut });
        /* ddNTP يوقف */
        s += H.line(24, 330, 336, 330, { stroke: C.line, w: 1.6, dash: "4 5" });
        s += strip(H, 48, 368, "ATGC", 34, 13);
        s += H.circ(184, 368, 15, { fill: C.e, stroke: C.surf, w: 2 });
        s += H.raw(184, 374, "✕", { size: 15, weight: 800, fill: "#fff" });
        s += H.line(206, 368, 252, 368, { stroke: C.mut, w: 3, dash: "5 6" });
        s += H.txt(110, 404, "ddNTP يوقف الإطالة", "ddNTP stops extension",
          { size: 12.5, weight: 800, fill: C.e });
        s += H.raw(292, 362, "ddNTP", { size: 14, weight: 800, fill: C.e });
        s += H.txt(292, 384, "بلا 3′-OH", "No 3′-OH", { size: 12.5, fill: C.e });
        s += H.tag(180, 316, "عالي الإنتاجية: ملايين بالتوازي", "High-throughput: millions",
          C.b);
        return s;
      }), H.warn("سانجر أبسط وأقل سمية من ماكسام–جيلبرت",
        "Sanger is simpler and less toxic than Maxam–Gilbert"));
    },

    /* 18) إنزيمات القطع */
    "restriction": function (H, lesson) {
      return out(wrap(H, 424, "النهايات اللزجة", function (H) {
        var C = H.C, s = "";
        s += H.raw(70, 32, "EcoRI", { size: 16, weight: 800, fill: C.e });
        s += H.tag(262, 30, "تسلسل متناظر", "Palindromic", C.d);
        /* موقع التعرف والقطع المتدرج */
        s += strip(H, 84, 78, "GAATTC", 38, 15);
        s += strip(H, 84, 122, "CTTAAG", 38, 15);
        [84, 122, 160, 198, 236, 274].forEach(function (x) {
          s += H.line(x, 93, x, 107, { stroke: C.mut, w: 2.4, dash: "2 3" });
        });
        s += H.raw(40, 84, "5′", { size: 13, weight: 800, fill: C.a });
        s += H.raw(318, 84, "3′", { size: 13, weight: 800, fill: C.a });
        s += H.raw(40, 128, "3′", { size: 13, weight: 800, fill: C.d });
        s += H.raw(318, 128, "5′", { size: 13, weight: 800, fill: C.d });
        s += scissors(H, 103, 58, C.e);
        s += scissors(H, 255, 146, C.e);
        s += H.path("M103 92v16M255 92v16", { stroke: C.e, w: 3, dash: "4 3" });
        s += H.arrow(196, 170, 196, 194, { stroke: C.e, w: 3 });
        /* النهايات اللزجة */
        s += strip(H, 44, 224, "G", 30, 12.5);
        s += strip(H, 44, 262, "CTTAA", 30, 12.5);
        s += strip(H, 216, 224, "AATTC", 30, 12.5);
        s += strip(H, 336, 262, "G", 30, 12.5);
        s += H.rect(72, 204, 146, 76, { rx: 12, fill: "none", stroke: C.c, w: 2.2, dash: "5 4" });
        s += H.txt(145, 300, "بروز لزج AATT", "Sticky overhang", { size: 12.5, weight: 800, fill: C.c });
        s += H.tag(282, 300, "ليجاز يغلق الشقوق", "Ligase seals", C.b);
        /* لزجة مقابل مسطحة + ميثلة */
        s += chip(H, 92, 356, 164, 76, C.softC, C.c);
        s += H.path("M30 338h46M30 358h78M92 338h58M122 358h28", { stroke: C.c, w: 5 });
        s += H.txt(92, 388, "لزجة: ربط نوعي", "Sticky: specific", { size: 12.5, weight: 800, fill: C.c });
        s += chip(H, 268, 356, 164, 76, C.surf, C.line);
        s += H.path("M212 340h44M212 362h44M282 340h42M282 362h42", { stroke: C.mut, w: 5 });
        s += H.txt(268, 388, "مسطحة: أقل نوعية", "Blunt: less specific", { size: 12.5, weight: 800, fill: C.mut });
        s += H.tag(180, 408, "ميثلة قد تمنع القطع", "Methylation may block", C.d);
        return s;
      }));
    }
  });
})();


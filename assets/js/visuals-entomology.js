/* ساينساوي — رسومات مرئية حقيقية: علم الحشرات 2 (SVG مرسوم + تسميات قصيرة) */
(function () {
  "use strict";

  /* غلاف: نبني هيكل الـSVG أولًا حتى يشير سهم H.arrow لعلامة هذا الرسم نفسه */
  function fig(H, h, label, build) {
    var shell = H.svg(360, h, "", label);
    return shell.replace("</svg>", build(H.C) + "</svg>");
  }
  function wrap() {
    return '<div class="vd-wrap">' + Array.prototype.join.call(arguments, "") + "</div>";
  }
  /* تسمية قصيرة ١٢٫٥ على الأقل — مقروءة على الهاتف دون تكبير */
  function lab(H, x, y, ar, en, anchor, fill) {
    return H.txt(x, y, ar, en, { size: 12.5, anchor: anchor || "middle", fill: fill });
  }
  function lead(H, x1, y1, x2, y2, color) {
    return H.line(x1, y1, x2, y2, { stroke: color || H.C.mut, w: 1.6 }) +
      H.circ(x2, y2, 3.2, { fill: color || H.C.mut });
  }
  function panel(H, x, y, w, h, fill) {
    return H.rect(x, y, w, h, { rx: 16, fill: fill || H.C.soft, opacity: 0.55 });
  }
  /* حشرة من أعلى: رأس + صدر + بطن مقسّم + ٦ أرجل + قرنا استشعار */
  function insect(H, cx, top, s, wings) {
    var C = H.C, g = "", i, side, ly, kneeX, footX, footY;
    function X(v) { return cx + v * s; }
    function Y(v) { return top + v * s; }
    if (wings) {
      g += H.ell(X(-52), Y(150), 30 * s, 82 * s, { fill: C.softF, stroke: C.f, w: 2, rot: 18, opacity: 0.85 });
      g += H.ell(X(52), Y(150), 30 * s, 82 * s, { fill: C.softF, stroke: C.f, w: 2, rot: -18, opacity: 0.85 });
    }
    for (side = -1; side <= 1; side += 2) {
      for (i = 0; i < 3; i++) {
        ly = 62 + i * 26;
        kneeX = side * (62 + (i === 1 ? 14 : 0));
        footX = side * (92 + (i === 1 ? 12 : 0));
        footY = ly + (i - 1) * 52 + 26;
        g += H.path("M" + X(side * 24) + " " + Y(ly) + " L" + X(kneeX) + " " + Y(ly - 8) +
          " L" + X(footX) + " " + Y(footY), { stroke: C.ink, w: 4.4 * s });
        g += H.circ(X(kneeX), Y(ly - 8), 4 * s, { fill: C.ink });
      }
      g += H.path("M" + X(side * 12) + " " + Y(16) + " Q" + X(side * 44) + " " + Y(-26) +
        " " + X(side * 74) + " " + Y(-34), { stroke: C.ink, w: 3.4 * s });
      g += H.circ(X(side * 74), Y(-34), 4.4 * s, { fill: C.c });
    }
    g += H.ell(cx, Y(176), 36 * s, 76 * s, { fill: C.softC, stroke: C.c, w: 2.6 });
    for (i = 1; i < 7; i++) {
      var yy = 118 + i * 19, ww = 35 * Math.sin(Math.PI * (0.16 + i * 0.115));
      g += H.path("M" + X(-ww) + " " + Y(yy) + " Q" + cx + " " + Y(yy + 9) + " " + X(ww) + " " + Y(yy),
        { stroke: C.c, w: 2 });
    }
    g += H.ell(cx, Y(84), 31 * s, 40 * s, { fill: C.softB, stroke: C.b, w: 2.6 });
    g += H.path("M" + X(-29) + " " + Y(72) + " Q" + cx + " " + Y(80) + " " + X(29) + " " + Y(72), { stroke: C.b, w: 2 });
    g += H.path("M" + X(-30) + " " + Y(98) + " Q" + cx + " " + Y(106) + " " + X(30) + " " + Y(98), { stroke: C.b, w: 2 });
    g += H.ell(cx, Y(28), 27 * s, 25 * s, { fill: C.soft, stroke: C.a, w: 2.6 });
    g += H.ell(X(-17), Y(24), 8.5 * s, 12 * s, { fill: C.d, rot: 18 });
    g += H.ell(X(17), Y(24), 8.5 * s, 12 * s, { fill: C.d, rot: -18 });
    g += H.path("M" + X(-9) + " " + Y(48) + " Q" + cx + " " + Y(56) + " " + X(9) + " " + Y(48), { stroke: C.a, w: 2.6 });
    return g;
  }
  /* بيضة / يرقة / عذراء / بالغة — أيقونات مراحل */
  function egg(H, x, y, color) {
    return H.ell(x, y, 13, 18, { fill: H.C.surf, stroke: color || H.C.c, w: 2.6 }) +
      H.circ(x, y + 2, 5, { fill: color || H.C.c, opacity: 0.65 });
  }
  function caterpillar(H, x, y, s, color) {
    var C = H.C, g = "", i;
    for (i = 0; i < 6; i++) {
      g += H.circ(x - 42 * s + i * 17 * s, y - Math.sin(i * 0.9) * 5 * s, 13.5 * s,
        { fill: i === 0 ? C.softC : C.softB, stroke: color || C.b, w: 2.2 });
      if (i > 0 && i < 5) g += H.line(x - 42 * s + i * 17 * s, y + 11 * s, x - 46 * s + i * 17 * s, y + 22 * s, { stroke: C.ink, w: 3 });
    }
    g += H.circ(x - 47 * s, y - 4 * s, 2.6, { fill: C.ink });
    return g;
  }
  function butterfly(H, x, y, s) {
    var C = H.C, g = "";
    g += H.ell(x - 26 * s, y - 14 * s, 27 * s, 17 * s, { fill: C.softD, stroke: C.d, w: 2.2, rot: -32 });
    g += H.ell(x + 26 * s, y - 14 * s, 27 * s, 17 * s, { fill: C.softD, stroke: C.d, w: 2.2, rot: 32 });
    g += H.ell(x - 20 * s, y + 16 * s, 20 * s, 13 * s, { fill: C.softE, stroke: C.e, w: 2.2, rot: 28 });
    g += H.ell(x + 20 * s, y + 16 * s, 20 * s, 13 * s, { fill: C.softE, stroke: C.e, w: 2.2, rot: -28 });
    g += H.ell(x, y + 2 * s, 6.5 * s, 26 * s, { fill: C.ink });
    g += H.circ(x, y - 26 * s, 8 * s, { fill: C.ink });
    g += H.path("M" + x + " " + (y - 30 * s) + " Q" + (x - 16 * s) + " " + (y - 46 * s) + " " + (x - 24 * s) + " " + (y - 44 * s), { stroke: C.ink, w: 2.4 });
    g += H.path("M" + x + " " + (y - 30 * s) + " Q" + (x + 16 * s) + " " + (y - 46 * s) + " " + (x + 24 * s) + " " + (y - 44 * s), { stroke: C.ink, w: 2.4 });
    return g;
  }
  function grasshopper(H, x, y, s, wingBud) {
    var C = H.C, g = "", i;
    for (i = 0; i < 3; i++)
      g += H.path("M" + (x - 18 * s + i * 16 * s) + " " + (y + 8 * s) + " L" + (x - 26 * s + i * 18 * s) + " " + (y + 30 * s), { stroke: C.ink, w: 3.4 });
    g += H.path("M" + (x + 26 * s) + " " + (y + 6 * s) + " L" + (x + 52 * s) + " " + (y - 16 * s) + " L" + (x + 58 * s) + " " + (y + 30 * s), { stroke: C.ink, w: 4.4 });
    g += H.ell(x + 8 * s, y, 46 * s, 15 * s, { fill: C.softB, stroke: C.b, w: 2.4, rot: -7 });
    if (wingBud) g += H.ell(x + 22 * s, y - 12 * s, 24 * s, 8 * s, { fill: C.softF, stroke: C.f, w: 2, rot: -14 });
    else g += H.path("M" + (x - 12 * s) + " " + (y - 12 * s) + " Q" + (x + 34 * s) + " " + (y - 24 * s) + " " + (x + 56 * s) + " " + (y - 4 * s) + " Q" + (x + 20 * s) + " " + (y + 2 * s) + " " + (x - 12 * s) + " " + (y - 12 * s) + "Z", { fill: C.softF, stroke: C.f, w: 2 });
    g += H.circ(x - 42 * s, y - 6 * s, 14 * s, { fill: C.soft, stroke: C.a, w: 2.4 });
    g += H.circ(x - 47 * s, y - 10 * s, 4.5 * s, { fill: C.d });
    g += H.path("M" + (x - 50 * s) + " " + (y - 16 * s) + " Q" + (x - 76 * s) + " " + (y - 38 * s) + " " + (x - 92 * s) + " " + (y - 40 * s), { stroke: C.ink, w: 2.6 });
    return g;
  }

  window.SciencawyVisuals.register("entomology-2", {

    /* ١ — مدخل: مخطط الجسم */
    "intro": function (H, lesson) {
      var svg = fig(H, 372, "Insect body plan", function (C) {
        var g = insect(H, 180, 62, 0.92, true);
        g += H.tag(66, 96, "الرأس", "Head", C.a);
        g += lead(H, 96, 96, 152, 92, C.a);
        g += H.tag(66, 168, "الصدر", "Thorax", C.b);
        g += lead(H, 98, 168, 150, 150, C.b);
        g += H.tag(294, 252, "البطن", "Abdomen", C.c);
        g += lead(H, 262, 248, 216, 238, C.c);
        g += H.tag(292, 66, "قرنا استشعار", "Antennae", C.d);
        g += lead(H, 262, 70, 240, 44, C.d);
        g += H.tag(292, 150, "٦ أرجل", "6 legs", C.f);
        g += lead(H, 264, 152, 252, 168, C.f);
        g += H.raw(180, 356, "3  ·  6  ·  11", { size: 15, weight: 800, fill: C.mut });
        return g;
      });
      return wrap(svg,
        H.stats([["3", "مناطق جسم", "body regions"], ["6", "أرجل", "legs"], ["11", "عقلة بطن", "abdomen segments"]]),
        H.warn("العنكبوت: ٨ أرجل، ليس حشرة", "Spider: 8 legs — not an insect"));
    },

    /* ٢ — الجلد: مقطع طبقات */
    "integument": function (H, lesson) {
      var svg = fig(H, 400, "Integument layers", function (C) {
        var g = "", i;
        /* شعرة حسية + شوكة */
        g += H.path("M96 118 Q88 62 66 34", { stroke: C.d, w: 5 });
        g += H.ell(98, 122, 13, 8, { fill: C.softD, stroke: C.d, w: 2.2 });
        g += H.poly("238,118 252,58 264,118", { fill: C.softE, stroke: C.e, w: 2.4 });
        g += lab(H, 58, 24, "شعيرة حسية", "Seta", "middle", C.d);
        g += lab(H, 258, 44, "شوكة", "Spine", "middle", C.e);
        /* الطبقات */
        g += H.rect(34, 122, 292, 13, { rx: 5, fill: C.c });
        g += H.rect(34, 137, 292, 34, { rx: 5, fill: C.softC, stroke: C.c, w: 2 });
        g += H.rect(34, 173, 292, 52, { rx: 5, fill: C.soft, stroke: C.a, w: 2 });
        for (i = 0; i < 9; i++)
          g += H.path("M" + (48 + i * 32) + " 225 L" + (74 + i * 32) + " 173", { stroke: C.a, w: 1.8, opacity: 0.55 });
        for (i = 0; i < 8; i++) {
          g += H.rect(40 + i * 36, 231, 31, 42, { rx: 9, fill: C.softB, stroke: C.b, w: 2 });
          g += H.circ(55 + i * 36, 252, 7, { fill: C.b });
        }
        g += H.line(34, 282, 326, 282, { stroke: C.f, w: 4 });
        g += H.path("M60 292 Q120 318 180 292 Q240 318 300 292", { stroke: C.mut, w: 2, dash: "5 5" });
        /* تسميات داخل الطبقات */
        g += H.txt(180, 132, "إبيكيوتيكل ✕ كيتين", "Epicuticle · no chitin", { size: 12, weight: 800, fill: "#fff" });
        g += lab(H, 180, 159, "إكسوكيوتيكل", "Exocuticle");
        g += lab(H, 180, 204, "إندوكيوتيكل: كيتين + بروتين", "Endocuticle: chitin + protein");
        g += H.txt(180, 256, "البشرة", "Epidermis", { size: 13, weight: 800, fill: C.ink });
        g += lab(H, 180, 306, "الغشاء القاعدي", "Basement membrane", "middle", C.f);
        g += H.tag(180, 344, "الكيوتيكل: غير خلوي", "Cuticle: non-cellular", C.a);
        g += H.arrow(120, 368, 168, 368, { stroke: C.mut });
        g += lab(H, 196, 373, "أبيض مرن", "soft, pale", "start", C.mut);
        g += H.arrow(258, 368, 306, 368, { stroke: C.ink });
        g += lab(H, 180, 392, "التصلّب والاسوداد", "Sclerotization", "middle", C.ink);
        return g;
      });
      return wrap(svg, H.fig(lesson, 0, "طبقات الجلد من المادة", "Integument layers — course figure"));
    },

    /* ٣ — مناطق الجسم والرأس */
    "body-regions": function (H, lesson) {
      var svg = fig(H, 430, "Body regions and head", function (C) {
        var g = "", i;
        /* مقطع عقلة: ظهر/جانب/بطن */
        g += panel(H, 14, 14, 150, 150, C.softB);
        g += H.rect(52, 42, 74, 20, { rx: 8, fill: C.b });
        g += H.rect(52, 116, 74, 20, { rx: 8, fill: C.f });
        g += H.rect(40, 62, 14, 54, { rx: 7, fill: C.softC, stroke: C.c, w: 2 });
        g += H.rect(124, 62, 14, 54, { rx: 7, fill: C.softC, stroke: C.c, w: 2 });
        g += H.txt(89, 57, "Tergum", "Tergum", { size: 12, weight: 800, fill: "#fff" });
        g += H.txt(89, 131, "Sternum", "Sternum", { size: 12, weight: 800, fill: "#fff" });
        g += lab(H, 89, 94, "Pleura", "Pleura");
        g += lab(H, 89, 158, "عقلة واحدة", "One segment");
        /* صدر ثلاثي */
        g += panel(H, 180, 14, 166, 150, C.soft);
        var names = ["Pro", "Meso", "Meta"], cols = [C.a, C.b, C.d];
        for (i = 0; i < 3; i++) {
          g += H.rect(196 + i * 46, 48, 42, 58, { rx: 12, fill: C.surf, stroke: cols[i], w: 2.6 });
          g += H.raw(217 + i * 46, 82, names[i], { size: 13, weight: 800, fill: cols[i] });
          g += H.path("M" + (217 + i * 46) + " 106 L" + (206 + i * 46) + " 130 L" + (196 + i * 46) + " 146", { stroke: C.ink, w: 3.4 });
          g += H.circ(217 + i * 46, 40, 5, { fill: cols[i] });
        }
        g += lab(H, 263, 30, "الصدر: ٣ عقل", "Thorax: 3 segments");
        g += lab(H, 263, 158, "زوج أرجل لكل عقلة", "Leg pair each");
        /* رأس من الأمام */
        g += H.ell(112, 282, 78, 88, { fill: C.soft, stroke: C.a, w: 3 });
        g += H.ell(56, 262, 24, 40, { fill: C.d, rot: 12 });
        g += H.ell(168, 262, 24, 40, { fill: C.d, rot: -12 });
        for (i = 0; i < 3; i++) g += H.circ(96 + i * 16, 216, 5.5, { fill: C.c, stroke: C.ink, w: 1.4 });
        g += H.path("M76 300 Q112 318 148 300", { stroke: C.a, w: 2.4 });
        g += H.rect(84, 322, 56, 20, { rx: 9, fill: C.softC, stroke: C.c, w: 2.2 });
        g += H.path("M88 356 Q112 372 136 356", { stroke: C.e, w: 5 });
        g += H.path("M84 208 Q58 168 34 158", { stroke: C.ink, w: 3.2 });
        g += H.path("M140 208 Q166 168 190 158", { stroke: C.ink, w: 3.2 });
        g += H.tag(278, 216, "القمة Vertex", "Vertex", C.d);
        g += lead(H, 240, 216, 128, 214, C.d);
        g += H.tag(278, 262, "الجبهة Frons", "Frons", C.a);
        g += lead(H, 238, 262, 140, 272, C.a);
        g += H.tag(278, 308, "الخد Gena", "Gena", C.b);
        g += lead(H, 240, 308, 172, 312, C.b);
        g += H.tag(278, 354, "الدرقة Clypeus", "Clypeus", C.c);
        g += lead(H, 236, 354, 144, 336, C.c);
        g += lab(H, 112, 398, "كبسولة رأس صلبة", "Hard head capsule", "middle", C.mut);
        g += H.tag(180, 415, "Pronotum = ظهر الصدر الأمامي فقط", "Pronotum = prothorax top only", C.e);
        return g;
      });
      return wrap(svg);
    },

    /* ٤ — قرون الاستشعار */
    "antennae": function (H, lesson) {
      function mini(C, kind, x, y) {
        var g = "", i;
        if (kind === 0) { /* setaceous */
          for (i = 0; i < 7; i++) g += H.circ(x + i * 13, y - i * 2.4, 7 - i * 0.85, { fill: C.soft, stroke: C.a, w: 1.8 });
        } else if (kind === 1) { /* filiform */
          for (i = 0; i < 7; i++) g += H.rect(x + i * 13, y - 5, 11, 10, { rx: 4, fill: C.softB, stroke: C.b, w: 1.8 });
        } else if (kind === 2) { /* moniliform */
          for (i = 0; i < 6; i++) g += H.circ(x + 6 + i * 15, y, 7.5, { fill: C.softD, stroke: C.d, w: 1.8 });
        } else if (kind === 3) { /* serrate */
          for (i = 0; i < 6; i++) g += H.poly((x + i * 15) + "," + (y + 7) + " " + (x + 8 + i * 15) + "," + (y - 11) + " " + (x + 15 + i * 15) + "," + (y + 7), { fill: C.softE, stroke: C.e, w: 1.8 });
        } else if (kind === 4) { /* pectinate */
          g += H.line(x, y, x + 92, y, { stroke: C.f, w: 3.4 });
          for (i = 0; i < 7; i++) g += H.line(x + 8 + i * 13, y, x + 14 + i * 13, y - 20, { stroke: C.f, w: 3 });
        } else if (kind === 5) { /* clavate */
          for (i = 0; i < 7; i++) g += H.circ(x + i * 13, y, 4 + i * 1.15, { fill: C.softC, stroke: C.c, w: 1.8 });
        } else if (kind === 6) { /* capitate */
          for (i = 0; i < 5; i++) g += H.rect(x + i * 12, y - 3.5, 10, 7, { rx: 3, fill: C.soft, stroke: C.a, w: 1.8 });
          g += H.circ(x + 78, y, 15, { fill: C.a });
        } else if (kind === 7) { /* geniculate */
          g += H.path("M" + x + " " + (y + 16) + " L" + (x + 34) + " " + (y - 14) + " L" + (x + 92) + " " + (y - 8), { stroke: C.b, w: 5 });
          g += H.circ(x + 34, y - 14, 6, { fill: C.b });
          for (i = 0; i < 4; i++) g += H.circ(x + 48 + i * 14, y - 12 + i * 1.4, 4.6, { fill: C.softB, stroke: C.b, w: 1.6 });
        } else if (kind === 8) { /* plumose */
          g += H.line(x, y + 8, x + 92, y - 10, { stroke: C.d, w: 3.2 });
          for (i = 0; i < 8; i++) {
            var bx = x + 8 + i * 11, by = y + 6 - i * 2;
            g += H.line(bx, by, bx - 4, by - 18, { stroke: C.d, w: 2.2 });
            g += H.line(bx, by, bx + 8, by + 14, { stroke: C.d, w: 2.2 });
          }
        } else { /* lamellate */
          g += H.line(x, y + 12, x + 44, y + 2, { stroke: C.e, w: 4 });
          for (i = 0; i < 5; i++)
            g += H.ell(x + 58 + i * 8, y - 8 + i * 5, 20, 6, { fill: C.softE, stroke: C.e, w: 1.8, rot: -34 + i * 17 });
        }
        return g;
      }
      var types = [
        ["مستدق", "Setaceous"], ["خيطي", "Filiform"], ["سبحي", "Moniliform"],
        ["منشاري", "Serrate"], ["مشطي", "Pectinate"], ["صولجاني تدريجي", "Clavate"],
        ["صولجاني فجائي", "Capitate"], ["منثنٍ كالكوع", "Geniculate"],
        ["ريشي ♂ بعوض", "Plumose ♂"], ["صفائحي", "Lamellate"]
      ];
      var svg = fig(H, 440, "Antenna types", function (C) {
        var g = "", i;
        /* التركيب */
        g += H.rect(28, 34, 52, 22, { rx: 10, fill: C.a });
        g += H.circ(102, 45, 15, { fill: C.b });
        for (i = 0; i < 6; i++) g += H.rect(126 + i * 30, 36, 26, 18, { rx: 8, fill: C.softD, stroke: C.d, w: 2 });
        g += lab(H, 54, 76, "الأصل Scape", "Scape");
        g += lab(H, 112, 76, "العنيق", "Pedicel");
        g += lab(H, 226, 76, "السوط Flagellum", "Flagellum");
        g += H.line(16, 92, 344, 92, { stroke: C.line, w: 2 });
        for (i = 0; i < 10; i++) {
          var col = i % 2, row = Math.floor(i / 2);
          var x = 22 + col * 176, y = 132 + row * 64;
          g += panel(H, x - 8, y - 26, 162, 56, C.surf);
          g += mini(C, i, x + 8, y);
          g += lab(H, x + 54, y + 24, types[i][0], types[i][1]);
        }
        return g;
      });
      return wrap(svg, H.warn("ذكر البعوض ريشي، والأنثى مشعّرة Pilose", "Male mosquito plumose, female pilose"));
    },

    /* ٥ — أجزاء فم ١ */
    "mouthparts-1": function (H, lesson) {
      var svg = fig(H, 420, "Chewing siphoning sponging mouthparts", function (C) {
        var g = "", i;
        /* قارضة */
        g += panel(H, 12, 12, 336, 168, C.soft);
        g += H.ell(112, 92, 62, 68, { fill: C.surf, stroke: C.a, w: 3 });
        g += H.ell(66, 72, 17, 28, { fill: C.d, rot: 14 });
        g += H.ell(158, 72, 17, 28, { fill: C.d, rot: -14 });
        g += H.rect(88, 96, 48, 15, { rx: 7, fill: C.softC, stroke: C.c, w: 2.2 });
        g += H.poly("84,118 104,112 100,142 78,136", { fill: C.e });
        g += H.poly("140,118 120,112 124,142 146,136", { fill: C.e });
        g += H.arrow(70, 152, 92, 152, { stroke: C.e });
        g += H.arrow(154, 152, 132, 152, { stroke: C.e });
        g += H.path("M92 146 Q112 164 132 146", { stroke: C.b, w: 6 });
        g += H.path("M78 140 Q62 158 54 168", { stroke: C.f, w: 3.4 });
        g += H.path("M146 140 Q162 158 170 168", { stroke: C.f, w: 3.4 });
        g += H.tag(262, 40, "قارضة — الأقدم", "Chewing — oldest", C.a);
        g += lab(H, 262, 74, "شفة عليا", "Labrum");
        g += lead(H, 232, 72, 140, 102, C.c);
        g += lab(H, 262, 104, "فكان علويان", "Mandibles");
        g += lead(H, 228, 102, 146, 128, C.e);
        g += lab(H, 262, 134, "فكان سفليان + ملامس", "Maxillae + palps");
        g += lead(H, 214, 132, 164, 162, C.f);
        g += lab(H, 262, 162, "شفة سفلى", "Labium");
        g += lead(H, 232, 160, 128, 154, C.b);
        /* ماصة */
        g += panel(H, 12, 192, 162, 216, C.softD);
        g += butterfly(H, 93, 252, 0.72);
        for (i = 0; i < 3; i++)
          g += H.circ(93, 330, 30 - i * 9, { fill: "none", stroke: C.d, w: 4.4 });
        g += H.tag(93, 212, "ماصة", "Siphoning", C.d);
        g += lab(H, 93, 386, "خرطوم ملتف", "Coiled proboscis");
        g += lab(H, 93, 404, "من Galea", "from Galea", "middle", C.mut);
        /* إسفنجية */
        g += panel(H, 186, 192, 162, 216, C.softB);
        g += H.circ(267, 246, 30, { fill: C.surf, stroke: C.b, w: 3 });
        g += H.ell(244, 240, 14, 19, { fill: C.e, rot: 16 });
        g += H.ell(290, 240, 14, 19, { fill: C.e, rot: -16 });
        g += H.path("M252 272 L258 316 M282 272 L276 316", { stroke: C.b, w: 7 });
        g += H.ell(248, 334, 22, 15, { fill: C.softC, stroke: C.c, w: 2.6, rot: 24 });
        g += H.ell(286, 334, 22, 15, { fill: C.softC, stroke: C.c, w: 2.6, rot: -24 });
        for (i = 0; i < 4; i++) {
          g += H.path("M236 " + (326 + i * 6) + " Q248 " + (334 + i * 3) + " 260 342", { stroke: C.c, w: 1.8 });
          g += H.path("M298 " + (326 + i * 6) + " Q286 " + (334 + i * 3) + " 274 342", { stroke: C.c, w: 1.8 });
        }
        g += H.tag(267, 212, "إسفنجية", "Sponging", C.b);
        g += lab(H, 267, 372, "وسادتان Labella", "Labella pads");
        g += lab(H, 267, 392, "قنوات Pseudotracheae", "Pseudotracheae", "middle", C.mut);
        return g;
      });
      return wrap(svg, H.fig(lesson, 0, "أجزاء الفم القارضة من المادة", "Chewing mouthparts — course figure"));
    },

    /* ٦ — أجزاء فم ٢ */
    "mouthparts-2": function (H, lesson) {
      var svg = fig(H, 420, "Piercing-sucking and chewing-lapping", function (C) {
        var g = "", i;
        /* أنثى البعوض */
        g += panel(H, 12, 12, 162, 330, C.softE);
        g += H.tag(93, 36, "أنثى البعوض", "Female mosquito", C.e);
        g += H.circ(93, 92, 34, { fill: C.surf, stroke: C.e, w: 3 });
        g += H.ell(70, 86, 15, 20, { fill: C.d, rot: 16 });
        g += H.ell(116, 86, 15, 20, { fill: C.d, rot: -16 });
        g += H.path("M76 66 Q46 34 28 36 M110 66 Q140 34 158 36", { stroke: C.ink, w: 3 });
        for (i = 0; i < 6; i++) {
          var bx = 76 + i * 7;
          g += H.line(bx, 122, bx + (i - 2.5) * 3, 282, { stroke: i % 2 ? C.d : C.f, w: 2.8 });
          g += H.circ(52 + i * 16, 306, 6.5, { fill: i % 2 ? C.d : C.f });
        }
        g += H.path("M68 120 Q62 210 76 268 M118 120 Q124 210 110 268", { stroke: C.c, w: 6, opacity: 0.75 });
        g += H.raw(93, 292, "6 Stylets", { size: 14, weight: 800, fill: C.e });
        g += lab(H, 93, 330, "غمد: شفة سفلى", "Sheath: labium");
        /* نحل العسل */
        g += panel(H, 186, 12, 162, 330, C.softC);
        g += H.tag(267, 36, "نحل العسل", "Honeybee", C.c);
        g += H.ell(267, 104, 52, 58, { fill: C.surf, stroke: C.c, w: 3 });
        g += H.ell(230, 96, 19, 32, { fill: C.d, rot: 14 });
        g += H.ell(304, 96, 19, 32, { fill: C.d, rot: -14 });
        for (i = 0; i < 3; i++) g += H.circ(255 + i * 12, 62, 4.6, { fill: C.c, stroke: C.ink, w: 1.2 });
        g += H.path("M244 56 Q222 28 204 30 M290 56 Q312 28 330 30", { stroke: C.ink, w: 3 });
        g += H.poly("228,142 252,134 246,162 222,156", { fill: C.e });
        g += H.poly("306,142 282,134 288,162 312,156", { fill: C.e });
        g += H.path("M252 158 Q240 224 246 282 M282 158 Q294 224 288 282", { stroke: C.f, w: 5 });
        g += H.path("M267 156 L267 292", { stroke: C.d, w: 8 });
        for (i = 0; i < 7; i++) g += H.line(267, 190 + i * 14, 256, 198 + i * 14, { stroke: C.d, w: 2 });
        g += H.ell(267, 304, 13, 9, { fill: C.c });
        g += lab(H, 267, 330, "لسان + ملعقة عسل", "Glossa + spoon");
        /* قناتا الغذاء واللعاب */
        g += H.rect(52, 356, 112, 30, { rx: 15, fill: C.softF, stroke: C.f, w: 2 });
        g += lab(H, 108, 375, "قناة الغذاء", "Food canal");
        g += H.rect(196, 356, 112, 30, { rx: 15, fill: C.softD, stroke: C.d, w: 2 });
        g += lab(H, 252, 375, "قناة اللعاب", "Saliva canal");
        g += lab(H, 180, 408, "اللعاب داخل Hypopharynx", "Saliva inside hypopharynx", "middle", C.mut);
        return g;
      });
      return wrap(svg, H.warn("ذكر البعوض لا يعضّ ولا ينقل مرضًا", "Male mosquito never bites"));
    },

    /* ٧ — العيون */
    "eyes": function (H, lesson) {
      function hex(H, cx, cy, r, fill, stroke) {
        var pts = "", i;
        for (i = 0; i < 6; i++) {
          var a = Math.PI / 3 * i + Math.PI / 6;
          pts += (cx + r * Math.cos(a)).toFixed(1) + "," + (cy + r * Math.sin(a)).toFixed(1) + " ";
        }
        return H.poly(pts, { fill: fill, stroke: stroke, w: 1.6 });
      }
      var svg = fig(H, 430, "Compound eye and ocelli", function (C) {
        var g = "", r, c, i;
        /* عين مركبة: سداسيات */
        g += H.tag(92, 30, "عين مركبة", "Compound eye", C.d);
        for (r = 0; r < 7; r++) for (c = 0; c < 5; c++) {
          var x = 40 + c * 26 + (r % 2) * 13, y = 66 + r * 23;
          if (Math.pow(x - 92, 2) / 3600 + Math.pow(y - 134, 2) / 6400 < 1)
            g += hex(H, x, y, 13.5, (r + c) % 3 ? C.softD : C.softE, C.d);
        }
        g += H.arrow(150, 196, 196, 196, { stroke: C.d });
        g += lab(H, 92, 232, "آلاف الوحدات", "1000s of units", "middle", C.mut);
        /* وحدة بصرية مكبرة */
        g += H.tag(272, 30, "وحدة بصرية", "Ommatidium", C.a);
        g += H.path("M232 62 Q272 40 312 62 L304 84 Q272 70 240 84Z", { fill: C.softF, stroke: C.f, w: 2.4 });
        g += H.poly("248,88 296,88 284,128 260,128", { fill: C.softC, stroke: C.c, w: 2.4 });
        for (i = 0; i < 5; i++)
          g += H.path("M" + (252 + i * 10) + " 132 L" + (264 + i * 4) + " 196", { stroke: C.e, w: 4.4 });
        g += H.path("M240 92 L252 196 M304 92 L292 196", { stroke: C.ink, w: 7, opacity: 0.8 });
        g += H.arrow(272, 214, 272, 196, { stroke: C.c });
        g += lab(H, 272, 56, "عدسة Facet", "Facet lens");
        g += lab(H, 330, 112, "مخروط", "Cone", "end");
        g += lead(H, 300, 108, 286, 108, C.c);
        g += lab(H, 272, 232, "خلايا بصرية", "Photoreceptors");
        /* عوينات */
        g += panel(H, 12, 252, 336, 130, C.softC);
        g += H.path("M60 356 Q180 262 300 356", { stroke: C.a, w: 3.4 });
        g += H.ell(84, 330, 26, 34, { fill: C.d, rot: 18 });
        g += H.ell(276, 330, 26, 34, { fill: C.d, rot: -18 });
        for (i = 0; i < 3; i++) {
          g += H.circ(148 + i * 32, 300 - (i === 1 ? 12 : 0), 13, { fill: C.c, stroke: C.ink, w: 2 });
          g += H.circ(144 + i * 32, 296 - (i === 1 ? 12 : 0), 4, { fill: "#fff" });
          g += H.arrow(148 + i * 32, 262, 148 + i * 32, 282 - (i === 1 ? 12 : 0), { stroke: C.c });
        }
        g += H.tag(180, 366, "٣ عوينات: شدة الضوء", "3 ocelli: light intensity", C.c);
        g += lab(H, 180, 410, "عوينات جانبية Stemmata في اليرقات", "Lateral stemmata in larvae", "middle", C.mut);
        return g;
      });
      return wrap(svg, H.warn("العوينات لا تكوّن صورة", "Ocelli form no image"));
    },

    /* ٨ — الصدر والأجنحة */
    "thorax-wings": function (H, lesson) {
      function wingMini(C, kind, x, y) {
        var g = "", i;
        if (kind === 0) { /* غشائي معرّق */
          g += H.ell(x, y, 52, 20, { fill: C.softF, stroke: C.f, w: 2.2, rot: -16 });
          for (i = 0; i < 4; i++) g += H.path("M" + (x - 46) + " " + (y + 12) + " Q" + x + " " + (y - 8 + i * 8) + " " + (x + 46) + " " + (y - 14 + i * 9), { stroke: C.f, w: 1.8 });
        } else if (kind === 1) { /* غمدي */
          g += H.ell(x - 20, y, 22, 29, { fill: C.c, stroke: C.ink, w: 2, rot: 12 });
          g += H.ell(x + 20, y, 22, 29, { fill: C.c, stroke: C.ink, w: 2, rot: -12 });
          g += H.line(x, y - 27, x, y + 27, { stroke: C.ink, w: 3 });
        } else if (kind === 2) { /* نصف غمدي */
          g += H.path("M" + (x - 52) + " " + (y + 16) + " L" + (x + 14) + " " + (y - 18) + " L" + (x + 22) + " " + (y + 4) + " L" + (x - 40) + " " + (y + 28) + "Z", { fill: C.e });
          g += H.path("M" + (x + 14) + " " + (y - 18) + " L" + (x + 54) + " " + (y - 8) + " L" + (x + 46) + " " + (y + 16) + " L" + (x + 22) + " " + (y + 4) + "Z", { fill: C.softF, stroke: C.f, w: 2 });
        } else if (kind === 3) { /* دبوس توازن */
          g += H.path("M" + (x - 40) + " " + (y + 22) + " Q" + x + " " + (y - 6) + " " + (x + 30) + " " + (y - 18), { stroke: C.d, w: 5 });
          g += H.circ(x + 40, y - 16, 13, { fill: C.d });
          g += H.ell(x - 34, y - 14, 34, 13, { fill: C.softF, stroke: C.f, w: 2, rot: -24 });
        } else if (kind === 4) { /* جلدي */
          g += H.path("M" + (x - 50) + " " + (y + 20) + " Q" + (x - 20) + " " + (y - 30) + " " + (x + 50) + " " + (y - 12) + " Q" + (x + 30) + " " + (y + 22) + " " + (x - 50) + " " + (y + 20) + "Z", { fill: C.softB, stroke: C.b, w: 2.4 });
          for (i = 0; i < 4; i++) g += H.path("M" + (x - 40 + i * 8) + " " + (y + 14) + " Q" + (x + i * 10) + " " + (y - 10) + " " + (x + 44) + " " + (y - 8 + i * 6), { stroke: C.b, w: 1.8 });
        } else { /* حرشفي */
          g += H.ell(x, y, 50, 24, { fill: C.softD, stroke: C.d, w: 2.2, rot: -14 });
          for (i = 0; i < 12; i++)
            g += H.ell(x - 38 + (i % 6) * 15, y - 8 + Math.floor(i / 6) * 16, 8, 5, { fill: i % 2 ? C.d : C.e, rot: -24, opacity: 0.85 });
        }
        return g;
      }
      var kinds = [
        ["غشائي معرّق", "Membranous"], ["غمدي Elytra", "Elytra"],
        ["نصف غمدي", "Hemelytra"], ["دبوس توازن", "Haltere"],
        ["جلدي Tegmina", "Tegmina"], ["حرشفي", "Scaly"]
      ];
      var svg = fig(H, 430, "Thorax and wing types", function (C) {
        var g = "", i;
        var cols = [C.a, C.b, C.d], names = ["Pro", "Meso", "Meta"];
        for (i = 0; i < 3; i++) {
          var x = 66 + i * 104;
          g += H.rect(x - 44, 58, 88, 64, { rx: 16, fill: C.surf, stroke: cols[i], w: 3 });
          g += H.raw(x, 96, names[i], { size: 15, weight: 800, fill: cols[i] });
          g += H.path("M" + x + " 122 L" + (x - 16) + " 146 L" + (x - 30) + " 164", { stroke: C.ink, w: 3.6 });
          if (i === 0) {
            g += H.line(x - 24, 24, x + 24, 48, { stroke: C.e, w: 5 });
            g += H.line(x + 24, 24, x - 24, 48, { stroke: C.e, w: 5 });
            g += lab(H, x, 182, "بلا أجنحة", "No wings", "middle", C.e);
          } else {
            g += H.ell(x + 6, 34, 42, 15, { fill: C.softF, stroke: C.f, w: 2.4, rot: -18 });
            g += lab(H, x, 182, "جناح", "Wing", "middle", C.f);
          }
        }
        g += H.line(16, 196, 344, 196, { stroke: C.line, w: 2 });
        for (i = 0; i < 6; i++) {
          var cx = 92 + (i % 2) * 176, cy = 240 + Math.floor(i / 2) * 68;
          g += panel(H, cx - 80, cy - 30, 160, 60, C.surf);
          g += wingMini(C, i, cx, cy - 4);
          g += lab(H, cx, cy + 24, kinds[i][0], kinds[i][1]);
        }
        return g;
      });
      return wrap(svg, H.fig(lesson, 0, "الأغمدة Elytra من المادة", "Elytra — course figure"));
    },

    /* ٩ — الأرجل */
    "legs": function (H, lesson) {
      function legMini(C, kind, x, y) {
        var g = "", i;
        if (kind === 0) { /* جري */
          g += H.path("M" + (x - 44) + " " + (y - 18) + " L" + (x - 6) + " " + (y - 24) + " L" + (x + 30) + " " + (y + 16) + " L" + (x + 52) + " " + (y + 16), { stroke: C.a, w: 6 });
        } else if (kind === 1) { /* قفز */
          g += H.ell(x - 16, y - 14, 34, 14, { fill: C.b, rot: -18 });
          g += H.path("M" + (x + 14) + " " + (y - 24) + " L" + (x + 34) + " " + (y + 18) + " L" + (x + 56) + " " + (y + 18), { stroke: C.b, w: 5 });
        } else if (kind === 2) { /* سباحة */
          g += H.path("M" + (x - 46) + " " + (y - 16) + " L" + (x + 6) + " " + (y + 2) + " L" + (x + 48) + " " + (y + 12), { stroke: C.f, w: 6 });
          for (i = 0; i < 7; i++) g += H.line(x + i * 7, y + 3 + i * 1.6, x + 4 + i * 7, y + 22, { stroke: C.f, w: 2.4 });
        } else if (kind === 3) { /* حفر */
          g += H.path("M" + (x - 42) + " " + (y - 18) + " L" + (x - 4) + " " + (y - 8), { stroke: C.c, w: 8 });
          g += H.poly((x - 2) + "," + (y - 20) + " " + (x + 44) + "," + (y - 6) + " " + (x + 38) + "," + (y + 18) + " " + (x + 8) + "," + (y + 14) + " " + (x + 18) + "," + (y + 2) + " " + (x + 4) + "," + (y + 4), { fill: C.c });
        } else if (kind === 4) { /* إمساك */
          g += H.path("M" + (x - 48) + " " + (y + 18) + " L" + (x - 14) + " " + (y - 22) + " L" + (x + 34) + " " + (y - 14), { stroke: C.e, w: 7 });
          g += H.path("M" + (x + 34) + " " + (y - 14) + " L" + (x + 6) + " " + (y + 10), { stroke: C.e, w: 5 });
          for (i = 0; i < 5; i++) g += H.line(x - 6 + i * 9, y - 18 + i * 1.6, x - 2 + i * 9, y - 4 + i * 2.4, { stroke: C.e, w: 2.6 });
        } else { /* سلة لقاح */
          g += H.path("M" + (x - 46) + " " + (y - 20) + " L" + (x - 8) + " " + (y - 10) + " L" + (x + 8) + " " + (y + 18), { stroke: C.d, w: 6 });
          g += H.ell(x + 26, y - 2, 24, 18, { fill: C.c, stroke: C.ink, w: 2, rot: 20 });
          for (i = 0; i < 5; i++) g += H.circ(x + 14 + (i % 3) * 13, y - 10 + Math.floor(i / 3) * 14, 5.5, { fill: C.softC });
        }
        return g;
      }
      var kinds = [
        ["جري Cursorial", "Cursorial"], ["قفز Saltatorial", "Saltatorial"],
        ["سباحة Natatorial", "Natatorial"], ["حفر Fossorial", "Fossorial"],
        ["إمساك Raptorial", "Raptorial"], ["سلة لقاح", "Pollen basket"]
      ];
      var svg = fig(H, 430, "Leg parts and types", function (C) {
        var g = "", i;
        var pts = [[36, 66], [86, 52], [150, 42], [226, 64], [282, 104], [322, 126]];
        var cols = [C.a, C.b, C.c, C.d, C.e, C.f];
        var names = [["الورك", "Coxa"], ["المدور", "Trochanter"], ["الفخذ", "Femur"],
          ["الساق", "Tibia"], ["الرسغ", "Tarsus"], ["قبل الرسغ", "Pretarsus"]];
        for (i = 0; i < 5; i++)
          g += H.line(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], { stroke: cols[i], w: 11 - i });
        for (i = 0; i < 6; i++) {
          g += H.circ(pts[i][0], pts[i][1], 9, { fill: C.surf, stroke: cols[i], w: 3 });
          g += H.raw(pts[i][0], pts[i][1] + 4.5, String(i + 1), { size: 12, weight: 800, fill: cols[i] });
          var above = i % 2 === 0;
          g += lab(H, pts[i][0], above ? pts[i][1] - 22 : pts[i][1] + 32, names[i][0], names[i][1], "middle", cols[i]);
        }
        g += H.path("M322 126 L338 118 M322 126 L340 134", { stroke: C.f, w: 3.4 });
        g += H.line(16, 168, 344, 168, { stroke: C.line, w: 2 });
        for (i = 0; i < 6; i++) {
          var cx = 92 + (i % 2) * 176, cy = 212 + Math.floor(i / 2) * 76;
          g += panel(H, cx - 80, cy - 32, 160, 64, C.surf);
          g += legMini(C, i, cx, cy - 6);
          g += lab(H, cx, cy + 26, kinds[i][0], kinds[i][1]);
        }
        return g;
      });
      return wrap(svg, H.warn("القفز: خلفية — الحفر والإمساك: أمامية", "Jumping hind; digging & grasping front"));
    },

    /* ١٠ — البطن */
    "abdomen": function (H, lesson) {
      var svg = fig(H, 420, "Abdomen segments and appendages", function (C) {
        var g = "", i;
        for (i = 0; i < 11; i++) {
          var x = 34 + i * 27, hgt = 96 - Math.abs(i - 4) * 7 - (i > 7 ? (i - 7) * 9 : 0);
          var col = i === 7 || i === 8 ? C.e : i === 10 ? C.d : C.c;
          g += H.rect(x, 118 - hgt / 2, 24, hgt, { rx: 11, fill: i === 7 || i === 8 ? C.softE : i === 10 ? C.softD : C.softC, stroke: col, w: 2.2 });
          g += H.raw(x + 12, 122, String(i + 1), { size: 12, weight: 800, fill: col });
        }
        g += H.path("M332 104 Q352 84 354 58 M332 132 Q352 152 354 178", { stroke: C.d, w: 4.4 });
        g += lab(H, 316, 44, "قرون شرجية Cerci", "Cerci", "end", C.d);
        g += lead(H, 322, 50, 348, 66, C.d);
        g += H.path("M238 168 L286 206 L240 196", { stroke: C.e, w: 5 });
        g += H.tag(180, 222, "آلة وضع البيض: ٨ + ٩", "Ovipositor: 8 + 9", C.e);
        g += lead(H, 238, 214, 262, 198, C.e);
        g += lab(H, 180, 34, "البطن: ١١ عقلة", "Abdomen: 11 segments");
        g += lab(H, 96, 196, "ذكر: A9", "Male: A9", "middle", C.f);
        g += lab(H, 96, 218, "أنثى: A8 + A9", "Female: A8 + A9", "middle", C.e);
        /* Collembola */
        g += panel(H, 12, 244, 336, 158, C.softB);
        g += H.tag(180, 268, "Collembola: قفز بالبطن", "Collembola: abdominal jump", C.b);
        g += H.ell(180, 322, 104, 30, { fill: C.surf, stroke: C.b, w: 3 });
        g += H.circ(84, 312, 20, { fill: C.soft, stroke: C.a, w: 2.6 });
        g += H.path("M70 296 Q48 272 34 274", { stroke: C.ink, w: 3 });
        for (i = 1; i < 6; i++) g += H.line(118 + i * 30, 296, 118 + i * 30, 348, { stroke: C.b, w: 2 });
        g += H.rect(112, 348, 16, 24, { rx: 7, fill: C.f });
        g += H.path("M196 350 L206 368 L218 350", { stroke: C.d, w: 4.4 });
        g += H.path("M238 348 Q276 376 318 366 M238 340 Q280 356 320 344", { stroke: C.e, w: 5 });
        g += lab(H, 120, 392, "A1 Collophore", "A1 Collophore", "middle", C.f);
        g += lab(H, 206, 392, "A3 ماسك", "A3 Tenaculum", "middle", C.d);
        g += lab(H, 292, 392, "A4/A5 شوكة قفز", "A4/A5 Furcula", "middle", C.e);
        return g;
      });
      return wrap(svg, H.fig(lesson, 1, "زوائد البطن من المادة", "Abdominal appendages — course figure"));
    },

    /* ١١ — التحول */
    "metamorphosis": function (H, lesson) {
      var svg = fig(H, 400, "Complete and gradual metamorphosis", function (C) {
        var g = "", i;
        /* كامل */
        g += panel(H, 10, 12, 340, 178, C.softD);
        g += H.tag(180, 36, "تحول كامل", "Complete", C.d);
        g += egg(H, 52, 108, C.d);
        g += caterpillar(H, 130, 104, 0.76, C.b);
        g += H.ell(222, 108, 24, 40, { fill: C.softC, stroke: C.c, w: 3, rot: 14 });
        for (i = 0; i < 4; i++) g += H.path("M202 " + (84 + i * 16) + " Q222 " + (94 + i * 16) + " 242 " + (84 + i * 16), { stroke: C.c, w: 2.2 });
        g += butterfly(H, 306, 104, 0.72);
        g += H.arrow(72, 108, 88, 108, { stroke: C.d });
        g += H.arrow(176, 108, 192, 108, { stroke: C.d });
        g += H.arrow(250, 108, 266, 108, { stroke: C.d });
        g += lab(H, 52, 152, "بيضة", "Egg");
        g += lab(H, 132, 152, "يرقة", "Larva");
        g += lab(H, 222, 166, "عذراء ساكنة", "Pupa");
        g += lab(H, 308, 162, "بالغة", "Adult");
        /* تدريجي */
        g += panel(H, 10, 206, 340, 178, C.softB);
        g += H.tag(180, 230, "تحول تدريجي", "Gradual", C.b);
        g += egg(H, 46, 308, C.b);
        g += grasshopper(H, 122, 306, 0.46, false);
        g += grasshopper(H, 220, 302, 0.60, true);
        g += grasshopper(H, 310, 298, 0.54, false);
        g += H.arrow(66, 308, 80, 308, { stroke: C.b });
        g += H.arrow(166, 306, 178, 306, { stroke: C.b });
        g += H.arrow(268, 302, 278, 302, { stroke: C.b });
        g += lab(H, 46, 352, "بيضة", "Egg");
        g += lab(H, 122, 352, "حورية", "Nymph");
        g += lab(H, 220, 356, "براعم أجنحة", "Wing buds");
        g += lab(H, 310, 352, "بالغة", "Adult");
        g += lab(H, 180, 376, "تشبه البالغة — بلا عذراء", "Like adult — no pupa", "middle", C.mut);
        return g;
      });
      return wrap(svg,
        H.stats([["4", "أطوار كامل", "complete stages"], ["0", "عذراء تدريجي", "pupa in gradual"]]),
        H.warn("العذراء في التحول الكامل فقط", "Pupa only in complete metamorphosis"));
    },

    /* ١٢ — اليرقات والعذارى */
    "larvae-pupae": function (H, lesson) {
      function larva(C, kind, x, y) {
        var g = "", i;
        if (kind === 0) return caterpillar(H, x, y, 0.9, C.b);
        if (kind === 1) { /* دودية */
          for (i = 0; i < 6; i++) g += H.ell(x - 42 + i * 17, y, 12 - Math.abs(i - 2) * 1.4, 15 - Math.abs(i - 2) * 1.6, { fill: C.softE, stroke: C.e, w: 2 });
          g += H.poly((x - 58) + "," + y + " " + (x - 42) + "," + (y - 7) + " " + (x - 42) + "," + (y + 7), { fill: C.e });
        } else if (kind === 2) { /* سلكية */
          for (i = 0; i < 8; i++) g += H.rect(x - 56 + i * 14, y - 7, 12, 14, { rx: 5, fill: C.softC, stroke: C.c, w: 2 });
          for (i = 0; i < 3; i++) g += H.line(x - 44 + i * 13, y + 7, x - 50 + i * 13, y + 20, { stroke: C.ink, w: 2.8 });
        } else if (kind === 3) { /* نشطة */
          g += H.ell(x + 8, y, 48, 15, { fill: C.softF, stroke: C.f, w: 2.4 });
          g += H.circ(x - 46, y - 2, 13, { fill: C.soft, stroke: C.a, w: 2.4 });
          for (i = 0; i < 3; i++)
            g += H.path("M" + (x - 30 + i * 18) + " " + (y + 10) + " L" + (x - 44 + i * 20) + " " + (y + 30), { stroke: C.ink, w: 3.4 });
          g += H.path("M" + (x + 54) + " " + y + " L" + (x + 72) + " " + (y - 14) + " M" + (x + 54) + " " + (y + 4) + " L" + (x + 74) + " " + (y + 10), { stroke: C.f, w: 3 });
        } else { /* جعالية C */
          g += H.path("M" + (x - 30) + " " + (y - 18) + " Q" + (x + 40) + " " + (y - 24) + " " + (x + 36) + " " + (y + 10) + " Q" + (x + 30) + " " + (y + 26) + " " + (x - 6) + " " + (y + 20), { stroke: C.softC, w: 22 });
          g += H.path("M" + (x - 30) + " " + (y - 18) + " Q" + (x + 40) + " " + (y - 24) + " " + (x + 36) + " " + (y + 10) + " Q" + (x + 30) + " " + (y + 26) + " " + (x - 6) + " " + (y + 20), { stroke: C.c, w: 2.4, dash: "3 13" });
          g += H.circ(x - 38, y - 16, 12, { fill: C.c });
          for (i = 0; i < 3; i++) g += H.line(x - 22 + i * 14, y - 10, x - 30 + i * 14, y + 4, { stroke: C.ink, w: 3 });
        }
        return g;
      }
      var larvae = [
        ["أسطوانية Eruciform", "Eruciform"], ["دودية Vermiform", "Vermiform"],
        ["سلكية Elateriform", "Elateriform"], ["نشطة Campodeiform", "Campodeiform"],
        ["جعالية Scarabaeiform", "Scarabaeiform"]
      ];
      var svg = fig(H, 440, "Larva and pupa types", function (C) {
        var g = "", i;
        for (i = 0; i < 5; i++) {
          var cx = i < 4 ? 92 + (i % 2) * 176 : 180;
          var cy = 56 + Math.floor(i / 2) * 84;
          g += panel(H, cx - 80, cy - 38, 160, 72, C.surf);
          g += larva(C, i, cx, cy - 8);
          g += lab(H, cx, cy + 28, larvae[i][0], larvae[i][1]);
        }
        g += H.line(16, 292, 344, 292, { stroke: C.line, w: 2 });
        /* عذارى */
        var px = [64, 180, 296];
        /* Obtect */
        g += H.ell(px[0], 356, 27, 46, { fill: C.softD, stroke: C.d, w: 2.6, rot: 10 });
        for (i = 0; i < 4; i++) g += H.path("M" + (px[0] - 24) + " " + (330 + i * 17) + " Q" + px[0] + " " + (342 + i * 17) + " " + (px[0] + 24) + " " + (330 + i * 17), { stroke: C.d, w: 2.2 });
        /* Coarctate */
        g += H.rect(px[1] - 30, 318, 60, 76, { rx: 28, fill: C.softC, stroke: C.c, w: 3 });
        for (i = 0; i < 4; i++) g += H.line(px[1] - 28, 336 + i * 15, px[1] + 28, 336 + i * 15, { stroke: C.c, w: 2.2 });
        /* Exarate */
        g += H.ell(px[2], 356, 24, 42, { fill: C.softB, stroke: C.b, w: 2.6, rot: -8 });
        for (i = 0; i < 3; i++) {
          g += H.path("M" + (px[2] - 18) + " " + (338 + i * 16) + " L" + (px[2] - 42) + " " + (352 + i * 16), { stroke: C.ink, w: 3.2 });
          g += H.path("M" + (px[2] + 18) + " " + (338 + i * 16) + " L" + (px[2] + 42) + " " + (352 + i * 16), { stroke: C.ink, w: 3.2 });
        }
        g += H.ell(px[2] - 30, 330, 18, 9, { fill: C.softF, stroke: C.f, w: 2, rot: -30 });
        g += H.ell(px[2] + 30, 330, 18, 9, { fill: C.softF, stroke: C.f, w: 2, rot: 30 });
        g += lab(H, px[0], 422, "ملتحمة Obtect", "Obtect");
        g += lab(H, px[1], 422, "مغلّفة Coarctate", "Coarctate");
        g += lab(H, px[2], 422, "حرة Exarate", "Exarate");
        return g;
      });
      return wrap(svg, H.warn("Coarctate داخل غلاف جلد اليرقة", "Coarctate inside larval skin"));
    },

    /* ١٣ — الجهاز الهضمي */
    "digestive": function (H, lesson) {
      var svg = fig(H, 420, "Digestive tract regions", function (C) {
        var g = "", i;
        /* غدد لعابية */
        g += H.path("M96 66 Q64 92 58 128 M96 66 Q128 92 134 128", { stroke: C.d, w: 3.4 });
        for (i = 0; i < 4; i++) {
          g += H.circ(60 + i * 4, 104 + i * 12, 8, { fill: C.softD, stroke: C.d, w: 2 });
          g += H.circ(132 - i * 4, 104 + i * 12, 8, { fill: C.softD, stroke: C.d, w: 2 });
        }
        g += lab(H, 96, 36, "غدد لعابية", "Salivary glands", "middle", C.d);
        /* معي أمامي */
        g += H.circ(96, 66, 17, { fill: C.soft, stroke: C.a, w: 3 });
        g += lab(H, 40, 70, "الفم", "Mouth", "end", C.a);
        g += H.path("M96 83 L96 116", { stroke: C.a, w: 13 });
        g += H.ell(96, 152, 34, 42, { fill: C.soft, stroke: C.a, w: 3 });
        g += lab(H, 96, 157, "حوصلة", "Crop");
        g += lab(H, 96, 176, "تخزين", "storage", "middle", C.mut);
        g += H.rect(78, 200, 36, 30, { rx: 9, fill: C.a });
        for (i = 0; i < 4; i++) g += H.poly((82 + i * 8) + ",230 " + (86 + i * 8) + ",242 " + (90 + i * 8) + ",230", { fill: C.a });
        g += lab(H, 160, 220, "قونصة: طحن", "Proventriculus", "start", C.a);
        g += lead(H, 156, 216, 118, 216, C.a);
        /* معي أوسط */
        g += H.path("M96 242 Q96 292 150 300 Q226 310 238 268", { stroke: C.softB, w: 34 });
        g += H.path("M96 242 Q96 292 150 300 Q226 310 238 268", { stroke: C.b, w: 3, dash: "2 10" });
        for (i = 0; i < 4; i++)
          g += H.path("M" + (116 + i * 26) + " 286 Q" + (104 + i * 26) + " 252 " + (92 + i * 24) + " 240", { stroke: C.b, w: 6 });
        g += H.tag(180, 338, "معي أوسط: هضم + امتصاص", "Midgut: digest + absorb", C.b);
        g += lab(H, 252, 238, "زوائد معدية", "Caecae", "start", C.b);
        /* أنابيب مالبيجي */
        for (i = 0; i < 5; i++)
          g += H.path("M244 262 Q" + (282 + i * 12) + " " + (236 - i * 8) + " " + (306 + i * 8) + " " + (268 + i * 12), { stroke: C.e, w: 3.2 });
        g += lab(H, 330, 214, "أنابيب مالبيجي", "Malpighian tubules", "end", C.e);
        /* معي خلفي */
        g += H.path("M248 272 Q300 300 296 344", { stroke: C.softC, w: 26 });
        g += H.ell(296, 356, 24, 20, { fill: C.softC, stroke: C.c, w: 3 });
        for (i = 0; i < 3; i++) g += H.circ(284 + i * 12, 356, 5.5, { fill: C.c });
        g += H.arrow(296, 380, 296, 396, { stroke: C.c });
        g += lab(H, 296, 412, "الشرج", "Anus", "middle", C.c);
        g += lab(H, 180, 392, "معي خلفي: امتصاص الماء", "Hindgut: water uptake", "middle", C.c);
        /* مناطق ملونة */
        g += H.circ(330, 66, 10, { fill: C.a });
        g += lab(H, 314, 70, "أمامي", "Foregut", "end", C.a);
        g += H.circ(330, 100, 10, { fill: C.b });
        g += lab(H, 314, 104, "أوسط", "Midgut", "end", C.b);
        g += H.circ(330, 134, 10, { fill: C.c });
        g += lab(H, 314, 138, "خلفي", "Hindgut", "end", C.c);
        return g;
      });
      return wrap(svg, H.stats([[">90%", "ماء يُمتص خلفيًا", "water reabsorbed"]]),
        H.warn("لا Intima في المعي الأوسط", "No intima in midgut"));
    },

    /* ١٤ — الجهاز الدوري */
    "circulatory": function (H, lesson) {
      var svg = fig(H, 400, "Open circulation and dorsal vessel", function (C) {
        var g = "", i;
        /* محيط الجسم */
        g += H.path("M44 92 Q44 44 112 40 L268 40 Q322 44 322 104 L322 300 Q322 352 262 356 L104 356 Q44 352 44 300Z",
          { fill: C.softF, stroke: C.f, w: 2.6, opacity: 0.9 });
        /* أعضاء داخلية يغمرها الهيموليمف */
        g += H.ell(140, 210, 52, 34, { fill: C.softB, stroke: C.b, w: 2.6, rot: -10 });
        g += H.ell(252, 262, 44, 30, { fill: C.softC, stroke: C.c, w: 2.6, rot: 12 });
        g += H.ell(112, 300, 38, 24, { fill: C.softD, stroke: C.d, w: 2.6 });
        for (i = 0; i < 14; i++)
          g += H.circ(76 + (i * 53) % 228, 150 + (i * 37) % 176, 4.6, { fill: C.f, opacity: 0.65 });
        /* الوعاء الظهري: قلب بحجرات */
        for (i = 0; i < 5; i++) {
          var x = 196 + i * 26;
          g += H.ell(x, 84, 15, 17, { fill: C.e, stroke: C.ink, w: 1.6 });
          g += H.circ(x - 8, 76, 3.6, { fill: "#fff" });
          g += H.circ(x + 8, 76, 3.6, { fill: "#fff" });
          g += H.poly(x + ",100 " + (x - 16) + ",132 " + (x + 16) + ",132", { fill: C.softE, stroke: C.e, w: 1.8, opacity: 0.85 });
        }
        g += H.path("M182 84 Q128 78 104 96", { stroke: C.e, w: 9 });
        g += H.circ(92, 104, 17, { fill: C.softD, stroke: C.d, w: 2.6 });
        g += lab(H, 92, 108, "مخ", "Brain");
        g += H.arrow(292, 60, 210, 60, { stroke: C.e });
        g += H.arrow(176, 66, 116, 82, { stroke: C.e });
        g += lab(H, 252, 50, "قلب: حجرات + Ostia", "Heart chambers + ostia", "middle", C.e);
        g += lab(H, 140, 58, "أورطى", "Aorta", "middle", C.e);
        g += lab(H, 252, 150, "عضلات جناحية", "Alary muscles", "middle", C.e);
        /* عودة حرة */
        g += H.arrow(96, 150, 84, 238, { stroke: C.f });
        g += H.arrow(120, 330, 224, 336, { stroke: C.f });
        g += H.arrow(302, 316, 306, 190, { stroke: C.f });
        g += H.tag(180, 380, "دورة مفتوحة: هيموليمف حر", "Open: free hemolymph", C.f);
        return g;
      });
      return wrap(svg,
        H.stats([["30–200", "نبضة / دقيقة", "beats / min"], ["90%", "بلازما", "plasma"], ["10%", "خلايا دم", "hemocytes"]]),
        H.warn("الأكسجين بالقصبات، لا بالدم", "O₂ via tracheae, not blood"));
    },

    /* ١٥ — الجهاز التنفسي */
    "respiratory": function (H, lesson) {
      var svg = fig(H, 400, "Tracheal system", function (C) {
        var g = "", i;
        /* جدار الجسم والثغر */
        g += H.rect(16, 60, 26, 270, { rx: 12, fill: C.softC, stroke: C.c, w: 2.6 });
        g += H.ell(42, 176, 15, 24, { fill: C.ink });
        g += H.ell(42, 176, 7, 14, { fill: C.surf });
        g += H.arrow(66, 150, 44, 168, { stroke: C.f });
        g += lab(H, 86, 140, "O₂ يدخل", "O₂ in", "middle", C.f);
        g += H.arrow(46, 196, 70, 214, { stroke: C.e });
        g += lab(H, 72, 234, "CO₂ يخرج", "CO₂ out", "middle", C.e);
        g += lab(H, 42, 44, "ثغر تنفسي", "Spiracle", "start", C.c);
        /* جذع + تفرع */
        g += H.path("M54 176 L150 176", { stroke: C.f, w: 17 });
        for (i = 0; i < 6; i++)
          g += H.path("M" + (66 + i * 14) + " 164 Q" + (74 + i * 14) + " 176 " + (66 + i * 14) + " 188", { stroke: C.surf, w: 3 });
        var branches = [[150, 176, 226, 92], [150, 176, 252, 150], [150, 176, 252, 214], [150, 176, 220, 282]];
        branches.forEach(function (b) {
          g += H.path("M" + b[0] + " " + b[1] + " Q" + ((b[0] + b[2]) / 2) + " " + b[1] + " " + b[2] + " " + b[3], { stroke: C.f, w: 9 });
        });
        /* قصيبات دقيقة نحو خلايا */
        var tips = [[226, 92], [252, 150], [252, 214], [220, 282]];
        tips.forEach(function (t, k) {
          for (i = 0; i < 4; i++) {
            var ex = t[0] + 44 + (i % 2) * 22, ey = t[1] - 26 + i * 17;
            g += H.path("M" + t[0] + " " + t[1] + " Q" + (t[0] + 26) + " " + ey + " " + ex + " " + ey, { stroke: C.b, w: 2.8 });
            g += H.circ(ex + 13, ey, 10.5, { fill: k % 2 ? C.softD : C.softB, stroke: k % 2 ? C.d : C.b, w: 2 });
            g += H.circ(ex + 13, ey, 3.6, { fill: k % 2 ? C.d : C.b });
          }
        });
        g += lab(H, 150, 138, "قصبة هوائية", "Trachea", "middle", C.f);
        g += lab(H, 176, 220, "Taenidia: تقوية حلزونية", "Taenidia rings", "middle", C.mut);
        g += lab(H, 306, 356, "قصيبات ← خلايا", "Tracheoles → cells", "end", C.b);
        /* كيس هوائي */
        g += H.ell(118, 292, 44, 30, { fill: C.softF, stroke: C.f, w: 2.6, dash: "6 5" });
        g += H.path("M146 272 Q176 240 196 226", { stroke: C.f, w: 6 });
        g += lab(H, 118, 297, "كيس هوائي", "Air sac", "middle", C.f);
        g += H.tag(180, 380, "الأكسجين للخلية مباشرة", "O₂ straight to cells", C.b);
        return g;
      });
      return wrap(svg, H.fig(lesson, 0, "مقطع قصبة هوائية من المادة", "Trachea section — course figure"));
    },

    /* ١٦ — الجهاز التناسلي */
    "reproductive": function (H, lesson) {
      var svg = fig(H, 430, "Female and male reproductive tracts", function (C) {
        var g = "", i, j;
        /* أنثى */
        g += panel(H, 10, 10, 166, 330, C.softE);
        g += H.tag(93, 34, "الأنثى ♀", "Female ♀", C.e);
        for (j = 0; j < 3; j++) {
          var bx = 52 + j * 42;
          g += H.path("M" + bx + " 62 Q" + (bx - 12) + " 130 " + (bx + 4) + " 196", { stroke: C.e, w: 3 });
          for (i = 0; i < 5; i++)
            g += H.ell(bx - 6 + i * 3, 84 + i * 26, 7 + i * 2.2, 10 + i * 2.6, { fill: C.softC, stroke: C.c, w: 2 });
        }
        g += lab(H, 93, 56, "وحدات مبيض", "Ovarioles", "middle", C.e);
        g += H.path("M60 208 Q70 248 90 262 M126 208 Q116 248 96 262", { stroke: C.e, w: 6 });
        g += H.circ(138, 238, 17, { fill: C.softD, stroke: C.d, w: 2.6 });
        g += H.path("M126 250 Q110 262 98 268", { stroke: C.d, w: 3.4 });
        g += lab(H, 128, 272, "Spermatheca", "Spermatheca", "middle", C.d);
        g += H.path("M93 262 L93 306", { stroke: C.e, w: 9 });
        g += H.arrow(93, 308, 93, 328, { stroke: C.e });
        g += lab(H, 84, 292, "قناة بيض", "Oviduct", "end", C.e);
        /* ذكر */
        g += panel(H, 184, 10, 166, 330, C.softF);
        g += H.tag(267, 34, "الذكر ♂", "Male ♂", C.f);
        for (j = 0; j < 2; j++) {
          var tx = 232 + j * 70;
          for (i = 0; i < 4; i++)
            g += H.ell(tx - 14 + (i % 2) * 28, 82 + Math.floor(i / 2) * 42, 16, 22, { fill: C.softF, stroke: C.f, w: 2.4, rot: i % 2 ? 18 : -18 });
          g += H.path("M" + tx + " 128 Q" + tx + " 190 " + (267 + (j ? 18 : -18)) + " 224", { stroke: C.f, w: 5 });
        }
        g += lab(H, 267, 56, "خصيتان: Follicles", "Testes", "middle", C.f);
        g += H.ell(232, 238, 20, 15, { fill: C.softB, stroke: C.b, w: 2.6, rot: -20 });
        g += H.ell(302, 238, 20, 15, { fill: C.softB, stroke: C.b, w: 2.6, rot: 20 });
        g += lab(H, 267, 214, "حويصلات منوية", "Seminal vesicles", "middle", C.b);
        g += H.path("M244 250 Q258 272 267 282 M290 250 Q276 272 267 282", { stroke: C.f, w: 5 });
        g += H.path("M267 282 L267 322", { stroke: C.f, w: 8 });
        g += H.poly("258,322 276,322 267,338", { fill: C.f });
        g += lab(H, 306, 306, "Aedeagus", "Aedeagus", "middle", C.f);
        /* انقسام */
        g += H.circ(64, 376, 15, { fill: C.softF, stroke: C.f, w: 2.4 });
        g += H.arrow(84, 376, 108, 376, { stroke: C.f });
        for (i = 0; i < 4; i++) {
          g += H.circ(126 + i * 24, 376, 8, { fill: C.f });
          g += H.path("M" + (132 + i * 24) + " 376 Q" + (142 + i * 24) + " 368 " + (148 + i * 24) + " 378", { stroke: C.f, w: 2.2 });
        }
        g += lab(H, 150, 404, "٤ حيوانات منوية", "4 sperm", "middle", C.f);
        g += H.circ(262, 376, 17, { fill: C.softC, stroke: C.c, w: 2.6 });
        for (i = 0; i < 3; i++) g += H.circ(296 + i * 18, 364 + (i % 2) * 22, 6.5, { fill: C.mut });
        g += lab(H, 296, 404, "بيضة + ٣ قطبية", "1 egg + 3 polar", "middle", C.c);
        return g;
      });
      return wrap(svg, H.warn("الإخصاب عند مرور البيضة بـSpermatheca", "Fertilization at spermatheca opening"));
    },

    /* ١٧ — الجهاز العصبي */
    "nervous": function (H, lesson) {
      var svg = fig(H, 430, "Brain and ventral nerve cord", function (C) {
        var g = "", i;
        /* مخ ثلاثي */
        g += H.ell(180, 62, 74, 40, { fill: C.softD, stroke: C.d, w: 3 });
        g += H.path("M140 30 Q146 62 140 94 M220 30 Q214 62 220 94", { stroke: C.d, w: 2.4 });
        g += H.ell(106, 62, 24, 30, { fill: C.d, rot: 16 });
        g += H.ell(254, 62, 24, 30, { fill: C.d, rot: -16 });
        g += lab(H, 180, 58, "Protocerebrum", "Protocerebrum", "middle", C.d);
        g += lab(H, 180, 78, "بصر", "vision", "middle", C.mut);
        g += lab(H, 66, 44, "قرون استشعار", "Antennae", "middle", C.d);
        g += lead(H, 92, 50, 132, 62, C.d);
        g += lab(H, 298, 44, "شفة عليا", "Labrum", "middle", C.d);
        g += lead(H, 272, 50, 228, 62, C.d);
        g += H.path("M96 44 Q64 16 40 18 M264 44 Q296 16 320 18", { stroke: C.ink, w: 3 });
        /* عقدة تحت مريئية */
        g += H.path("M150 100 Q146 124 158 140 M210 100 Q214 124 202 140", { stroke: C.a, w: 5 });
        g += H.ell(180, 152, 52, 19, { fill: C.soft, stroke: C.a, w: 2.8 });
        g += lab(H, 180, 157, "تحت مريئية", "Subesophageal");
        g += lab(H, 286, 140, "أجزاء فم", "Mouthparts", "middle", C.a);
        g += lead(H, 252, 144, 234, 150, C.a);
        /* حبل بطني سلّمي */
        var rows = [196, 238, 280, 322];
        for (i = 0; i < rows.length; i++) {
          var y = rows[i], col = i < 2 ? C.b : C.c;
          if (i > 0) {
            g += H.line(164, rows[i - 1] + 14, 164, y - 14, { stroke: col, w: 4.4 });
            g += H.line(196, rows[i - 1] + 14, 196, y - 14, { stroke: col, w: 4.4 });
          } else {
            g += H.line(166, 168, 164, y - 14, { stroke: col, w: 4.4 });
            g += H.line(194, 168, 196, y - 14, { stroke: col, w: 4.4 });
          }
          g += H.ell(180, y, 30, 16, { fill: i < 2 ? C.softB : C.softC, stroke: col, w: 2.8 });
          g += H.path("M152 " + y + " Q110 " + (y - 8) + " 84 " + (y + 14), { stroke: col, w: 3.2 });
          g += H.path("M208 " + y + " Q250 " + (y - 8) + " 276 " + (y + 14), { stroke: col, w: 3.2 });
          g += H.circ(80, y + 16, 5, { fill: col });
          g += H.circ(280, y + 16, 5, { fill: col });
        }
        g += lab(H, 64, 220, "عقد صدرية", "Thoracic", "middle", C.b);
        g += lab(H, 64, 304, "عقد بطنية", "Abdominal", "middle", C.c);
        g += lab(H, 300, 262, "حبل بطني", "Ventral cord", "middle", C.mut);
        /* خلية عصبية */
        g += panel(H, 12, 348, 336, 72, C.soft);
        for (i = 0; i < 5; i++)
          g += H.path("M58 385 Q" + (34 + i * 6) + " " + (362 + i * 11) + " " + (24 + i * 4) + " " + (358 + i * 13), { stroke: C.d, w: 2.8 });
        g += H.circ(72, 385, 16, { fill: C.softD, stroke: C.d, w: 2.8 });
        g += H.circ(72, 385, 6, { fill: C.d });
        g += H.path("M88 385 L252 385", { stroke: C.d, w: 5 });
        for (i = 0; i < 4; i++) g += H.rect(108 + i * 38, 376, 28, 18, { rx: 9, fill: C.softF, stroke: C.f, w: 2 });
        g += H.path("M252 385 L292 366 M252 385 L298 385 M252 385 L292 404", { stroke: C.d, w: 3.2 });
        g += H.arrow(160, 364, 220, 364, { stroke: C.e });
        g += lab(H, 72, 413, "زوائد", "Dendrites", "middle", C.d);
        g += lab(H, 180, 413, "Axon: اتجاه واحد", "Axon: one way", "middle", C.d);
        g += lab(H, 312, 413, "مشبك", "Synapse", "middle", C.e);
        return g;
      });
      return wrap(svg, H.warn("المخ ظهري، والحبل العصبي بطني", "Brain dorsal, nerve cord ventral"));
    }
  });
})();

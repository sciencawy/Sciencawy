/* ساينساوي — لافقاريات 2: مخططات SVG مرسومة يدويًا، تسميات من كلمة إلى ثلاث كلمات */
(function () {
  "use strict";
  var P = Math.PI;
  function R(n) { return Math.round(n * 10) / 10; }
  function pt(cx, cy, r, deg) { var a = deg * P / 180; return [R(cx + r * Math.cos(a)), R(cy + r * Math.sin(a))]; }
  function head(H, x, y, deg, col, s) {
    s = s || 9;
    return H.poly(x + "," + y + " " + pt(x, y, s, deg + 152) + " " + pt(x, y, s, deg - 152), { fill: col || H.C.a });
  }
  function arr(H, x1, y1, x2, y2, col, w) {
    var deg = Math.atan2(y2 - y1, x2 - x1) * 180 / P;
    return H.line(x1, y1, x2, y2, { stroke: col || H.C.a, w: w || 2.6 }) + head(H, x2, y2, deg, col);
  }
  function carr(H, d, x, y, deg, col, w) {
    return H.path(d, { stroke: col || H.C.a, w: w || 2.6 }) + head(H, x, y, deg, col);
  }
  function lab(H, x, y, ar, en, o) {
    o = o || {};
    return H.txt(x, y, ar, en, { size: o.size || 13, anchor: o.anchor, weight: o.weight || 700, fill: o.fill });
  }
  /* خط إرشادي من نقطة في الرسم إلى التسمية */
  function lead(H, x, y, tx, ty, ar, en, col, anchor) {
    return H.line(x, y, tx, ty, { stroke: col || H.C.mut, w: 1.4 }) +
      H.circ(x, y, 3, { fill: col || H.C.mut }) +
      lab(H, tx, ty + 4.5, ar, en, { anchor: anchor, fill: col, size: 12.5 });
  }
  function panel(H, x, y, w, h, fill) {
    return H.rect(x, y, w, h, { rx: 16, fill: fill || H.C.soft, stroke: H.C.line, w: 1.2 });
  }
  function heading(H, x, y, ar, en, col) {
    return lab(H, x, y, ar, en, { size: 13.5, weight: 800, fill: col || H.C.a, });
  }
  /* جسم معقّل أفقي */
  function seg(H, x, y, w, h, n, fill, stroke) {
    var s = H.rect(x, y, w, h, { rx: h / 2, fill: fill, stroke: stroke, w: 2 }), i, xx;
    for (i = 1; i < n; i++) {
      xx = x + w * i / n;
      s += H.path("M" + R(xx) + " " + (y + 3) + " Q" + R(xx + 4) + " " + (y + h / 2) + " " + R(xx) + " " + (y + h - 3),
        { stroke: stroke, w: 1.5, opacity: 0.65 });
    }
    return s;
  }
  /* مروحة أشواك/شعيرات من نقطة */
  function fan(H, x, y, ang, len, n, col, spread) {
    var s = "", i, a, p;
    spread = spread || 70;
    for (i = 0; i < n; i++) {
      a = ang - spread / 2 + spread * (n === 1 ? 0.5 : i / (n - 1));
      p = pt(x, y, len, a);
      s += H.line(x, y, p[0], p[1], { stroke: col, w: 1.7 });
    }
    return s;
  }
  /* طرف مفصلي: خط سميك بمفاصل */
  function limb(H, pts, col, w) {
    var d = "M" + pts.map(function (p) { return p[0] + " " + p[1]; }).join(" L"), s;
    s = H.path(d, { stroke: col, w: w || 6 });
    pts.slice(1, -1).forEach(function (p) { s += H.circ(p[0], p[1], 3.4, { fill: H.C.surf, stroke: col, w: 1.6 }); });
    return s;
  }
  function star(H, cx, cy, Rr, r, fill, stroke, rot) {
    var pts = [], i, p;
    for (i = 0; i < 10; i++) { p = pt(cx, cy, i % 2 ? r : Rr, (rot || -90) + i * 36); pts.push(p[0] + "," + p[1]); }
    return H.poly(pts.join(" "), { fill: fill, stroke: stroke, w: 2 });
  }
  function spiral(H, cx, cy, r0, r1, turns, col, w, phase) {
    var d = "", i, n = 90, a, r, p;
    for (i = 0; i <= n; i++) {
      a = (phase || 0) + turns * 360 * i / n;
      r = r0 + (r1 - r0) * i / n;
      p = pt(cx, cy, r, a);
      d += (i ? " L" : "M") + p[0] + " " + p[1];
    }
    return H.path(d, { stroke: col, w: w || 2.4 });
  }
  /* ريشة/خيشوم: محور وفروع جانبية */
  function feather(H, x, y, len, deg, col) {
    var tip = pt(x, y, len, deg), s = H.line(x, y, tip[0], tip[1], { stroke: col, w: 2.2 }), i, b, p1, p2;
    for (i = 1; i <= 6; i++) {
      b = pt(x, y, len * i / 7, deg);
      p1 = pt(b[0], b[1], len * 0.2, deg - 48);
      p2 = pt(b[0], b[1], len * 0.2, deg + 48);
      s += H.line(b[0], b[1], p1[0], p1[1], { stroke: col, w: 1.5 }) +
           H.line(b[0], b[1], p2[0], p2[1], { stroke: col, w: 1.5 });
    }
    return s;
  }
  function cross(H, x, y, r, col) {
    col = col || H.C.e;
    return H.circ(x, y, r, { fill: "none", stroke: col, w: 2.2 }) +
      H.line(x - r * 0.7, y + r * 0.7, x + r * 0.7, y - r * 0.7, { stroke: col, w: 2.2 });
  }
  function num(H, x, y, n, col) {
    return H.circ(x, y, 11, { fill: col || H.C.a }) +
      H.raw(x, y + 4.5, n, { size: 12.5, weight: 800, fill: "#fff" });
  }
  function W(H, h, s, label, extra) {
    return '<div class="vd-wrap">' + H.svg(360, h, s, label) + (extra || "") + "</div>";
  }

  window.SciencawyVisuals.register("invertebrates-2", {

    /* 1 — التصنيف: تماثل / طبقات / تجويف / شعب المقرر */
    "classification": function (H) {
      var C = H.C, s = "", i, p;
      s += panel(H, 10, 10, 340, 118, C.soft);
      s += heading(H, 180, 34, "التماثل", "Symmetry", C.a);
      /* شعاعي: قنديل */
      s += H.path("M44 82 a26 24 0 0 1 52 0 z", { fill: C.softE, stroke: C.e, w: 2.2 });
      for (i = 0; i < 5; i++) s += H.path("M" + (50 + i * 10) + " 82 q4 10 0 20", { stroke: C.e, w: 2 });
      s += H.line(70, 44, 70, 108, { stroke: C.mut, w: 1.3, dash: "4 4" });
      s += lab(H, 70, 121, "شعاعي", "Radial");
      /* جانبي: فراشة */
      s += H.ell(158, 66, 20, 13, { fill: C.softF, stroke: C.f, w: 2, rot: -32 });
      s += H.ell(202, 66, 20, 13, { fill: C.softF, stroke: C.f, w: 2, rot: 32 });
      s += H.ell(160, 90, 15, 10, { fill: C.softF, stroke: C.f, w: 2, rot: 30 });
      s += H.ell(200, 90, 15, 10, { fill: C.softF, stroke: C.f, w: 2, rot: -30 });
      s += H.ell(180, 78, 5, 22, { fill: C.f });
      s += H.line(180, 44, 180, 108, { stroke: C.mut, w: 1.3, dash: "4 4" });
      s += lab(H, 180, 121, "جانبي", "Bilateral");
      /* معدوم: إسفنج */
      s += H.path("M262 100 q-8-34 14-44 q10-12 24-4 q20 4 16 26 q8 18-8 22 q-24 8-46 0z",
        { fill: C.softC, stroke: C.c, w: 2.2 });
      [[278, 70], [296, 62], [288, 86], [306, 84]].forEach(function (q) {
        s += H.circ(q[0], q[1], 4.5, { fill: C.surf, stroke: C.c, w: 1.5 });
      });
      s += lab(H, 290, 121, "معدوم", "None");
      /* الطبقات */
      s += panel(H, 10, 138, 340, 104, C.softB);
      s += heading(H, 180, 162, "الطبقات الجرثومية", "Germ layers", C.b);
      s += H.circ(105, 202, 27, { fill: C.softE, stroke: C.e, w: 2.2 });
      s += H.circ(105, 202, 15, { fill: C.softC, stroke: C.c, w: 2 });
      s += lab(H, 105, 237, "ثنائية = 2", "Diploblastic = 2", { size: 12.5 });
      s += H.circ(255, 202, 27, { fill: C.softE, stroke: C.e, w: 2.2 });
      s += H.circ(255, 202, 19, { fill: C.softD, stroke: C.d, w: 2 });
      s += H.circ(255, 202, 10, { fill: C.softC, stroke: C.c, w: 2 });
      s += lab(H, 255, 237, "ثلاثية = 3", "Triploblastic = 3", { size: 12.5 });
      s += lead(H, 268, 188, 312, 170, "ميزودرم", "Mesoderm", C.d, "middle");
      /* التجويف */
      s += panel(H, 10, 252, 340, 104, C.softD);
      s += heading(H, 180, 276, "التجويف الجسمي", "Body cavity", C.d);
      s += H.circ(65, 314, 26, { fill: C.softC, stroke: C.c, w: 2.2 });
      s += H.circ(65, 314, 8, { fill: C.c });
      s += lab(H, 65, 350, "عديم", "Acoelomate", { size: 12.5 });
      s += H.circ(180, 314, 26, { fill: C.surf, stroke: C.f, w: 2.2 });
      s += H.circ(180, 314, 8, { fill: C.c });
      s += lab(H, 180, 350, "كاذب", "Pseudocoelom", { size: 12.5 });
      s += H.circ(295, 314, 26, { fill: C.surf, stroke: C.b, w: 2.2 });
      s += H.circ(295, 314, 19, { fill: "none", stroke: C.d, w: 4 });
      s += H.circ(295, 314, 8, { fill: C.c });
      s += lab(H, 295, 350, "حقيقي مبطّن", "True, lined", { size: 12.5 });
      /* شعب المقرر */
      s += panel(H, 10, 366, 340, 66, C.surf);
      s += seg(H, 24, 386, 52, 16, 6, C.soft, C.a);
      s += lab(H, 50, 422, "حلقيات", "Annelida", { size: 12.5 });
      s += H.ell(135, 394, 11, 13, { fill: C.softF, stroke: C.f, w: 2 });
      for (i = 0; i < 4; i++) {
        s += limb(H, [[126, 386 + i * 6], [112, 378 + i * 9], [104, 386 + i * 9]], C.f, 3);
        s += limb(H, [[144, 386 + i * 6], [158, 378 + i * 9], [166, 386 + i * 9]], C.f, 3);
      }
      s += lab(H, 135, 422, "مفصليات", "Arthropoda", { size: 12.5 });
      s += spiral(H, 222, 392, 2, 15, 2.2, C.e, 3, -90);
      s += H.path("M222 407 h26 q6 0 4 6 h-34 q-4-6 4-6z", { fill: C.softE, stroke: C.e, w: 2 });
      s += lab(H, 228, 422, "رخويات", "Mollusca", { size: 12.5 });
      s += star(H, 306, 394, 17, 8, C.softC, C.c);
      s += lab(H, 306, 422, "شوكيات الجلد", "Echinoderms", { size: 12 });
      return W(H, 442, s, "التماثل والطبقات والتجويف وشعب المقرر",
        H.warn("البالغة شعاعية، اليرقة جانبية", "Adult radial, larva bilateral"));
    },

    /* 2 — الحلقيات العامة */
    "annelida-general": function (H) {
      var C = H.C, s = "", i;
      s += H.ell(38, 78, 16, 20, { fill: C.softC, stroke: C.c, w: 2.2 });
      s += seg(H, 52, 58, 252, 40, 9, C.soft, C.a);
      s += H.poly("304,60 330,78 304,96", { fill: C.softC, stroke: C.c, w: 2 });
      for (i = 0; i < 9; i++) s += fan(H, 66 + i * 28, 98, 90, 11, 3, C.a, 55);
      s += lead(H, 38, 62, 52, 34, "بروستوميوم", "Prostomium", C.c);
      s += lead(H, 108, 60, 140, 34, "حواجز", "Septa", C.a);
      s += lead(H, 318, 70, 316, 34, "بيجيديوم", "Pygidium", C.c);
      s += lead(H, 150, 104, 150, 128, "أشواك", "Setae", C.a);
      s += lab(H, 262, 132, "عقل متكررة", "Repeated segments", { fill: C.a });
      /* مقطع عرضي */
      s += panel(H, 10, 146, 164, 158, C.softB);
      s += heading(H, 92, 170, "مقطع عرضي", "Cross-section", C.b);
      s += H.circ(92, 232, 50, { fill: C.surf, stroke: C.b, w: 3 });
      s += H.circ(92, 232, 42, { fill: "none", stroke: C.softB, w: 7 });
      s += H.circ(92, 232, 15, { fill: C.softC, stroke: C.c, w: 2 });
      s += H.circ(92, 196, 6, { fill: C.e });
      s += H.circ(92, 268, 6, { fill: C.f });
      s += H.circ(80, 272, 4.5, { fill: C.d }) + H.circ(104, 272, 4.5, { fill: C.d });
      s += H.path("M126 214 q14 10 4 26 q-8 12 2 20", { stroke: C.d, w: 2.6 });
      s += lab(H, 92, 236, "أمعاء", "Gut", { size: 12 });
      s += lab(H, 92, 188, "وعاء ظهري", "Dorsal vessel", { size: 12, fill: C.e });
      s += lead(H, 130, 240, 138, 258, "نفريديا", "Nephridia", C.d);
      s += lab(H, 84, 300, "حبل عصبي", "Nerve cord", { size: 12, fill: C.d });
      /* هيكل هيدروستاتيكي */
      s += panel(H, 186, 146, 164, 158, C.softC);
      s += heading(H, 268, 170, "هيكل هيدروستاتيكي", "Hydrostatic", C.c);
      s += H.rect(214, 192, 108, 20, { rx: 10, fill: C.soft, stroke: C.a, w: 2 });
      s += arr(H, 240, 184, 212, 184, C.a) + arr(H, 296, 184, 324, 184, C.a);
      s += lab(H, 268, 228, "دائرية ← تطويل", "Circular → longer", { size: 12.5, fill: C.a });
      s += H.rect(234, 244, 68, 34, { rx: 14, fill: C.soft, stroke: C.a, w: 2 });
      s += arr(H, 206, 261, 230, 261, C.e) + arr(H, 330, 261, 306, 261, C.e);
      s += lab(H, 268, 296, "طولية ← تقصير", "Longitudinal → shorter", { size: 12, fill: C.e });
      /* دورة مغلقة */
      s += panel(H, 10, 316, 340, 62, C.softE);
      s += H.line(60, 338, 210, 338, { stroke: C.e, w: 3.4 });
      s += H.line(60, 360, 210, 360, { stroke: C.f, w: 3.4 });
      for (i = 0; i < 4; i++) s += H.line(78 + i * 40, 338, 78 + i * 40, 360, { stroke: C.d, w: 2.4 });
      s += arr(H, 120, 338, 150, 338, C.e) + arr(H, 150, 360, 120, 360, C.f);
      s += lab(H, 282, 354, "دورة مغلقة", "Closed circulation", { fill: C.e });
      return W(H, 388, s, "جسم حلقي معقّل ومقطع عرضي وحركة هيدروستاتيكية",
        H.warn("البروستوميوم ≠ عقلة كاملة", "Prostomium ≠ true segment"));
    },

    /* 3 — عديدة الأشواك */
    "polychaeta": function (H) {
      var C = H.C, s = "", i, x;
      /* الرأس والمجسات والفكوك */
      s += fan(H, 58, 118, -95, 44, 5, C.d, 85);
      s += H.circ(58, 140, 24, { fill: C.softD, stroke: C.d, w: 2.2 });
      s += H.circ(50, 132, 4, { fill: C.ink }) + H.circ(64, 130, 4, { fill: C.ink });
      s += H.path("M38 150 q-18 2-24 14 q14 4 24-4", { fill: C.softE, stroke: C.e, w: 2.2 });
      s += H.path("M14 164 q-6 8 2 12 M22 162 q-4 10 4 13", { stroke: C.e, w: 2.6 });
      s += lead(H, 44, 92, 76, 44, "مجسات حسية", "Sensory tentacles", C.d);
      s += lead(H, 20, 170, 60, 206, "بلعوم وفكوك", "Pharynx + jaws", C.e);
      /* الجسم والأقدام الجانبية */
      s += seg(H, 80, 122, 258, 42, 8, C.softB, C.b);
      for (i = 0; i < 8; i++) {
        x = 96 + i * 32;
        s += H.ell(x, 112, 13, 8, { fill: C.soft, stroke: C.a, w: 1.8, rot: -24 });
        s += fan(H, x - 6, 106, -115, 17, 4, C.a, 60);
        s += H.ell(x, 174, 13, 8, { fill: C.soft, stroke: C.a, w: 1.8, rot: 24 });
        s += fan(H, x - 6, 180, 115, 17, 4, C.a, 60);
      }
      s += lead(H, 224, 104, 224, 62, "أقدام جانبية", "Parapodia", C.a);
      s += lead(H, 288, 182, 288, 216, "أشواك كثيرة", "Many setae", C.a);
      /* قدم مكبّرة */
      s += H.circ(84, 292, 54, { fill: C.surf, stroke: C.mut, w: 1.6, dash: "5 5" });
      s += H.ell(70, 292, 26, 17, { fill: C.soft, stroke: C.a, w: 2.2, rot: -18 });
      s += fan(H, 88, 280, -35, 34, 6, C.a, 80);
      s += fan(H, 88, 304, 35, 34, 6, C.b, 80);
      s += lab(H, 84, 360, "قدم مكبّرة", "Parapodium zoom", { size: 12.5, fill: C.a });
      /* دودة مروحية + لا سرج */
      s += H.path("M196 352 v-52 h30 v52 z", { fill: C.softC, stroke: C.c, w: 2.2 });
      s += feather(H, 211, 302, 52, -90, C.e) + feather(H, 204, 302, 44, -118, C.d) + feather(H, 218, 302, 44, -62, C.d);
      s += lab(H, 218, 368, "ترشيح بمروحة", "Fan filter-feeding", { size: 12.5, fill: C.e });
      s += H.rect(282, 282, 52, 34, { rx: 16, fill: C.soft, stroke: C.a, w: 2 });
      s += H.rect(300, 282, 16, 34, { rx: 6, fill: C.softC, stroke: C.c, w: 2 });
      s += cross(H, 308, 299, 17);
      s += lab(H, 308, 340, "لا سرج", "No clitellum", { fill: C.e });
      return W(H, 380, s, "دودة عديدة الأشواك بأقدام جانبية",
        H.stats([["70%", "من الحلقيات", "of annelids"], ["~10,000", "نوع، أغلبها بحرية", "species, mostly marine"]]) +
        H.warn("أقدام جانبية ≠ أرجل مفصلية", "Parapodia ≠ jointed legs"));
    },

    /* 4 — قليلة الأشواك ودودة الأرض */
    "oligochaeta": function (H) {
      var C = H.C, s = "", i;
      s += seg(H, 26, 62, 308, 40, 12, C.softE, C.e);
      s += H.rect(216, 56, 44, 52, { rx: 14, fill: C.c, stroke: C.c, w: 2 });
      for (i = 0; i < 12; i++) s += fan(H, 40 + i * 25, 102, 90, 9, 2, C.e, 45);
      s += lead(H, 238, 56, 238, 30, "سرج", "Clitellum", C.c);
      s += lead(H, 40, 72, 66, 34, "رأس غير واضح", "Head indistinct", C.e);
      s += cross(H, 322, 34, 11) + lab(H, 292, 38, "عيون", "Eyes", { size: 12.5, fill: C.e });
      s += lab(H, 120, 128, "أشواك قليلة قصيرة", "Few short setae", { fill: C.e, size: 12.5 });
      /* القناة الهضمية */
      s += panel(H, 10, 142, 340, 108, C.softC);
      s += heading(H, 180, 166, "القناة الهضمية", "Digestive tract", C.c);
      s += H.circ(38, 200, 8, { fill: C.e });
      s += H.ell(78, 200, 16, 12, { fill: C.softE, stroke: C.e, w: 2 });
      s += H.ell(132, 200, 20, 17, { fill: C.softF, stroke: C.f, w: 2.2 });
      s += H.circ(188, 200, 17, { fill: C.softD, stroke: C.d, w: 5 });
      s += fan(H, 188, 200, 0, 13, 8, C.d, 360);
      s += H.path("M222 200 q14-14 28 0 q14 14 28 0 q12-12 24-2", { stroke: C.b, w: 6 });
      s += H.circ(322, 198, 6, { fill: C.ink });
      [[52, 66], [100, 108], [156, 166], [210, 216], [288, 294]].forEach(function (q) {
        s += arr(H, q[0], 200, q[1], 200, C.mut, 2.2);
      });
      s += lab(H, 38, 234, "فم", "Mouth", { size: 12.5 });
      s += lab(H, 78, 246, "بلعوم", "Pharynx", { size: 12.5 });
      s += lab(H, 126, 230, "حوصلة: تخزين", "Crop: store", { size: 12 });
      s += lab(H, 202, 246, "قانصة: طحن", "Gizzard: grind", { size: 12 });
      s += lab(H, 262, 234, "أمعاء", "Intestine", { size: 12.5 });
      s += lab(H, 322, 234, "شرج", "Anus", { size: 12.5 });
      /* التكاثر والشرنقة */
      s += seg(H, 30, 276, 150, 24, 7, C.softE, C.e);
      s += seg(H, 30, 306, 150, 24, 7, C.softD, C.d);
      s += H.ell(105, 303, 62, 9, { fill: C.softF, opacity: 0.75 });
      s += lab(H, 105, 352, "تلقيح متبادل", "Cross-fertilization", { fill: C.d, size: 12.5 });
      s += arr(H, 196, 303, 226, 303, C.c);
      s += H.ell(272, 296, 38, 26, { fill: C.softC, stroke: C.c, w: 2.4 });
      [[258, 290], [274, 284], [286, 296], [264, 304], [282, 308]].forEach(function (q) {
        s += H.circ(q[0], q[1], 5, { fill: C.surf, stroke: C.c, w: 1.5 });
      });
      s += lab(H, 272, 340, "شرنقة بالبيض", "Cocoon with eggs", { fill: C.c, size: 12.5 });
      s += cross(H, 330, 296, 12) + lab(H, 330, 326, "يرقة", "Larva", { size: 12, fill: C.e });
      return W(H, 364, s, "دودة أرض بسرج وقناة هضمية وشرنقة",
        H.stats([[">3,000", "نوع", "species"], ["جلد رطب", "تنفس جلدي", "moist skin breathes"]]) +
        H.warn("خنثى، لكن لا تلقّح نفسها", "Hermaphrodite, no selfing"));
    },

    /* 5 — العلقيات */
    "hirudinea": function (H) {
      var C = H.C, s = "", i, x;
      /* الجسم والحلقات وجيوب الحوصلة */
      s += H.path("M52 96 q120-34 238-6 q14 30-4 52 q-120 30-232 2 q-16-24-2-48z",
        { fill: C.softD, stroke: C.d, w: 2.4 });
      for (i = 1; i < 22; i++) {
        x = 58 + i * 10.5;
        s += H.path("M" + R(x) + " 84 Q" + R(x + 4) + " 116 " + R(x) + " 146", { stroke: C.d, w: 1.2, opacity: 0.5 });
      }
      s += H.line(70, 116, 272, 116, { stroke: C.e, w: 4 });
      for (i = 0; i < 7; i++) {
        x = 96 + i * 27;
        s += H.ell(x, 96, 10, 13, { fill: C.softE, stroke: C.e, w: 1.8 });
        s += H.ell(x, 136, 10, 13, { fill: C.softE, stroke: C.e, w: 1.8 });
      }
      s += H.circ(46, 116, 17, { fill: C.soft, stroke: C.a, w: 2.4 });
      s += H.circ(46, 116, 8, { fill: "none", stroke: C.a, w: 2 });
      s += H.circ(316, 116, 30, { fill: C.soft, stroke: C.a, w: 2.6 });
      s += H.circ(316, 116, 19, { fill: "none", stroke: C.a, w: 2 });
      s += H.circ(316, 116, 8, { fill: C.a });
      s += lead(H, 46, 100, 62, 52, "ممص أمامي", "Front sucker", C.a);
      s += lead(H, 316, 88, 292, 48, "ممص خلفي كبير", "Large rear sucker", C.a);
      s += lead(H, 150, 92, 150, 52, "جيوب الحوصلة", "Crop caeca", C.e);
      s += lab(H, 170, 172, "حلقات خارجية كثيرة", "Many external annuli", { fill: C.d, size: 12.5 });
      s += cross(H, 316, 166, 11) + lab(H, 284, 170, "أشواك", "Setae", { size: 12.5, fill: C.e });
      /* الفكوك والهيرودين */
      s += H.circ(84, 248, 52, { fill: C.surf, stroke: C.mut, w: 1.6, dash: "5 5" });
      for (i = 0; i < 3; i++) {
        var a = -90 + i * 120, p1 = pt(84, 248, 34, a - 42), p2 = pt(84, 248, 34, a + 42);
        s += H.path("M" + p1 + " A34 34 0 0 1 " + p2, { stroke: C.e, w: 5 });
        s += fan(H, pt(84, 248, 30, a)[0], pt(84, 248, 30, a)[1], a + 180, 9, 5, C.e, 70);
      }
      s += lab(H, 84, 320, "3 فكوك مسننة", "3 serrated jaws", { fill: C.e, size: 12.5 });
      s += H.path("M168 222 q14 20 0 30 q-14-10 0-30z", { fill: C.softE, stroke: C.e, w: 2 });
      s += lab(H, 168, 276, "هيرودين", "Hirudin", { fill: C.e, size: 12.5 });
      s += lab(H, 168, 296, "ضد التجلط", "Anti-clotting", { size: 12 });
      /* الزحف القياسي */
      s += H.path("M226 300 q34-52 74-8", { stroke: C.d, w: 13 });
      s += H.circ(226, 302, 10, { fill: C.soft, stroke: C.a, w: 2.2 });
      s += H.circ(302, 294, 13, { fill: C.soft, stroke: C.a, w: 2.2 });
      s += carr(H, "M232 262 q36-26 66-6", 300, 258, 28, C.a);
      s += lab(H, 266, 336, "زحف قياسي", "Looping movement", { fill: C.d, size: 12.5 });
      return W(H, 350, s, "علقة بممصين وفكوك وزحف قياسي",
        H.stats([["34", "عقلة حقيقية", "true segments"], ["~500", "نوع", "species"], ["شهور", "وجبة دم واحدة", "one blood meal"]]) +
        H.warn("الحلقات الخارجية أكثر من العقل", "Annuli outnumber segments"));
    },

    /* 6 — المفصليات العامة */
    "arthropoda-general": function (H) {
      var C = H.C, s = "", i;
      /* زائدة مفصلية */
      s += limb(H, [[36, 52], [86, 34], [128, 66], [104, 116], [138, 140]], C.f, 13);
      s += H.path("M138 140 l18 8 M138 140 l12 16", { stroke: C.f, w: 5 });
      s += lead(H, 86, 34, 92, 16, "مفصل", "Joint", C.f);
      s += lab(H, 84, 172, "زائدة مفصلية", "Jointed appendage", { fill: C.f, size: 12.5 });
      /* طبقات الهيكل */
      s += panel(H, 196, 14, 154, 150, C.softC);
      s += heading(H, 273, 36, "الهيكل الخارجي", "Exoskeleton", C.c);
      s += lab(H, 266, 56, "إبيكيوتيكل شمعي", "Waxy epicuticle", { size: 12, fill: C.c });
      s += H.rect(212, 62, 122, 9, { rx: 4, fill: C.c });
      s += H.rect(212, 73, 122, 34, { rx: 5, fill: C.softD, stroke: C.d, w: 2 });
      for (i = 0; i < 5; i++) s += H.line(226 + i * 24, 75, 226 + i * 24, 105, { stroke: C.d, w: 1.6, opacity: 0.6 });
      s += H.path("M212 118 q30-12 61 0 q31 12 61 0 v22 h-122z", { fill: C.softE, stroke: C.e, w: 1.8 });
      s += lab(H, 273, 95, "بروكيوتيكل كيتيني", "Chitin layer", { size: 12.5, fill: C.d });
      s += lab(H, 273, 132, "عضلات", "Muscles", { size: 12.5, fill: C.e });
      s += cross(H, 338, 54, 9);
      /* الانسلاخ */
      s += panel(H, 10, 186, 340, 118, C.softB);
      s += heading(H, 180, 210, "النمو بالانسلاخ", "Growth by molting", C.b);
      function bug(cx, cy, sc, fill, stroke, split) {
        var g = "", j;
        g += H.ell(cx, cy, 30 * sc, 20 * sc, { fill: fill, stroke: stroke, w: 2.2 });
        g += H.line(cx - 12 * sc, cy - 18 * sc, cx - 12 * sc, cy + 18 * sc, { stroke: stroke, w: 1.6 });
        g += H.line(cx + 10 * sc, cy - 19 * sc, cx + 10 * sc, cy + 19 * sc, { stroke: stroke, w: 1.6 });
        for (j = 0; j < 3; j++) {
          g += limb(H, [[cx - 14 * sc + j * 14 * sc, cy + 16 * sc], [cx - 22 * sc + j * 14 * sc, cy + 30 * sc]], stroke, 3.4);
        }
        g += H.path("M" + (cx + 26 * sc) + " " + (cy - 10 * sc) + " q14-12 24-10", { stroke: stroke, w: 2.4 });
        if (split) g += H.path("M" + (cx - 26 * sc) + " " + (cy - 14 * sc) + " q26-16 52 0",
          { stroke: C.e, w: 3, dash: "5 4" });
        return g;
      }
      s += bug(66, 252, 0.9, C.soft, C.a, false) + num(H, 30, 222, "1", C.b);
      s += lab(H, 66, 296, "هيكل قديم", "Old shell", { size: 12.5 });
      s += arr(H, 118, 252, 146, 252, C.b);
      s += bug(196, 246, 0.95, C.softE, C.e, true) + num(H, 158, 222, "2", C.b);
      s += H.ell(196, 276, 34, 10, { fill: "none", stroke: C.mut, w: 2, dash: "4 4" });
      s += lab(H, 196, 296, "يُخلع", "Shed", { size: 12.5 });
      s += arr(H, 248, 252, 272, 252, C.b);
      s += bug(314, 250, 1.05, C.softB, C.b, false) + num(H, 278, 222, "3", C.b);
      s += lab(H, 304, 296, "أكبر صلب", "Bigger, hard", { size: 12 });
      /* دورة مفتوحة وقلب ظهري */
      s += H.ell(120, 360, 92, 28, { fill: C.softE, stroke: C.e, w: 2 });
      s += H.line(52, 340, 188, 340, { stroke: C.e, w: 7 });
      for (i = 0; i < 5; i++) s += H.circ(66 + i * 27, 340, 4, { fill: C.surf });
      [[76, 362], [112, 372], [150, 360], [96, 352], [168, 370]].forEach(function (q) {
        s += H.circ(q[0], q[1], 4, { fill: C.e, opacity: 0.65 });
      });
      s += lead(H, 120, 342, 120, 324, "قلب ظهري", "Dorsal heart", C.e);
      s += lab(H, 282, 350, "دورة مفتوحة", "Open circulation", { fill: C.e });
      s += lab(H, 282, 372, "دم يغمر الأعضاء", "Blood bathes organs", { size: 12 });
      return W(H, 398, s, "زائدة مفصلية وهيكل خارجي وانسلاخ ودورة مفتوحة",
        H.warn("الهيكل لا ينمو مع الجسم", "Shell does not grow"));
    },

    /* 7 — ثلاثية الفصوص وPeripatus */
    "trilobita-onychophora": function (H) {
      var C = H.C, s = "", i, y;
      /* ثلاثية الفصوص */
      s += H.ell(168, 104, 96, 82, { fill: C.softC, stroke: C.c, w: 2.6 });
      s += H.ell(168, 104, 34, 80, { fill: C.soft, stroke: C.a, w: 2.2 });
      for (i = 0; i < 7; i++) {
        y = 52 + i * 17;
        s += H.path("M84 " + y + " Q168 " + (y + 12) + " 252 " + y, { stroke: C.c, w: 1.6, opacity: 0.7 });
      }
      s += H.line(76, 74, 260, 74, { stroke: C.e, w: 2.4 });
      s += H.line(80, 150, 256, 150, { stroke: C.e, w: 2.4 });
      s += H.ell(128, 52, 13, 8, { fill: C.ink, rot: -24 });
      s += H.ell(208, 52, 13, 8, { fill: C.ink, rot: 24 });
      for (i = 0; i < 6; i++) {
        s += limb(H, [[78, 84 + i * 16], [58, 90 + i * 16]], C.c, 3.4);
        s += limb(H, [[258, 84 + i * 16], [278, 90 + i * 16]], C.c, 3.4);
      }
      s += lab(H, 168, 108, "فص محوري", "Axial lobe", { size: 12.5, fill: C.a });
      s += lead(H, 104, 120, 60, 162, "فص جانبي", "Side lobe", C.c);
      s += lead(H, 128, 50, 84, 24, "عيون مركبة", "Compound eyes", C.ink);
      s += lab(H, 300, 62, "رأس", "Head", { size: 12.5, fill: C.e });
      s += lab(H, 300, 112, "صدر", "Thorax", { size: 12.5, fill: C.e });
      s += lab(H, 300, 168, "بطن", "Abdomen", { size: 12.5, fill: C.e });
      s += cross(H, 330, 24, 10) + lab(H, 288, 28, "منقرضة", "Extinct", { size: 12.5, fill: C.e });
      /* حلقة الوصل */
      s += arr(H, 120, 202, 120, 228, C.d) + arr(H, 240, 228, 240, 202, C.b);
      s += lab(H, 180, 222, "حلقة وصل", "Connecting link", { fill: C.d, weight: 800 });
      /* Peripatus */
      s += H.path("M36 286 q90-22 196-6 q16 14 2 30 q-100 18-196 4 q-14-14-2-28z",
        { fill: C.softB, stroke: C.b, w: 2.4 });
      s += H.path("M232 282 q26-26 44-30 M228 292 q30-14 48-12", { stroke: C.b, w: 3 });
      for (i = 0; i < 7; i++) {
        var x = 56 + i * 27;
        s += limb(H, [[x, 308], [x - 4, 330]], C.b, 8);
        s += H.path("M" + (x - 4) + " 330 l-6 8 M" + (x - 4) + " 330 l5 8", { stroke: C.ink, w: 2.4 });
      }
      s += fan(H, 262, 292, 18, 46, 7, C.f, 55);
      s += H.ell(326, 300, 13, 9, { fill: C.softE, stroke: C.e, w: 2, rot: -20 });
      s += H.ell(318, 286, 11, 6, { fill: C.softF, stroke: C.f, w: 1.6, rot: -38 });
      s += lead(H, 110, 322, 96, 360, "أرجل لحمية بمخالب", "Stub legs + claws", C.b);
      s += lead(H, 262, 272, 238, 248, "قرنا استشعار", "Antennae", C.b);
      s += lead(H, 306, 292, 316, 344, "مخاط لاصق", "Sticky slime", C.f);
      s += lab(H, 84, 258, "Peripatus", "Peripatus", { fill: C.b, weight: 800 });
      return W(H, 374, s, "ثلاثية فصوص منقرضة وبيريباتس حلقة وصل",
        H.stats([["3", "فصوص طولية", "lengthwise lobes"], ["لحمية", "أرجل غير مفصلية", "un-jointed legs"]]) +
        H.warn("الفصوص طولية ≠ رأس وصدر وبطن", "Lobes run lengthwise"));
    },

    /* 8 — كثيرة الأرجل */
    "myriapoda": function (H) {
      var C = H.C, s = "", i, x;
      /* مئوية الأرجل */
      s += panel(H, 10, 10, 340, 172, C.softE);
      s += heading(H, 180, 34, "مئوية الأرجل: مفترسة سريعة", "Centipede: fast predator", C.e);
      s += H.circ(52, 84, 17, { fill: C.soft, stroke: C.a, w: 2.2 });
      s += H.path("M42 70 q-22-20-34-18 M56 68 q-8-26-22-32", { stroke: C.a, w: 2.6 });
      s += H.path("M44 98 q-16 14-8 28 q12-2 14-16", { fill: C.e, stroke: C.e, w: 2 });
      s += seg(H, 68, 68, 252, 30, 9, C.soft, C.a);
      for (i = 0; i < 9; i++) {
        x = 82 + i * 28;
        s += limb(H, [[x, 96], [x - 10, 122], [x - 20, 126]], C.a, 3.6);
        s += limb(H, [[x, 70], [x - 8, 48]], C.a, 3);
      }
      s += H.rect(150, 58, 34, 58, { rx: 8, fill: "none", stroke: C.e, w: 2.4, dash: "5 4" });
      s += H.circ(167, 140, 17, { fill: C.e });
      s += H.raw(167, 146, "1", { size: 17, weight: 800, fill: "#fff" });
      s += lab(H, 222, 146, "زوج / عقلة", "pair / segment", { fill: C.e });
      s += lead(H, 42, 112, 66, 150, "مخالب سمية", "Venom claws", C.e);
      s += lab(H, 308, 146, "جسم مفلطح", "Flat body", { size: 12.5, fill: C.a });
      /* ألفية الأرجل */
      s += panel(H, 10, 194, 340, 172, C.softB);
      s += heading(H, 180, 218, "ألفية الأرجل: نباتية بطيئة", "Millipede: slow herbivore", C.b);
      s += H.circ(52, 268, 15, { fill: C.soft, stroke: C.b, w: 2.2 });
      s += H.path("M44 256 q-20-14-30-10 M58 254 q-4-22-16-28", { stroke: C.b, w: 2.6 });
      s += seg(H, 66, 248, 196, 38, 7, C.soft, C.b);
      s += spiral(H, 302, 268, 4, 30, 1.7, C.b, 11, 180);
      for (i = 0; i < 7; i++) {
        x = 80 + i * 28;
        s += limb(H, [[x - 6, 284], [x - 12, 306]], C.b, 3.4);
        s += limb(H, [[x + 7, 284], [x + 3, 306]], C.b, 3.4);
      }
      s += H.rect(132, 240, 36, 76, { rx: 8, fill: "none", stroke: C.b, w: 2.4, dash: "5 4" });
      s += H.circ(150, 336, 17, { fill: C.b });
      s += H.raw(150, 342, "2", { size: 17, weight: 800, fill: "#fff" });
      s += lab(H, 238, 342, "زوجان / عقلة", "pairs / segment", { fill: C.b, size: 12.5 });
      s += H.path("M44 322 q22-24 40-22 q-2 24-24 30 q-12 2-16-8z", { fill: C.softB, stroke: C.b, w: 2 });
      s += H.path("M48 326 q16-14 30-20", { stroke: C.b, w: 1.8 });
      s += lab(H, 296, 322, "تلتف دفاعيًا", "Coils up", { size: 12.5, fill: C.b });
      return W(H, 376, s, "مئوية الأرجل زوج لكل عقلة وألفية زوجان",
        H.warn("المئوية ≠ 100 رجل بالضبط", "Centipede ≠ exactly 100 legs"));
    },

    /* 9 — العناكب */
    "arachnida-spider": function (H) {
      var C = H.C, s = "", i;
      /* الأرجل الثمانية */
      var legsL = [[[118, 118], [66, 84], [34, 108]], [[112, 140], [52, 126], [22, 152]],
                   [[112, 164], [54, 176], [28, 206]], [[120, 186], [72, 222], [52, 258]]];
      legsL.forEach(function (L) {
        s += limb(H, L, C.d, 6);
        s += limb(H, L.map(function (p) { return [296 - p[0], p[1]]; }), C.d, 6);
      });
      /* منطقتا الجسم */
      s += H.ell(148, 146, 40, 46, { fill: C.softD, stroke: C.d, w: 2.6 });
      s += H.ell(148, 248, 48, 58, { fill: C.softE, stroke: C.e, w: 2.6 });
      s += H.path("M116 224 q32 16 64 0 M110 252 q38 18 76 0", { stroke: C.e, w: 1.8, opacity: 0.6 });
      [[134, 112], [148, 106], [162, 112], [140, 122], [156, 122]].forEach(function (q) {
        s += H.circ(q[0], q[1], 4, { fill: C.ink });
      });
      s += H.path("M134 104 q-8-16-20-20 q2 16 12 24z M162 104 q8-16 20-20 q-2 16-12 24z",
        { fill: C.e, stroke: C.e, w: 2 });
      s += limb(H, [[120, 116], [102, 96]], C.d, 5) + limb(H, [[176, 116], [194, 96]], C.d, 5);
      s += H.circ(148, 308, 8, { fill: C.c });
      s += lead(H, 128, 92, 76, 52, "كلابات قرنية", "Chelicerae", C.e);
      s += lead(H, 196, 96, 246, 58, "لوامس قدمية", "Pedipalps", C.d);
      s += lab(H, 148, 150, "رأسصدري", "Prosoma", { fill: C.d, weight: 800 });
      s += lab(H, 148, 254, "بطن", "Opisthosoma", { fill: C.e, weight: 800, size: 12.5 });
      s += lead(H, 148, 308, 96, 342, "مغازل الحرير", "Spinnerets", C.c);
      s += lab(H, 52, 292, "8 أرجل", "8 legs", { fill: C.d, weight: 800 });
      /* رئة كتابية + شبكة */
      s += panel(H, 252, 96, 98, 104, C.softF);
      for (i = 0; i < 6; i++) s += H.path("M268 " + (118 + i * 11) + " q32 10 64 0", { stroke: C.f, w: 2.6 });
      s += lab(H, 301, 192, "رئة كتابية", "Book lung", { fill: C.f, size: 12.5 });
      for (i = 0; i < 6; i++) {
        var p = pt(306, 292, 52, i * 60 + 12);
        s += H.line(306, 292, p[0], p[1], { stroke: C.mut, w: 1.3 });
      }
      [16, 30, 44].forEach(function (r) { s += H.circ(306, 292, r, { fill: "none", stroke: C.mut, w: 1.2 }); });
      s += H.path("M156 310 q70 6 104-6", { stroke: C.c, w: 2 });
      s += lab(H, 306, 358, "شبكة حرير", "Silk web", { fill: C.c, size: 12.5 });
      return W(H, 370, s, "عنكبوت بمنطقتين وثماني أرجل ورئة كتابية",
        H.stats([["2", "منطقتا جسم", "body regions"], ["8", "أرجل مشي", "walking legs"], ["0", "قرون استشعار", "antennae"]]) +
        H.warn("العنكبوت ليس حشرة", "A spider is not an insect"));
    },

    /* 10 — العقرب */
    "scorpion": function (H) {
      var C = H.C, s = "", i;
      /* الكلابات الكبيرة */
      [[86, -1], [274, 1]].forEach(function (q) {
        var cx = q[0], m = q[1];
        s += limb(H, [[180 + m * 34, 128], [cx + m * 6, 104]], C.d, 11);
        s += H.ell(cx, 84, 24, 30, { fill: C.softD, stroke: C.d, w: 2.6, rot: m * 18 });
        s += H.path("M" + (cx - 8) + " 58 q" + (m * -16) + "-22 " + (m * -4) + "-34 q14 12 12 34z",
          { fill: C.softD, stroke: C.d, w: 2.4 });
        s += H.path("M" + (cx + 10) + " 56 q" + (m * 20) + "-18 " + (m * 26) + "-30 q6 18-8 34z",
          { fill: C.softD, stroke: C.d, w: 2.4 });
      });
      s += lead(H, 86, 60, 88, 20, "كلابات للإمساك", "Pincers grip", C.d);
      /* الرأسصدري والأرجل */
      for (i = 0; i < 4; i++) {
        s += limb(H, [[146, 132 + i * 20], [100, 126 + i * 26], [76, 150 + i * 26]], C.d, 6);
        s += limb(H, [[214, 132 + i * 20], [260, 126 + i * 26], [284, 150 + i * 26]], C.d, 6);
      }
      s += H.ell(180, 140, 40, 38, { fill: C.softD, stroke: C.d, w: 2.6 });
      s += H.circ(168, 122, 4.5, { fill: C.ink }) + H.circ(192, 122, 4.5, { fill: C.ink });
      s += lab(H, 180, 148, "رأسصدري", "Prosoma", { fill: C.d, size: 12.5, weight: 800 });
      /* صغار على الظهر */
      [[158, 196], [180, 190], [202, 196], [168, 212], [194, 212]].forEach(function (q) {
        s += H.ell(q[0], q[1], 9, 7, { fill: C.softC, stroke: C.c, w: 1.8 });
        s += H.path("M" + (q[0] + 8) + " " + q[1] + " q8-8 4-14", { stroke: C.c, w: 2.2 });
      });
      /* البطن الأمامي 6 */
      for (i = 0; i < 6; i++) {
        s += H.rect(138, 182 + i * 21, 84, 19, { rx: 8, fill: i % 2 ? C.softE : C.soft, stroke: C.e, w: 1.8 });
      }
      s += lead(H, 222, 240, 300, 240, "بطن أمامي: 6", "Mesosoma: 6", C.e);
      s += lead(H, 168, 196, 70, 176, "صغار على الظهر", "Young on back", C.c);
      /* البطن الخلفي والتلسون */
      var tail = [[180, 316], [222, 330], [264, 322], [292, 292], [300, 254], [288, 218]];
      s += limb(H, tail, C.e, 17);
      tail.forEach(function (p) { s += H.circ(p[0], p[1], 10, { fill: C.softE, stroke: C.e, w: 2 }); });
      s += H.ell(282, 192, 15, 20, { fill: C.e, stroke: C.e, w: 2, rot: 24 });
      s += H.path("M272 176 q-14-16-30-16 q8 14 24 20z", { fill: C.ink });
      s += H.path("M238 146 q10 14 0 22 q-10-8 0-22z", { fill: C.softE, stroke: C.e, w: 2 });
      s += lead(H, 282, 186, 302, 140, "تلسون: سم", "Telson: venom", C.e);
      s += lead(H, 292, 292, 298, 340, "بطن خلفي: 6", "Metasoma: 6", C.e);
      s += lab(H, 96, 348, "مفترس ليلي", "Nocturnal predator", { fill: C.d, size: 12.5 });
      return W(H, 364, s, "عقرب بكلابات وبطن أمامي وخلفي وتلسون سام",
        H.warn("السم في التلسون، لا في الكلابات", "Venom in telson, not pincers"));
    },

    /* 11 — القشريات العامة */
    "crustacea-general": function (H) {
      var C = H.C, s = "", i;
      /* قرون الاستشعار: زوجان */
      s += H.path("M96 92 q-52-44-84-40 M100 104 q-58-22-88-8 M104 82 q-34-52-66-60 M108 116 q-52-4-80 14",
        { stroke: C.f, w: 3 });
      s += lead(H, 44, 44, 78, 20, "زوجا قرون استشعار", "2 antenna pairs", C.f);
      /* الرأسصدري والدرع */
      s += H.path("M92 84 q70-30 128 2 q14 44-16 74 q-66 24-112-8 q-22-36 0-68z",
        { fill: C.softF, stroke: C.f, w: 2.6 });
      s += H.path("M104 92 q58-22 104 0", { stroke: C.f, w: 2, opacity: 0.6 });
      s += H.line(112, 104, 88, 76, { stroke: C.ink, w: 3.4 });
      s += H.circ(84, 70, 10, { fill: C.ink });
      s += lead(H, 84, 62, 200, 30, "عين معنّقة", "Stalked eye", C.ink);
      s += feather(H, 150, 148, 40, -72, C.e) + feather(H, 178, 150, 38, -80, C.e);
      s += lead(H, 168, 124, 238, 62, "خياشيم", "Gills", C.e);
      s += H.circ(112, 132, 7, { fill: C.d });
      s += lead(H, 112, 138, 72, 188, "غدة قرنية", "Antennal gland", C.d);
      s += lab(H, 150, 108, "رأسصدري بدرع", "Cephalothorax", { fill: C.f, size: 12.5, weight: 800 });
      /* البطن المعقّل ومروحة الذيل */
      for (i = 0; i < 5; i++) {
        s += H.rect(214 + i * 21, 92 + i * 13, 24, 34, { rx: 9, fill: C.soft, stroke: C.a, w: 2 });
      }
      s += H.ell(330, 168, 20, 11, { fill: C.soft, stroke: C.a, w: 2, rot: -34 });
      s += H.ell(334, 190, 20, 11, { fill: C.soft, stroke: C.a, w: 2, rot: 22 });
      for (i = 0; i < 4; i++) s += limb(H, [[126 + i * 26, 158], [112 + i * 26, 190], [96 + i * 26, 196]], C.f, 4.6);
      s += lab(H, 268, 212, "بطن معقّل", "Segmented abdomen", { fill: C.a, size: 12.5 });
      /* زائدة ثنائية التفرع */
      s += panel(H, 10, 222, 164, 148, C.softB);
      s += heading(H, 92, 246, "زائدة ثنائية التفرع", "Biramous limb", C.b);
      s += limb(H, [[92, 348], [92, 308]], C.b, 13);
      s += limb(H, [[92, 308], [58, 276], [44, 258]], C.b, 8);
      s += limb(H, [[92, 308], [126, 276], [140, 258]], C.d, 8);
      s += fan(H, 44, 258, -105, 15, 4, C.b, 55) + fan(H, 140, 258, -75, 15, 4, C.d, 55);
      s += lab(H, 92, 366, "قاعدة", "Protopod", { fill: C.b, size: 12.5 });
      s += lab(H, 36, 302, "فرع", "Branch", { size: 12, fill: C.b });
      s += lab(H, 148, 302, "فرع", "Branch", { size: 12, fill: C.d });
      /* النوبليوس */
      s += panel(H, 186, 222, 164, 148, C.softC);
      s += heading(H, 268, 246, "يرقة النوبليوس", "Nauplius larva", C.c);
      s += H.ell(268, 302, 34, 42, { fill: C.soft, stroke: C.a, w: 2.4 });
      s += H.circ(268, 278, 8, { fill: C.ink });
      for (i = 0; i < 3; i++) {
        s += limb(H, [[240, 288 + i * 20], [212, 278 + i * 24]], C.a, 5);
        s += limb(H, [[296, 288 + i * 20], [324, 278 + i * 24]], C.a, 5);
        s += fan(H, 212, 278 + i * 24, 180, 12, 3, C.a, 60);
        s += fan(H, 324, 278 + i * 24, 0, 12, 3, C.a, 60);
      }
      s += lead(H, 268, 278, 268, 264, "عين وسطى", "One eye", C.ink);
      s += lab(H, 268, 362, "3 أزواج زوائد", "3 appendage pairs", { fill: C.a, size: 12.5 });
      return W(H, 380, s, "قشري بزوجي قرون وزائدة ثنائية التفرع ونوبليوس",
        H.warn("زوجا القرون: قشريات فقط", "Two antenna pairs: crustaceans only"));
    },

    /* 12 — طوائف القشريات الصغيرة */
    "crustacea-classes": function (H) {
      var C = H.C, s = "", i;
      /* Artemia */
      s += panel(H, 10, 10, 164, 196, C.softF);
      s += lab(H, 92, 36, "Artemia", "Artemia", { fill: C.f, weight: 800, size: 14 });
      s += H.path("M92 52 q10 44 0 92", { stroke: C.f, w: 7 });
      for (i = 0; i < 6; i++) {
        s += H.ell(70, 66 + i * 14, 17, 7, { fill: C.softB, stroke: C.b, w: 1.7, rot: -28 });
        s += H.ell(114, 66 + i * 14, 17, 7, { fill: C.softB, stroke: C.b, w: 1.7, rot: 28 });
      }
      s += H.circ(84, 50, 5, { fill: C.ink }) + H.circ(100, 50, 5, { fill: C.ink });
      s += lab(H, 92, 164, "زوائد ورقية", "Leaf-like limbs", { fill: C.b, size: 12.5 });
      [[52, 180], [72, 186], [92, 180], [112, 186], [130, 180]].forEach(function (q) {
        s += H.circ(q[0], q[1], 6, { fill: C.softC, stroke: C.c, w: 1.8 });
      });
      s += lab(H, 92, 202, "بيض ساكن", "Resting cysts", { size: 12, fill: C.c });
      /* Cyclops */
      s += panel(H, 186, 10, 164, 196, C.softB);
      s += lab(H, 268, 36, "Cyclops", "Cyclops", { fill: C.b, weight: 800, size: 14 });
      s += H.path("M268 52 q-34 8-30 44 q2 30 30 40 q28-10 30-40 q4-36-30-44z",
        { fill: C.soft, stroke: C.a, w: 2.4 });
      s += H.path("M248 58 q-36-14-48 6 M288 58 q36-14 48 6", { stroke: C.a, w: 3 });
      s += H.circ(268, 76, 9, { fill: C.e });
      s += H.path("M268 136 v26 M268 162 l-14 16 M268 162 l14 16", { stroke: C.a, w: 3.4 });
      s += H.ell(238, 140, 13, 19, { fill: C.softC, stroke: C.c, w: 2, rot: 18 });
      s += H.ell(298, 140, 13, 19, { fill: C.softC, stroke: C.c, w: 2, rot: -18 });
      s += lead(H, 268, 76, 268, 112, "عين واحدة", "One eye", C.e);
      s += lab(H, 268, 196, "أكياس بيض", "Egg sacs", { fill: C.c, size: 12.5 });
      /* Ostracoda */
      s += panel(H, 10, 218, 164, 196, C.softC);
      s += lab(H, 92, 244, "Cypris", "Cypris", { fill: C.c, weight: 800, size: 14 });
      s += H.ell(92, 316, 58, 46, { fill: C.soft, stroke: C.a, w: 2.6 });
      s += H.path("M36 316 q56-20 112 0", { stroke: C.a, w: 2.2 });
      s += H.circ(70, 296, 5, { fill: C.ink });
      for (i = 0; i < 3; i++) s += limb(H, [[66 + i * 26, 356], [58 + i * 26, 378]], C.a, 4.4);
      s += lab(H, 92, 402, "صدفة مصراعين", "Two-valve shell", { fill: C.a, size: 12.5 });
      s += lab(H, 92, 270, "Ostracoda", "Ostracoda", { size: 12, fill: C.mut });
      /* Balanus */
      s += panel(H, 186, 218, 164, 196, C.softE);
      s += lab(H, 268, 244, "Balanus", "Balanus", { fill: C.e, weight: 800, size: 14 });
      s += H.path("M206 382 h124 l-16-58 h-92z", { fill: C.soft, stroke: C.e, w: 2.6 });
      for (i = 0; i < 4; i++) s += H.line(232 + i * 24, 326, 226 + i * 26, 380, { stroke: C.e, w: 1.8, opacity: 0.65 });
      s += H.ell(268, 324, 44, 10, { fill: C.ink, opacity: 0.75 });
      s += feather(H, 252, 320, 46, -104, C.d) + feather(H, 268, 318, 54, -90, C.d) + feather(H, 284, 320, 46, -76, C.d);
      s += H.path("M196 384 q72-14 144 0 v10 h-144z", { fill: C.softD, stroke: C.d, w: 2 });
      s += lab(H, 268, 408, "زوائد ريشية ترشّح", "Feathery cirri filter", { fill: C.d, size: 12.5 });
      return W(H, 424, s, "أرتيميا وسيكلوبس وصدفية أرجل وبرنقيل",
        H.stats([["بيض ساكن", "يتحمل الجفاف سنوات", "cysts survive drought"], ["عوالق", "غذاء أساسي", "key plankton food"]]) +
        H.warn("البرنقيل قشري، ليس رخويًا", "Barnacle: crustacean, not mollusc"));
    },

    /* 13 — الرخويات: المخطط العام */
    "mollusca-general": function (H) {
      var C = H.C, s = "", i;
      /* الصدفة والبرنس والكتلة الحشوية */
      s += H.path("M84 210 q-6-118 96-140 q104 16 118 108 q4 32-18 42z",
        { fill: C.softC, stroke: C.c, w: 3 });
      s += H.path("M98 208 q-2-100 84-120 q88 14 100 96", { stroke: C.e, w: 5, opacity: 0.75 });
      s += H.ell(188, 168, 62, 46, { fill: C.softD, stroke: C.d, w: 2.2 });
      s += H.path("M150 150 q30-22 62-6 q-8 26-36 28 q-24-2-26-22z", { fill: C.softB, stroke: C.b, w: 2 });
      s += H.circ(216, 190, 11, { fill: C.e });
      s += lead(H, 180, 74, 150, 34, "صدفة كلسية", "Calcareous shell", C.c);
      s += lead(H, 262, 116, 300, 66, "برنس يفرزها", "Mantle secretes it", C.e);
      s += lab(H, 188, 172, "كتلة حشوية", "Visceral mass", { fill: C.d, weight: 800, size: 12.5 });
      s += lead(H, 216, 190, 292, 176, "قلب", "Heart", C.e);
      /* تجويف البرنس والخيشوم */
      s += H.path("M282 196 q30 6 34 34 l-44 6 q-8-24 10-40z", { fill: C.softF, stroke: C.f, w: 2 });
      s += feather(H, 296, 228, 34, -84, C.f);
      s += lead(H, 300, 214, 310, 276, "خيشوم مشطي", "Ctenidium", C.f);
      s += lab(H, 236, 248, "تجويف البرنس", "Mantle cavity", { fill: C.f, size: 12.5 });
      /* الرأس والمبرد والقدم */
      s += H.ell(66, 238, 30, 24, { fill: C.soft, stroke: C.a, w: 2.4 });
      s += H.path("M52 220 q-14-26-30-30 M70 216 q-4-28-16-38", { stroke: C.a, w: 3.4 });
      s += H.circ(20, 188, 6, { fill: C.ink }) + H.circ(52, 176, 6, { fill: C.ink });
      s += H.path("M40 252 q22 12 44 2", { stroke: C.e, w: 5 });
      for (i = 0; i < 7; i++) s += H.line(44 + i * 6, 254, 42 + i * 6, 264, { stroke: C.e, w: 2.2 });
      s += lead(H, 62, 262, 66, 282, "مبرد مسنن", "Toothed radula", C.e);
      s += lab(H, 66, 238, "رأس", "Head", { fill: C.a, weight: 800 });
      s += H.path("M36 292 h288 q18 0 16 16 q-2 14-22 14 h-264 q-20 0-20-16 q0-14 2-14z",
        { fill: C.softB, stroke: C.b, w: 2.6 });
      for (i = 0; i < 9; i++) s += H.path("M" + (62 + i * 30) + " 294 q6 12 0 26", { stroke: C.b, w: 1.6, opacity: 0.55 });
      s += lab(H, 196, 312, "قدم عضلية بطنية", "Muscular ventral foot", { fill: C.b, weight: 800, size: 12.5 });
      s += arr(H, 120, 344, 240, 344, C.b);
      s += lab(H, 180, 366, "حركة بالزحف", "Crawling movement", { fill: C.b, size: 12.5 });
      return W(H, 378, s, "مخطط رخوي: صدفة وبرنس وكتلة حشوية وقدم ومبرد",
        H.stats([["7", "طوائف", "classes"], ["رخو", "جسم غير معقّل", "soft, unsegmented"]]) +
        H.warn("المبرد غائب في ذوات المصراعين", "No radula in bivalves"));
    },

    /* 14 — الكيتون وأحادية الصفيحة */
    "chitons-monoplacophora": function (H) {
      var C = H.C, s = "", i, y;
      /* الكيتون من أعلى: 8 صفائح */
      s += H.ell(180, 112, 118, 88, { fill: C.softD, stroke: C.d, w: 3 });
      for (i = 0; i < 8; i++) {
        y = 44 + i * 17;
        var wdt = 196 * Math.sqrt(Math.max(0.12, 1 - Math.pow((y - 112) / 92, 2)));
        s += H.path("M" + R(180 - wdt / 2) + " " + y + " Q180 " + (y + 20) + " " + R(180 + wdt / 2) + " " + y +
          " L" + R(180 + wdt / 2 - 6) + " " + (y + 15) + " Q180 " + (y + 34) + " " + R(180 - wdt / 2 + 6) + " " + (y + 15) + "z",
          { fill: i % 2 ? C.soft : C.softB, stroke: C.a, w: 1.9 });
        s += H.raw(180, y + 15, String(i + 1), { size: 12, weight: 800, fill: C.a });
      }
      s += lead(H, 252, 70, 312, 40, "8 صفائح", "8 plates", C.a);
      s += lead(H, 96, 168, 64, 210, "حزام البرنس", "Mantle girdle", C.d);
      s += lab(H, 180, 222, "كيتون: ظهر مفلطح", "Chiton: flat back", { fill: C.d, weight: 800, size: 12.5 });
      /* جانب: قدم وخياشيم ومبرد */
      s += panel(H, 10, 238, 164, 140, C.softB);
      s += H.path("M22 348 q60-18 140-4 v22 h-140z", { fill: C.softD, stroke: C.d, w: 2 });
      s += H.path("M34 330 q58-30 118-6 l-4 18 q-56 12-110 2z", { fill: C.soft, stroke: C.a, w: 2.2 });
      for (i = 0; i < 6; i++) s += feather(H, 56 + i * 16, 338, 20, -96, C.f);
      s += H.path("M40 322 q-12 10-6 20", { stroke: C.e, w: 5 });
      s += fan(H, 36, 342, 95, 10, 4, C.e, 55);
      s += lab(H, 92, 262, "أخدود خياشيم", "Gill groove", { fill: C.f, size: 12.5 });
      s += lab(H, 92, 298, "قدم تلتصق بالصخر", "Foot grips rock", { fill: C.a, size: 12 });
      /* أحادية الصفيحة */
      s += panel(H, 186, 238, 164, 140, C.softC);
      s += H.path("M216 322 a52 44 0 0 1 104 0z", { fill: C.soft, stroke: C.c, w: 2.6 });
      s += H.ell(268, 330, 56, 13, { fill: C.softB, stroke: C.b, w: 2.2 });
      for (i = 0; i < 5; i++) {
        s += H.circ(232 + i * 18, 306, 5.5, { fill: C.f });
        s += H.circ(232 + i * 18, 320, 4.5, { fill: C.d });
      }
      s += lab(H, 268, 262, "صدفة واحدة قبوية", "One cap shell", { fill: C.c, size: 12.5, weight: 800 });
      s += lab(H, 268, 366, "أعضاء متكررة", "Repeated organs", { fill: C.d, size: 12.5 });
      return W(H, 390, s, "كيتون بثماني صفائح وأحادية صفيحة بأعضاء متكررة",
        H.stats([["~800", "نوع بحري", "marine species"], ["3–10 سم", "طول الكيتون", "chiton length"], ["حديد", "أسنان المبرد", "iron radula teeth"]]) +
        H.warn("تكرار الأعضاء ≠ تعقيل حقيقي", "Repeated organs ≠ segmentation"));
    },

    /* 15 — الالتواء والصدفة */
    "gastropoda-torsion": function (H) {
      var C = H.C, s = "";
      function larva(cx, cavityFront, col) {
        var g = "";
        g += H.path("M" + (cx - 52) + " 150 h104 q10 0 8 10 h-120 q-2-10 8-10z",
          { fill: C.softB, stroke: C.b, w: 2.2 });
        g += H.ell(cx - 38, 138, 17, 14, { fill: C.soft, stroke: C.a, w: 2.2 });
        g += H.path("M" + (cx - 46) + " 126 q-8-16-18-20", { stroke: C.a, w: 3 });
        g += H.circ(cx - 66, 104, 5, { fill: C.ink });
        g += H.path("M" + (cx - 18) + " 150 q-4-58 34-72 q40 10 38 72z",
          { fill: C.softD, stroke: C.d, w: 2.2 });
        var bx = cavityFront ? cx - 26 : cx + 34;
        g += H.rect(bx - 13, 96, 26, 34, { rx: 8, fill: C.softF, stroke: C.f, w: 2.2 });
        g += H.circ(bx, 90, 6, { fill: C.e });
        return g;
      }
      s += panel(H, 10, 34, 150, 142, C.soft);
      s += panel(H, 200, 34, 150, 142, C.softE);
      s += lab(H, 85, 58, "قبل: خلفي", "Before: rear", { fill: C.a, weight: 800, size: 12.5 });
      s += lab(H, 275, 58, "بعد: أمامي", "After: front", { fill: C.e, weight: 800, size: 12.5 });
      s += larva(88, false, C.a) + larva(278, true, C.e);
      s += carr(H, "M166 84 q14-34 30-6", 198, 82, 62, C.e, 3.2);
      s += lab(H, 180, 40, "180°", "180°", { fill: C.e, weight: 800, size: 15 });
      s += lead(H, 122, 90, 108, 194, "شرج + تجويف برنس", "Anus + mantle cavity", C.f);
      s += lead(H, 252, 90, 268, 194, "فوق الرأس", "Above the head", C.e);
      [[236, 118], [246, 130], [232, 134]].forEach(function (q) { s += H.circ(q[0], q[1], 3.4, { fill: C.c }); });
      s += lab(H, 180, 220, "تلوث ذاتي بالفضلات", "Fouling by waste", { fill: C.c, size: 12.5 });
      /* أجزاء الصدفة الحلزونية */
      s += spiral(H, 138, 316, 3, 66, 2.6, C.e, 4.5, -90);
      s += H.ell(196, 352, 30, 40, { fill: C.softE, stroke: C.e, w: 2.6, rot: -18 });
      s += H.line(150, 262, 178, 372, { stroke: C.d, w: 3, dash: "6 4" });
      s += lead(H, 138, 252, 96, 246, "قمة", "Apex", C.e);
      s += lead(H, 84, 292, 44, 282, "لفات", "Whorls", C.e);
      s += lead(H, 104, 356, 56, 384, "لفة جسمية", "Body whorl", C.e);
      s += lead(H, 204, 352, 262, 330, "فتحة", "Aperture", C.e);
      s += lead(H, 166, 322, 262, 384, "عميد", "Columella", C.d);
      s += lab(H, 292, 272, "التفاف حلزوني", "Coiling", { fill: C.d, weight: 800, size: 12.5 });
      return W(H, 400, s, "التواء مئة وثمانين درجة وأجزاء الصدفة الحلزونية",
        H.stats([[">35,000", "نوع", "species"], ["180°", "دوران الالتواء", "torsion turn"]]) +
        H.warn("الالتواء دوران ≠ الالتفاف الحلزوني", "Torsion ≠ coiling"));
    },

    /* 16 — القوقع البري */
    "gastropod-example": function (H) {
      var C = H.C, s = "", i;
      /* الصدفة والجسم */
      s += spiral(H, 238, 128, 3, 72, 2.6, C.c, 5, -90);
      s += H.ell(292, 178, 34, 44, { fill: C.softC, stroke: C.c, w: 2.6, rot: -16 });
      s += H.path("M196 196 q-70 18-118 6 q-30-6-34-26 q70-16 128-8z", { fill: C.soft, stroke: C.a, w: 2.4 });
      s += H.ell(56, 176, 24, 19, { fill: C.soft, stroke: C.a, w: 2.4 });
      s += H.path("M46 160 q-12-30-30-40 M64 158 q-2-32-14-46", { stroke: C.a, w: 3.6 });
      s += H.circ(14, 118, 6.5, { fill: C.ink }) + H.circ(48, 110, 6.5, { fill: C.ink });
      s += H.path("M36 190 q16 8 32 0", { stroke: C.e, w: 4.6 });
      for (i = 0; i < 6; i++) s += H.line(40 + i * 5, 192, 38 + i * 5, 201, { stroke: C.e, w: 2 });
      s += H.path("M28 222 h292 q18 0 16 15 q-2 13-20 13 h-272 q-18 0-18-14 q0-14 2-14z",
        { fill: C.softB, stroke: C.b, w: 2.6 });
      s += lab(H, 180, 242, "قدم زاحفة بمخاط", "Crawling foot + mucus", { fill: C.b, size: 12.5, weight: 800 });
      /* الرئة والثقب التنفسي */
      s += H.ell(238, 168, 52, 30, { fill: C.softF, opacity: 0.8 });
      for (i = 0; i < 5; i++) s += H.path("M" + (202 + i * 18) + " 150 q8 18 0 36", { stroke: C.f, w: 1.8, opacity: 0.7 });
      s += H.circ(196, 196, 8, { fill: C.surf, stroke: C.f, w: 2.6 });
      s += arr(H, 164, 214, 188, 202, C.f) + arr(H, 196, 186, 176, 168, C.f);
      s += lead(H, 196, 196, 116, 266, "ثقب تنفسي", "Pneumostome", C.f);
      s += lead(H, 244, 160, 304, 92, "رئة هوائية", "Air lung", C.f);
      s += H.circ(182, 188, 4.5, { fill: C.e });
      s += lead(H, 182, 188, 90, 146, "شرج قربه", "Anus beside it", C.e);
      /* ورقة ومبرد */
      s += H.path("M16 300 q30-34 56-30 q0 34-30 44 q-20 4-26-14z", { fill: C.softB, stroke: C.b, w: 2.2 });
      s += H.path("M22 306 q24-20 44-30", { stroke: C.b, w: 1.8 });
      s += lab(H, 48, 340, "آكل نبات", "Plant eater", { fill: C.b, size: 12.5 });
      /* غشاء مخاطي + بيض */
      s += H.ell(150, 300, 34, 26, { fill: C.softC, stroke: C.c, w: 2.4 });
      s += H.path("M122 288 q28-14 56 0 M120 302 q30-12 60 0 M126 316 q24-10 48 0", { stroke: C.c, w: 2 });
      s += lab(H, 150, 346, "غشاء مخاطي", "Epiphragm", { fill: C.c, size: 12.5 });
      s += H.path("M222 322 h124 v24 h-124z", { fill: C.softD, stroke: C.d, w: 2 });
      [[246, 334], [268, 330], [290, 336], [312, 332]].forEach(function (q) {
        s += H.circ(q[0], q[1], 7, { fill: C.surf, stroke: C.d, w: 1.8 });
      });
      s += lab(H, 284, 366, "بيض بالتربة، بلا يرقة", "Eggs in soil, no larva", { fill: C.d, size: 12 });
      return W(H, 380, s, "قوقع بري برئة وثقب تنفسي وغشاء مخاطي",
        H.warn("يتنفس برئة، لا بخياشيم", "Breathes by lung, no gills"));
    },

    /* 17 — ذوات المصراعين واللؤلؤ */
    "bivalvia": function (H) {
      var C = H.C, s = "", i;
      /* المصراع المفتوح */
      s += H.path("M66 84 q-44 70-18 150 q34 34 84 22 q-34-96-20-168z",
        { fill: C.softC, stroke: C.c, w: 2.6 });
      s += H.path("M58 108 q-26 58-8 116 M78 96 q-30 66-14 140", { stroke: C.c, w: 1.8, opacity: 0.6 });
      s += lab(H, 52, 268, "مصراع", "Valve", { fill: C.c, weight: 800 });
      s += H.path("M112 82 q96-26 150 34 q34 66 2 128 q-70 34-136-2 q-34-84-16-160z",
        { fill: C.soft, stroke: C.a, w: 2.6 });
      s += H.rect(150, 66, 54, 16, { rx: 8, fill: C.d });
      s += lead(H, 177, 68, 177, 36, "رباط مفصلي", "Hinge ligament", C.d);
      s += H.ell(140, 122, 17, 24, { fill: C.softE, stroke: C.e, w: 2.2 });
      s += H.ell(240, 218, 17, 24, { fill: C.softE, stroke: C.e, w: 2.2 });
      s += lead(H, 140, 112, 84, 66, "عضلة مقربة", "Adductor muscle", C.e);
      for (i = 0; i < 5; i++) {
        s += H.path("M" + (150 + i * 13) + " 128 q30 44 6 96", { stroke: C.f, w: 3.2, opacity: 0.85 });
      }
      s += lead(H, 196, 176, 214, 266, "خياشيم: ترشيح", "Gills filter", C.f);
      s += H.path("M150 232 q-8 34 12 52 q16-22 12-50z", { fill: C.softB, stroke: C.b, w: 2.2 });
      s += lead(H, 158, 272, 94, 312, "قدم إسفينية للحفر", "Wedge foot digs", C.b);
      /* السيفونات وتيار الماء */
      s += H.path("M258 118 q34-16 52-8 l-4 22 q-26 2-48-4z", { fill: C.softF, stroke: C.f, w: 2.2 });
      s += H.path("M264 152 q34-8 50 2 l-8 20 q-24-4-42-12z", { fill: C.softF, stroke: C.f, w: 2.2 });
      s += arr(H, 344, 116, 316, 118, C.f, 3);
      [[338, 104], [330, 128], [346, 130]].forEach(function (q) { s += H.circ(q[0], q[1], 3.2, { fill: C.b }); });
      s += arr(H, 318, 162, 346, 164, C.mut, 3);
      s += lab(H, 300, 96, "شهيقي: غذاء", "In: food", { fill: C.f, size: 12 });
      s += lab(H, 306, 192, "زفيري", "Out", { fill: C.mut, size: 12.5 });
      /* القلب واللؤلؤ */
      s += H.circ(216, 104, 10, { fill: C.e });
      s += H.circ(198, 96, 7, { fill: C.softE, stroke: C.e, w: 2 });
      s += H.circ(234, 96, 7, { fill: C.softE, stroke: C.e, w: 2 });
      s += lead(H, 216, 96, 262, 52, "قلب: 3 حجرات", "Heart: 3 chambers", C.e);
      s += panel(H, 196, 288, 154, 104, C.softD);
      [34, 26, 18, 10].forEach(function (r, j) {
        s += H.circ(248, 340, r, { fill: j % 2 ? C.softF : C.surf, stroke: C.d, w: 1.8 });
      });
      s += H.circ(248, 340, 4.5, { fill: C.ink });
      s += arr(H, 316, 312, 288, 326, C.d);
      s += lab(H, 318, 306, "برنس", "Mantle", { fill: C.d, size: 12.5 });
      s += lab(H, 273, 386, "لؤلؤ: طبقات أم اللؤلؤ", "Pearl: nacre layers", { fill: C.d, size: 12 });
      s += cross(H, 40, 340, 11) + lab(H, 108, 344, "رأس ومبرد", "Head + radula", { size: 12.5, fill: C.e });
      s += lab(H, 96, 368, "فليجر: بحري", "Veliger: marine", { size: 12, fill: C.mut });
      s += lab(H, 96, 388, "جلوكيديوم: عذب", "Glochidium: fresh", { size: 12, fill: C.mut });
      return W(H, 402, s, "محار مفتوح بخياشيم صفائحية وسيفونات ولؤلؤ",
        H.warn("ترشّح الغذاء، لا تكشطه", "It filters, never scrapes"));
    },

    /* 18 — رأسيات الأرجل */
    "cephalopoda": function (H) {
      var C = H.C, s = "", i;
      /* Sepia */
      s += panel(H, 8, 10, 110, 238, C.softF);
      s += lab(H, 63, 36, "Sepia", "Sepia", { fill: C.f, weight: 800, size: 14 });
      s += H.path("M63 48 q30 34 22 92 q-22 18-44 0 q-8-58 22-92z", { fill: C.soft, stroke: C.a, w: 2.4 });
      s += H.ell(63, 96, 13, 40, { fill: C.surf, stroke: C.c, w: 2.2, dash: "5 4" });
      s += H.circ(48, 140, 7, { fill: C.ink }) + H.circ(78, 140, 7, { fill: C.ink });
      for (i = 0; i < 4; i++) {
        s += H.path("M" + (44 + i * 13) + " 154 q-4 26 " + (i % 2 ? 6 : -8) + " 40", { stroke: C.a, w: 5 });
      }
      s += H.path("M52 154 q-10 44-4 66 M76 154 q10 44 4 66", { stroke: C.e, w: 3.4 });
      s += H.ell(48, 224, 8, 12, { fill: C.e }) + H.ell(80, 224, 8, 12, { fill: C.e });
      s += lab(H, 63, 244, "8 أذرع + مجسان", "8 arms + 2 tent.", { size: 12, fill: C.e });
      /* Octopus */
      s += panel(H, 125, 10, 110, 238, C.softE);
      s += lab(H, 180, 36, "Octopus", "Octopus", { fill: C.e, weight: 800, size: 14 });
      s += H.ell(180, 102, 40, 52, { fill: C.soft, stroke: C.e, w: 2.6 });
      s += H.circ(164, 116, 7, { fill: C.ink }) + H.circ(196, 116, 7, { fill: C.ink });
      for (i = 0; i < 4; i++) {
        var x = 148 + i * 21;
        s += H.path("M" + x + " 148 q-8 40 " + (i % 2 ? 14 : -14) + " 66", { stroke: C.e, w: 8 });
        s += H.circ(x - 4, 176, 3.4, { fill: C.surf }) + H.circ(x + 2, 198, 3.4, { fill: C.surf });
      }
      s += lab(H, 180, 244, "8 أذرع بممصات", "8 arms, suckers", { size: 12, fill: C.e });
      /* Nautilus */
      s += panel(H, 242, 10, 110, 238, C.softC);
      s += lab(H, 297, 36, "Nautilus", "Nautilus", { fill: C.c, weight: 800, size: 14 });
      s += spiral(H, 292, 104, 3, 50, 2.4, C.c, 4);
      for (i = 0; i < 7; i++) {
        var p1 = pt(292, 104, 18, i * 48), p2 = pt(292, 104, 48, i * 48);
        s += H.line(p1[0], p1[1], p2[0], p2[1], { stroke: C.c, w: 2 });
      }
      [[268, 84], [300, 66], [322, 96], [282, 128]].forEach(function (q) {
        s += H.circ(q[0], q[1], 4.5, { fill: C.softF, stroke: C.f, w: 1.6 });
      });
      s += H.ell(322, 168, 22, 17, { fill: C.soft, stroke: C.a, w: 2.2 });
      s += fan(H, 330, 182, 65, 34, 7, C.a, 80);
      s += lab(H, 297, 244, "حجرات غاز", "Gas chambers", { size: 12, fill: C.c });
      s += lab(H, 63, 266, "صدفة داخلية", "Internal shell", { size: 12.5, fill: C.c });
      s += lab(H, 180, 266, "بلا صدفة", "No shell", { size: 12.5, fill: C.e });
      s += lab(H, 297, 266, "صدفة خارجية", "External shell", { size: 12.5, fill: C.c });
      /* الدفع النفاث والدورة المغلقة */
      s += panel(H, 10, 282, 340, 96, C.softB);
      s += H.ell(96, 330, 34, 24, { fill: C.soft, stroke: C.b, w: 2.4 });
      s += H.path("M118 344 q22 12 40 8 l-4 14 q-22 0-38-10z", { fill: C.softF, stroke: C.f, w: 2.2 });
      s += arr(H, 164, 358, 216, 358, C.f, 3.4);
      s += arr(H, 84, 306, 36, 306, C.b, 3.4);
      s += lab(H, 120, 372, "قمع: دفع نفاث", "Funnel: jet propulsion", { fill: C.f, size: 12.5 });
      s += H.circ(292, 322, 24, { fill: "none", stroke: C.e, w: 3.4 });
      s += head(H, 292, 298, 0, C.e, 10);
      s += H.circ(292, 322, 7, { fill: C.e });
      s += lab(H, 292, 366, "دورة مغلقة", "Closed circulation", { fill: C.e, size: 12.5 });
      return W(H, 388, s, "سيبيا وأخطبوط ونوتيلوس ودفع نفاث",
        H.warn("الدورة مغلقة: استثناء الرخويات", "Closed circulation: mollusc exception"));
    },

    /* 19 — شوكيات الجلد العامة */
    "echinodermata-general": function (H) {
      var C = H.C, s = "", i, p;
      /* يرقة جانبية ← بالغ خماسي */
      s += H.ell(56, 66, 30, 19, { fill: C.softF, stroke: C.f, w: 2.2, rot: -16 });
      s += H.path("M34 58 q22 10 44 2 M38 76 q20 8 38 0", { stroke: C.f, w: 1.8 });
      s += H.line(56, 40, 56, 92, { stroke: C.mut, w: 1.3, dash: "4 4" });
      s += lab(H, 56, 108, "يرقة جانبية", "Bilateral larva", { fill: C.f, size: 12.5 });
      s += carr(H, "M96 66 q26-20 48-6", 146, 62, 24, C.a, 3);
      /* النجم الخماسي */
      s += star(H, 238, 128, 104, 46, C.softC, C.c);
      for (i = 0; i < 5; i++) {
        var a = -90 + i * 72;
        [58, 76, 94].forEach(function (r) {
          p = pt(238, 128, r, a);
          s += H.line(p[0], p[1], pt(p[0], p[1], 11, a - 24)[0], pt(p[0], p[1], 11, a - 24)[1], { stroke: C.c, w: 2.4 });
          s += H.line(p[0], p[1], pt(p[0], p[1], 11, a + 24)[0], pt(p[0], p[1], 11, a + 24)[1], { stroke: C.c, w: 2.4 });
        });
        p = pt(238, 128, 40, a);
        s += H.line(238, 128, p[0], p[1], { stroke: C.c, w: 1.8, opacity: 0.6 });
      }
      s += H.circ(238, 128, 17, { fill: C.soft, stroke: C.a, w: 2.2 });
      s += lab(H, 252, 262, "بالغ خماسي التماثل", "Adult: five-part symmetry", { fill: C.c, weight: 800, size: 12.5 });
      /* ذراع تتجدد */
      s += H.poly("196,196 168,238 204,226", { fill: C.surf, stroke: C.b, w: 2.4, opacity: 0.9 });
      s += lead(H, 184, 228, 94, 248, "تجدد ذراع", "Arm regenerates", C.b);
      /* عظيمات تحت الجلد */
      s += H.circ(76, 316, 52, { fill: C.surf, stroke: C.mut, w: 1.6, dash: "5 5" });
      s += H.path("M32 300 q44-16 88 0", { stroke: C.e, w: 4 });
      [[48, 322], [72, 330], [96, 322], [60, 344], [86, 346]].forEach(function (q) {
        s += H.poly(q[0] + "," + (q[1] - 10) + " " + (q[0] + 11) + "," + q[1] + " " + q[0] + "," + (q[1] + 10) +
          " " + (q[0] - 11) + "," + q[1], { fill: C.softC, stroke: C.c, w: 1.8 });
      });
      s += H.line(72, 318, 64, 288, { stroke: C.c, w: 3.4 });
      s += lab(H, 76, 382, "عظيمات تحت الجلد", "Ossicles under skin", { fill: C.c, size: 12.5 });
      /* أقدام أنبوبية + لا رأس/مخ */
      s += H.path("M196 300 h128", { stroke: C.a, w: 9 });
      for (i = 0; i < 6; i++) {
        var x = 210 + i * 20;
        s += H.line(x, 304, x, 330, { stroke: C.b, w: 5 });
        s += H.ell(x, 334, 7, 4, { fill: C.b });
      }
      s += lab(H, 260, 360, "أقدام أنبوبية", "Tube feet", { fill: C.b, size: 12.5 });
      s += cross(H, 198, 282, 11) + lab(H, 258, 286, "رأس ومخ", "Head + brain", { size: 12.5, fill: C.e });
      s += H.tag(76, 140, "بحرية فقط", "Marine only", C.f);
      return W(H, 394, s, "شوكية جلد خماسية بعظيمات وأقدام أنبوبية وتجدد",
        H.warn("الأشواك خارجية، الهيكل داخلي", "Spines out, skeleton inside"));
    },

    /* 20 — نجوم البحر والجهاز الوعائي المائي */
    "asteroidea": function (H) {
      var C = H.C, s = "", i, p;
      /* مخطط القنوات داخل النجم */
      s += star(H, 180, 132, 112, 50, C.softC, C.c);
      for (i = 0; i < 5; i++) {
        var a = -90 + i * 72;
        p = pt(180, 132, 96, a);
        s += H.line(180, 132, p[0], p[1], { stroke: C.f, w: 4 });
        [52, 68, 84].forEach(function (r) {
          var q = pt(180, 132, r, a);
          s += H.circ(pt(q[0], q[1], 8, a + 90)[0], pt(q[0], q[1], 8, a + 90)[1], 3.6, { fill: C.b });
          s += H.circ(pt(q[0], q[1], 8, a - 90)[0], pt(q[0], q[1], 8, a - 90)[1], 3.6, { fill: C.b });
        });
      }
      s += H.circ(180, 132, 26, { fill: "none", stroke: C.f, w: 4.4 });
      s += H.circ(180, 132, 11, { fill: C.softE, stroke: C.e, w: 2.2 });
      s += H.circ(206, 106, 13, { fill: C.e, stroke: C.e, w: 2 });
      [[200, 100], [212, 100], [206, 112], [198, 110], [214, 110]].forEach(function (q) {
        s += H.circ(q[0], q[1], 2.2, { fill: "#fff" });
      });
      s += H.path("M198 116 q-8 8-12 14", { stroke: C.e, w: 3.4, dash: "4 3" });
      s += lead(H, 214, 98, 292, 52, "لوحة مصفوية", "Madreporite", C.e);
      s += lead(H, 180, 44, 92, 32, "قناة شعاعية", "Radial canal", C.f);
      s += lead(H, 162, 150, 66, 196, "قناة حلقية", "Ring canal", C.f);
      s += lead(H, 246, 188, 304, 218, "أقدام أنبوبية", "Tube feet", C.b);
      s += lab(H, 180, 176, "فم", "Mouth", { size: 12, fill: C.e });
      s += num(H, 232, 84, "1", C.e) + num(H, 152, 114, "2", C.f) + num(H, 180, 66, "3", C.f);
      /* آلية القدم الأنبوبية */
      s += panel(H, 10, 252, 164, 140, C.softB);
      s += H.ell(62, 306, 24, 30, { fill: C.softF, stroke: C.f, w: 2.4 });
      s += arr(H, 30, 288, 48, 298, C.f) + arr(H, 94, 288, 76, 298, C.f);
      s += H.path("M84 322 h44", { stroke: C.b, w: 9 });
      s += H.ell(134, 322, 9, 13, { fill: C.b });
      s += arr(H, 104, 346, 142, 346, C.b, 3);
      s += lab(H, 92, 274, "أمبولة تنقبض", "Ampulla squeezes", { fill: C.f, size: 12.5, weight: 800 });
      s += lab(H, 92, 376, "قدم تمتد وتلتصق", "Foot extends, sticks", { fill: C.b, size: 12.5 });
      s += panel(H, 186, 252, 164, 140, C.softE);
      s += H.ell(238, 306, 24, 30, { fill: C.softF, stroke: C.f, w: 2.4 });
      s += H.path("M260 322 h30", { stroke: C.e, w: 9 });
      s += H.ell(296, 322, 9, 13, { fill: C.e });
      s += arr(H, 322, 346, 284, 346, C.e, 3);
      s += lab(H, 268, 274, "عضلات القدم تنقبض", "Foot muscles contract", { fill: C.e, size: 12, weight: 800 });
      s += lab(H, 268, 376, "قدم تنسحب", "Foot retracts", { fill: C.e, size: 12.5 });
      return W(H, 404, s, "جهاز وعائي مائي وآلية القدم الأنبوبية",
        H.warn("يقلب معدته ويهضم خارجيًا", "Stomach everts, digests outside"));
    },

    /* 21 — نجوم هشة وقنافذ بحر */
    "ophiuroidea-echinoidea": function (H) {
      var C = H.C, s = "", i, p;
      /* نجم البحر الهش */
      s += panel(H, 8, 10, 168, 224, C.softD);
      s += lab(H, 92, 38, "نجم بحر هش", "Brittle star", { fill: C.d, weight: 800 });
      for (i = 0; i < 5; i++) {
        var a = -90 + i * 72, pts = [], j;
        for (j = 0; j <= 4; j++) {
          p = pt(92, 126, 18 + j * 15, a + Math.sin(j * 1.4) * 13);
          pts.push(p);
        }
        s += limb(H, pts, C.d, 8);
        pts.slice(1).forEach(function (q) { s += H.circ(q[0], q[1], 5, { fill: C.soft, stroke: C.d, w: 1.6 }); });
      }
      s += H.circ(92, 126, 23, { fill: C.soft, stroke: C.d, w: 2.6 });
      s += H.circ(92, 126, 8, { fill: C.d });
      s += carr(H, "M36 196 q22 18 48 12", 88, 208, 8, C.d);
      s += lab(H, 92, 226, "حركة بالأذرع", "Moves by arms", { fill: C.d, size: 12.5 });
      /* قنفذ البحر */
      s += panel(H, 184, 10, 168, 224, C.softC);
      s += lab(H, 268, 38, "قنفذ بحر", "Sea urchin", { fill: C.c, weight: 800 });
      for (i = 0; i < 22; i++) {
        var a2 = i * 360 / 22, q1 = pt(268, 132, 46, a2), q2 = pt(268, 132, 72, a2);
        s += H.line(q1[0], q1[1], q2[0], q2[1], { stroke: C.c, w: 3.2 });
        s += H.circ(q1[0], q1[1], 3.4, { fill: C.c });
      }
      s += H.circ(268, 132, 48, { fill: C.soft, stroke: C.a, w: 2.6 });
      for (i = 0; i < 5; i++) {
        var a3 = -90 + i * 72;
        [20, 34].forEach(function (r) {
          p = pt(268, 132, r, a3);
          s += H.circ(p[0], p[1], 4, { fill: C.b });
        });
        s += H.line(pt(268, 132, 10, a3)[0], pt(268, 132, 10, a3)[1],
          pt(268, 132, 46, a3)[0], pt(268, 132, 46, a3)[1], { stroke: C.a, w: 1.6, opacity: 0.55 });
      }
      s += lab(H, 268, 226, "هيكل + أشواك", "Test + spines", { fill: C.a, size: 12.5 });
      /* مصباح أرسطو */
      s += panel(H, 10, 246, 340, 128, C.softE);
      s += heading(H, 180, 272, "مصباح أرسطو: جهاز مضغ", "Aristotle's lantern: chewing", C.e);
      s += H.path("M96 352 h168 l-14 14 h-140z", { fill: C.softD, stroke: C.d, w: 2 });
      s += H.path("M120 352 q10-18 24-14 q-2 14-12 18z M228 352 q-10-18-24-14 q2 14 12 18z",
        { fill: C.softB, stroke: C.b, w: 1.8 });
      for (i = 0; i < 5; i++) {
        var x = 146 + i * 17;
        s += H.poly(x + ",348 " + (x + 13) + ",348 " + (x + 9) + ",300 " + (x + 4) + ",300",
          { fill: C.surf, stroke: C.e, w: 2 });
      }
      s += H.ell(180, 296, 68, 13, { fill: C.softE, stroke: C.e, w: 2.2 });
      s += lab(H, 180, 300, "5 أسنان كاشطة", "5 scraping teeth", { fill: C.e, size: 12.5, weight: 800 });
      s += cross(H, 338, 340, 9) + lab(H, 276, 344, "ممصات الهش", "Brittle suckers", { size: 12, fill: C.e });
      return W(H, 386, s, "نجم هش بأذرع مفصلية وقنفذ بحر ومصباح أرسطو",
        H.warn("المصباح للمضغ، لا للإضاءة", "Lantern chews, does not light"));
    },

    /* 22 — خيار البحر وزنابق البحر */
    "holothuroidea-crinoidea": function (H) {
      var C = H.C, s = "", i;
      /* خيار البحر */
      s += panel(H, 10, 10, 340, 168, C.softB);
      s += heading(H, 180, 36, "خيار البحر", "Sea cucumber", C.b);
      s += H.path("M96 74 q110-24 208 2 q18 30-2 56 q-104 26-206 2 q-18-30 0-60z",
        { fill: C.soft, stroke: C.a, w: 2.6 });
      [[140, 84], [188, 76], [238, 84], [164, 116], [216, 118], [268, 110]].forEach(function (q) {
        s += H.circ(q[0], q[1], 5, { fill: C.softC, stroke: C.c, w: 1.6 });
      });
      /* مجسات فمية متفرعة */
      for (i = 0; i < 5; i++) {
        var a = 150 + i * 24;
        s += feather(H, 96, 104, 40, a, C.b);
      }
      s += H.circ(98, 104, 9, { fill: C.e });
      s += lead(H, 66, 84, 62, 52, "مجسات فمية", "Oral tentacles", C.b);
      /* أشجار تنفسية */
      s += H.path("M292 104 q-40-6-64 8 M292 112 q-38 14-62 8", { stroke: C.f, w: 3 });
      s += feather(H, 240, 108, 34, -140, C.f) + feather(H, 240, 118, 34, 150, C.f);
      s += H.circ(300, 108, 7, { fill: C.d });
      s += lead(H, 240, 96, 232, 52, "أشجار تنفسية", "Respiratory trees", C.f);
      s += lead(H, 300, 112, 318, 144, "مذرق", "Cloaca", C.d);
      for (i = 0; i < 7; i++) {
        var x = 122 + i * 27;
        s += H.line(x, 132, x, 148, { stroke: C.b, w: 4.6 });
        s += H.ell(x, 151, 6, 3.6, { fill: C.b });
      }
      s += lab(H, 196, 168, "أقدام بطنية، بلا أشواك", "Ventral tube feet, no spines", { fill: C.b, size: 12 });
      /* زنبقة البحر */
      s += panel(H, 10, 190, 340, 196, C.softD);
      s += heading(H, 180, 216, "زنبقة البحر", "Crinoid", C.d);
      for (i = 0; i < 7; i++) {
        var a2 = -160 + i * 23;
        s += feather(H, 180, 300, 78, a2, C.d);
      }
      s += H.path("M146 300 h68 l-12 34 h-44z", { fill: C.soft, stroke: C.a, w: 2.6 });
      s += H.circ(164, 296, 7, { fill: C.e }) + H.circ(198, 296, 7, { fill: C.c });
      s += lead(H, 164, 292, 92, 288, "فم", "Mouth", C.e);
      s += lead(H, 198, 292, 272, 288, "شرج", "Anus", C.c);
      s += lab(H, 180, 322, "كأس", "Calyx", { fill: C.a, weight: 800, size: 12.5 });
      for (i = 0; i < 4; i++) s += H.rect(170, 336 + i * 11, 20, 9, { rx: 4, fill: C.softD, stroke: C.d, w: 1.8 });
      s += H.path("M128 384 q52-12 104 0 v8 h-104z", { fill: C.softC, stroke: C.c, w: 2 });
      s += lead(H, 186, 356, 268, 352, "ساق تثبيت", "Stalk", C.d);
      s += lead(H, 128, 262, 82, 240, "أذرع ريشية", "Feathery arms", C.d);
      [[96, 300], [264, 300], [120, 330], [244, 332]].forEach(function (q) {
        s += H.circ(q[0], q[1], 3.4, { fill: C.b });
      });
      return W(H, 398, s, "خيار بحر بمجسات فمية وزنبقة بحر بأذرع ريشية",
        H.stats([["أعلى", "فم وشرج الزنبقة", "crinoid mouth + anus up"], ["حرة", "نجمة الريش تسبح", "feather star swims"]]) +
        H.warn("فم خيار البحر في الطرف، لا أسفل", "Cucumber mouth at the end"));
    }
  });
})();

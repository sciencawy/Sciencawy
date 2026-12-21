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
      return '<figure class="vd-fig"><img src="' + esc(im.src) + '" alt="' +
        esc(im.alt || im.caption || "") + '" loading="lazy" decoding="async">' +
        "<figcaption>" + esc(captionAr ? t(captionAr, captionEn) : (im.caption || "")) +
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
  window.SciencawyVisuals = {
    H: H,
    register: function (course, map) { registry[course] = map; },
    render: function (course, lesson) {
      var fn = (registry[course] || {})[lesson.id];
      if (!fn) return null;
      try { return fn(H, lesson); } catch (e) { return null; }
    }
  };
})();

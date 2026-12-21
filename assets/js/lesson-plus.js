/* ساينساوي — تكبير صور الدروس ملء الشاشة مع تعليقها */
(function () {
  "use strict";
  var S = window.Sciencawy;
  var overlay = null;
  function close() {
    if (overlay) { overlay.remove(); overlay = null; document.body.style.overflow = ""; }
  }
  function open(img) {
    close();
    var figure = img.closest("figure");
    var caption = figure ? (figure.querySelector("figcaption") || {}).textContent || "" : img.alt || "";
    overlay = document.createElement("div");
    overlay.className = "vd-lightbox";
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.setAttribute("aria-label", S.t("صورة مكبرة", "Enlarged image"));
    overlay.innerHTML = '<button type="button" class="vd-lightbox-close" aria-label="' +
      S.escapeHtml(S.t("إغلاق", "Close")) + '">✕</button>' +
      '<img src="' + S.escapeHtml(img.currentSrc || img.src) + '" alt="' +
      S.escapeHtml(img.alt || "") + '">' +
      (caption ? "<p>" + S.escapeHtml(caption) + "</p>" : "");
    document.body.appendChild(overlay);
    document.body.style.overflow = "hidden";
    overlay.querySelector(".vd-lightbox-close").focus();
    overlay.addEventListener("click", function (event) {
      if (event.target === overlay || event.target.closest(".vd-lightbox-close")) close();
    });
  }
  document.addEventListener("click", function (event) {
    var img = event.target.closest(".lesson-figure img, .vd-fig img");
    if (img) open(img);
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") close();
  });
})();

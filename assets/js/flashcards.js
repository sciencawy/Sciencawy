(function () {
  "use strict";
  var S = window.Sciencawy;
  var empty = document.querySelector("[data-flash-empty]");
  var wrap = document.querySelector("[data-flashcards]");
  function renderCards(rows) {
    if (!rows.length) return;
    empty.hidden = true;
    var index = 0, flipped = false;
    function render() {
      var card = rows[index];
      wrap.innerHTML =
        '<div class="flashcard" role="button" tabindex="0" aria-label="اقلب البطاقة">' +
        '<span class="tag">بطاقة ' + (index + 1) + " من " + rows.length + "</span>" +
        "<h2 style='margin-top:18px'>" + S.escapeHtml(flipped ? card.back : card.front) + "</h2>" +
        "<p>" + (flipped ? "اضغط علشان ترجع للوجه الأول" : "اضغط علشان تشوف الإجابة") + "</p></div>" +
        '<div class="hero-actions" style="justify-content:center">' +
        '<button class="btn btn-secondary" type="button" data-prev>اللي قبلها</button>' +
        '<button class="btn btn-primary" type="button" data-known>عرفتها</button>' +
        '<button class="btn btn-secondary" type="button" data-next>اللي بعدها</button></div>';
      var el = wrap.querySelector(".flashcard");
      el.addEventListener("click", function () { flipped = !flipped; render(); });
      el.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flipped = !flipped; render(); }
      });
      wrap.querySelector("[data-prev]").addEventListener("click", function () {
        index = (index - 1 + rows.length) % rows.length; flipped = false; render();
      });
      wrap.querySelector("[data-next]").addEventListener("click", function () {
        index = (index + 1) % rows.length; flipped = false; render();
      });
      wrap.querySelector("[data-known]").addEventListener("click", function () {
        var known = [];
        try { known = JSON.parse(localStorage.getItem("sciencawy_known_cards") || "[]"); } catch (e) {}
        if (known.indexOf(card.id) === -1) known.push(card.id);
        localStorage.setItem("sciencawy_known_cards", JSON.stringify(known));
        index = (index + 1) % rows.length; flipped = false; render();
      });
    }
    render();
  }
  S.loadLocalCourse().then(function (data) { renderCards(data.flashcards); })
    .catch(function () {
      if (!S.supabaseReady) { S.showNotice("مش قادرين نحمّل البطاقات دلوقتي."); return; }
      S.supabaseSelect("flashcards", "select=id,front,back&status=eq.published&order=created_at.asc&limit=100")
        .then(renderCards).catch(function () {});
    });
})();

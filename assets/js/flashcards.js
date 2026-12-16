(function () {
  "use strict";
  var S = window.Sciencawy;
  var empty = document.querySelector("[data-flash-empty]");
  var wrap = document.querySelector("[data-flashcards]");
  var rows = [];
  var index = 0, flipped = false;

  function knownIds() {
    try { return JSON.parse(localStorage.getItem("sciencawy_known_cards") || "[]"); }
    catch (e) { return []; }
  }
  function render() {
    if (!rows.length) return;
    empty.hidden = true;
    var card = rows[index];
    var known = knownIds();
    wrap.innerHTML =
      '<p class="form-status" style="text-align:center">' + S.t(
        "عرفت " + known.length + " من " + rows.length + " بطاقة على هذا الجهاز.",
        "You know " + known.length + " of " + rows.length + " flashcards on this device.") + "</p>" +
      '<div class="flashcard" role="button" tabindex="0" aria-label="' +
      S.t("اقلب البطاقة", "Flip the card") + '">' +
      '<span class="tag">' + S.t("بطاقة " + (index + 1) + " من " + rows.length,
                                 "Card " + (index + 1) + " of " + rows.length) + "</span>" +
      "<h2 style='margin-top:18px'>" + S.escapeHtml(flipped ? card.back : card.front) + "</h2>" +
      "<p>" + (flipped
        ? S.t("اضغط علشان ترجع للوجه الأول", "Click to go back to the front")
        : S.t("اضغط علشان تشوف الإجابة", "Click to see the answer")) + "</p></div>" +
      '<div class="hero-actions" style="justify-content:center">' +
      '<button class="btn btn-secondary" type="button" data-prev>' + S.t("اللي قبلها", "Previous") + "</button>" +
      '<button class="btn btn-primary" type="button" data-known>' + S.t("عرفتها", "I knew it") + "</button>" +
      '<button class="btn btn-secondary" type="button" data-next>' + S.t("اللي بعدها", "Next") + "</button></div>";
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
      var knownNow = knownIds();
      if (knownNow.indexOf(card.id) === -1) knownNow.push(card.id);
      localStorage.setItem("sciencawy_known_cards", JSON.stringify(knownNow));
      index = (index + 1) % rows.length; flipped = false; render();
    });
  }
  function load() {
    S.loadLocalCourse().then(function (data) {
      rows = data.flashcards;
      if (index >= rows.length) index = 0;
      render();
    }).catch(function () {
      if (!S.supabaseReady) {
        S.showNotice(S.t("مش قادرين نحمّل البطاقات دلوقتي.",
                         "We could not load the flashcards right now."));
        return;
      }
      S.supabaseSelect("flashcards", "select=id,front,back&status=eq.published&order=created_at.asc")
        .then(function (data) { rows = data; render(); }).catch(function () {});
    });
  }
  load();
  document.addEventListener("sciencawy:langchange", load);
})();

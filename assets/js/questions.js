(function () {
  "use strict";
  var S = window.Sciencawy;
  var empty = document.querySelector("[data-quiz-empty]");
  var wrap = document.querySelector("[data-quiz]");
  if (!S.supabaseReady) {
    S.showNotice("بنك الأسئلة هيتفعّل بعد ضبط الاتصال وإدخال أول مقرر ومراجعة أسئلته.");
    return;
  }
  S.supabaseSelect("questions",
    "select=id,question,choices,correct_index,explanation&status=eq.published&order=created_at.asc&limit=50")
    .then(function (rows) {
      if (!rows.length) return;
      empty.hidden = true;
      var score = 0, answered = 0;
      wrap.innerHTML = rows.map(function (q, qi) {
        var choices = Array.isArray(q.choices) ? q.choices : [];
        return '<article class="card" style="margin-bottom:16px"><h3>' + (qi + 1) + ". " +
          S.escapeHtml(q.question) + '</h3><div class="choice-list">' +
          choices.map(function (choice, ci) {
            return '<button type="button" class="choice" data-q="' + qi + '" data-c="' + ci + '">' +
              S.escapeHtml(choice) + "</button>";
          }).join("") + '</div><p class="form-status" data-feedback="' + qi + '"></p></article>';
      }).join("") + '<p class="form-status" data-score></p>';

      wrap.addEventListener("click", function (event) {
        var btn = event.target.closest(".choice");
        if (!btn || btn.disabled) return;
        var qi = Number(btn.dataset.q), ci = Number(btn.dataset.c);
        var q = rows[qi];
        var card = btn.closest(".card");
        card.querySelectorAll(".choice").forEach(function (b) {
          b.disabled = true;
          if (Number(b.dataset.c) === q.correct_index) b.classList.add("correct");
        });
        if (ci !== q.correct_index) btn.classList.add("wrong");
        else score += 1;
        answered += 1;
        card.querySelector("[data-feedback]").textContent =
          (ci === q.correct_index ? "صح. " : "مش صح. ") + (q.explanation || "");
        wrap.querySelector("[data-score]").textContent =
          "نتيجتك لحد دلوقتي: " + score + " من " + answered;
        saveProgress(q.id, ci === q.correct_index);
      });
    })
    .catch(function () {});

  function saveProgress(questionId, correct) {
    var key = "sciencawy_progress";
    var progress = {};
    try { progress = JSON.parse(localStorage.getItem(key) || "{}"); } catch (e) {}
    progress[questionId] = correct;
    localStorage.setItem(key, JSON.stringify(progress));
  }
})();

(function () {
  "use strict";
  var S = window.Sciencawy;
  var empty = document.querySelector("[data-quiz-empty]");
  var wrap = document.querySelector("[data-quiz]");
  var filter = document.querySelector("#quiz-filter");
  var allRows = [];

  function render(rows) {
    var score = 0, answered = 0;
    if (!rows.length) { wrap.innerHTML = ""; empty.hidden = false; return; }
    empty.hidden = true;
    wrap.innerHTML = rows.map(function (q, qi) {
      var tag = q.tag === "exam" ? "على نمط الامتحان" : (q.tag === "pcr" ? "PCR" : q.topic);
      return '<article class="card" style="margin-bottom:16px"><span class="tag">' + S.escapeHtml(tag) + "</span>" +
        "<h3>" + (qi + 1) + ". " + S.escapeHtml(q.question) + '</h3><div class="choice-list">' +
        q.choices.map(function (choice, ci) {
          return '<button type="button" class="choice" data-q="' + qi + '" data-c="' + ci + '">' +
            S.escapeHtml(choice) + "</button>";
        }).join("") + '</div><p class="form-status" data-feedback="' + qi + '"></p></article>';
    }).join("") + '<p class="form-status" data-score></p>';
    wrap.onclick = function (event) {
      var btn = event.target.closest(".choice");
      if (!btn || btn.disabled) return;
      var qi = Number(btn.dataset.q), ci = Number(btn.dataset.c), q = rows[qi];
      var card = btn.closest(".card");
      card.querySelectorAll(".choice").forEach(function (b) {
        b.disabled = true;
        if (Number(b.dataset.c) === q.correctIndex) b.classList.add("correct");
      });
      if (ci !== q.correctIndex) btn.classList.add("wrong"); else score += 1;
      answered += 1;
      card.querySelector("[data-feedback]").textContent =
        (ci === q.correctIndex ? "صح. " : "مش صح. ") + (q.explanation || "");
      wrap.querySelector("[data-score]").textContent = "نتيجتك لحد دلوقتي: " + score + " من " + answered;
      saveProgress(q.id, ci === q.correctIndex);
    };
  }
  function saveProgress(id, correct) {
    var progress = {};
    try { progress = JSON.parse(localStorage.getItem("sciencawy_progress") || "{}"); } catch (e) {}
    progress[id] = correct;
    localStorage.setItem("sciencawy_progress", JSON.stringify(progress));
  }
  if (filter) filter.addEventListener("change", function () {
    render(filter.value === "all" ? allRows : allRows.filter(function (q) { return q.tag === filter.value; }));
  });

  S.loadLocalCourse().then(function (data) {
    allRows = data.questions;
    render(allRows);
  }).catch(function () {
    if (!S.supabaseReady) { S.showNotice("مش قادرين نحمّل بنك الأسئلة دلوقتي."); return; }
    S.supabaseSelect("questions", "select=id,question,choices,correct_index,explanation&status=eq.published&order=created_at.asc&limit=100")
      .then(function (rows) {
        allRows = rows.map(function (q) {
          return { id: q.id, topic: "المقرر", tag: "course", question: q.question, choices: q.choices, correctIndex: q.correct_index, explanation: q.explanation };
        });
        render(allRows);
      }).catch(function () {});
  });
})();

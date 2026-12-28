/* ساينساوي — التدريب الذكي: نقاط الامتحان من البيانات الفعلية + اختبار مستوى */
(function () {
  "use strict";
  var S = window.Sciencawy;
  if (!S) return;
  function esc(x) { return S.escapeHtml(x); }
  var KNOWN = ["molecular-biology", "entomology-2", "invertebrates-2", "plant-physiology-2", "tissue-culture-2", "genetics-2", "vertebrates-2", "bacteriology-2", "physical-chemistry-2", "organic-chemistry-2", "microbial-toxins", "industrial-biotechnology"];
  function slugFromUrl() {
    var slug = new URLSearchParams(location.search).get("slug");
    return KNOWN.indexOf(slug) !== -1 ? slug : null;
  }
  function resolveSlug(attr) { return slugFromUrl() || attr || "molecular-biology"; }
  function isPastExam(q) { return Boolean(q && q.source); }
  function stats(data) {
    var lessons = data.lessons || [], questions = data.questions || [];
    var past = questions.filter(isPastExam);
    var byLesson = {};
    past.forEach(function (q) { byLesson[q.lessonId] = (byLesson[q.lessonId] || 0) + 1; });
    var rows = lessons.map(function (lesson) {
      var count = byLesson[lesson.id] || 0;
      return { id: lesson.id, title: lesson.title, count: count,
        share: past.length ? count / past.length * 100 : 0 };
    }).sort(function (a, b) { return b.count - a.count; });
    var even = lessons.length ? past.length / lessons.length : 0;
    return { total: questions.length, past: past.length, rows: rows,
      focus: rows.filter(function (r) { return r.count >= Math.max(3, even * 1.5); }),
      rare: rows.filter(function (r) { return r.count < even * 0.5; }) };
  }
  function guidanceHtml(data, slug) {
    var st = stats(data);
    if (!st.past) return ""; // مفيش أسئلة فعلية: الجزئية كلها تتشال
    var max = st.rows.length ? st.rows[0].count : 1;
    var bars = st.rows.slice(0, 6).map(function (r) {
      return '<div class="train-bar-row"><a href="course.html?slug=' + esc(slug) + "#lesson-" +
        esc(r.id) + '">' + esc(r.title) + '</a><div class="train-bar" aria-hidden="true"><i style="width:' +
        Math.max(4, Math.round(r.count / max * 100)) + '%"></i></div><strong>' + r.count +
        " (" + r.share.toFixed(1) + "%)</strong></div>";
    }).join("");
    var rare = st.rare.length ? '<p><strong>' + S.t("أقل ظهورًا في المحفوظ:", "Rare in the saved bank:") +
      "</strong> " + st.rare.map(function (r) { return esc(r.title) + " (" + r.count + ")"; }).join("، ") + "</p>" : "";
    var top = st.rows.length && st.rows[0].count ? st.rows[0] : null;
    return '<details class="card train-guidance" data-exam-guidance-card>' +
      '<summary><span class="train-guidance-title">' +
      S.t("نقاط الامتحان من الأسئلة الفعلية", "Exam points from past-exam questions") + "</span>" +
      '<span class="train-guidance-sum"><strong>' + st.past + "</strong> " +
      S.t("سؤالًا فعليًا من أصل " + st.total, "past-exam questions of " + st.total) +
      (top ? " · " + S.t("الأكتر: ", "Top: ") + esc(top.title) + " (" + top.count + ")" : "") +
      '</span><span class="train-guidance-more">' + S.t("التفاصيل", "Details") + "</span></summary>" +
      '<div class="train-guidance-body">' +
      '<p class="form-status">' + S.t(
        "الأرقام دي محسوبة من أسئلة الامتحانات الفعلية الموجودة في بنك المقرر ده بمصدرها، وبتوريك توزيعها على دروسه. دي إرشاد للمذاكرة مش وعد بأسئلة الامتحان الجاي.",
        "These figures are computed from the sourced past-exam questions in this course's bank and show their spread across its lessons. Guidance for studying, not a promise about the next exam.") + "</p>" +
      bars + rare +
      '<div class="hero-actions" style="margin-top:12px">' +
      '<a class="btn btn-primary" href="questions.html?slug=' + esc(slug) + '&source=real-exam">' +
      S.t("اتدرب على الأسئلة الفعلية", "Train on past-exam questions") + "</a>" +
      '<a class="btn btn-secondary" href="exam.html?slug=' + esc(slug) + '&mode=past">' +
      S.t("امتحان مؤقت من الفعلي", "Timed exam from past questions") + "</a></div></div></details>";
  }
  function mountGuidance(el, slug) {
    if (!el) return;
    slug = slug || resolveSlug(null);
    el.dataset.examGuidance = slug;
    var token = (el._guidanceToken = (el._guidanceToken || 0) + 1);
    S.loadLocalCourse(slug).then(function (data) {
      if (el._guidanceToken !== token || el.dataset.examGuidance !== slug) return;
      el.innerHTML = guidanceHtml(data, slug);
    }).catch(function () {
      if (el._guidanceToken === token) el.innerHTML = "";
    });
  }

  /* اختبار مستوى سريع: سؤال لكل درس، والنتيجة تقول ركّز فين وخفف فين */
  function levelQuestions(data) {
    var picked = [];
    (data.lessons || []).forEach(function (lesson, i) {
      var pool = (data.questions || []).filter(function (q) {
        return q.lessonId === lesson.id && q.choices && q.choices.length >= 2 &&
          typeof q.correctIndex === "number";
      });
      if (pool.length) picked.push({ lesson: lesson, q: pool[(i * 11 + 3) % pool.length] });
    });
    return picked.slice(0, 18);
  }
  function mountLevelTest(el, defaultSlug) {
    if (!el) return;
    var slug = resolveSlug(defaultSlug);
    var state = { slug: slug, items: [], answers: {}, done: false };
    function render() {
      var head = '<section class="card train-level"><h3>' +
        S.t("اختبار مستوى سريع قبل المذاكرة", "Quick level test before studying") + "</h3><p>" +
        S.t("سؤال من كل درس. النتيجة هتقولك تركز على إيه وتخفف إيه، وتتغذي بيها خطتك.",
            "One question per lesson. The result tells you what to focus on and what to lighten, and feeds your plan.") + "</p>" +
        '<div class="field"><label for="level-course">' + S.t("المقرر", "Course") +
        '</label><select id="level-course">' +
        [["molecular-biology", S.t("البيولوجيا الجزيئية", "Molecular Biology")],
         ["entomology-2", S.t("علم الحشرات 2", "Entomology 2")],
         ["invertebrates-2", S.t("اللافقاريات 2", "Invertebrates 2")],
         ["plant-physiology-2", S.t("فسيولوجي النبات 2", "Plant Physiology 2")],
         ["tissue-culture-2", S.t("زراعة الأنسجة 2", "Tissue Culture 2")],
         ["genetics-2", S.t("الوراثة 2", "Genetics 2")],
         ["vertebrates-2", S.t("الفقاريات 2", "Vertebrates 2")], ["bacteriology-2", S.t("مدخل علم البكتيريا", "Introduction to Bacteriology")], ["physical-chemistry-2", S.t("الكيمياء الفيزيائية", "Physical Chemistry")], ["organic-chemistry-2", S.t("الكيمياء العضوية الأليفاتية", "Aliphatic Organic Chemistry")], ["microbial-toxins", S.t("السموم الميكروبية", "Microbial Toxins")], ["industrial-biotechnology", S.t("التكنولوجيا الحيوية الصناعية والتخمير", "Industrial Biotechnology and Fermentation")]].map(function (pair) {
          return '<option value="' + pair[0] + '"' + (pair[0] === state.slug ? " selected" : "") +
            ">" + esc(pair[1]) + "</option>";
        }).join("") + "</select></div>";
      if (!state.items.length) {
        el.innerHTML = head + '<button type="button" class="btn btn-primary" data-level-start>' +
          S.t("ابدأ الاختبار", "Start the test") + "</button></section>";
        return;
      }
      if (!state.done) {
        el.innerHTML = head + state.items.map(function (item, i) {
          return '<div class="train-level-q"><p><strong>' + (i + 1) + ". " + esc(item.lesson.title) +
            "</strong><br>" + esc(item.q.question) + '</p><div class="choice-list">' +
            item.q.choices.map(function (choice, ci) {
              return '<button type="button" class="choice' +
                (state.answers[i] === ci ? " selected" : "") + '" data-level-choice="' + i + ":" + ci +
                '" aria-pressed="' + (state.answers[i] === ci) + '">' + esc(choice) + "</button>";
            }).join("") +
            '<button type="button" class="choice' + (state.answers[i] === -1 ? " selected" : "") +
            '" data-level-choice="' + i + ':-1">' + S.t("مش عارف", "I don't know") + "</button></div></div>";
        }).join("") +
        '<p class="form-status">' + S.t(
          "جاوبت " + Object.keys(state.answers).length + " من " + state.items.length,
          "Answered " + Object.keys(state.answers).length + " of " + state.items.length) + "</p>" +
        '<button type="button" class="btn btn-primary" data-level-submit' +
        (Object.keys(state.answers).length < state.items.length ? " disabled" : "") + ">" +
        S.t("شوف نتيجتي", "See my result") + "</button></section>";
        return;
      }
      var focus = [], light = [], correct = 0;
      state.items.forEach(function (item, i) {
        if (state.answers[i] === item.q.correctIndex) { correct += 1; light.push(item.lesson); }
        else focus.push(item.lesson);
      });
      function lessonLinks(list) {
        return list.length ? list.map(function (lesson) {
          return '<li><a href="course.html?slug=' + esc(state.slug) + "#lesson-" + esc(lesson.id) +
            '">' + esc(lesson.title) + "</a></li>";
        }).join("") : "<li>" + S.t("لا شيء", "None") + "</li>";
      }
      el.innerHTML = head + '<p class="train-big"><strong>' + correct + " / " + state.items.length +
        "</strong> " + S.t("إجابة صحيحة", "correct answers") + "</p>" +
        '<div class="train-level-result"><div><h4>🎯 ' + S.t("ركّز على دول", "Focus on these") +
        "</h4><ul>" + lessonLinks(focus) + '</ul></div><div><h4>✓ ' +
        S.t("خفف دول: مراجعة سريعة وأسئلة بس", "Lighten these: quick review and questions only") +
        "</h4><ul>" + lessonLinks(light) + "</ul></div></div>" +
        '<div class="hero-actions"><a class="btn btn-primary" href="plan.html?slug=' + esc(state.slug) +
        '">' + S.t("اعمل خطتي على النتيجة دي", "Build my plan from this result") + "</a>" +
        '<button type="button" class="btn btn-secondary" data-level-restart>' +
        S.t("اختبار جديد", "New test") + "</button></div></section>";
    }
    el.addEventListener("change", function (event) {
      if (event.target.id === "level-course") {
        state = { slug: event.target.value, items: [], answers: {}, done: false };
        render();
      }
    });
    el.addEventListener("click", function (event) {
      if (event.target.closest("[data-level-start]")) {
        S.loadLocalCourse(state.slug).then(function (data) {
          state.items = levelQuestions(data); state.answers = {}; state.done = false; render();
        });
        return;
      }
      var choice = event.target.closest("[data-level-choice]");
      if (choice) {
        var parts = choice.dataset.levelChoice.split(":");
        state.answers[Number(parts[0])] = Number(parts[1]);
        render();
        return;
      }
      if (event.target.closest("[data-level-submit]")) {
        state.done = true;
        var focusIds = [], lightIds = [], correct = 0;
        state.items.forEach(function (item, i) {
          var ok = state.answers[i] === item.q.correctIndex;
          if (ok) { correct += 1; lightIds.push(item.lesson.id); } else focusIds.push(item.lesson.id);
          if (S.mistakes && !ok) S.mistakes.record(state.slug, item.q, false);
        });
        try {
          localStorage.setItem("sciencawy_level_test", JSON.stringify({
            slug: state.slug, at: Date.now(), correct: correct, total: state.items.length,
            focus: focusIds, light: lightIds
          }));
        } catch (e) {}
        render();
        return;
      }
      if (event.target.closest("[data-level-restart]")) {
        state.items = []; state.answers = {}; state.done = false; render();
      }
    });
    render();
  }
  S.training = { isPastExam: isPastExam, stats: stats, guidanceHtml: guidanceHtml,
    mountGuidance: mountGuidance, mountLevelTest: mountLevelTest };
  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-exam-guidance]").forEach(function (el) {
      mountGuidance(el, resolveSlug(el.dataset.examGuidance));
    });
    document.querySelectorAll("[data-level-test]").forEach(function (el) {
      mountLevelTest(el, el.dataset.levelTest);
    });
  });
  document.addEventListener("sciencawy:langchange", function () {
    document.querySelectorAll("[data-exam-guidance]").forEach(function (el) {
      mountGuidance(el, resolveSlug(el.dataset.examGuidance));
    });
    document.querySelectorAll("[data-level-test]").forEach(function (el) {
      mountLevelTest(el, el.dataset.levelTest);
    });
  });
})();

(function () {
  "use strict";
  var S = window.Sciencawy;
  var form = document.querySelector("#ask-form");
  var courseSelect = document.querySelector("#ask-course");
  var hint = document.querySelector("[data-course-hint]");
  var status = document.querySelector("#ask-status");
  var answerBox = document.querySelector("#answer-box");
  var answerText = document.querySelector("#answer-text");
  var answerSources = document.querySelector("#answer-sources");
  var lastAnswer = "", lastQuestion = "", lastCourse = "molecular-biology";

  if (!S.apiReady && hint) {
    hint.textContent = "المساعد يبحث الآن في دروس البيولوجيا الجزيئية المنشورة على الموقع ويذكر مصدره.";
  }
  if (S.supabaseReady) {
    S.supabaseSelect("courses", "select=slug,title&status=eq.published&order=created_at.asc")
      .then(function (rows) {
        rows.filter(function (c) { return c.slug !== "molecular-biology"; }).forEach(function (c) {
          var opt = document.createElement("option");
          opt.value = c.slug; opt.textContent = c.title; courseSelect.appendChild(opt);
        });
      }).catch(function () {});
  }

  function normalize(text) {
    return String(text || "").toLowerCase()
      .replace(/[ً-ٰٟ]/g, "").replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي")
      .replace(/[^a-z0-9\u0600-\u06ff' ]+/g, " ");
  }
  var stop = {"ما":1,"ماذا":1,"كيف":1,"لماذا":1,"هل":1,"في":1,"من":1,"الى":1,"إلى":1,"على":1,"عن":1,"هو":1,"هي":1,"التي":1,"الذي":1,"بين":1,"عند":1,"بعد":1,"قبل":1,"the":1,"what":1,"how":1,"why":1,"is":1,"are":1,"of":1,"in":1,"to":1};
  function tokens(text) {
    return normalize(text).split(/\s+/).filter(function (w) { return w.length > 2 && !stop[w]; });
  }
  function localAnswer(data, question) {
    var qTokens = tokens(question);
    var best = null;
    data.lessons.forEach(function (lesson) {
      var chunks = lesson.sections.map(function (s) { return { heading: s[0], body: s[1] }; });
      chunks.push({ heading: "الخلاصة", body: lesson.summary, weight: 3 });
      chunks.push({ heading: "نقاط مفتاحية", body: lesson.key.join(" "), weight: 4 });
      lesson.quick.forEach(function (q) { chunks.push({ heading: q[0], body: q[1] }); });
      chunks.forEach(function (chunk) {
        var hay = normalize(lesson.title + " " + lesson.keywords + " " + chunk.heading + " " + chunk.body);
        var score = chunk.weight || (chunk.body.length > 140 ? 2 : 0);
        qTokens.forEach(function (t) {
          if (hay.indexOf(t) !== -1) score += t.length > 5 ? 3 : 2;
          if (normalize(lesson.title + " " + lesson.keywords).indexOf(t) !== -1) score += 4;
        });
        if (!best || score > best.score) best = { score: score, lesson: lesson, chunk: chunk };
      });
    });
    if (!best || best.score < 4) return null;
    return {
      answer: best.chunk.body,
      sources: [{ lesson_title: best.lesson.title, document_title: best.lesson.source }]
    };
  }
  function showAnswer(data) {
    lastAnswer = data.answer || "";
    answerText.textContent = lastAnswer;
    var sources = Array.isArray(data.sources) ? data.sources : [];
    answerSources.innerHTML = sources.length ? sources.map(function (s) {
      var label = [s.lesson_title, s.page_number ? "صفحة " + s.page_number : "", s.document_title].filter(Boolean).join(" — ");
      return "<li>" + S.escapeHtml(label || "من محتوى المقرر") + "</li>";
    }).join("") : "<li>مفيش مصدر كافٍ في المقرر للإجابة دي.</li>";
    answerBox.hidden = false;
    status.textContent = "";
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var question = document.querySelector("#ask-question").value.trim();
    lastCourse = courseSelect.value || "molecular-biology";
    lastQuestion = question;
    status.textContent = "بندور في محتوى المقرر…";
    answerBox.hidden = true;
    if (S.apiReady) {
      var headers = { "Content-Type": "application/json" };
      var session = S.session();
      if (session && session.access_token) headers.Authorization = "Bearer " + session.access_token;
      fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/ask", {
        method: "POST", headers: headers,
        body: JSON.stringify({ course_slug: lastCourse, question: question })
      }).then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok) throw new Error(data.detail || "حصلت مشكلة في خدمة المساعد.");
          return data;
        });
      }).then(showAnswer).catch(function (error) {
        status.textContent = error.message || "مش قادرين نوصل لخدمة المساعد دلوقتي.";
      });
      return;
    }
    S.loadLocalCourse().then(function (data) {
      var result = localAnswer(data, question);
      if (!result) {
        showAnswer({
          answer: "مش لاقي إجابة كافية في محتوى مقرر البيولوجيا الجزيئية المنشور هنا. جرّب تسأل بمصطلح من الدرس، أو راجع الدروس في صفحة المقرر.",
          sources: []
        });
        return;
      }
      showAnswer(result);
    }).catch(function () { status.textContent = "مش قادرين نحمّل محتوى المقرر دلوقتي."; });
  });

  var voiceBtn = document.querySelector("#voice-question");
  voiceBtn.addEventListener("click", function () {
    var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { status.textContent = "متصفحك مش بيدعم السؤال بالصوت. اكتب سؤالك بدل كده."; return; }
    var recognition = new Recognition();
    recognition.lang = "ar-EG"; recognition.interimResults = false;
    status.textContent = "اسمعك… اتكلم دلوقتي.";
    recognition.onresult = function (event) {
      document.querySelector("#ask-question").value = event.results[0][0].transcript;
      status.textContent = "سمعتك. راجع السؤال واضغط «اسأل المساعد».";
    };
    recognition.onerror = function () { status.textContent = "مش قادرين نسمعك دلوقتي. جرّب تكتب السؤال."; };
    recognition.start();
  });
  document.querySelector("#listen-answer").addEventListener("click", function () {
    if (lastAnswer && !S.speak(lastAnswer)) status.textContent = "متصفحك مش بيدعم سماع الشرح صوتيًا.";
  });
  document.querySelector("#stop-listening").addEventListener("click", function () {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  });
  document.querySelector("#report-error").addEventListener("click", function () {
    var reportStatus = document.querySelector("#report-status");
    var summary = "بلاغ عن خطأ في مساعد ساينساوي\nالمقرر: " + lastCourse + "\nالسؤال: " + lastQuestion + "\nالإجابة: " + lastAnswer;
    if (S.apiReady) {
      fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/error-reports", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course_slug: lastCourse, question: lastQuestion, answer: lastAnswer })
      }).then(function (r) {
        reportStatus.textContent = r.ok ? "وصلنا بلاغك، شكرًا." : "مش قادرين نبعت البلاغ دلوقتي.";
      }).catch(function () { S.copyText(summary, reportStatus); });
    } else S.copyText(summary, reportStatus);
  });
})();

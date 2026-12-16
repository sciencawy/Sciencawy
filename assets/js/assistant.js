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
  var lastAnswer = "";
  var lastQuestion = "";
  var lastCourse = "";

  if (!S.apiReady) {
    S.showNotice("مساعد المذاكرة لسه مش متصل بالخدمة. هيتفعّل بعد نشر خدمة المساعد وإدخال أول مقرر ومراجعته.");
  }
  if (S.supabaseReady) {
    S.supabaseSelect("courses", "select=slug,title&status=eq.published&order=created_at.asc")
      .then(function (rows) {
        rows.forEach(function (c) {
          var opt = document.createElement("option");
          opt.value = c.slug;
          opt.textContent = c.title;
          courseSelect.appendChild(opt);
        });
        if (rows.length && hint) hint.textContent = "اختر المقرر اللي سؤالك منه.";
      })
      .catch(function () {});
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var question = document.querySelector("#ask-question").value.trim();
    lastCourse = courseSelect.value;
    lastQuestion = question;
    if (!S.apiReady) {
      status.textContent = "المساعد لسه مش متفعّل: خدمة المساعد مش منشورة أو إعداداتها مش مضبوطة بعد.";
      return;
    }
    if (!lastCourse) {
      status.textContent = "اختر مقررًا منشورًا الأول. لسه مفيش مقررات منشورة.";
      return;
    }
    status.textContent = "بندور في محتوى المقرر…";
    answerBox.hidden = true;
    var headers = { "Content-Type": "application/json" };
    var session = S.session();
    if (session && session.access_token) headers.Authorization = "Bearer " + session.access_token;
    fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/ask", {
      method: "POST",
      headers: headers,
      body: JSON.stringify({ course_slug: lastCourse, question: question })
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok) throw new Error(data.detail || "حصلت مشكلة في خدمة المساعد.");
          return data;
        });
      })
      .then(function (data) {
        lastAnswer = data.answer || "";
        answerText.textContent = lastAnswer;
        var sources = Array.isArray(data.sources) ? data.sources : [];
        answerSources.innerHTML = sources.length
          ? sources.map(function (s) {
              var label = [s.lesson_title, s.page_number ? "صفحة " + s.page_number : "", s.document_title]
                .filter(Boolean).join(" — ");
              return "<li>" + S.escapeHtml(label || "من محتوى المقرر") + "</li>";
            }).join("")
          : "<li>مفيش مصدر كافٍ في المقرر للإجابة دي.</li>";
        answerBox.hidden = false;
        status.textContent = "";
      })
      .catch(function (error) {
        status.textContent = error.message || "مش قادرين نوصل لخدمة المساعد دلوقتي.";
      });
  });

  // سؤال صوتي بالمتصفح، وWhisper في الـBackend بديل لاحق عند الحاجة
  var voiceBtn = document.querySelector("#voice-question");
  voiceBtn.addEventListener("click", function () {
    var Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      status.textContent = "متصفحك مش بيدعم السؤال بالصوت. اكتب سؤالك بدل كده.";
      return;
    }
    var recognition = new Recognition();
    recognition.lang = "ar-EG";
    recognition.interimResults = false;
    status.textContent = "اسمعك… اتكلم دلوقتي.";
    recognition.onresult = function (event) {
      document.querySelector("#ask-question").value = event.results[0][0].transcript;
      status.textContent = "سمعتك. راجع السؤال واضغط «اسأل المساعد».";
    };
    recognition.onerror = function () {
      status.textContent = "مش قادرين نسمعك دلوقتي. جرّب تكتب السؤال.";
    };
    recognition.start();
  });

  document.querySelector("#listen-answer").addEventListener("click", function () {
    if (!lastAnswer) return;
    if (!("speechSynthesis" in window)) {
      status.textContent = "متصفحك مش بيدعم سماع الشرح صوتيًا.";
      return;
    }
    speechSynthesis.cancel();
    var utterance = new SpeechSynthesisUtterance(lastAnswer);
    utterance.lang = "ar-EG";
    var arabicVoice = speechSynthesis.getVoices().filter(function (v) {
      return v.lang && v.lang.toLowerCase().indexOf("ar") === 0;
    })[0];
    if (arabicVoice) utterance.voice = arabicVoice;
    speechSynthesis.speak(utterance);
  });
  document.querySelector("#stop-listening").addEventListener("click", function () {
    if ("speechSynthesis" in window) speechSynthesis.cancel();
  });

  document.querySelector("#report-error").addEventListener("click", function () {
    var reportStatus = document.querySelector("#report-status");
    var summary = "بلاغ عن خطأ في مساعد ساينساوي\nالمقرر: " + lastCourse +
      "\nالسؤال: " + lastQuestion + "\nالإجابة: " + lastAnswer;
    if (S.apiReady) {
      fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/error-reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ course_slug: lastCourse, question: lastQuestion, answer: lastAnswer })
      }).then(function (r) {
        reportStatus.textContent = r.ok ? "وصلنا بلاغك، شكرًا." : "مش قادرين نبعت البلاغ دلوقتي.";
      }).catch(function () { S.copyText(summary, reportStatus); });
    } else {
      S.copyText(summary, reportStatus);
    }
  });
})();

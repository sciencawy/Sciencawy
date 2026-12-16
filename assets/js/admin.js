(function () {
  "use strict";
  var S = window.Sciencawy;
  var form = document.querySelector("#ingest-form");
  var status = document.querySelector("#ingest-status");
  var result = document.querySelector("#ingest-result");

  if (!S.apiReady) {
    S.showNotice("خدمة إدخال المقررات لسه مش متصلة. الصفحة جاهزة، لكن الرفع هيشتغل بعد نشر خدمة الإدخال وضبط عنوانها.");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!S.apiReady) {
      status.textContent = "مش قادرين نرفع دلوقتي: خدمة الإدخال مش منشورة أو عنوانها مش مضبوط في الإعدادات.";
      return;
    }
    var data = new FormData(form);
    var adminKey = String(data.get("admin_key") || "");
    data.delete("admin_key");
    data.delete("rights");
    status.textContent = "بنرفع المادة ونعالجها… ده ممكن ياخد وقت حسب حجم الملفات.";
    result.hidden = true;
    fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/ingest", {
      method: "POST",
      headers: { "X-Admin-Key": adminKey },
      body: data
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok) throw new Error(data.detail || "حصلت مشكلة أثناء معالجة المادة.");
          return data;
        });
      })
      .then(function (data) {
        status.textContent = "اتعالجت المادة واتحفظت كمسودة للمراجعة. لسه مش منشورة للطلاب.";
        result.hidden = false;
        result.textContent = JSON.stringify(data, null, 2);
      })
      .catch(function (error) { status.textContent = error.message; });
  });
})();

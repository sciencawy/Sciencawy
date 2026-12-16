(function () {
  "use strict";
  var S = window.Sciencawy;
  var form = document.querySelector("#ingest-form");
  var status = document.querySelector("#ingest-status");
  var result = document.querySelector("#ingest-result");

  if (!S.apiReady) {
    S.showNotice(S.t("خدمة إدخال المقررات لسه مش متصلة. الصفحة جاهزة، لكن الرفع هيشتغل بعد نشر خدمة الإدخال وضبط عنوانها.", "The course ingestion service is not connected yet. This page is ready, but uploading will work after the service is deployed and its address is set."));
  }

  document.addEventListener("sciencawy:langchange", function () {
    if (!S.apiReady) {
      S.showNotice(S.t("خدمة إدخال المقررات لسه مش متصلة. الصفحة جاهزة، لكن الرفع هيشتغل بعد نشر خدمة الإدخال وضبط عنوانها.",
                       "The course ingestion service is not connected yet. This page is ready, but uploading will work after the service is deployed and its address is set."));
    }
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!S.apiReady) {
      status.textContent = S.t("مش قادرين نرفع دلوقتي: خدمة الإدخال مش منشورة أو عنوانها مش مضبوط في الإعدادات.", "We cannot upload right now: the ingestion service is not deployed or its address is not set in the configuration.");
      return;
    }
    var data = new FormData(form);
    var adminKey = String(data.get("admin_key") || "");
    data.delete("admin_key");
    data.delete("rights");
    status.textContent = S.t("بنرفع المادة ونعالجها… ده ممكن ياخد وقت حسب حجم الملفات.", "Uploading and processing the material… this may take a while depending on file size.");
    result.hidden = true;
    fetch(S.config.API_BASE_URL.replace(/\/$/, "") + "/ingest", {
      method: "POST",
      headers: { "X-Admin-Key": adminKey },
      body: data
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok) throw new Error(data.detail || S.t("حصلت مشكلة أثناء معالجة المادة.", "Something went wrong while processing the material."));
          return data;
        });
      })
      .then(function (data) {
        status.textContent = S.t("اتعالجت المادة واتحفظت كمسودة للمراجعة. لسه مش منشورة للطلاب.", "The material was processed and saved as a draft for review. It is not published to students yet.");
        result.hidden = false;
        result.textContent = JSON.stringify(data, null, 2);
      })
      .catch(function (error) { status.textContent = error.message; });
  });
})();

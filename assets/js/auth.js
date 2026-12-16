(function () {
  "use strict";
  var S = window.Sciencawy;
  var form = document.querySelector("#auth-form");
  var status = document.querySelector("#auth-status");
  var logoutBtn = document.querySelector("#logout");
  var action = "login";

  if (!S.supabaseReady) {
    S.showNotice("تسجيل الدخول لسه مش متفعّل: خدمة الحسابات مش مضبوطة بعد.");
  }
  if (S.session()) {
    status.textContent = "إنت مسجل دخولك بالفعل.";
    logoutBtn.hidden = false;
  }
  form.querySelectorAll("[data-auth-action]").forEach(function (btn) {
    btn.addEventListener("click", function () { action = btn.dataset.authAction; });
  });
  logoutBtn.addEventListener("click", function () {
    S.saveSession(null);
    logoutBtn.hidden = true;
    status.textContent = "اتسجل خروجك.";
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!S.supabaseReady) {
      status.textContent = "تسجيل الدخول لسه مش متفعّل. جرّب تاني بعد إطلاق الحسابات.";
      return;
    }
    var data = new FormData(form);
    var email = String(data.get("email") || "").trim();
    var password = String(data.get("password") || "");
    var name = String(data.get("name") || "").trim();
    var base = S.config.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1";
    var url = action === "signup" ? base + "/signup" : base + "/token?grant_type=password";
    var body = action === "signup"
      ? { email: email, password: password, data: { full_name: name } }
      : { email: email, password: password };
    status.textContent = "لحظة…";
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: S.config.SUPABASE_ANON_KEY },
      body: JSON.stringify(body)
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok) throw new Error(data.msg || data.error_description || "بيانات الدخول مش صحيحة.");
          return data;
        });
      })
      .then(function (data) {
        if (data.access_token) {
          S.saveSession({ access_token: data.access_token, refresh_token: data.refresh_token, user: data.user });
          logoutBtn.hidden = false;
          status.textContent = action === "signup" ? "اتعمل حسابك واتسجل دخولك." : "أهلًا بيك، اتسجل دخولك.";
        } else {
          status.textContent = "اتعمل الحساب. أكّد بريدك الإلكتروني لو وصلك رابط تأكيد، وبعدين سجل دخولك.";
        }
      })
      .catch(function (error) { status.textContent = error.message; });
  });
})();

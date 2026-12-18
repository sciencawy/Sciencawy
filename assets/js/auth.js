(function () {
  "use strict";
  var S = window.Sciencawy;
  var form = document.querySelector("#auth-form");
  var status = document.querySelector("#auth-status");
  var logoutBtn = document.querySelector("#logout");
  var action = "login";

  if (!S.supabaseReady) {
    S.showNotice(S.t("تسجيل الدخول لسه مش متفعّل: خدمة الحسابات مش مضبوطة بعد.", "Login is not enabled yet: the accounts service is not set up."));
  }
  if (S.session()) {
    status.textContent = S.t("إنت مسجل دخولك بالفعل.", "You are already logged in.");
    logoutBtn.hidden = false;
    // جلسة قديمة مرفوضة ما تفضلش باينة كأنها دخول صالح.
    if (S.refreshSession) {
      S.refreshSession().then(function (session) {
        if (!session) {
          logoutBtn.hidden = true;
          status.textContent = S.t("سجّل دخولك الأول علشان تستخدم المساعد الذكي.",
                                   "Log in first to use the smart assistant.");
        }
      }).catch(function () { /* خطأ شبكة: سيب الحالة كما هي */ });
    }
  }
  form.querySelectorAll("[data-auth-action]").forEach(function (btn) {
    btn.addEventListener("click", function () { action = btn.dataset.authAction; });
  });
  logoutBtn.addEventListener("click", function () {
    S.saveSession(null);
    logoutBtn.hidden = true;
    status.textContent = S.t("اتسجل خروجك.", "You have been logged out.");
  });

  document.addEventListener("sciencawy:langchange", function () {
    if (!S.supabaseReady) {
      S.showNotice(S.t("تسجيل الدخول لسه مش متفعّل: خدمة الحسابات مش مضبوطة بعد.",
                       "Login is not enabled yet: the accounts service is not set up."));
    }
  });
  form.addEventListener("submit", function (event) {
    event.preventDefault();
    if (!S.supabaseReady) {
      status.textContent = S.t("تسجيل الدخول لسه مش متفعّل. جرّب تاني بعد إطلاق الحسابات.", "Login is not enabled yet. Try again after accounts launch.");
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
    status.textContent = S.t("لحظة…", "One moment…");
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: S.config.SUPABASE_ANON_KEY },
      body: JSON.stringify(body)
    })
      .then(function (r) {
        return r.json().catch(function () { return {}; }).then(function (data) {
          if (!r.ok) throw new Error(data.msg || data.error_description || S.t("بيانات الدخول مش صحيحة.", "Incorrect login details."));
          return data;
        });
      })
      .then(function (data) {
        if (data.access_token) {
          S.saveSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            user: data.user,
            expires_at: data.expires_at ||
              (data.expires_in ? Math.floor(Date.now() / 1000) + Number(data.expires_in) : null)
          });
          logoutBtn.hidden = false;
          status.textContent = action === "signup" ? S.t("اتعمل حسابك واتسجل دخولك.", "Your account was created and you are logged in.") : S.t("أهلًا بيك، اتسجل دخولك.", "Welcome, you are logged in.");
        } else {
          status.textContent = S.t("اتعمل الحساب. أكّد بريدك الإلكتروني لو وصلك رابط تأكيد، وبعدين سجل دخولك.", "Account created. Confirm your email if you received a confirmation link, then log in.");
        }
      })
      .catch(function (error) { status.textContent = error.message; });
  });
})();

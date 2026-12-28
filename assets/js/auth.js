(function () {
  "use strict";
  var S = window.Sciencawy;
  var G = window.SciencawyGuard || {};
  var form = document.querySelector("#auth-form");
  var status = document.querySelector("#auth-status");
  var logoutBtn = document.querySelector("#logout");
  var googleBtn = document.querySelector("#google-login");
  var accountActions = document.querySelector("#account-actions");
  var adminLink = document.querySelector("#admin-link");
  var action = "login";

  var returnTo = null;
  try {
    var rawReturn = new URLSearchParams(window.location.search).get("return");
    if (rawReturn && G.safeReturn) returnTo = G.safeReturn(rawReturn);
  } catch (e) { returnTo = null; }

  function loginFirstMessage() {
    return S.t("سجّل دخولك الأول علشان تدخل على المادة، وبعد الدخول هنرجّعك لنفس الصفحة اللي كنت رايحها.",
               "Log in first to open the course, and we will take you back to the page you were heading to.");
  }
  function profileUrl() {
    return "profile.html" + (returnTo ? "?return=" + encodeURIComponent(returnTo) : "");
  }
  function showAccountActions(session) {
    if (!accountActions) return;
    accountActions.hidden = !session;
    if (adminLink) {
      adminLink.hidden = !(session && session.user && G.isAdminEmail &&
        G.isAdminEmail(session.user.email));
    }
  }

  // بعد أي دخول ناجح: الأدمن يروح لوجهته، والطالب الناقص بياناته يكملها
  // الأول، والمكتمل يرجع لصفحته أو للمقررات.
  function afterLogin(session, message) {
    logoutBtn.hidden = false;
    showAccountActions(session);
    if (message) status.textContent = message;
    var user = (session && session.user) || {};
    if (!(G.isAdminEmail && G.isAdminEmail(user.email)) &&
        !(G.isGoogleUser && G.isGoogleUser(user))) {
      status.textContent = S.t(
        "قبل ما تملأ بياناتك وتدخل المقررات لازم تسجل دخولك بحساب جوجل. اضغط زر تسجيل الدخول بحساب جوجل فوق.",
        "Before completing your profile and opening courses, sign in with your Google account using the Google button above.");
      return;
    }
    if (G.isAdminEmail && G.isAdminEmail(user.email)) {
      window.location.replace(returnTo || "admin.html");
      return;
    }
    var local = G.cachedProfile ? G.cachedProfile(user.id) : null;
    if (G.isProfileComplete && G.isProfileComplete(local)) {
      window.location.replace(returnTo || "courses.html");
      return;
    }
    if (!user.id || !S.supabaseReady) {
      window.location.replace(profileUrl());
      return;
    }
    status.textContent = S.t("لحظة، بنراجع بياناتك…", "One moment, checking your profile…");
    var fields = (G.requiredProfileFields || []).concat([
      "id", "email", "full_name", "cohort", "university_other", "faculty_other",
      "academic_year_other", "department_other", "program_type_other", "how_heard_other", "profile_completed_at"
    ]).join(",");
    fetch(S.config.SUPABASE_URL.replace(/\/$/, "") +
      "/rest/v1/profiles?id=eq." + encodeURIComponent(user.id) +
      "&select=" + encodeURIComponent(fields), {
      headers: { apikey: S.config.SUPABASE_ANON_KEY, Authorization: "Bearer " + session.access_token }
    }).then(function (r) {
      return r.json().catch(function () { return null; }).then(function (rows) {
        var remote = r.ok && Array.isArray(rows) ? rows[0] : null;
        if (remote && G.isProfileComplete && G.isProfileComplete(remote)) {
          if (G.writeProfileCache) G.writeProfileCache(user.id, remote, true);
          window.location.replace(returnTo || "courses.html");
          return;
        }
        if (remote && G.writeProfileCache) G.writeProfileCache(user.id, remote, true);
        window.location.replace(profileUrl());
      });
    }).catch(function () {
      window.location.replace(profileUrl());
    });
  }

  // رجوع جوجل OAuth: Supabase بيرجع التوكنات في #hash (implicit flow).
  function handleOAuthCallback() {
    var hash = window.location.hash || "";
    var query = new URLSearchParams(window.location.search);
    var errorText = query.get("error_description") || query.get("error");
    if (hash.length > 1) {
      var hp = new URLSearchParams(hash.slice(1));
      errorText = hp.get("error_description") || hp.get("error") || errorText;
      var accessToken = hp.get("access_token");
      if (accessToken) {
        status.textContent = S.t("تم الدخول بجوجل، لحظة…", "Signed in with Google, one moment…");
        var expiresAt = Number(hp.get("expires_at") || 0) ||
          (hp.get("expires_in") ? Math.floor(Date.now() / 1000) + Number(hp.get("expires_in")) : null);
        return fetch(S.config.SUPABASE_URL.replace(/\/$/, "") + "/auth/v1/user", {
          headers: { apikey: S.config.SUPABASE_ANON_KEY, Authorization: "Bearer " + accessToken }
        }).then(function (r) {
          return r.json().catch(function () { return {}; }).then(function (user) {
            if (!r.ok || !user.id) throw new Error("oauth-user");
            var session = {
              access_token: accessToken,
              refresh_token: hp.get("refresh_token"),
              user: user,
              expires_at: expiresAt
            };
            S.saveSession(session);
            try {
              window.history.replaceState(null, "", window.location.pathname + window.location.search);
            } catch (e) {}
            afterLogin(session, S.t("أهلًا بيك، اتسجل دخولك بجوجل.",
                                     "Welcome, you are logged in with Google."));
          });
        }).catch(function () {
          status.textContent = S.t("الدخول بجوجل ما كملش. جرّب تاني.",
                                    "Google sign-in did not complete. Please try again.");
        });
      }
    }
    if (errorText) {
      status.textContent = S.t(
        "الدخول بجوجل لسه مش مفعّل من خدمة الحسابات، والتفعيل واقف على إعداد مزوّد جوجل من الإدارة.",
        "Google sign-in is not enabled yet in the accounts service; activation depends on the admin configuring the Google provider.");
      try {
        window.history.replaceState(null, "", window.location.pathname +
          (returnTo ? "?return=" + encodeURIComponent(returnTo) : ""));
      } catch (e) {}
    }
    return null;
  }

  if (!S.supabaseReady) {
    S.showNotice(S.t("تسجيل الدخول لسه مش متفعّل: خدمة الحسابات مش مضبوطة بعد.", "Login is not enabled yet: the accounts service is not set up."));
  }

  var oauthHandled = handleOAuthCallback();

  if (!oauthHandled && S.session()) {
    status.textContent = S.t("إنت مسجل دخولك بالفعل.", "You are already logged in.");
    logoutBtn.hidden = false;
    showAccountActions(S.session());
    if (S.refreshSession) {
      S.refreshSession().then(function (session) {
        if (!session) {
          logoutBtn.hidden = true;
          showAccountActions(null);
          status.textContent = returnTo ? loginFirstMessage()
            : S.t("سجّل دخولك الأول علشان تستخدم المساعد الذكي.",
                  "Log in first to use the smart assistant.");
        } else if (returnTo) {
          afterLogin(session, null);
        }
      }).catch(function () {
        if (returnTo) afterLogin(S.session(), null);
      });
    } else if (returnTo) {
      afterLogin(S.session(), null);
    }
  }
  if (!oauthHandled && !S.session() && returnTo &&
      !status.textContent) {
    status.textContent = loginFirstMessage();
  }

  form.querySelectorAll("[data-auth-action]").forEach(function (btn) {
    btn.addEventListener("click", function () { action = btn.dataset.authAction; });
  });
  logoutBtn.addEventListener("click", function () {
    S.saveSession(null);
    logoutBtn.hidden = true;
    showAccountActions(null);
    status.textContent = S.t("اتسجل خروجك.", "You have been logged out.");
  });

  if (googleBtn) {
    googleBtn.addEventListener("click", function () {
      if (!S.supabaseReady) {
        status.textContent = S.t("تسجيل الدخول لسه مش متفعّل. جرّب تاني بعد إطلاق الحسابات.",
                                  "Login is not enabled yet. Try again after accounts launch.");
        return;
      }
      // redirect_to لازم يكون ضمن Redirect URLs المسموحة في لوحة Supabase،
      // ومزوّد Google لازم يكون مفعّلًا هناك ببيانات Google Cloud.
      var redirectTo = window.location.origin + window.location.pathname +
        (returnTo ? "?return=" + encodeURIComponent(returnTo) : "");
      var url = S.config.SUPABASE_URL.replace(/\/$/, "") +
        "/auth/v1/authorize?provider=google&redirect_to=" + encodeURIComponent(redirectTo);
      status.textContent = S.t("بنحوّلك لجوجل…", "Redirecting you to Google…");
      window.location.assign(url);
    });
  }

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
          var session = {
            access_token: data.access_token,
            refresh_token: data.refresh_token,
            user: data.user,
            expires_at: data.expires_at ||
              (data.expires_in ? Math.floor(Date.now() / 1000) + Number(data.expires_in) : null)
          };
          S.saveSession(session);
          afterLogin(session, action === "signup"
            ? S.t("اتعمل حسابك واتسجل دخولك.", "Your account was created and you are logged in.")
            : S.t("أهلًا بيك، اتسجل دخولك.", "Welcome, you are logged in."));
        } else {
          status.textContent = S.t("اتعمل الحساب. أكّد بريدك الإلكتروني لو وصلك رابط تأكيد، وبعدين سجل دخولك.", "Account created. Confirm your email if you received a confirmation link, then log in.");
        }
      })
      .catch(function (error) { status.textContent = error.message; });
  });
})();

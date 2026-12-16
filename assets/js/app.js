(function () {
  "use strict";
  var cfg = window.SCIENCAWY_CONFIG || {};

  window.Sciencawy = {
    config: cfg,
    supabaseReady: Boolean(cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY),
    apiReady: Boolean(cfg.API_BASE_URL),
    session: function () {
      try { return JSON.parse(localStorage.getItem("sciencawy_session") || "null"); }
      catch (e) { return null; }
    },
    saveSession: function (session) {
      if (session) localStorage.setItem("sciencawy_session", JSON.stringify(session));
      else localStorage.removeItem("sciencawy_session");
    },
    escapeHtml: function (value) {
      return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
        return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c];
      });
    },
    // قراءة من جداول Supabase العامة (RLS بيحمي الصفوف غير المنشورة)
    supabaseSelect: function (table, query) {
      var url = cfg.SUPABASE_URL.replace(/\/$/, "") + "/rest/v1/" + table + "?" + query;
      var headers = { apikey: cfg.SUPABASE_ANON_KEY, Authorization: "Bearer " + cfg.SUPABASE_ANON_KEY };
      var session = window.Sciencawy.session();
      if (session && session.access_token) headers.Authorization = "Bearer " + session.access_token;
      return fetch(url, { headers: headers }).then(function (r) {
        if (!r.ok) throw new Error("supabase " + r.status);
        return r.json();
      });
    },
    localCourse: null,
    loadLocalCourse: function () {
      if (window.Sciencawy.localCourse) return Promise.resolve(window.Sciencawy.localCourse);
      return fetch("data/molecular-biology.json", { cache: "no-store" })
        .then(function (r) { if (!r.ok) throw new Error("local data " + r.status); return r.json(); })
        .then(function (data) { window.Sciencawy.localCourse = data; return data; });
    },
    speak: function (text) {
      if (!("speechSynthesis" in window)) return false;
      speechSynthesis.cancel();
      var utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "ar-EG";
      var voice = speechSynthesis.getVoices().filter(function (v) {
        return v.lang && v.lang.toLowerCase().indexOf("ar") === 0;
      })[0];
      if (voice) utterance.voice = voice;
      speechSynthesis.speak(utterance);
      return true;
    },
    showNotice: function (message) {
      document.querySelectorAll("[data-service-notice]").forEach(function (el) {
        el.hidden = false;
        el.textContent = message;
      });
    }
  };

  var year = document.querySelector("[data-year]");
  if (year) year.textContent = new Date().getFullYear();

  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".main-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) {
        nav.classList.remove("open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  // نموذج رأي/اهتمام الطلاب: محلي بالكامل، بينسخ ملخص بس
  var form = document.querySelector("#interest-form");
  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var data = new FormData(form);
      var lines = [
        "رأيي في موقع ساينساوي",
        "المقرر اللي محتاجه: " + (String(data.get("course") || "").trim() || "مش محدد"),
        "الفرقة / القسم: " + (String(data.get("cohort") || "").trim() || "مش محدد"),
        "الاستعداد للدفع لمقررات بعد التجربة المجانية: " + (String(data.get("payment") || "").trim() || "مش محدد"),
        "أهم ميزة محتاجها: " + (String(data.get("feature") || "").trim() || "مش محدد")
      ];
      var notes = String(data.get("notes") || "").trim();
      if (notes) lines.push("ملاحظات: " + notes);
      copyText(lines.join("\n"), document.querySelector("#form-status"));
    });
  }

  window.Sciencawy.copyText = copyText;
  function copyText(text, status) {
    function done() { if (status) status.textContent = "اتنسخ الملخص. الصقه في الرسالة اللي هتبعتها لنا."; }
    function fallback() {
      var area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); done(); }
      catch (e) { if (status) status.textContent = text; }
      area.remove();
    }
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done).catch(fallback);
    } else fallback();
  }
})();

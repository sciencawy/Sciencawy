// ساينساوي — Service Worker أساسي لتثبيت التطبيق وتسريع التحميل.
// بيخزّن هيكل الموقع والملفات الثابتة، والبيانات بتتحدث من الشبكة أولًا.
var CACHE = "sciencawy-v16-20261228p";
var SHELL = [
  "./", "index.html", "courses.html", "course.html", "assistant.html",
  "questions.html", "flashcards.html", "exam.html", "plan.html",
  "progress.html", "status.html", "night.html", "challenge.html",
  "simulation.html", "calendar.html", "focus.html", "about.html", "login.html",
  "privacy.html", "terms.html", "404.html", "profile.html",
  "assets/css/style.css?v=20261228i", "assets/favicon.svg",
  "assets/icon.svg", "assets/icon.svg",
  "assets/js/config.js?v=20261228a", "assets/js/i18n.js?v=20261228i", "assets/js/app.js?v=20261228i",
  "assets/js/features.js?v=20261228i", "assets/js/guard.js?v=20261228m",
  "manifest.webmanifest"
];
self.addEventListener("install", function (event) {
  self.skipWaiting();
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(SHELL); })
  );
});
self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.filter(function (k) { return k !== CACHE; })
        .map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});
self.addEventListener("fetch", function (event) {
  var req = event.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  if (url.origin !== self.location.origin) return; // Supabase/الخادم: شبكة مباشرة
  // بيانات المقررات: شبكة أولًا عشان التحديثات توصل، وكاش احتياطي
  if (url.pathname.indexOf("/data/") !== -1) {
    event.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return caches.match(req); })
    );
    return;
  }
  // الصفحات والتنسيقات والسكربتات: شبكة أولًا عشان التحديثات توصل للهاتف، وكاش احتياطي
  event.respondWith(
    fetch(req).then(function (res) {
      if (res.ok) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
      }
      return res;
    }).catch(function () { return caches.match(req); })
  );
});

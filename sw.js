// ساينساوي — Service Worker أساسي لتثبيت التطبيق وتسريع التحميل.
// بيخزّن هيكل الموقع والملفات الثابتة، والبيانات بتتحدث من الشبكة أولًا.
var CACHE = "sciencawy-v1";
var SHELL = [
  "./", "index.html", "courses.html", "course.html", "assistant.html",
  "questions.html", "flashcards.html", "exam.html", "plan.html",
  "progress.html", "status.html", "about.html", "login.html",
  "privacy.html", "terms.html", "404.html",
  "assets/css/style.css", "assets/favicon.svg",
  "assets/icon-192.png", "assets/icon-512.png",
  "assets/js/config.js", "assets/js/i18n.js", "assets/js/app.js",
  "assets/js/features.js", "manifest.webmanifest"
];
self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) { return cache.addAll(SHELL); })
      .then(function () { return self.skipWaiting(); })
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
  // باقي الملفات الثابتة: كاش أولًا مع تحديث في الخلفية
  event.respondWith(
    caches.match(req).then(function (cached) {
      var network = fetch(req).then(function (res) {
        if (res.ok) {
          var copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return cached; });
      return cached || network;
    })
  );
});

var CACHE = 'hsinchu-clock-v1';
var FILES = ['./', './index.html', './app.js', './app.webmanifest', './icon-192.png', './icon-512.png'];
var urls = FILES.map(function (file) { return new URL(file, self.registration.scope).href; });
self.addEventListener('install', function (event) {
  event.waitUntil(caches.open(CACHE).then(function (cache) { return cache.addAll(FILES); }));
});
self.addEventListener('activate', function (event) {
  event.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (key) {
      return key.indexOf('hsinchu-clock-') === 0 && key !== CACHE;
    }).map(function (key) { return caches.delete(key); }));
  }));
});
self.addEventListener('fetch', function (event) {
  if (event.request.method !== 'GET' || urls.indexOf(event.request.url) === -1) return;
  event.respondWith(caches.open(CACHE).then(function (cache) {
    return cache.match(event.request).then(function (saved) { return saved || fetch(event.request); });
  }));
});

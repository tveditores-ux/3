
const CACHE = "vida-bluegreen-v1";
const ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./assets/logo.svg"
];

self.addEventListener("install", (e)=>{
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)));
});
self.addEventListener("activate", (e)=>{
  e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k!==CACHE).map(k=>caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener("fetch", (e)=>{
  e.respondWith(caches.match(e.request).then(r=> r || fetch(e.request)));
});

// Notification relay
self.addEventListener("message", (e)=>{
  const msg = e.data || {};
  if(msg.type==="notify"){
    self.registration.showNotification(msg.title || "Recordatorio", {
      body: msg.body || "",
      icon: "./assets/logo.svg",
      badge: "./assets/logo.svg"
    });
  }
});

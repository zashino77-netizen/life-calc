// ライフ電卓：電波がないときも開けるように、画面のファイルを手元に置いておく
const CACHE = "lifecalc-2.8";
const FILES = ["./", "./index.html", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png", "./apple-touch-icon.png"];

self.addEventListener("install", (e) => {
  // スマホが覚えている古いファイルを使わず、置き場所から取り直す
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET" || new URL(req.url).origin !== self.location.origin) return;   // 取り次ぎのサービスなど、外へのやりとりには触らない
  if (new URL(req.url).pathname.slice(new URL(self.registration.scope).pathname.length).includes("/")) return;   // tournament/ など別フォルダのページには触らない
  if (req.mode === "navigate") {
    // 画面そのもの：新しい版があれば取りに行き、電波がなければ手元のものを出す
    // 置き場所はページを10分ほど覚えさせる決まりなので、毎回「新しい版はあるか」を確かめに行く（no-cache）
    e.respondWith(fetch(req.url, { cache: "no-cache", credentials: "same-origin" }).then((res) => {
      const copy = res.clone(); caches.open(CACHE).then((c) => c.put("./index.html", copy)); return res;
    }).catch(() => caches.match("./index.html")));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then((hit) => hit || fetch(req)));
});

/* ホーム画面に「アプリとして追加」できるようにするためだけのファイル。

   Androidのブラウザは、このファイル（サービスワーカー）が登録されていて、
   かつ fetch を受け取る作りになっていないと「アプリを追加」を出さない。

   ここでは中身を一切ためこまない（キャッシュしない）。
   ためこむと、直したところが職員の画面に出てこなくなるため。
   毎回そのまま通信させ、画面の新しさは index.html 側の版番号で管理する。 */

self.addEventListener("install", () => {
  // 前のものを待たず、すぐ新しいほうに入れ替える
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    // 以前にためこんだものが残っていたら、すべて消す
    try {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    } catch (err) { /* 消せなくても動きに支障はない */ }
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (e) => {
  // 何もためこまず、そのまま通す
  e.respondWith(fetch(e.request));
});

/* 通知を押したら、そのアプリを開く（開いていれば前に出す） */
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || self.registration.scope;
  e.waitUntil((async () => {
    const list = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of list) { if (c.url.split('#')[0] === url.split('#')[0] && 'focus' in c) return c.focus(); }
    if (self.clients.openWindow) return self.clients.openWindow(url);
  })());
});

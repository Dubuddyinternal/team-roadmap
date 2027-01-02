/* DU Buddy app: shows phone alerts (push) and opens the app when one is tapped.
   It deliberately saves no pages for offline use, so nobody is ever stuck on an old version of the site. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil(self.clients.claim()));

self.addEventListener("push", e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (_) { }
  // something must always be shown: phones switch off alerts from apps that wake up and stay silent
  e.waitUntil(self.registration.showNotification(String(d.title || "DU Buddy"), {
    body: String(d.body || ""), icon: "/app/icon-192.png", badge: "/app/badge.png",
    tag: d.id ? "ntf-" + d.id : undefined, data: { team: String(d.team || ""), id: String(d.id || "") },
  }));
});

self.addEventListener("notificationclick", e => {
  e.notification.close();
  const d = e.notification.data || {};
  const url = "/?" + (d.team ? "team=" + encodeURIComponent(d.team) : "app=1") + (d.id ? "&ntf=" + encodeURIComponent(d.id) : "");
  e.waitUntil((async () => {
    const open = (await self.clients.matchAll({ type: "window", includeUncontrolled: true }))
      .find(c => { const u = new URL(c.url); return u.pathname === "/" && u.searchParams.get("team") === d.team; });
    if (open) { await open.focus(); open.postMessage({ type: "ntf", id: d.id }); return; }   // already open: no reload, nothing typed is lost
    await self.clients.openWindow(url);
  })());
});

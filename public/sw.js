// Revalidate the app shell on a fresh Home Screen launch. Let the browser
// keep caching fingerprinted assets and leave sync requests untouched.
self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.mode !== "navigate") return;
  const url = new URL(request.url);
  const root = new URL(self.registration.scope);
  if (url.origin === root.origin && url.pathname === root.pathname)
    event.respondWith(
      fetch(request, { cache: "no-cache" }).catch(() => fetch(request)),
    );
});

self.addEventListener("push", (e) => {
  e.waitUntil(
    self.registration.showNotification("Rising Heroes", {
      body: "Something new is waiting for you!",
      icon: new URL("icon.png", self.registration.scope).href,
    }),
  );
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(
    clients.openWindow(new URL("?inbox", self.registration.scope).href),
  );
});

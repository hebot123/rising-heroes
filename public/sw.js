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

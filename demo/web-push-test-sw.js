self.addEventListener('push', event => {
  event.waitUntil(self.registration.showNotification('웹 notification test', {
    body:'봄비님이 통화를 신청했어요.', icon:'/demo/web-push-test/icon-192.png',
    data:{until:event.data?.json()?.until || Date.now()+60000}
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  const target = new URL(self.registration.scope);
  target.searchParams.set('until',String(event.notification.data.until));
  event.waitUntil(clients.openWindow(target.href));
});

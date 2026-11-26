self.addEventListener('install', event => event.waitUntil(self.skipWaiting()));
self.addEventListener('activate', event => event.waitUntil(clients.claim()));
self.addEventListener('push', event => {
  let preview = '공용 테스트방에 새 메시지가 있어요.';
  try {
    const payload = event.data.json();
    const chat = JSON.parse(payload.message.message);
    if (typeof chat.text === 'string') preview = chat.text.slice(0,120);
  } catch { /* Control messages and older test pushes use the default preview. */ }
  event.waitUntil(self.registration.showNotification('웹 notification test', {
    body:preview, icon:'/demo/web-push-test/icon-192.png'
  }));
});
self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil(clients.openWindow(self.registration.scope));
});

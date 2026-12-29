// Service worker: só cuida das notificações (não guarda páginas em cache).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let body = 'Você recebeu um bilhetinho 💌';
  try {
    body = event.data?.json().body || body;
  } catch {
    // sem conteúdo legível: usa o texto padrão
  }
  event.waitUntil(
    self.registration.showNotification('Nosso Cantinho', {
      body,
      icon: '/icon-192.png',
      badge: '/badge-96.png',
      lang: 'pt-BR',
      tag: 'bilhete', // vários avisos seguidos viram um só
      renotify: true,
    }),
  );
});

// Tocar no aviso abre os bilhetes (reaproveita a janela, se já houver uma).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (!open) return self.clients.openWindow('/bilhetes');
      open.postMessage({ type: 'open', path: '/bilhetes' });
      return open.focus();
    })(),
  );
});

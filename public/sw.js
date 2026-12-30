// Service worker: só cuida das notificações (não guarda páginas em cache).
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => event.waitUntil(self.clients.claim()));

self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    // sem conteúdo legível: usa o texto padrão
  }
  event.waitUntil(
    self.registration.showNotification('Nosso Cantinho', {
      body: data.body || 'Você recebeu um bilhetinho 💌',
      icon: '/icon-192.png',
      badge: '/badge-96.png',
      lang: 'pt-BR',
      tag: data.tag || 'bilhete', // vários avisos seguidos do mesmo tipo viram um só
      renotify: true,
      data: { path: data.path || '/bilhetes' },
    }),
  );
});

// Tocar no aviso abre a aba certa (reaproveita a janela, se já houver uma).
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const path = event.notification.data?.path || '/bilhetes';
  event.waitUntil(
    (async () => {
      const [open] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      if (!open) return self.clients.openWindow(path);
      open.postMessage({ type: 'open', path });
      return open.focus();
    })(),
  );
});

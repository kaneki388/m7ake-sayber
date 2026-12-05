/* خدمة التشغيل من غير نت (Service Worker).
   بتحفظ ملفات اللعبة في الكاش عشان تفتح حتى لو النت قطع.
   - الملفات الأساسية: الشبكة الأول (عشان التحديث يوصل فوراً)، ولو مفيش نت بتتقرا من الكاش.
   - الصور الاختيارية (assets/faces.js و assets/devart.js): لو موجودة بتتحفظ، ولو مش موجودة عادي.
   - الخطوط (Google Fonts): بتتحفظ أول مرة وتفضل شغالة بعد كده.
   غيّر VERSION كل ما تنشر نسخة جديدة عشان الكاش القديم يتمسح.
   tools/check-publish.js بيتأكد إن القايمة دي مطابقة للي index.html بيحمّله. */
'use strict';

const VERSION = '2026-12-05.1';
const CACHE = 'cyber-sim-' + VERSION;
const FONTS = 'cyber-sim-fonts-v1';

const CORE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'assets/icon.svg',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/icon-maskable-512.png',
  'assets/apple-touch-icon.png',
  'css/base.css',
  'css/screens.css',
  'css/game.css',
  'js/core/util.js',
  'js/core/data.js',
  'js/core/calendar.js',
  'js/core/state.js',
  'js/core/economy.js',
  'js/core/devices.js',
  'js/core/customers.js',
  'js/core/workshop.js',
  'js/core/life.js',
  'js/core/events.js',
  'js/core/engine.js',
  'js/ui/dom.js',
  'js/ui/sound.js',
  'js/ui/shop.js',
  'js/ui/workshop.js',
  'js/ui/computer.js',
  'js/ui/life.js',
  'js/3d/math.js',
  'js/3d/mesh.js',
  'js/3d/shapes.js',
  'js/3d/atlas.js',
  'js/3d/textures.js',
  'js/3d/shaders.js',
  'js/3d/post.js',
  'js/3d/renderer.js',
  'js/3d/props.js',
  'js/3d/street.js',
  'js/3d/street-south.js',
  'js/3d/shop3d.js',
  'js/3d/env.js',
  'js/3d/world.js',
  'js/3d/faces.js',
  'js/3d/devart.js',
  'js/3d/people.js',
  'js/3d/stations.js',
  'js/3d/actors.js',
  'js/3d/ambient.js',
  'js/3d/player.js',
  'js/3d/game.js',
  'js/3d/overlay.js',
  'js/ui/interact.js',
  'js/ui/hud.js',
  'js/ui/app.js'
];

/* حزم الصور الاختيارية: مش بتتحط في CORE لأنها ممكن تكون مش موجودة (النسخة العامة) */
const OPTIONAL = ['assets/faces.js', 'assets/devart.js'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const fresh = (u) => new Request(u, { cache: 'reload' });
    await Promise.all(CORE.map((u) => cache.add(fresh(u)).catch(() => {})));
    await Promise.all(OPTIONAL.map((u) => fetch(fresh(u))
      .then((r) => (r.ok ? cache.put(u, r) : null))
      .catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names
      .filter((n) => n.startsWith('cyber-sim-') && n !== CACHE && n !== FONTS)
      .map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res && res.ok && res.status === 200 && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') {
      const home = await cache.match('index.html');
      if (home) return home;
    }
    throw err;
  }
}

async function fontsStale(req) {
  const cache = await caches.open(FONTS);
  const hit = await cache.match(req);
  const net = fetch(req).then((res) => {
    if (res && (res.ok || res.type === 'opaque')) cache.put(req, res.clone()).catch(() => {});
    return res;
  }).catch(() => null);
  return hit || (await net) || Response.error();
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === self.location.origin) {
    event.respondWith(networkFirst(req));
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    event.respondWith(fontsStale(req));
  }
});

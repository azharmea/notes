// অফলাইন: পুরো অ্যাপ একবারে জমা থাকে, নতুন সংস্করণ এলে ব্যবহারকারী চাপ দিলে তবেই বদলায়
const C = 'qalam-__V__', FILES = __FILES__;
// জমানোর পর মেলানো হয়: পাতাটি এই সংস্করণেরই app ফাইল চায় তো? না হলে জমা বাতিল, পরে আবার চেষ্টা হবে
addEventListener('install', e => e.waitUntil((async () => {
  const c = await caches.open(C); await c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })));
  if (!(await (await c.match('./')).text()).includes(FILES.find(f => /^app-/.test(f)))) { await caches.delete(C); throw new Error('mixed'); }
})()));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('qalam-') && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('message', e => { if (e.data === 'go') skipWaiting(); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; // সার্ভারের উত্তর কখনো জমা রাখা হয় না
  if (e.request.mode === 'navigate' && u.pathname !== '/' && !/^\/(\d+[.:]\d+(-\d+)?|p-[\w-]{16,64})$/.test(u.pathname)) return; // আয়াতের লিঙ্কেও জমানো অ্যাপই খোলে
  if (/^\/(quran-|mushaf-|tf\/|seg\/|ocr\/)/.test(u.pathname)) { e.respondWith(caches.open('ilm-data-1').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))); return; } // একবার নামলে অ্যাপ বদলালেও থাকে
  e.respondWith(caches.open(C).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
// খবরের ডাক: লেখা ডাকের সঙ্গে আসে না, এসে নিয়ে তবেই দেখানো হয়
const APP = { bn: ['ইলম দফতর', 'নতুন একটি খবর আছে'], en: ['Ilm Daftar', 'There is news for you'], ar: ['دفتر العلم', 'لديك خبر جديد'] };
addEventListener('push', e => e.waitUntil((async () => {
  let cfg = {}, x; try { cfg = await (await (await caches.open('ilm-khobor')).match('/khobor-cfg')).json(); } catch {} const l = APP[cfg.lang] ? cfg.lang : 'bn';
  try { x = (await (await fetch('/api/khobor')).json()).list[0]; } catch {}
  await registration.showNotification(x ? x.t[l] || x.t.bn : APP[l][0], { body: x ? x.b[l] || x.b.bn : APP[l][1], icon: '/icon-192.png', badge: '/badge.png', tag: 'khobor-' + (x?.id || 0), lang: l, dir: l === 'ar' ? 'rtl' : 'auto' });
  if (x) await fetch('/api/khobor/shown', { method: 'POST', headers: { 'content-type': 'application/json', 'x-app': '1' }, body: JSON.stringify({ id: x.id }) }).catch(() => {});
})()));
addEventListener('notificationclick', e => { e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(l => l[0] ? l[0].focus() : clients.openWindow('/'))); });

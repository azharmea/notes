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
  if (e.request.mode === 'navigate' && u.pathname !== '/') return;
  if (/^\/(quran-|mushaf-|tf\/|seg\/|ocr\/)/.test(u.pathname)) { e.respondWith(caches.open('ilm-data-1').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))); return; } // একবার নামলে অ্যাপ বদলালেও থাকে
  e.respondWith(caches.open(C).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});

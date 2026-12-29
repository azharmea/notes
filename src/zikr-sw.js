// যিক্‌রের পাতার নিজের ছোট অফলাইন: পুরো অ্যাপ নয়, শুধু এ পাতার ফাইল। নতুন সংস্করণ চুপচাপ বসে, পরেরবার খুললে দেখা যায়
const C = 'zikr-__V__', F = __FILES__;
addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(F.map(f => new Request(f, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => /^zikr-(?!awaz)/.test(x) && x !== C).map(x => caches.delete(x)))).then(() => clients.claim())));
addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; e.respondWith(caches.open(C).then(async c => (await c.match(e.request.mode === 'navigate' ? '/zikr' : e.request, { ignoreSearch: true })) || fetch(e.request))); });

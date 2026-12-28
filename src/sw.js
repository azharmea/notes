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
  if (e.request.mode === 'navigate' && u.pathname !== '/' && !/^\/(\d+[.:]\d+(-\d+)?|p-[\w-]{16,64}|ilm-\d{1,9})$/.test(u.pathname)) return; // আয়াতের লিঙ্কেও জমানো অ্যাপই খোলে
  if (/^\/(quran-|mushaf-|tf\/|seg\/|ocr\/)/.test(u.pathname)) { e.respondWith(caches.open('ilm-data-1').then(async c => (await c.match(e.request)) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }))); return; } // একবার নামলে অ্যাপ বদলালেও থাকে
  e.respondWith(caches.open(C).then(async c => (await c.match(e.request.mode === 'navigate' ? './' : e.request, { ignoreSearch: true })) || fetch(e.request)));
});
// ডাক এলে: লেখা ডাকের সঙ্গে আসে না, এসে নিয়ে তবেই দেখানো হয়। দুই রকম: পাকা নোটের খবর আর অ্যাডমিনের খবর
const APP = { bn: ['ইলম দফতর', 'নতুন একটি খবর আছে'], en: ['Ilm Daftar', 'There is news for you'], ar: ['دفتر العلم', 'لديك خبر جديد'] };
addEventListener('push', e => e.waitUntil((async () => {
  const c = await caches.open('ilm-khobor'), read = async k => { try { return await (await c.match(k)).json(); } catch { return {}; } }, cfg = await read('/khobor-cfg'), had = await read('/dak-last'), l = APP[cfg.lang] ? cfg.lang : 'bn'; let x, P = [];
  const show = (t, o) => registration.showNotification(t, { icon: '/icon-192.png', badge: '/badge.png', lang: l, dir: l === 'ar' ? 'rtl' : 'auto', ...o });
  await Promise.all([fetch('/api/khobor').then(r => r.json()).then(j => { x = j.list[0]; }).catch(() => {}), fetch(`/api/dak?lang=${l}&after=${had.n || 0}`).then(r => r.ok ? r.json() : { list: [] }).then(j => { P = j.list; }).catch(() => {})]);
  const news = x && x.id > Math.max(had.k ?? cfg.seen ?? 0, 0) ? x : null; await c.put('/dak-last', new Response(JSON.stringify({ n: P[0]?.n || had.n || 0, k: Math.max(had.k || 0, x?.id || 0) })));
  const by = new Map(); for (const p of P) by.set(p.book, [...by.get(p.book) || [], p]); // এক খাতার সব খবর একটি নোটিফিকেশনে
  for (const [b, L] of by) await show(L[0].t, { body: [...new Set(L.map(p => p.b))].slice(0, 4).join('\n'), tag: 'paka-' + b, renotify: true, silent: !!L[0].quiet, data: { to: b ? '/p-' + b : '/' } });
  // দুটি ডাক একসাথে এলে প্রথমটিই সব দেখিয়ে ফেলে; দ্বিতীয়টি তখন আগেরটাই চুপচাপ আবার বসায়, পুরনো খবর টেনে আনে না
  if (!P.length && !news && had.n) { const p = await fetch(`/api/dak?lang=${l}&after=${had.n - 1}`).then(r => r.json()).then(j => j.list[0]).catch(() => null); if (p) return show(p.t, { body: p.b, tag: 'paka-' + p.book, silent: true, data: { to: p.book ? '/p-' + p.book : '/' } }); }
  if (news || !P.length) await show(x ? x.t[l] || x.t.bn : APP[l][0], { body: x ? x.b[l] || x.b.bn : APP[l][1], tag: 'khobor-' + (x?.id || 0), data: { to: /\/ilm-\d{1,9}$/.exec(x?.link || '')?.[0] || '/' } });
  if (news) await fetch('/api/khobor/shown', { method: 'POST', headers: { 'content-type': 'application/json', 'x-app': '1' }, body: JSON.stringify({ id: x.id }) }).catch(() => {});
})()));
addEventListener('notificationclick', e => { const to = e.notification.data?.to || '/'; e.notification.close(); e.waitUntil(clients.matchAll({ type: 'window' }).then(async l => { if (!l[0]) return clients.openWindow(to); await l[0].focus(); if (to !== '/') l[0].postMessage({ to }); })); });

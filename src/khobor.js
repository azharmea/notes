// খবর: অ্যাডমিনের পাঠানো কথা। অ্যাপ খোলা থাকলে তালিকার মাথায় একটি কার্ড, বন্ধ থাকলে নোটিফিকেশন।
import * as db from './db.js';
import * as N from './native.js';
import { api, account } from './sync.js';
import { t, num, lang, when } from './i18n.js';
import { h, icon, btn, sheet, toast } from './ui.js';
import * as Ilm from './ilm.js';
const C = { on: null, seen: 0, opens: 0, no: false, first: false, sub: 0, dak: null }; let list = [], draw = () => {}, last = 0, mine = { me: null, rung: 0, list: [] }, go = { book() {}, login() {} };
const web = () => !N.app && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const can = () => N.app ? typeof N.app.news === 'function' : web();
const word = o => o[lang()] || o.bn;
const top = () => list.reduce((a, x) => Math.max(a, x.id), 0);
async function keep() {
  await db.put('kv', { ...C }, 'khobor');
  try { if (N.app) { if (can()) N.call('news', C.on !== false, lang(), C.seen); } else if (web()) await (await caches.open('ilm-khobor')).put('/khobor-cfg', new Response(JSON.stringify({ lang: lang(), seen: C.seen }))); } catch (e) { console.error(e); }
}
export const active = () => can() && (N.app ? C.on !== false && !!N.info().notif : C.on === true && Notification.permission === 'granted');
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const mark = async () => (await (await navigator.serviceWorker.ready).pushManager.getSubscription())?.endpoint;
async function subscribe() { const r = await navigator.serviceWorker.ready, s = await r.pushManager.getSubscription() || await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes((await api('khobor/key')).key) }); await api('khobor/on', { url: s.endpoint }); C.sub = Date.now(); }
// পাকা নোটের ডাক: লগইন করা থাকলে এই যন্ত্রের ঠিকানা অ্যাকাউন্টের সঙ্গে জোড়া হয়। ভাষা, অ্যাকাউন্ট বা ঠিকানা বদলালে, আর সপ্তাহে একবার, আবার জানানো হয়
const canDak = () => N.app ? typeof N.app.pushToken === 'function' && !!N.info().push : web();
export const old = () => !!N.app && typeof N.app.pushToken !== 'function';
export async function join(force) {
  const me = account()?.id; if (!me || !active() || !canDak()) return false; const addr = N.app ? await N.wait('pushToken', 'token') : await mark(); if (!addr) return false;
  const d = C.dak; if (!force && d && d.me === me && d.lang === lang() && d.addr === addr && Date.now() - d.at < 7 * 864e5) return true;
  await api('dak/on', { ...(N.app ? { token: addr } : { url: addr }), lang: lang() }); C.dak = { me, lang: lang(), addr, at: Date.now() }; await keep(); return true;
}
export const askable = () => canDak() && !active() && !(web() && Notification.permission === 'denied');
export async function turn(on) {
  if (!on) { C.on = false; if (account() && C.dak) await api('dak/off', {}).catch(() => {}); C.dak = null; if (web()) try { const s = await (await navigator.serviceWorker.ready).pushManager.getSubscription(); if (s) { await api('khobor/off', { url: s.endpoint }).catch(() => {}); await s.unsubscribe(); } } catch (e) { console.error(e); } await keep(); draw(); return true; }
  if (N.app) { if (!N.info().notif && !await N.wait('askNotif', 'notif')) { toast(t('nmzNo')); return false; } }
  else { if (await Notification.requestPermission() !== 'granted') { toast(t('khNo'), null, null, 8000); C.no = true; await keep(); draw(); return false; } try { await subscribe(); } catch (e) { console.error(e); toast(t('khFail'), null, null, 8000); return false; } }
  C.on = true; await keep(); draw(); toast(t('khOn')); join(true).catch(console.error); return true;
}
const seen = async () => { C.seen = Math.max(C.seen, top()); await keep(); draw(); ring(); };
const lessonId = x => +(Ilm.LINK.exec(x.link || '')?.[1] || 0); // খবরটি ইলমের বাক্সের পাঠ হলে তার নম্বর
const link = x => x.link ? h('a', { class: 'klink', href: x.link, target: '_blank', rel: 'noopener noreferrer', onclick: e => { if (N.app) { e.preventDefault(); N.call('openUrl', x.link); } } }, t('khMore')) : null;
// তালিকার মাথার কার্ড: নতুন খবর, নইলে (কয়েকবার খোলার পর) একবার অনুমতির কথা
export function card() {
  const x = list.find(x => x.id > C.seen), box = (a, b, ...k) => h('div', { class: 'kcard' }, h('i', {}, icon('bell')), h('div', {}, h('strong', { dir: 'auto' }, a), h('p', { dir: 'auto' }, b), h('div', { class: 'kact' }, k)));
  if (x && lessonId(x)) return h('button', { type: 'button', class: 'kcard kilm', onclick: async () => { await seen(); Ilm.open(lessonId(x)); } }, h('i', {}, icon('ilm')), h('div', {}, h('small', {}, t('ilNew')), h('strong', { dir: 'auto' }, word(x.t)), h('p', { dir: 'auto' }, word(x.b)), h('span', { class: 'kgo' }, t('ilRead'))));
  if (x) return box(word(x.t), word(x.b), link(x), h('button', { type: 'button', onclick: seen }, t('khOk')));
  if (can() && C.on == null && !C.no && C.opens >= 3 && !active() && !(web() && Notification.permission === 'denied')) return box(t('khAsk'), t('khWhy'), h('button', { type: 'button', class: 'go', onclick: () => turn(true) }, t('khYes')), h('button', { type: 'button', onclick: async () => { C.no = true; await keep(); draw(); } }, t('khLater')));
  return null;
}
/* ---------- ঘণ্টা: কী কী নোটিফিকেশন এসেছিল ---------- */
const own = () => { const me = account()?.id; return me && mine.me === me ? mine : { me, rung: 0, list: [] }; }; // লগআউট বা অন্য অ্যাকাউন্টে আগেরজনের তালিকা দেখা যায় না
export const fresh = () => count() > 0;
const count = () => list.filter(x => x.id > C.seen).length + own().list.filter(x => x.n > own().rung).length;
export function ring() { const b = document.getElementById('bell'); if (!b) return; const n = count(), e = b.querySelector('b'); if (n && !e?.textContent) b.classList.add('shake'); if (!n) b.classList.remove('shake'); e.textContent = n ? n > 9 ? num(9) + '+' : num(n) : ''; b.setAttribute('aria-label', n ? `${t('bell')}, ${t('bUnread').replace('#', num(n))}` : t('bell')); }
export const button = () => { const b = btn('bell', t('bell'), () => open(), { class: 'ib bellb', id: 'bell' }); b.append(h('b')); setTimeout(ring); return b; };
export async function pulse() { const me = account()?.id; if (!me) return ring(); try { const r = await api('dak/box?lang=' + lang()); mine = { me, rung: r.rung, list: r.list }; await db.put('kv', mine, 'dakbox'); } catch (e) { if (e.code !== 'offline') console.error(e); } ring(); }
const FACE = { ilm: ['ilm', 'i'], news: ['megaphone', 'n'], msg: ['mail', 'n'], word: ['mail', 'n'], ot: ['clock', 'n'], del: ['truck', 'n'], pay: ['wallet', 'n'], money: ['wallet', 'n'], fix: ['pencil', 'n'], rate: ['calc', 'n'], join: ['users', 'g'], ok: ['tick', 'g'], oks: ['tick', 'g'], month_ok: ['tick', 'g'], close_ok: ['tick', 'g'], wipe_ok: ['tick', 'g'], no: ['x', 'r'], month_no: ['x', 'r'], close_no: ['x', 'r'], wipe_no: ['x', 'r'], month_ask: ['calendar', 'a'], close_ask: ['lock', 'a'], wipe_ask: ['trash', 'a'] };
const dayOf = at => { const d = new Date(at), n = new Date(), gap = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5); return gap <= 0 ? t('today') : gap === 1 ? t('yesterday') : new Intl.DateTimeFormat({ bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-ca-gregory-nu-arab' }[lang()], { day: 'numeric', month: 'long', ...(d.getFullYear() !== n.getFullYear() && { year: 'numeric' }) }).format(d); };
const clock = at => new Intl.DateTimeFormat({ bn: 'bn-BD', en: 'en-GB', ar: 'ar-u-nu-arab' }[lang()], { hour: 'numeric', minute: '2-digit', hour12: true }).format(at);
export function open(at) {
  let tab = at === 'ilm' ? 'ilm' : 'all', news = list, path = null, more = false; const was = { news: C.seen, mine: own().rung }, box = h('div', { class: 'ghlist' }), seg = h('div', { class: 'seg ghseg', role: 'group' }), top_ = h('div', {}), on = () => account()?.id;
  const one = x => { const [ic, tone] = FACE[x.kind] || FACE.word, a = [h('i', { class: 'gh-' + tone }, icon(ic)), h('span', {}, h('strong', { dir: 'auto' }, x.t), h('span', { class: 'ghb', dir: 'auto' }, x.b), x.link ? link(x) : null, h('small', {}, x.mins ? `${clock(x.at)}, ${t('ilMins').replace('#', num(x.mins))}${x.known ? ', ' + t('ilRd') : ''}` : clock(x.at))), x.fresh ? h('u', { 'aria-label': t('bNew') }) : null];
    if (x.ilm) return h('button', { type: 'button', class: 'gh ghilm' + (x.fresh ? ' new' : ''), onclick: () => Ilm.open(x.ilm) }, a);
    return x.book ? h('button', { type: 'button', class: 'gh' + (x.fresh ? ' new' : ''), onclick: () => go.book(x.book) }, a) : h('div', { class: 'gh' + (x.fresh ? ' new' : '') }, a); };
  const paint = () => {
    const N_ = news.map(x => ({ kind: lessonId(x) ? 'ilm' : 'news', ilm: lessonId(x), at: x.at, t: word(x.t), b: word(x.b), link: lessonId(x) ? '' : x.link, fresh: x.id > was.news })), A = N_.filter(x => !x.ilm), I = N_.filter(x => x.ilm), known = Ilm.seen(), M = own().list.map(x => ({ ...x, fresh: x.n > was.mine })), L = (tab === 'ilm' ? path ? path.map(x => ({ kind: 'ilm', ilm: x.id, at: x.at, t: x.t, b: x.x, mins: x.mins, fresh: !!I.find(y => y.ilm === x.id)?.fresh, known: known.includes(x.id) })) : I : tab === 'news' ? A : tab === 'mine' ? M : [...N_, ...M]).sort((a, b) => b.at - a.at);
    seg.replaceChildren(...[['all', 'bAll', [...N_, ...M]], ['ilm', 'ilTab', I], ['news', 'bNews', A], ['mine', 'bMine', M]].map(([k, l, z]) => h('button', { type: 'button', 'aria-pressed': String(k === tab), onclick: () => { tab = k; paint(); if (k === 'ilm' && !path) lessons(); d.scrollTop = 0; } }, t(l), z.some(x => x.fresh) ? h('u') : null)));
    top_.replaceChildren(...[askable() || can() && !active() && !(web() && Notification.permission === 'denied') ? h('div', { class: 'ghask' }, h('p', {}, t('bOff')), h('button', { type: 'button', class: 'main', onclick: async () => { await turn(true); paint(); } }, t('khYes'))) : null].filter(Boolean));
    let g = ''; const out = []; for (const x of L) { const y = dayOf(x.at); if (y !== g) out.push(h('h4', {}, g = y)); out.push(one(x)); }
    if (!L.length || tab === 'mine' && !on()) out.push(h('div', { class: 'ghnone' }, h('i', {}, icon(tab === 'mine' && !on() ? 'user' : 'bell')), h('p', {}, t(tab === 'mine' ? on() ? 'bNoMine' : 'bLogin' : tab === 'ilm' ? 'ilNone' : 'bNone')), tab === 'mine' && !on() ? h('button', { type: 'button', class: 'main', onclick: () => { d.close(); go.login(); } }, t('signIn')) : null));
    else if (tab === 'ilm') out.push(more ? h('button', { type: 'button', class: 'plain wide2', onclick: () => lessons(path.at(-1).at) }, t('ilOld')) : h('p', { class: 'ghend' }, t('ilEnd')));
    else out.push(h('p', { class: 'ghend' }, t('bEnd'))); box.replaceChildren(...out);
  };
  const lessons = before => Ilm.list(before).then(r => { if (r) { path = before ? [...path, ...r.list] : r.list; more = r.more; if (d.open) paint(); } }).catch(() => {});
  const d = sheet(t('bell'), [seg, top_, box], { class: 'big ghsheet', onclose: () => { ring(); draw(); } }); paint(); if (tab === 'ilm') lessons();
  // খোলামাত্রই দেখা ধরা হয়; নতুনগুলোর দাগ এই পাতা বন্ধ করা পর্যন্ত থাকে
  const ack = () => { const n = own().list[0]?.n || 0; if (n > own().rung) { mine.rung = n; db.put('kv', mine, 'dakbox').catch(() => {}); api('dak/seen', { n }).catch(() => {}); } seen(); }; ack();
  Promise.all([fetch('/api/khobor/all').then(r => r.ok ? r.json() : null).then(r => { if (r) news = r.list; }).catch(() => {}), pulse()]).then(() => { if (d.open) { paint(); ack(); } });
}
export function section(redo) { // সেটিংসের ঘর
  if (!can()) return N.app ? h('section', {}, h('h3', {}, t('khobor')), h('p', {}, t('khOld'))) : null; const on = active();
  return h('section', {}, h('div', { class: 'nbell' }, h('div', {}, h('h3', {}, t('khobor')), h('p', {}, t('khWhy'))), h('button', { type: 'button', class: 'sw', role: 'switch', 'aria-checked': String(on), 'aria-label': t('khobor'), onclick: async () => { await turn(!on); redo(); } })), on && canDak() && account() ? h('div', { class: 'acts' }, N.app ? h('button', { type: 'button', class: 'plain', onclick: help }, t('dkHelp')) : null, h('button', { type: 'button', class: 'plain', onclick: tryIt }, t('dkTest'))) : null);
}
async function tryIt() { try { await join(true); const r = await api('dak/test', {}); toast(t(r.sent ? 'dkSent' : 'dkNone'), null, null, 9000); } catch (e) { toast(t(e.code === 'offline' ? 'dkOff' : 'dkNone'), null, null, 9000); } }
// কিছু কোম্পানির ফোন ব্যাটারি বাঁচাতে অ্যাপ থামিয়ে দেয়; তখন ডাক দেরিতে আসে
function help() {
  const b = N.info().battery; sheet(t('dkHelp'), [h('p', {}, t('dkWhy')), h('ol', { class: 'steps' }, h('li', {}, t('dk1'), b ? ' ✓' : ''), h('li', {}, t('dk2')), h('li', {}, t('dk3'))), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => N.call('autostart') }, t('dkAuto')), h('button', { type: 'button', class: 'main', onclick: () => N.call('askBattery') }, t('dkBat')))]);
}
async function look() { last = Date.now(); pulse(); try { const r = await fetch('/api/khobor'); if (!r.ok) return; list = (await r.json()).list || []; } catch { return; } if (C.first) { C.first = false; C.seen = top(); await keep(); } if (list.length) draw(); ring(); }
export async function begin(redraw, x) {
  draw = redraw; go = { ...go, ...x }; mine = await db.get('kv', 'dakbox') || mine; const k = await db.get('kv', 'khobor'); if (k) Object.assign(C, k); else C.first = true; // নতুন মানুষকে পুরনো খবর দেখানো হয় না
  C.opens++; await keep(); if (card()) draw(); join().catch(e => e.code !== 'offline' && console.error(e)); await look();
  if (web() && C.on === true && Notification.permission === 'granted' && Date.now() - C.sub > 7 * 864e5) subscribe().then(keep).catch(() => {}); // ব্রাউজার মাঝে মাঝে ঠিকানা বদলায়
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 6e4) look(); });
  setInterval(() => { if (!document.hidden) pulse(); }, 18e4);
}
export const tongue = () => { if (C.opens) keep().then(() => join()).catch(() => {}); };

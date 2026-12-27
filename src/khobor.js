// খবর: অ্যাডমিনের পাঠানো কথা। অ্যাপ খোলা থাকলে তালিকার মাথায় একটি কার্ড, বন্ধ থাকলে নোটিফিকেশন।
import * as db from './db.js';
import * as N from './native.js';
import { api, account } from './sync.js';
import { t, lang, when } from './i18n.js';
import { h, icon, sheet, toast } from './ui.js';
const C = { on: null, seen: 0, opens: 0, no: false, first: false, sub: 0, dak: null }; let list = [], draw = () => {}, last = 0;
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
const seen = async () => { C.seen = Math.max(C.seen, top()); await keep(); draw(); };
const link = x => x.link ? h('a', { class: 'klink', href: x.link, target: '_blank', rel: 'noopener noreferrer', onclick: e => { if (N.app) { e.preventDefault(); N.call('openUrl', x.link); } } }, t('khMore')) : null;
// তালিকার মাথার কার্ড: নতুন খবর, নইলে (কয়েকবার খোলার পর) একবার অনুমতির কথা
export function card() {
  const x = list.find(x => x.id > C.seen), box = (a, b, ...k) => h('div', { class: 'kcard' }, h('i', {}, icon('bell')), h('div', {}, h('strong', { dir: 'auto' }, a), h('p', { dir: 'auto' }, b), h('div', { class: 'kact' }, k)));
  if (x) return box(word(x.t), word(x.b), link(x), h('button', { type: 'button', onclick: seen }, t('khOk')));
  if (can() && C.on == null && !C.no && C.opens >= 3 && !active() && !(web() && Notification.permission === 'denied')) return box(t('khAsk'), t('khWhy'), h('button', { type: 'button', class: 'go', onclick: () => turn(true) }, t('khYes')), h('button', { type: 'button', onclick: async () => { C.no = true; await keep(); draw(); } }, t('khLater')));
  return null;
}
export const fresh = () => list.some(x => x.id > C.seen);
export function open() { sheet(t('khobor'), h('div', { class: 'klist' }, list.length ? list.map(x => h('article', {}, h('strong', { dir: 'auto' }, word(x.t)), h('p', { dir: 'auto' }, word(x.b)), link(x), h('small', {}, when(x.at, true)))) : h('p', { class: 'none' }, t('khNone')))); seen(); }
export function section(redo) { // সেটিংসের ঘর
  if (!can()) return N.app ? h('section', {}, h('h3', {}, t('khobor')), h('p', {}, t('khOld'))) : null; const on = active();
  return h('section', {}, h('div', { class: 'nbell' }, h('div', {}, h('h3', {}, t('khobor')), h('p', {}, t('khWhy'))), h('button', { type: 'button', class: 'sw', role: 'switch', 'aria-checked': String(on), 'aria-label': t('khobor'), onclick: async () => { await turn(!on); redo(); } })), on && canDak() && account() ? h('div', { class: 'acts' }, N.app ? h('button', { type: 'button', class: 'plain', onclick: help }, t('dkHelp')) : null, h('button', { type: 'button', class: 'plain', onclick: tryIt }, t('dkTest'))) : null);
}
async function tryIt() { try { await join(true); const r = await api('dak/test', {}); toast(t(r.sent ? 'dkSent' : 'dkNone'), null, null, 9000); } catch (e) { toast(t(e.code === 'offline' ? 'dkOff' : 'dkNone'), null, null, 9000); } }
// কিছু কোম্পানির ফোন ব্যাটারি বাঁচাতে অ্যাপ থামিয়ে দেয়; তখন ডাক দেরিতে আসে
function help() {
  const b = N.info().battery; sheet(t('dkHelp'), [h('p', {}, t('dkWhy')), h('ol', { class: 'steps' }, h('li', {}, t('dk1'), b ? ' ✓' : ''), h('li', {}, t('dk2')), h('li', {}, t('dk3'))), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => N.call('autostart') }, t('dkAuto')), h('button', { type: 'button', class: 'main', onclick: () => N.call('askBattery') }, t('dkBat')))]);
}
async function look() { last = Date.now(); try { const r = await fetch('/api/khobor'); if (!r.ok) return; list = (await r.json()).list || []; } catch { return; } if (C.first) { C.first = false; C.seen = top(); await keep(); } if (list.length) draw(); }
export async function begin(redraw) {
  draw = redraw; const k = await db.get('kv', 'khobor'); if (k) Object.assign(C, k); else C.first = true; // নতুন মানুষকে পুরনো খবর দেখানো হয় না
  C.opens++; await keep(); if (card()) draw(); join().catch(e => e.code !== 'offline' && console.error(e)); await look();
  if (web() && C.on === true && Notification.permission === 'granted' && Date.now() - C.sub > 7 * 864e5) subscribe().then(keep).catch(() => {}); // ব্রাউজার মাঝে মাঝে ঠিকানা বদলায়
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - last > 6e5) look(); });
}
export const tongue = () => { if (C.opens) keep().then(() => join()).catch(() => {}); };

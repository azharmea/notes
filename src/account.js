// অ্যাকাউন্টের পর্দা: লগইন, ইমেইল যাচাই, ডিভাইস, পেইড প্ল্যান
import * as N from './native.js';
import * as db from './db.js';
import * as Y from './sync.js';
import * as Ilm from './ilm.js';
import { api } from './sync.js';
import { t, num, when, lang } from './i18n.js';
import { mine } from './share.js';
import { h, icon, toast, sheet, ask, form } from './ui.js';

let X; // app.js দেয়: {draw, flush, wiped, reload}
export const setup = x => { X = x; };
export const why = e => { const k = 'e_' + e.code; const m = t(k); return (m === k ? t('e_server') : m) + (e.more?.wait ? ' ' + num(e.more.wait) : ''); };
const go = f => async v => { try { return await f(v) || ''; } catch (e) { if (!e.code) console.error(e); return why(e); } };
const run = async f => { try { return await f(); } catch (e) { toast(why(e)); } };
const pw = (k, label, ac) => ({ k, label, type: 'password', autocomplete: ac, w: 'full' });
const me = () => Y.account()?.me;
export const size = b => b < 1048576 ? num(Math.ceil(b / 1024)) + ' KB' : b < 1073741824 ? num(+(b / 1048576).toFixed(1)) + ' MB' : num(+(b / 1073741824).toFixed(1)) + ' GB';

const FOREVER = 253370764800000, TERM = ['m1', 'm6', 'y1', 'y2', 'life'], TB = { m1: '১ মাস', m6: '৬ মাস', y1: '১ বছর', y2: '২ বছর', life: 'আজীবন' }, money = x => /^[\d০-৯٠-٩.,]+$/.test(x) ? '৳' + x : x; // শুধু সংখ্যা লিখলে টাকা ধরা হয়
let google = false;
async function entered(m, mailed) {
  const a = Y.account();
  if (a && a.id !== m.id) { // এই ডিভাইসে অন্য কারও নোট আছে: মেশানো যাবে না
    if (!await ask(t('otherAcct'), t('otherAcctQ'), t('otherYes'))) { await api('logout', {}).catch(() => {}); return false; }
    await X.closeAll(); await db.wipe(); X.reset();
  }
  await Y.begin(m); toast(t('signedIn')); X.draw(); if (mailed) verify();
  return true;
}
const seal = () => h('div', { class: 'seal' }, h('i', {}, icon('logo')), h('p', {}, t('signWhy')));
const googleBtn = () => google && h('div', { class: 'gwrap' }, h('a', { class: 'google', href: '/api/google', onclick: e => { X.flush(); if (N.app) { e.preventDefault(); toBrowser(); } } }, icon('google'), h('span', {}, t('withGoogle'))), h('div', { class: 'or' }, h('span', {}, t('or'))));
export async function signIn(top) {
  await run(async () => { google = (await api('me')).google; });
  let r, flip; const v = await form(top?.title || t('signIn'), { why: top?.why, top: h('div', {}, seal(), googleBtn() || null), yes: t('signIn'), fields: [{ k: 'username', label: t('userOrMail'), autocomplete: 'username', autocapitalize: 'none', dir: 'ltr', w: 'full' }, pw('password', t('pass'), 'current-password')], check: go(async v => { r = await api('login', v); }), extra: [t('forgot'), () => { flip = forgot; }], second: [t('noAcct'), () => { flip = signUp; }] });
  if (flip) return flip(); if (v) return entered(r.me);
}
export async function signUp() {
  let r, flip; const v = await form(t('signUp'), { top: h('div', {}, seal(), googleBtn() || null), yes: t('signUp'), fields: [{ k: 'username', label: t('username'), autocomplete: 'username', autocapitalize: 'none', dir: 'ltr', w: 'full', placeholder: 'abdullah.92' }, pw('password', t('passNew'), 'new-password'), { k: 'email', label: t('emailOpt'), type: 'email', autocomplete: 'email', dir: 'ltr', w: 'full' }], check: go(async v => { if (v.password.length < 8) return t('short'); r = await api('signup', { ...v, lang: lang() }); }), second: [t('haveAcct'), () => { flip = signIn; }], foot: h('a', { class: 'foot', href: '/privacy', target: '_blank', rel: 'noopener' }, t('privacy')) });
  if (flip) return flip(); if (v) await entered(r.me, r.mailed);
}
// Google নিজে অ্যাপের ভেতরের পর্দায় লগইন করতে দেয় না। তাই ব্রাউজারে লগইন, তারপর একবারের কোড নিয়ে অ্যাপে ফেরা।
// কোডটি অন্য কেউ পেলেও কাজে লাগবে না: সঙ্গে এই ডিভাইসে রাখা গোপন অংশটিও লাগে (PKCE)
const b64u = u => btoa(String.fromCharCode(...u)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function toBrowser() { const v = b64u(crypto.getRandomValues(new Uint8Array(32))); localStorage.setItem('ilm-g', v); N.call('openUrl', location.origin + '/api/google?app=' + b64u(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v))))); }
export async function fromBrowser(code) { const verifier = localStorage.getItem('ilm-g'); localStorage.removeItem('ilm-g'); if (code === 'fail' || !verifier) return toast(t('googleFail')); await run(async () => { const r = await api('google/app', { code, verifier }); document.querySelector('dialog[open]')?.close(); await entered(r.me); }); }
export const arrived = () => run(async () => { const r = await api('me'); if (r.me) await entered(r.me); });
async function forgot() {
  let name; if (!await form(t('forgot'), { why: t('forgotWhy'), yes: t('sendCode'), fields: [{ k: 'username', label: t('userOrAnyMail'), dir: 'ltr', autocapitalize: 'none', w: 'full' }], check: go(async v => { name = v.username; await api('forgot', { ...v, lang: lang() }); }) })) return;
  let r; if (await form(t('newPass'), { why: t('codeSent'), yes: t('save'), fields: [{ k: 'code', label: t('sixCode'), inputmode: 'numeric', autocomplete: 'one-time-code', dir: 'ltr', maxlength: 6, w: 'full' }, pw('password', t('newPass'), 'new-password')], check: go(async v => { if (v.password.length < 8) return t('short'); r = await api('reset', { username: name, code: digits(v.code), password: v.password }); }) })) return entered(r.me);
}
const digits = s => s.replace(/[০-৯]/g, c => c.charCodeAt(0) - 0x9e6).replace(/[٠-٩]/g, c => c.charCodeAt(0) - 0x660).replace(/\D/g, '');
export async function verify(send) {
  if (send) { try { await api('verify/send', { lang: lang() }); } catch (e) { toast(why(e)); if (e.code !== 'slow') return; } }
  let r; const v = await form(t('verifyT'), { why: `${t('verifyWhy')} ${me()?.email || ''}`, yes: t('verifyBtn'), fields: [{ k: 'code', label: t('sixCode'), inputmode: 'numeric', autocomplete: 'one-time-code', dir: 'ltr', maxlength: 6, w: 'full' }], check: go(async v => { r = await api('verify', { code: digits(v.code) }); }), extra: [t('resend'), () => verify(true)] });
  if (v) { await Y.setMe(r.me); toast(t('verified')); X.draw(); }
}
export const proveMail = () => me()?.email ? verify(true) : setEmail();
async function setEmail() {
  const m = me(); const v = await form(t(m.email ? 'mailChange' : 'mailAdd'), { yes: t('sendCode'), fields: [{ k: 'email', label: t('email'), type: 'email', dir: 'ltr', autocomplete: 'email', w: 'full' }, m.hasPw && pw('password', t('pass'), 'current-password')].filter(Boolean), check: go(v => api('email', { ...v, lang: lang() }).then(() => '')) });
  if (v) { const e = v.email.toLowerCase(); await Y.setMe({ ...m, email: m.emailOk ? m.email : e }); let r; const c = await form(t('verifyT'), { why: `${t('verifyWhy')} ${e}`, yes: t('verifyBtn'), fields: [{ k: 'code', label: t('sixCode'), inputmode: 'numeric', autocomplete: 'one-time-code', dir: 'ltr', maxlength: 6, w: 'full' }], check: go(async v => { r = await api('verify', { code: digits(v.code) }); }) }); if (c) { await Y.setMe(r.me); toast(t('verified')); } X.draw(); }
}
async function changePw() { if (await form(t('changePw'), { why: t('changePwWhy'), fields: [pw('old', t('pass'), 'current-password'), pw('password', t('newPass'), 'new-password')], check: go(v => v.password.length < 8 ? t('short') : api('password', v).then(() => '')) })) toast(t('saved')); }
async function devices() {
  const r = await run(() => api('devices')); if (!r) return;
  const d = sheet(t('devices'), [h('p', {}, t('devWhy')), h('div', { class: 'devs' }, r.list.map(x => h('div', {}, icon(/Android|iPhone/.test(x.device) ? 'phone' : 'monitor'), h('span', {}, h('strong', { dir: 'ltr' }, x.device), h('small', {}, x.here ? t('thisDev') : t('lastSeen') + ' ' + when(x.seen, true))), !x.here && h('button', { type: 'button', class: 'plain', onclick: async e => { const row = e.target.closest('div'); d.close(); if (await ask(t('devOut'), t('devOutQ'), t('devOut'))) await run(() => api('devices/out', { pub: x.pub })); devices(); } }, t('devOut')))))]);
}
export async function signOut() {
  await X.flush(); await Y.sync(); const left = await Y.pending();
  if (!await ask(t('signOut'), left ? t('signOutLeft') : t('signOutQ'), t('signOut'), !!left)) return;
  try { await api('logout', {}); } catch (e) { return toast(why(e)); }
  await X.closeAll(); await db.wipe(); X.wiped();
}
async function removeAcct() {
  const m = me(); if (!await form(t('delAcct'), { why: t('delAcctQ'), yes: t('delAcct'), fields: m.hasPw ? [pw('password', t('pass'), 'current-password')] : [], check: go(v => api('delete-account', v).then(() => '')) })) return;
  for (const k of await db.keys('sync')) await db.del('sync', k); await db.del('kv', 'acct'); await db.del('kv', 'join'); Y.end(); X.draw(); toast(t('delAcctOk'));
}
export async function plan() {
  const p = await run(() => api('plan')); if (!p) return; const pct = Math.min(100, p.used / p.quota * 100), paid = p.paidUntil > Date.now();
  let method = p.methods[0]?.id, pick = (p.plans.find(x => x.id === 'y1') || p.plans[0])?.id; const err = h('p', { class: 'err', role: 'alert' });
  const trx = h('input', { id: 'trx', dir: 'ltr', autocomplete: 'off', autocapitalize: 'characters' }), snd = h('input', { id: 'snd', dir: 'ltr', autocomplete: 'off', inputmode: 'tel' }), to = h('p', { class: 'payto', dir: 'auto' });
  const seg = (list, cur, f) => { const b = h('div', { class: 'seg' }, list.map(([v, l]) => h('button', { type: 'button', 'aria-pressed': String(v === cur), onclick: e => { b.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); f(v); } }, l))); return b; };
  const terms = list => { const b = h('div', { class: 'plans', role: 'group' }, list.map(([v, l, m]) => h('button', { type: 'button', 'aria-pressed': String(v === pick), onclick: e => { pick = v; b.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === e.currentTarget))); } }, h('span', {}, l), h('b', {}, m)))); return b; };
  const show = v => { method = v; to.textContent = p.methods.find(m => m.id === v)?.to || ''; }; show(method);
  const send = h('button', { type: 'button', class: 'main', onclick: async () => { send.disabled = true; err.textContent = ''; try { await api('pay', { plan: pick, method, trx: trx.value, sender: snd.value }); d.close(); toast(t('paySent'), null, null, 8000); } catch (e) { err.textContent = why(e); } send.disabled = false; } }, t('paySend'));
  const d = sheet(t('plan'), h('div', { class: 'sets' }, h('section', {}, h('h3', {}, paid ? p.paidUntil >= FOREVER ? t('planLife') : t('planPaid') + ' ' + when(p.paidUntil) : t('planFree')), h('div', { class: 'meter', role: 'img', 'aria-label': size(p.used) + ' / ' + size(p.quota) }, h('i', { style: `width:${pct}%` })), h('p', {}, size(p.used) + ' / ' + size(p.quota))),
    p.plans.length && p.methods.length ? h('section', {}, h('h3', {}, t('payT')), h('p', {}, t('payGet') + ' ' + size(p.paidMB * 1048576)), terms(p.plans.map(x => [x.id, x.id === 'life' ? t('life') : t(x.id), money(x.price)])), h('p', { class: 'step' }, t('payHow')), seg(p.methods.map(m => [m.id, t(m.id)]), method, show), to, h('div', { class: 'fields' }, h('label', { class: 'full' }, h('span', {}, t('trx')), trx), h('label', { class: 'full' }, h('span', {}, t('sender')), snd)), err, h('div', { class: 'acts' }, send)) : h('section', {}, h('p', {}, t('noPlans'))),
    p.mine.length ? h('section', {}, h('h3', {}, t('payMine')), p.mine.map(x => h('p', { class: 'mine' }, h('b', { dir: 'ltr' }, x.trx), ' ' + money(x.price) + ', ', h('span', { class: 'p-' + x.status }, t('p_' + x.status)), x.note ? ': ' + x.note : ''))) : null));
}
export function open() {
  const m = me(); if (!m || Y.state() === 'login') return signIn();
  api('me').then(r => r.me && Y.setMe(r.me)).catch(() => {});
  const item = (ic, l, f, sub, red) => h('button', { type: 'button', class: red ? 'red' : '', onclick: () => { d.close(); f(); } }, icon(ic), h('span', {}, l, sub && h('small', { dir: 'auto' }, sub)));
  const d = sheet(m.username || m.name || t('account'), h('div', { class: 'acct' }, h('p', { class: 'sy ' + Y.state() }, t('s_' + Y.state())),
    item('mail', t(m.email ? 'email' : 'mailAdd'), !m.email ? setEmail : m.emailOk ? setEmail : () => verify(true), !m.email ? t('mailWhy') : m.email + (m.emailOk ? '' : ' (' + t('notVerified') + ')')),
    m.email && !m.emailOk ? item('pencil', t('mailChange'), setEmail) : null, item('globe', t('myPage'), mine, t('myPageW')), item('gauge', t('plan'), plan, `${size(m.used)} / ${size(m.quota)}`), item('monitor', t('devices'), devices), m.hasPw ? item('key', t('changePw'), changePw) : null,
    m.admin ? item('shield', 'অ্যাডমিন', admin) : null, item('logout', t('signOut'), signOut), item('trash', t('delAcct'), removeAcct, null, true)));
}
// পাশের তালিকার নিচে অ্যাকাউন্টের বোতাম
export function badge() { // ফোনের উপরে নিজের অ্যাকাউন্ট
  const m = me(); return h('button', { type: 'button', class: 'ib whob', 'aria-label': m ? t('account') : t('signIn'), onclick: () => open() }, m ? h('i', { class: 'av ' + Y.state() }, (m.username || m.name || '?')[0].toUpperCase()) : icon('user'));
}
export function row() {
  const m = me(), s = Y.state();
  return h('button', { type: 'button', class: 'nav setb who', onclick: () => { document.body.classList.remove('drawer'); open(); } }, m ? h('i', { class: 'av ' + s }, (m.username || m.name || '?')[0].toUpperCase()) : icon('user'), h('span', { dir: 'auto' }, m ? m.username || m.name || m.email : t('signIn'), h('small', {}, m ? t('s_' + s) : t('signWhy'))));
}
export function nag() {
  const m = me(), s = Y.state(); if (!m) return null; const box = (x, l, f) => h('div', { class: 'nag' }, h('span', {}, x), h('button', { type: 'button', onclick: f }, l));
  if (s === 'login') return box(t('s_login'), t('signIn'), signIn); if (s === 'full') return box(t('s_full'), t('plan'), plan);
  if (!m.email) return box(t('mailWhy'), t('mailAdd'), setEmail); if (!m.emailOk) return box(t('nagVerify'), t('verifyBtn'), () => verify(true)); return null;
}

/* ---------- অ্যাডমিন (মালিক ও তাঁর দল, তাই শুধু বাংলা) ---------- */
// notes.ilmchat.com/admin: লগইন, যাচাই, তারপর সোজা অ্যাডমিন পাতা। অনুমতি সার্ভারই দেখে
export async function adminGate() {
  const r = await run(() => api('me')); if (!r) return;
  if (!r.me) { if (!await signIn({ title: 'অ্যাডমিন লগইন', why: 'পাসওয়ার্ড মনে না থাকলে "ভুলে গেছি" চাপুন, ইমেইলে কোড যাবে।' })) return; }
  else if (me()?.id !== r.me.id) { if (!await entered(r.me)) return; } else await Y.setMe(r.me);
  if (!me()?.admin && me()?.email && !me().emailOk) await verify(true);
  X.draw(); if (me()?.admin) return admin();
  if (me()?.emailOk || !me()?.email) if (await ask('এটি অ্যাডমিন অ্যাকাউন্ট নয়', `এই অ্যাকাউন্টের ইমেইল: ${me()?.email || 'দেওয়া নেই'}। অ্যাডমিনের ইমেইল বসালে পাতাটি খুলবে।`, t(me()?.email ? 'mailChange' : 'mailAdd'), false)) { await setEmail(); if (me()?.admin) return admin(); }
}
// কাউকে মেয়াদ দেওয়া: এক চাপে পুরো মেয়াদ, বাকি মেয়াদের সাথে যোগ হয়
const grant = x => new Promise(ok => {
  let done = false, pick = 'y1'; const life = x.paid_until >= FOREVER, paid = x.paid_until > Date.now(), err = h('p', { class: 'err', role: 'alert' }), who = x.username || x.name || x.email;
  const give = async plan => { try { await api('admin/user', { id: x.id, plan }); done = true; toast(plan === 'off' ? 'পেইড বন্ধ হয়েছে' : `${who}: ${TB[plan]} দেওয়া হয়েছে`); d.close(); } catch (e) { err.textContent = why(e); } };
  const row = h('div', { class: 'plans', role: 'group' }, TERM.map(k => h('button', { type: 'button', 'aria-pressed': String(k === pick), onclick: e => { pick = k; row.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } }, TB[k])));
  const d = sheet('মেয়াদ দিন: ' + who, [h('p', {}, life ? 'এখন আজীবন পেইড।' : paid ? `এখন ${when(x.paid_until)} পর্যন্ত পেইড। নতুন মেয়াদ এর সাথে যোগ হবে।` : 'এখন ফ্রি। মেয়াদ আজ থেকে শুরু হবে।'), !life && row, err, h('div', { class: 'acts' }, paid && h('button', { type: 'button', class: 'plain', onclick: async () => { if (await ask('পেইড বন্ধ করবেন?', `${who}-এর বাকি মেয়াদ মুছে ফ্রি হয়ে যাবে। নোট মুছবে না।`, 'বন্ধ করো')) give('off'); } }, 'পেইড বন্ধ'), !life && h('button', { type: 'button', class: 'main', onclick: () => give(pick) }, 'মেয়াদ দাও'))], { onclose: () => ok(done) });
});
// একজনের আলাদা সীমা। খালি মানে সাধারণ নিয়ম; ব্যবহারের চেয়ে কম দিলে আগে জানানো হয়
async function room(x, s) {
  const who = x.username || x.name || x.email, base = x.paid_until > Date.now() ? s.paidMB : s.freeMB, v = await form('আলাদা সীমা: ' + who, { why: `এখন ব্যবহার করছেন ${size(x.used)}। সাধারণ নিয়মে তাঁর সীমা ${num(base)} MB। ঘর খালি রাখলে সাধারণ নিয়মই চলবে।`, fields: [{ k: 'mb', label: 'সীমা (MB), ১০০০ MB মানে প্রায় ১ GB', value: x.room ?? '', inputmode: 'numeric', w: 'full' }], yes: 'সেভ করো', check: v => v.mb && !(/^[\d০-৯٠-٩,]+$/.test(v.mb) && +digits(v.mb) >= 1 && +digits(v.mb) <= 1e6) ? '১ থেকে ১০,০০,০০০-এর মধ্যে একটি সংখ্যা দিন।' : '' }); if (!v) return false;
  const mb = v.mb ? +digits(v.mb) : null; if ((mb ?? base) * 1048576 < x.used && !await ask('ব্যবহারের চেয়ে কম', `${who} এখনই ${size(x.used)} ব্যবহার করছেন। এই সীমা দিলে তাঁর নতুন লেখা সার্ভারে উঠবে না, পুরনো নোট মুছবে না।`, 'তবু দাও')) return false;
  const r = await run(() => api('admin/user', { id: x.id, room: mb })); if (r) toast(mb ? `${who}: সীমা ${num(mb)} MB` : `${who}: সাধারণ সীমা`); return !!r;
}
// সবাইকে খবর: লেখা, ফোনে যেমন দেখাবে তার নমুনা, তারপর পাকা সম্মতি
function news() {
  const F = {}, L = ['bn', 'ar', 'en'], old = h('div', { class: 'olds' }), st = h('p', { class: 'sy', role: 'status' }), err = h('p', { class: 'err', role: 'alert' }), v = k => F[k].value.trim();
  const pt = h('strong', { dir: 'auto' }), pb = h('span', { dir: 'auto' }), show = () => { pt.textContent = v('tbn') || 'শিরোনাম'; pb.textContent = v('bbn') || 'আপনার কথা এখানে যেমন দেখাবে'; };
  const one = (k, l, max) => { const n = h('small', {}, `${num(0)}/${num(max)}`); return h('label', { class: 'full' }, h('span', {}, l, k === 'link' ? null : n), F[k] = h(k[0] === 'b' ? 'textarea' : 'input', { id: 'kh-' + k, maxlength: String(max), rows: '3', dir: k === 'link' ? 'ltr' : 'auto', oninput: e => { n.textContent = `${num(e.target.value.length)}/${num(max)}`; err.textContent = ''; show(); } })); };
  const load = async () => { const r = await run(() => api('admin/khobor')); if (!r) return; old.replaceChildren(...r.list.map(x => h('div', { class: 'pay' }, h('p', {}, h('strong', { dir: 'auto' }, x.t.bn)), h('p', { dir: 'auto' }, x.b.bn), h('small', {}, `${when(x.at, true)}, নোটিফিকেশন উঠেছে ${num(x.shown)}টি ফোনে`), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: async () => { if (await ask('খবরটি তুলে নেবেন?', 'যাঁরা এখনো পাননি তাঁরা আর পাবেন না, অ্যাপের খবরের তালিকা থেকেও সরে যাবে। যাঁদের ফোনে উঠে গেছে সেখান থেকে ফেরানো যায় না।', 'তুলে নাও')) { await run(() => api('admin/khobor/del', { id: x.id })); load(); } } }, 'তুলে নাও'), !x.done && h('button', { type: 'button', class: 'main', onclick: () => push(x.id) }, 'বাকিদের পাঠাও'))))); };
  const push = async id => { go.disabled = true; let app = false; try { for (;;) { const r = await api('admin/khobor/push', { id }); app ||= r.app; st.textContent = `পাঠানো হয়েছে। ব্রাউজারে গেছে ${num(r.sent)}টি, ${app ? 'Android অ্যাপে সঙ্গে সঙ্গে গেছে।' : 'Android অ্যাপে সাধারণত আধা ঘণ্টার মধ্যে পৌঁছাবে।'}`; if (r.done) break; } } catch (e) { st.textContent = 'মাঝপথে থেমেছে: ' + why(e) + ' নিচের "বাকিদের পাঠাও" চাপুন।'; } go.disabled = false; load(); };
  const go = h('button', { type: 'button', class: 'main', id: 'kh-go', onclick: async () => {
    err.textContent = !v('tbn') || !v('bbn') ? 'বাংলা শিরোনাম ও বার্তা দুটোই লিখুন।' : v('link') && !/^https:\/\/\S+$/.test(v('link')) ? 'লিংক https:// দিয়ে শুরু হবে।' : ''; if (err.textContent) return;
    if (!await ask('সবাইকে পাঠাবেন?', `"${v('tbn')}": ${v('bbn')} (ফোনে একবার উঠে গেলে আর ফেরানো যায় না)`, 'এখনই পাঠাও', false)) return;
    go.disabled = true; let r; try { r = await api('admin/khobor', { t: Object.fromEntries(L.map(l => [l, v('t' + l)])), b: Object.fromEntries(L.map(l => [l, v('b' + l)])), link: v('link') }); } catch (e) { err.textContent = e.code === 'slow' ? 'আজ ৬টি খবর পাঠানো হয়ে গেছে, কাল আবার পারবেন।' : why(e); go.disabled = false; return; }
    for (const e of Object.values(F)) { e.value = ''; e.dispatchEvent(new Event('input')); } await push(r.id);
  } }, 'সবাইকে পাঠাও');
  const box = h('section', { class: 'khpub' }, h('h3', {}, 'সবাইকে খবর পাঠান'), h('p', {}, 'যাঁদের নোটিফিকেশন চালু তাঁদের ফোনে যাবে, বাকিরা অ্যাপ খুললে উপরে দেখবেন। দিনে সর্বোচ্চ ৬টি।'),
    h('div', { class: 'fields' }, one('tbn', 'শিরোনাম', 60), one('bbn', 'বার্তা', 400)), h('details', {}, h('summary', {}, 'আরবি, ইংরেজি ও লিংক (না দিলেও চলে)'), h('div', { class: 'fields' }, one('tar', 'আরবি শিরোনাম', 60), one('bar', 'আরবি বার্তা', 400), one('ten', 'ইংরেজি শিরোনাম', 60), one('ben', 'ইংরেজি বার্তা', 400), one('link', 'লিংক (https://…)', 300))),
    h('div', { class: 'kprev', 'aria-hidden': 'true' }, h('i', {}, icon('logo')), h('div', {}, h('small', {}, 'ইলম দফতর, এখন'), pt, pb)), err, st, h('div', { class: 'acts' }, go), old);
  show(); load(); return box;
}
// অ্যাডমিন দল: শুধু প্রধান দেখেন। যোগ, ক্ষমতা বদল, বাদ, আর কে কখন কী করেছেন
const ROLE = { full: 'পূর্ণ অ্যাডমিন', help: 'সহকারী' }, CAN = { full: 'সদস্য, সীমা, দাম, খবর, পেমেন্ট, অভিযোগ: সব পারবেন। শুধু অ্যাডমিন দল বদলাতে পারবেন না।', help: 'শুধু পেমেন্ট মেলানো আর অভিযোগ দেখা।' };
const DID = { payok: 'পেমেন্ট অনুমোদন', payno: 'পেমেন্ট বাতিল', plan: 'মেয়াদ বদল', room: 'সীমা বদল', block: 'অ্যাকাউন্ট বন্ধ', unblock: 'অ্যাকাউন্ট চালু', settings: 'দাম ও নম্বর সেভ', news: 'সবাইকে খবর', ilm: 'ইলমের বাক্সে পাঠ', ilmedit: 'পাঠ বদলানো', ilmoff: 'পাঠ তুলে নেওয়া', msg: 'একজনকে বার্তা', newsoff: 'খবর তুলে নেওয়া', share: 'শেয়ার করা পাতা বন্ধ', shareok: 'শেয়ার করা পাতা ঠিক আছে', paka: 'পাকা নোটের লিঙ্ক বন্ধ', pakaok: 'পাকা নোটের লিঙ্ক চালু', team: 'অ্যাডমিন যোগ বা বদল', teamoff: 'অ্যাডমিন বাদ' };
const about = x => x.about.replace(/ (full|help)$/, (_, k) => ', ' + ROLE[k]).replace(/, (m1|m6|y1|y2|life)(?=,|$)/, (_, k) => ', ' + TB[k]).replace(/, off$/, ', পেইড বন্ধ');
function team() {
  const list = h('div', { class: 'devs' }), log = h('div', { class: 'devs' }), err = h('p', { class: 'err', role: 'alert' }), mail = h('input', { type: 'checkbox', id: 'tm-mail' }), can = h('p', {}); let role = 'help';
  const email = h('input', { id: 'tm-email', type: 'email', dir: 'ltr', autocomplete: 'off', maxlength: '200', oninput: () => { err.textContent = ''; } }), pick = h('div', { class: 'plans', role: 'group' }), show = () => { pick.replaceChildren(...['help', 'full'].map(k => h('button', { type: 'button', 'aria-pressed': String(k === role), onclick: () => { role = k; show(); } }, ROLE[k]))); can.textContent = CAN[role]; };
  const load = async () => { const r = await run(() => api('admin/team')); if (!r) return;
    list.replaceChildren(h('div', {}, h('span', {}, h('strong', { dir: 'auto' }, r.chief), h('small', {}, 'প্রধান অ্যাডমিন, এঁকে বাদ দেওয়া যায় না'))), ...r.list.map(x => h('div', {}, h('span', {}, h('strong', { dir: 'auto' }, x.email), h('small', { dir: 'auto' }, [ROLE[x.role], x.mail ? 'ইমেইল পান' : '', !x.email_ok ? 'এই ইমেইলে যাচাই করা অ্যাকাউন্ট এখনো নেই, তাই ক্ষমতাও নেই' : x.seen ? 'শেষ এসেছেন ' + when(x.seen, true) : ''].filter(Boolean).join(', '))),
      h('button', { type: 'button', class: 'plain', onclick: () => { email.value = x.email; role = x.role; mail.checked = !!x.mail; show(); email.focus(); } }, 'বদলান'), h('button', { type: 'button', class: 'plain', onclick: async () => { if (await ask('অ্যাডমিন থেকে বাদ দেবেন?', `${x.email}-এর ক্ষমতা এখনই চলে যাবে। তাঁর অ্যাকাউন্ট ও নোট থাকবে।`, 'বাদ দাও')) { await run(() => api('admin/team/del', { email: x.email })); load(); } } }, 'বাদ'))));
    log.replaceChildren(...r.log.length ? r.log.map(x => h('div', {}, h('span', {}, h('strong', { dir: 'auto' }, `${DID[x.what] || x.what}${x.about ? ': ' + about(x) : ''}`), h('small', { dir: 'auto' }, `${x.who}, ${when(x.at, true)}`)))) : [h('p', {}, 'এখনো কিছু নেই।')]); };
  const go = h('button', { type: 'button', class: 'main', id: 'tm-go', onclick: async () => { const e = email.value.trim().toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { err.textContent = 'ইমেইলটি ঠিক করে লিখুন।'; return; }
    if (!await ask('ইমেইলটি আরেকবার মিলিয়ে নিন', `${e} হবেন ${ROLE[role]}। ${CAN[role]} এক অক্ষর ভুল হলে অন্য কেউ এই ক্ষমতা পেতে পারেন।`, 'ঠিক আছে, দাও', false)) return;
    go.disabled = true; try { await api('admin/team', { email: e, role, mail: mail.checked }); toast(`${e}: ${ROLE[role]}`); email.value = ''; mail.checked = false; load(); } catch (x) { err.textContent = x.code === 'input' ? 'এই ইমেইল যোগ করা যায় না। প্রধানের ইমেইল, বা দলে ২০ জন হয়ে গেছে।' : why(x); } go.disabled = false; } }, 'সেভ করো');
  show(); load(); return h('section', { class: 'team' }, h('h3', {}, 'অ্যাডমিন দল'), list, h('div', { class: 'fields' }, h('label', { class: 'full' }, h('span', {}, 'ইমেইল (নতুন, বা যাঁর ক্ষমতা বদলাবেন)'), email)), pick, can, h('label', { class: 'ck' }, mail, h('span', {}, 'নতুন পেমেন্ট ও অভিযোগ এলে তাঁকেও ইমেইল পাঠাও')), err, h('div', { class: 'acts' }, go), h('details', {}, h('summary', {}, 'কে কখন কী করেছেন (শেষ ১০০টি)'), log));
}
// একজনকে লেখা: তাঁর ফোনে নোটিফিকেশন যায়, আর ঘণ্টার তালিকায় থাকে
function write(x) {
  const who = x.username || x.name || x.email, err = h('p', { class: 'err', role: 'alert' }), n = h('small', {}, `${num(0)}/${num(300)}`), i = h('textarea', { id: 'ms-text', rows: '4', maxlength: '300', dir: 'auto', oninput: () => { n.textContent = `${num(i.value.length)}/${num(300)}`; err.textContent = ''; } });
  const go = h('button', { type: 'button', class: 'main', onclick: async () => { const v = i.value.trim(); if (!v) { err.textContent = 'কী জানাতে চান লিখুন।'; return; } go.disabled = true; try { const r = await api('admin/msg', { id: x.id, text: v }); d.close(); toast(r.sent ? `${who}: নোটিফিকেশন গেছে` : `${who}-এর ফোনে নোটিফিকেশন চালু নেই। অ্যাপ খুললে ঘণ্টায় দেখবেন।`, null, null, 9000); } catch (e) { err.textContent = why(e); go.disabled = false; } } }, 'পাঠাও');
  const d = sheet('বার্তা: ' + who, [h('div', { class: 'fields msgf' }, h('label', { class: 'full' }, h('span', {}, 'শুধু ইনিই পাবেন', n), i)), err, h('div', { class: 'acts' }, go)]); i.focus();
}
// মেটানো পেমেন্ট
function paid() {
  const list = h('div', {}), q = h('input', { id: 'pd-q', dir: 'ltr', autocomplete: 'off', oninput: () => { clearTimeout(load.t); load.t = setTimeout(load, 300); } });
  async function load() { const r = await run(() => api('admin/pays?q=' + encodeURIComponent(q.value.trim()))); if (!r) return; list.replaceChildren(...r.list.length ? r.list.map(p => h('div', { class: 'pay' }, h('p', {}, h('strong', { dir: 'auto' }, p.username || p.email || p.name || 'মোছা অ্যাকাউন্ট'), `, ${TB[p.plan] || p.plan}, ${money(p.price)}, ${t(p.method)} `, h('b', { class: 'pst ' + (p.status === 'approved' ? 'g' : 'r') }, p.status === 'approved' ? 'মানা হয়েছে' : 'বাতিল')), h('p', {}, 'TrxID: ', h('b', { dir: 'ltr' }, p.trx), ', প্রেরক: ', h('b', { dir: 'ltr' }, p.sender)), p.note ? h('p', { dir: 'auto' }, 'কারণ: ' + p.note) : null, h('small', {}, when(p.decided || p.created, true)))) : [h('p', {}, q.value.trim() ? 'মেলেনি।' : 'এখনো কিছু নেই।')]); }
  load(); return h('section', {}, h('h3', {}, 'পুরনো পেমেন্ট'), h('div', { class: 'fields' }, h('label', { class: 'full' }, h('span', {}, 'TrxID, প্রেরকের নম্বর বা ইউজারনেমের শুরু'), q)), list);
}
async function admin(at) {
  const r = await run(() => api('admin')); if (!r) return; const helper = r.role === 'help', s = r.settings, pend = r.payments.filter(p => p.status === 'pending');
  const act = async (id, ok) => { let note = ''; if (!ok) { const v = await form('বাতিলের কারণ', { fields: [{ k: 'n', label: 'কারণ (ব্যবহারকারী দেখবেন)', w: 'full' }], yes: 'বাতিল করো' }); if (!v) return; note = v.n; } await run(() => api('admin/decide', { id, ok, note })); d.close(); admin('pay'); };
  const who = p => p.username || p.email || p.name || 'মোছা অ্যাকাউন্ট', F = {};
  const inp = (k, l, v, w) => h('label', { class: w || '' }, h('span', {}, l), F[k] = h('input', { id: 'ad-' + k, value: String(v ?? ''), dir: 'auto' })), err = h('p', { class: 'err' });
  const users = h('div', { class: 'devs usrs' }), find = async q => { const u = await run(() => api('admin/users?q=' + encodeURIComponent(q))); if (u) users.replaceChildren(...u.list.map(x => h('div', {}, h('span', {}, h('strong', { dir: 'auto' }, x.username || x.name || '?'), h('small', { dir: 'auto' }, [x.email && x.email + (x.email_ok ? '' : ' (যাচাই হয়নি)'), size(x.used) + (x.room != null ? ` / ${num(x.room)} MB (আলাদা সীমা)` : ''), x.paid_until >= FOREVER ? 'আজীবন পেইড' : x.paid_until > Date.now() ? 'পেইড ' + when(x.paid_until) + ' পর্যন্ত' : 'ফ্রি', x.blocked ? 'বন্ধ' : ''].filter(Boolean).join(', '))), h('button', { type: 'button', class: 'plain', onclick: () => write(x) }, 'বার্তা'), h('button', { type: 'button', class: 'plain', onclick: async () => { if (await grant(x)) find(q); } }, 'মেয়াদ'), h('button', { type: 'button', class: 'plain', onclick: async () => { if (await room(x, s)) find(q); } }, 'সীমা'), h('button', { type: 'button', class: 'plain', onclick: async () => { if (await ask(x.blocked ? 'আবার চালু' : 'অ্যাকাউন্ট বন্ধ', x.blocked ? 'আবার লগইন করতে পারবেন।' : 'লগইন ও সিঙ্ক বন্ধ হবে, নোট মুছবে না।', x.blocked ? 'চালু করো' : 'বন্ধ করো')) { await run(() => api('admin/user', { id: x.id, blocked: !x.blocked })); find(q); } } }, x.blocked ? 'চালু' : 'বন্ধ')))); };
  const rep = h('div', {}), reports = async () => { const x = await run(() => api('admin/reports')); if (!x) return; bad = x.list.length; if (!now) show(''); const do_ = async (id, block) => { if (await run(() => api('admin/share', { id, block }))) reports(); }; const W = { fake: 'প্রতারণা', false: 'ভুল উদ্ধৃতি', abuse: 'অশালীন', copy: 'অন্যের লেখা/নাম', other: 'অন্য' };
    rep.replaceChildren(...x.list.length ? x.list.map(s => h('div', { class: 'pay' }, h('p', {}, h('a', { href: `https://${x.host}/${s.share}`, target: '_blank', rel: 'noopener', dir: 'auto' }, s.title || s.share), `, লেখক: ${s.name || s.username}`), h('p', {}, `${num(s.n)}টি অভিযোগ: ${s.reasons.split(',').map(k => W[k] || k).join(', ')}`), s.words.replace(/[ |]/g, '') ? h('p', { dir: 'auto' }, s.words) : null, h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => do_(s.share, false) }, 'সমস্যা নেই'), h('button', { type: 'button', class: 'danger', onclick: () => do_(s.share, true) }, 'পাতাটি বন্ধ করো')))) : [h('p', {}, 'কোনো অভিযোগ নেই।')]); };
  const kill = h('input', { id: 'ad-kill', dir: 'ltr', placeholder: 'https://…' }), one = block => async () => { const hs = /\/h\/([A-Za-z0-9]{16})\/?$/.exec(kill.value.trim())?.[1]; if (hs) { if (await run(() => api('admin/hisab', { link: hs, block }))) toast(block ? 'হিসাবের লিঙ্ক বন্ধ হয়েছে। খাতাটি মালিকের কাছে আছে।' : 'আবার চালু হয়েছে'); return; } const pk = /\/k\/([A-Za-z0-9]{16})\/?$/.exec(kill.value.trim())?.[1]; if (pk) { if (await run(() => api('admin/paka', { link: pk, block }))) toast(block ? 'পাকা নোটের বাইরের লিঙ্ক বন্ধ হয়েছে। খাতাটি দুজনের কাছে আছে।' : 'আবার চালু হয়েছে'); return; } const id = /([A-Za-z0-9]{10})\/?$/.exec(kill.value.trim())?.[1]; if (!id) return toast('ছোট লিংকটি দিন (শেষে ১০ অক্ষরের কোড)'); if (await run(() => api('admin/share', { id, block }))) { toast(block ? 'বন্ধ হয়েছে' : 'আবার চালু হয়েছে'); reports(); } };
  // শুরুর পর্দায় কাজের ঘর, চাপলে শুধু সেই কাজ। নতুন কিছু অপেক্ষায় থাকলে ঘরেই লাল সংখ্যা
  const PAGE = [
    ['pay', 'wallet', 'পেমেন্ট', () => pend.length ? `${num(pend.length)}টি অপেক্ষায়` : 'অপেক্ষায় কিছু নেই', () => pend.length, () => [h('section', {}, h('h3', {}, 'অপেক্ষমাণ পেমেন্ট'), pend.length ? pend.map(p => h('div', { class: 'pay' }, h('p', {}, h('strong', {}, who(p)), `, ${TB[p.plan] || p.plan}, ${money(p.price)}, ${t(p.method)}`), h('p', {}, 'TrxID: ', h('b', { dir: 'ltr' }, p.trx), ', প্রেরক: ', h('b', { dir: 'ltr' }, p.sender)), h('small', {}, when(p.created, true)), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => act(p.id, false) }, 'বাতিল'), h('button', { type: 'button', class: 'main', onclick: () => act(p.id, true) }, 'টাকা পেয়েছি, চালু করো')))) : h('p', {}, 'কোনো পেমেন্ট অপেক্ষায় নেই।')), paid()]],
    ['ilm', 'ilm', 'ইলমের বাক্স', () => 'লম্বা, সাজানো পাঠ', 0, () => Ilm.desk(() => d.close()), 'full'],
    ['news', 'megaphone', 'খবর পাঠান', () => 'সবার ফোনে নোটিফিকেশন', 0, () => news(), 'full'],
    ['users', 'users', 'সদস্য', () => `মোট ${num(r.stats.users)} জন`, 0, () => { find(''); return h('section', {}, h('h3', {}, 'ব্যবহারকারী'), h('div', { class: 'fields' }, h('label', { class: 'full' }, h('span', {}, 'ইউজারনেম বা ইমেইলের শুরু'), h('input', { id: 'ad-q', dir: 'ltr', oninput: e => { clearTimeout(find.t); find.t = setTimeout(() => find(e.target.value.trim()), 300); } }))), users); }, 'full'],
    ['reports', 'flag', 'অভিযোগ', () => bad ? `${num(bad)}টি দেখা বাকি` : 'কোনো অভিযোগ নেই', () => bad, () => h('section', {}, h('h3', {}, 'শেয়ার করা নোটে অভিযোগ'), rep, h('div', { class: 'fields' }, h('label', { class: 'full' }, h('span', {}, 'লিংক দিয়ে পাতা বন্ধ বা চালু'), kill)), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: one(false) }, 'আবার চালু'), h('button', { type: 'button', class: 'danger', onclick: one(true) }, 'বন্ধ করো')))],
    ['set', 'settings', 'দাম ও নম্বর', () => 'প্ল্যান, bKash, Nagad, হিজরি', 0, () => h('section', {}, h('h3', {}, 'প্ল্যান ও পেমেন্ট নম্বর'), h('p', {}, 'দাম বা নম্বর খালি রাখলে সেটি ব্যবহারকারী দেখবেন না। শুধু সংখ্যা লিখলে সামনে ৳ বসবে।'), h('div', { class: 'fields' }, s.plans.map(p => inp(p.id, TB[p.id] + (p.id === 'life' ? ' (একবারে)' : ''), p.price)), inp('freeMB', 'ফ্রি সীমা (MB)', s.freeMB), inp('paidMB', 'পেইড সীমা (MB)', s.paidMB), inp('bkash', 'বিকাশ নম্বর', s.bkash), inp('nagad', 'নগদ নম্বর', s.nagad), inp('bank', 'ব্যাংক অ্যাকাউন্টের বিবরণ', s.bank, 'full')), h('h3', {}, 'হিজরি তারিখের সংশোধন'), h('p', {}, 'চাঁদ দেখা অনুযায়ী মাসে একবার মেলান। ০ মানে সৌদির (উম্মুল কুরা) তারিখের সমান, -১ মানে একদিন পেছনে।'), h('div', { class: 'fields' }, inp('hBD', 'বাংলাদেশ', s.hijri.BD), inp('hSA', 'সৌদি আরব', s.hijri.SA), inp('hIN', 'ভারত', s.hijri.IN), inp('hPK', 'পাকিস্তান', s.hijri.PK)), err, h('div', { class: 'acts' }, h('button', { type: 'button', class: 'main', onclick: async () => { err.textContent = ''; const v = Object.fromEntries(Object.entries(F).map(([k, i]) => [k, i.value.trim()])); try { await api('admin/settings', { ...v, freeMB: +digits(v.freeMB), paidMB: +digits(v.paidMB), hijri: Object.fromEntries(['BD', 'SA', 'IN', 'PK'].map(k => [k, (/^\s*[-−]/.test(v['h' + k]) ? -1 : 1) * digits(v['h' + k])])) }); toast('সেভ হয়েছে'); d.close(); admin(); } catch (e) { err.textContent = why(e); } } }, 'সেভ করো'))), 'full'],
    ['team', 'shield', 'অ্যাডমিন দল', () => 'কারা আছেন, কী করেছেন', 0, () => team(), 'chief'],
  ].filter(p => !p[6] || p[6] === 'full' && !helper || p[6] === r.role);
  let bad = 0, now = ''; const body = h('div', { class: 'sets adm' });
  const hub = () => [helper ? null : h('section', { class: 'stats' }, [['মোট ব্যবহারকারী', num(r.stats.users)], ['গত ৭ দিনে সক্রিয়', num(r.stats.week)], ['পেইড', num(r.stats.paid)], ['মোট স্টোরেজ', size(r.stats.used)]].map(([l, v]) => h('div', {}, h('strong', {}, v), h('span', {}, l)))),
    h('div', { class: 'hub' }, PAGE.map(([k, ic, l, sub, n]) => { const c = n && n(); return h('button', { type: 'button', 'data-k': k, onclick: () => show(k) }, h('i', {}, icon(ic), c ? h('b', {}, num(c)) : null), h('strong', {}, l), h('small', {}, sub())); })), helper ? null : h('p', { class: r.backup && Date.now() - r.backup.at > 2 * 864e5 ? 'sy full' : '' }, 'সার্ভারের শেষ ব্যাকআপ: ' + (r.backup ? `${when(r.backup.at, true)} (${size(r.backup.size)})` : 'এখনো হয়নি, রোজ ভোরে নিজে হবে'))];
  const show = k => { now = k; const p = PAGE.find(x => x[0] === k); body.replaceChildren(...(p ? [h('button', { type: 'button', class: 'hubback', onclick: () => show('') }, icon('back'), h('span', {}, p[2])), p[5]()].flat() : hub()).filter(Boolean)); body.classList.remove('in'); void body.offsetWidth; body.classList.add('in'); (body.closest('.dbody') || body).scrollTop = 0; if (d) d.scrollTop = 0; };
  let d = null; d = sheet(helper ? 'অ্যাডমিন (সহকারী)' : 'অ্যাডমিন', body, { class: 'big' }); show(at || '');
  reports();
}

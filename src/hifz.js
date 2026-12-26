// হিফজের হিসাব ও খতম। একক = পাতা, কিন্তু জমা থাকে আয়াতের ক্রম (০ থেকে ৬২৩৫) ধরে, তাই মুসহাফ বদলালেও হিসাব ঠিক থাকে।
// kv 'quran' = {b: {শুরুর আয়াত: {z শেষ আয়াত, t মুখস্থের দিন, r শেষ ঝালাই, w দুর্বল, x মোছা, u কখন}}, c মনজিলের চক্র (দিন), cu, k: {f শুরু, d দিন, i কোথায়, n কত খতম, on, u}, rev}
import * as db from './db.js';
import * as Y from './sync.js';
import * as M from './mushaf.js';
import * as Q from './quran.js';
import * as Tila from './tilawat.js';
import { t, num, lang } from './i18n.js';
import { h, icon, sheet, toast, ask } from './ui.js';

const ALL = 6236, DAY = 864e5, day = (x = new Date()) => Math.round(Date.UTC(x.getFullYear(), x.getMonth(), x.getDate()) / DAY), empty = () => ({ b: {}, c: 30, cu: 0, k: { on: 0, u: 0, n: 0 } });
let S = null; const load = async () => S ??= { ...empty(), ...await db.get('kv', 'quran') };
export const forget = () => { S = null; load().catch(() => {}); };
async function save() { S.rev = (S.rev || 0) + 1; await db.put('kv', S, 'quran'); Y.schedule(); dispatchEvent(new Event('ilm-hifz')); }
// দুই ডিভাইসের হিসাব মেলানো: প্রতিটি অংশে যেটি পরে বদলেছে সেটি থাকে
export function merge(a, b) {
  const o = empty(); for (const q of [a, b]) if (q) {
    for (const [k, v] of Object.entries(q.b || {})) if (/^\d{1,4}$/.test(k) && +k < ALL && v && Number.isInteger(v.z) && v.z >= +k && v.z < ALL && (v.u || 0) > (o.b[k]?.u || 0)) o.b[k] = { z: v.z, t: v.t | 0, r: v.r | 0, u: +v.u, ...(v.w && { w: 1 }), ...(v.x && { x: 1 }) };
    for (const [k, v] of Object.entries(q.m || {})) if (/^\d{1,4}$/.test(k) && +k < ALL && v && (+v.u || 0) > (o.m?.[k]?.u || 0)) (o.m ??= {})[k] = { u: +v.u, ...(v.x && { x: 1 }) }; // আয়াতের বুকমার্ক
    if ((q.cu || 0) > o.cu) { o.c = [7, 15, 30, 60].includes(q.c) ? q.c : 30; o.cu = +q.cu; }
    if ((q.k?.u || 0) > o.k.u) { const k = q.k; o.k = { on: k.on ? 1 : 0, f: k.f | 0, d: Math.max(1, k.d | 0), i: Math.min(ALL, Math.max(0, k.i | 0)), n: k.n | 0, u: +k.u }; }
  }
  return a?.next == null ? o : { ...o, next: a.next };
}
/* ---------- হিসাব (পর্দা ছাড়া, tests/hifz.mjs পরীক্ষা করে) ---------- */
export const known = s => Object.entries(s.b).filter(([, v]) => !v.x).map(([a, v]) => ({ a: +a, ...v })).sort((x, y) => x.a - y.a);
export function plan(s, now, next) { // আজকের কাজ। next: নতুন সবকের শুরুর আয়াত বা null
  const K = known(s), old = K.filter(x => now - x.t > 7), n = Math.ceil(old.length / s.c);
  const weak = old.filter(x => x.w && x.r < now), done = old.filter(x => x.r === now).length, rest = old.filter(x => !x.w && x.r < now).sort((a, b) => a.r - b.r || a.a - b.a).slice(0, Math.max(0, n - done));
  return { sabak: K.some(x => x.t === now) ? null : next, sabqi: K.filter(x => x.t < now && now - x.t <= 7 && x.r < now), manzil: [...weak.slice(0, 5), ...rest] };
}
export const has = (s, i) => known(s).some(x => x.a <= i && i <= x.z);
export function nextOf(s, from) { let i = from ?? 0; const K = known(s); for (const x of K) if (x.a <= i && i <= x.z) i = x.z + 1; return i >= ALL ? null : i; }
export function put(s, a, z, now, x = {}) { delete s.next; s.b[a] = { z, t: now, r: now, u: Date.now(), ...x }; }
export function khatm(k, now, pages, pageAt) { const d = Math.min(k.d, now - k.f + 1), goal = Math.ceil(pages * d / k.d), at = k.i >= ALL ? pages + 1 : pageAt(k.i); return { d, goal, at, left: Math.max(0, goal - at + 1), late: now - k.f + 1 > k.d }; }

/* ---------- পর্দা ---------- */
const nameOf = s => lang() === 'ar' ? Q.arName(s) : lang() === 'en' ? Q.enName(s) : Q.nameOf(s);
const where = i => { const x = M.at(i), p = M.pageOf(x.s, x.v); return { p, x, text: `${nameOf(x.s)} ${num(x.v + 1)}` }; };
const latest = () => { const K = known(S).filter(x => x.t < 1e6).sort((a, b) => b.t - a.t || b.u - a.u)[0]; return K ? nextOf(S, K.z + 1 >= ALL ? 0 : K.z + 1) : null; };
export async function mark(p, mode) { // মুসহাফের পাতা থেকে: মুখস্থ হলো / এ পর্যন্ত পড়লাম
  await load(); const [a, z] = M.range(p), now = day();
  if (mode === 'khatm') { S.k = { ...S.k, i: z + 1, u: Date.now() }; if (z + 1 >= ALL) { S.k.on = 0; S.k.n = (S.k.n || 0) + 1; toast(t('khDone'), null, null, 9000); } else toast(t('khSaved').replace('#', num(p))); return save(); }
  const old = known(S).find(x => x.a <= a && z <= x.z) || known(S).find(x => x.a === a); if (old) { S.b[old.a] = { ...S.b[old.a], r: now, u: Date.now() }; delete S.b[old.a].w; toast(t('hfAgain')); } else { put(S, a, z, now); toast(t('hfNew').replace('#', num(p))); } return save();
}
// আয়াতের বুকমার্ক: m = {আয়াতের ক্রম: {u কখন, x তুলে নেওয়া}}; হিফজের হিসাবের সঙ্গেই সব ডিভাইসে মেলে
export const marked = (s, v) => { const x = S?.m?.[M.idx(s, v)]; return !!x && !x.x; };
export const marks = () => Object.entries(S?.m || {}).filter(([, v]) => !v.x).sort((a, b) => b[1].u - a[1].u).map(([i]) => M.pos(+i));
export async function flip(s, v) { await load(); const i = M.idx(s, v), on = !marked(s, v); S.m = { ...S.m, [i]: { u: Date.now(), ...(!on && { x: 1 }) } }; await save(); return on; }
export const ready = () => load();
export const active = () => S?.k?.on ? 'khatm' : null; load().catch(() => {});
export const cards = () => h('button', { type: 'button', class: 'hfc', onclick: () => open() }, icon('goal'), h('span', {}, h('strong', {}, t('hfT')), h('small', {}, t('hfSub'))));

// জানালার ভেতরে জানালা: সাধারণ মেনু ফুল স্ক্রিন জানালার নিচে চাপা পড়ে
const pick = (title, list) => { const d = sheet(title, h('div', { class: 'opts' }, list.filter(Boolean).map(x => h('button', { type: 'button', class: x.danger ? 'red' : null, onclick: () => { d.close(); x.do(); } }, icon(x.icon), h('span', {}, x.label))))); };
export async function open(tab = S?.k?.on && !known(S).length ? 'khatm' : 'hifz') {
  await load(); try { await M.load(); } catch { return toast(t('ayahNet')); }
  const body = h('div', { class: 'tbox hfb' }), go = (i, hifz) => { d.close(); const x = M.at(i); Tila.mushaf(null, { s: x.s, v: x.v }).then(() => hifz && Tila.hifzMode()); };
  const line = (x, kind) => { const w = where(x.a); return h('div', { class: 'hfr' + (x.w ? ' weak' : '') }, h('button', { type: 'button', class: 'hfo', onclick: () => go(x.a, true) }, h('b', {}, num(w.p)), h('span', {}, h('strong', {}, w.text), x.w ? h('small', {}, t('hfWeak')) : null)),
    kind === 'new' ? h('button', { type: 'button', class: 'main', onclick: async () => { const [a, z] = M.range(w.p); put(S, a, z, day()); await save(); draw(); } }, t('hfOk')) : [h('button', { type: 'button', class: 'plain', onclick: async () => { S.b[x.a] = { ...S.b[x.a], w: 1, r: day(), u: Date.now() }; await save(); draw(); } }, t('hfStuck')), h('button', { type: 'button', class: 'main', onclick: async () => { S.b[x.a] = { ...S.b[x.a], r: day(), u: Date.now() }; delete S.b[x.a].w; await save(); draw(); } }, t('hfGood'))]); };
  const juzR = j => { const [s, v] = M.juzAt(j), a = M.idx(s, v), n = j < 30 ? M.idx(...M.juzAt(j + 1)) : ALL; return [a, n - 1]; };
  const setJuz = async (j, on) => { const [a, z] = juzR(j), now = Date.now(); if (on) { const p0 = M.pageOf(M.pos(a).s, M.pos(a).v), p1 = M.pageOf(M.pos(z).s, M.pos(z).v); for (let p = p0; p <= p1; p++) { let [x, y] = M.range(p); x = Math.max(x, a); y = Math.min(y, z); if (x <= y && !has(S, x)) S.b[x] = { z: y, t: day() - 60, r: day() - 1 - (p % S.c), u: now }; } } else for (const x of known(S)) if (x.a >= a && x.a <= z) S.b[x.a] = { ...S.b[x.a], x: 1, u: now }; await save(); draw(); };
  const hifz = () => {
    const K = known(S), pages = new Set(); let n = 0; for (const x of K) n += x.z - x.a + 1; for (const x of K) { const p = where(x.a).p; pages.add(p); } const T = plan(S, day(), S.next ?? latest()), box = [];
    const map = h('div', { class: 'hfm', role: 'group', 'aria-label': t('hfMap') }, Array.from({ length: 30 }, (_, i) => { const [a, z] = juzR(i + 1); let c = 0; for (const x of K) c += Math.max(0, Math.min(z, x.z) - Math.max(a, x.a) + 1); const pc = Math.round(c / (z - a + 1) * 100); return h('button', { type: 'button', style: `--f:${pc}%`, 'aria-label': `${t('muJuz')} ${num(i + 1)}, ${num(pc)}%`, onclick: () => pick(`${t('muJuz')} ${num(i + 1)}`, [{ icon: 'mushaf', label: t('hfFrom'), do: async () => { S.next = nextOf(S, a); await save(); draw(); } }, pc < 100 && { icon: 'tick', label: t('hfHave'), do: () => setJuz(i + 1, true) }, pc > 0 && { icon: 'trash', label: t('hfDrop'), danger: true, do: async () => { if (await ask(t('hfDrop'), t('hfDropQ'), t('del'))) setJuz(i + 1, false); } }]) }, num(i + 1)); }));
    if (!K.length && S.next == null) return [h('p', { class: 'hfp' }, t('hfStart')), h('div', { class: 'hfs' }, [[30, 'hfAm'], [1, 'hfFirst']].map(([j, l]) => h('button', { type: 'button', class: 'main', onclick: async () => { S.next = juzR(j)[0]; await save(); draw(); } }, t(l)))), h('p', { class: 'hfp dim' }, t('hfTap')), map];
    const sec = (title, sub, list) => list.length && box.push(h('section', {}, h('h3', {}, title), h('p', { class: 'dim' }, sub), list));
    sec(t('hfSabak'), t('hfSabakW'), T.sabak == null ? [] : [line({ a: M.range(where(T.sabak).p)[0] }, 'new')]); sec(t('hfSabqi'), t('hfSabqiW'), T.sabqi.map(x => line(x))); sec(t('hfManzil'), t('hfManzilW'), T.manzil.map(x => line(x)));
    if (!box.length) box.push(h('p', { class: 'hfd' }, icon('tick'), t('hfAll')));
    return [h('div', { class: 'hfn' }, h('div', {}, h('strong', {}, num(pages.size)), h('span', {}, t('hfPages'))), h('div', {}, h('strong', {}, num(Math.round(n / ALL * 1000) / 10) + '%'), h('span', {}, t('hfOf')))), ...box, h('section', {}, h('h3', {}, t('hfMap')), h('p', { class: 'dim' }, t('hfTap')), map),
      h('section', {}, h('h3', {}, t('hfCycle')), h('p', { class: 'dim' }, t('hfCycleW')), h('div', { class: 'seg' }, [7, 15, 30, 60].map(c => h('button', { type: 'button', 'aria-pressed': String(c === S.c), onclick: async () => { S.c = c; S.cu = Date.now(); await save(); draw(); } }, t('hfDays').replace('#', num(c))))))];
  };
  const kh = () => {
    const k = S.k, start = async n => { S.k = { on: 1, f: day(), d: n, i: 0, n: k.n || 0, u: Date.now() }; await save(); draw(); };
    if (!k.on) return [k.n ? h('p', { class: 'hfd' }, icon('tick'), t('khCount').replace('#', num(k.n))) : null, h('p', { class: 'hfp' }, t('khPick')), h('div', { class: 'khs' }, [7, 10, 15, 30, 60].map(n => h('button', { type: 'button', onclick: () => start(n) }, h('strong', {}, t('hfDays').replace('#', num(n))), h('small', {}, t('khPer').replace('#', num(Math.ceil(M.PAGES / n)))))))].filter(Boolean);
    const T = khatm(k, day(), M.PAGES, i => where(i).p), pc = Math.floor(k.i / ALL * 100);
    return [h('div', { class: 'khb', role: 'img', 'aria-label': num(pc) + '%', style: `--f:${pc}%` }, h('strong', {}, num(pc) + '%'), h('span', {}, t('khDay').replace('#', num(T.d)).replace('@', num(k.d)))), h('section', {}, h('h3', {}, t('khToday')), h('p', { class: 'hfp' }, T.left ? t('khRead').replace('#', num(T.at)).replace('@', num(T.goal)) : t('khFine')), T.late ? h('p', { class: 'dim' }, t('khLate')) : null,
      h('button', { type: 'button', class: 'main wide2', onclick: () => go(Math.min(k.i, ALL - 1)) }, t('khGo')), h('p', { class: 'dim' }, t('khHow'))), h('button', { type: 'button', class: 'plain', onclick: async () => { if (await ask(t('khStop'), t('khStopQ'), t('khStop'))) { S.k = { ...k, on: 0, u: Date.now() }; await save(); draw(); } } }, t('khStop'))];
  };
  const draw = () => { const y = body.parentNode?.scrollTop || 0; body.replaceChildren(h('div', { class: 'seg tlang', role: 'group' }, [['hifz', 'tiHifz'], ['khatm', 'khT']].map(([k, l]) => h('button', { type: 'button', 'aria-pressed': String(tab === k), onclick: () => { tab = k; draw(); } }, t(l)))), ...(tab === 'hifz' ? hifz() : kh())); if (body.parentNode) body.parentNode.scrollTop = y; };
  const d = sheet(t('hfT'), body, { class: 'full', onclose: () => removeEventListener('ilm-hifz', again) }), again = async () => { await load(); draw(); }; addEventListener('ilm-hifz', again); draw();
}

// নোটের আয়াতে চাপ দিলে আয়াতের ঠিক নিচে যে সারিটি খোলে (noteSheet), আর পুরো মুসহাফ (mushaf): শোনা, মশক, হিফজ। নোটের লেখায় কখনো হাত দেয় না।
import * as Q from './quran.js';
import { t, num, lang } from './i18n.js';
import { h, icon, btn, sheet, toast } from './ui.js';
import { title } from './ayah.js';
import * as Hf from './hifz.js';
import * as Tf from './tafsir.js';
import * as M from './mushaf.js';
import * as W from './wbw.js';
import * as S from './shobdo.js';
import * as Av from './ayat.js';
import { chena, flat } from './chena.js';
import { trace, ink, glow, wipe, hitOf, along, bottom } from './kali.js';
import { underKey } from './editor.js';
import * as Jao from './jao.js';
import * as Card from './card.js';
import { full } from './native.js';
import * as Chalu from './chalu.js';
import { GROUPS, QARI, HAS, FROM } from './qari.js';

// n: প্রতি আয়াত কতবার; ০ মানে থামানো পর্যন্ত
const P = { q: 'husary', n: 1, r: 1, p: 1, aw: true, ab: true, nw: false, nb: false, z: 1 }; try { const x = JSON.parse(localStorage.getItem('ilm-tilawat') || '{}'); if (QARI.some(k => k[0] === x.q)) P.q = x.q; if ([0, 1, 3, 5, 10].includes(x.n)) P.n = x.n; if ([1, .85, .7].includes(x.r)) P.r = x.r; if (x.p >= 1 && x.p <= 604) P.p = x.p | 0; P.b = !!x.b; P.w = !!x.w; P.a = !!x.a; P.nw = !!x.nw; P.nb = !!x.nb; if (x.aw === false) P.aw = false; if (x.ab === false) P.ab = false; if (x.z >= .7 && x.z <= 1.7) P.z = x.z; if (x.bh >= 90 && x.bh <= 900) P.bh = x.bh | 0; if (Array.isArray(x.at) && x.at.every(Number.isInteger)) P.at = x.at; } catch {}
try { localStorage.removeItem('ilm-ed'); } catch {}
const keep = () => { try { localStorage.setItem('ilm-tilawat', JSON.stringify(P)); } catch {} };

/* ---------- কোন আয়াত ---------- */
let map = null;
export function refs(text, note = '') {
  if (!map) { map = new Map(); for (let s = 0; s < 114; s++) for (let v = 0; v < Q.count(s); v++) { const k = flat(Q.verse(s, v).ar); map.has(k) ? map.get(k).push([s, v]) : map.set(k, [[s, v]]); } }
  return chena(text, note, k => map.get(k), s => [Q.nameOf(s), Q.arName(s), Q.enName(s)]).map(x => Q.verse(...x));
}
const chunks = ar => ar.split(/\s+/).reduce((a, w) => { if (a.length && !/[\u0621-\u064a\u0671]/.test(w)) a[a.length - 1] += ' ' + w; else a.push(w); return a; }, []);

/* ---------- আওয়াজ ---------- */
const au = new Audio(); au.preload = 'auto'; let open_ = false, run = 0, url = '';
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const unlock = () => { if (open_) return; open_ = true; au.src = SILENT; au.play().catch(() => {}); }; // iPhone: আঙুলের চাপের ভেতরেই একবার চালু না করলে পরে বাজে না
const three = n => String(n + 1).padStart(3, '0'), fileOf = (q, x) => `/api/tilawat/${q}/${three(x.s)}${three(x.v)}.mp3`;
async function blobOf(x) {
  const u = fileOf(P.q, x); let c = null; try { c = await caches.open('ilm-tilawat'); const m = await c.match(u); if (m) return m.blob(); } catch {}
  const r = await fetch(u); if (!r.ok) throw new Error('audio'); const b = await r.blob(); if (!b.size) throw new Error('audio');
  try { await c?.put(u, new Response(b, { headers: { 'content-type': 'audio/mpeg' } })); const k = await c.keys(); if (k.length > 600) for (const o of k.slice(0, k.length - 500)) await c.delete(o); } catch {} // ডিভাইস ভরে না যায়
  return b;
}

/* ---------- পর্দা ---------- */
let mus = false, page = 0, sel = [], free = false, box = null, list = [], at = 0, mode = 'hear', playing = false, held = false, U = {}, wake = null;
// tiny: মুসহাফ ছেড়ে গেলেও তিলাওয়াত চলছে; পাতাটি লুকানো থাকে, নিচে ছোট সারি (mini)
let tiny = false, mini = null; const LAST = 'ilm-tila-last';
export const isOpen = () => !!box && !U.inl && !tiny; // নোটের ভেতরের সারি আলাদা পর্দা নয়, তাই পেছনের বোতামে আগে সেটি বন্ধ করতে হয় না
export const lastPage = () => P.p;
// "যেখানে থেমেছিলেন" কার্ড: ফোনের শুরুর পাতা ও কুরআনের সূচিতে
export const resume = () => h('button', { type: 'button', class: 'mkit', onclick: () => { if (tiny) return grow(); P.a = false; mushaf(); } }, h('span', {}, h('strong', {}, t('madina')), h('small', {}, P.p > 1 ? t('mFrom').replace('#', num(P.p)) : t('mStart'))), h('i', { class: 'mbk', 'aria-hidden': 'true' }, h('i'), h('i')));
export const reopen = () => tiny ? grow() : mushaf();
export const byAyah = () => { P.a = true; mushaf(); }; // সূচির "আয়াত ধরে পড়ুন"
// ফেরা: কুরআন চলতে থাকলে থামে না, ছোট হয়ে যায়
export function away() {
  if (!box || !mus || tiny || !playing || held) return close(); pan(false); full(false); tiny = true; box.style.display = 'none'; document.body.classList.remove('tila');
  const on = playing && !held; bar(); tellNow(); if (free) dispatchEvent(new Event('ilm-read')); return on;
}
function bar() {
  document.body.classList.add('chalu'); mini = h('div', { id: 'chalu', role: 'group', 'aria-label': t('chOn') }, h('button', { type: 'button', class: 'chp', onclick: () => toggle() }), h('button', { type: 'button', class: 'cho', 'aria-label': t('chOpen'), onclick: grow }, h('strong', {}), h('small', {})), btn('x', t('chHide'), hide, { class: 'ib chx' })); document.body.append(mini);
}
// ✕: চলতে থাকলে শুধু সারিটি সরে, তিলাওয়াত চলে; থামানো থাকলে পুরো বন্ধ। কুরআনের পাতায় গেলে সারি ফেরে (peek)
function hide() { if (!playing || held) return close(); mini.remove(); mini = null; document.body.classList.remove('chalu'); tellNow(); toast(t('chBg'), t('chStop'), () => { if (tiny) close(); }, 6000); }
export function peek() { if (tiny && !mini) { bar(); tellNow(); } }
// নোটিফিকেশনের রেখে দেওয়া ঘর থেকে "চালাও": শেষ শোনা আয়াত থেকে শুরু
export async function goOn() {
  if (tiny && box) { if (!playing || held) toggle(); return; } let x = null; try { x = JSON.parse(localStorage.getItem(LAST)); } catch {}
  await mushaf(null, Array.isArray(x) ? { s: x[0], v: x[1] } : null); if (box && mus && !playing) toggle();
}
function grow() { if (!tiny) return; tiny = false; mini?.remove(); mini = null; box.style.display = ''; document.body.classList.remove('chalu', 'chbg'); document.body.classList.add('tila'); full(true); try { history.pushState({ m: 1 }, ''); } catch {} refit(); if (aya()) U.av?.to(list[at]?.v ?? spot[1]); face(); mark(); }
// অন্য নোট বা পাতা খোলার সময়: ছোট হয়ে চলতে থাকলে চলুক
export const rest = () => { if (!tiny) close(); };
const nameNow = () => { const x = list[at]; return x ? `${lang() === 'en' ? Q.enName(x.s) : lang() === 'ar' ? Q.arName(x.s) : 'সূরা ' + Q.nameOf(x.s)}, ${t('rpAyah')} ${num(x.v + 1)}` : ''; }, qariNow = () => { const q = QARI.find(k => k[0] === P.q); return q ? String(q[{ bn: 2, en: 3, ar: 4 }[lang()]] || q[2]) : ''; };
function tellNow() { const x = list[at]; if (x) { Chalu.show('quran', nameNow(), qariNow()); if (playing) try { localStorage.setItem(LAST, JSON.stringify([x.s, x.v])); } catch {} } document.body.classList.toggle('chbg', tiny && !mini && playing && !held); if (!mini) return; const p = mini.querySelector('.chp'), y = playing && !held, l = t(y ? 'tiPause' : 'tiPlay'); p.replaceChildren(icon(y ? 'pause' : 'play')); p.setAttribute('aria-label', l); mini.querySelector('strong').textContent = nameNow(); mini.querySelector('small').textContent = qariNow(); }
const jumpTo = d => { const i = at + d; if (list[i]) play(i); else if (d > 0 && playing) wake?.(); };
const ACT = { on: () => playing && !held, toggle: () => box && toggle(), next: () => box && jumpTo(1), prev: () => box && jumpTo(-1), stop: () => { if (tiny) close(); else if (box) { Chalu.off('quran'); stop(); } } };
export function close(stay) { if (stay !== true) full(false); if (!box) return; tiny = false; mini?.remove(); mini = null; document.body.classList.remove('chalu', 'chbg'); Chalu.off('quran'); run++; au.pause(); wake?.(); const off = U.off; box.remove(); box = null; off?.(); playing = held = false; loop = null; S.hush(); lost(); wipe(); removeEventListener('keydown', esc, true); removeEventListener('keydown', keys, true); removeEventListener('resize', refit); document.body.classList.remove('tila'); if (mus && free) dispatchEvent(new Event('ilm-read')); if (noting && stay !== true) { const d = noting; noting = null; dispatchEvent(new CustomEvent('ilm-note-ayah', { detail: d })); } }
let noting = null;
const esc = e => { if (tiny) return; if (e.key === 'Escape' && !document.querySelector('dialog[open],.menu')) { e.stopPropagation(); if (paned()) pan(false); else if (mus) leave(); else close(); } };
// নিচে এক সারি দরকারি বোতাম; বাকি সব (শোনা/মশক/হিফজ, সূরা, কারি) "আরও" চাপলে নিচ থেকে ওঠে
const paned = () => !!box?.classList.contains('pan');
function pan(on) { if (!box || !U.pan) return; box.classList.toggle('pan', on); U.pan.inert = !on; U.fab.setAttribute('aria-expanded', String(on)); if (!on) { U.set.hidden = true; U.gear.setAttribute('aria-expanded', 'false'); if (U.pan.contains(document.activeElement)) document.activeElement.blur(); } else { U.where.textContent = `${Q.nameOf(M.ayahs(page)[0].s)}, ${t('muPage')} ${num(page)}`; U.rpAt(); U.pan.scrollTop = 0; } }
// ফোনের পেছনের বোতাম আগে ঘরটি বন্ধ করে, কুরআন নয়
export const back = () => { if (!paned()) return false; pan(false); try { history.pushState({ m: 1 }, ''); } catch {} return true; };
const face = () => { U.play.replaceChildren(icon(playing && !held ? 'pause' : 'play')); const l = t(playing && !held ? 'tiPause' : 'tiPlay'); U.play.setAttribute('aria-label', l); U.play.title = l; if (mus) { box?.classList.toggle('live', playing && !held); ends(); if (!aya()) rows(); if (aya()) U.av?.live(playing && list[at]?.s === U.av.s ? list[at].v : -1, !held); } else cards(); tellNow(); };
// শব্দার্থের পাতায় কোন আয়াত চলছে
const rows = () => U.txt?.querySelectorAll('.mwb [data-ak]').forEach(e => { const y = playing && !!list[at] && keyOf(list[at]) === e.dataset.ak; e.classList.toggle('on', y); Av.playFace(e, y && !held); });
// চলতি শব্দ এর উপরে থাকে: জানালার মাথা, বা নোটের ভেতরে হলে পর্দার নিচ ও সারিটির মধ্যে যেটি আগে
const lowOf = () => { const y = box?.lastChild.getBoundingClientRect().top; return U.inl ? Math.min(y ?? innerHeight, bottom()) : y; };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth';
// নোটের ঘরে কোন আয়াত চলছে: রং, আয়াতের পাশের বোতাম, আগে-পরের বোতাম
function cards() {
  if (!U.xs) return null; const x = list[at], many = U.xs.length > 1; let hit = null; U.txt.querySelectorAll('[data-at]').forEach(e => { const y = U.xs[+e.dataset.at] === x; if (y) hit = e; e.classList.toggle('on', y && playing); e.classList.toggle('cur', y && !playing && many); Av.playFace(e, y && playing && !held); });
  if (U.pr) { U.pr.disabled = !at; U.ne.disabled = at >= list.length - 1; } ink(playing ? x : null); return hit;
}
const mark = () => { tellNow(); if (mus) return shine(); const e = cards(), T = U.txt; if (!U.inl && e && U.xs.length > 1 && (e.offsetTop < T.scrollTop || e.offsetTop + Math.min(e.offsetHeight, T.clientHeight) > T.scrollTop + T.clientHeight)) T.scrollTo({ top: Math.max(0, e.offsetTop - 6), behavior: calm() }); };
const say = s => { U.say.textContent = s; U.say.classList.toggle('turn', s === t('tiTurn')); };
const until = (ms, me) => new Promise(ok => { const x = setTimeout(ok, ms); wake = () => { clearTimeout(x); ok(); }; }).then(() => { wake = null; if (me !== run) throw 0; });
const sound = (b, me, from) => new Promise((ok, no) => {
  if (url) URL.revokeObjectURL(url); au.src = url = URL.createObjectURL(b); au.playbackRate = au.defaultPlaybackRate = P.r;
  const off = f => v => { au.onended = au.onerror = wake = null; f(v); }; au.onended = off(ok); au.onerror = off(() => no(new Error('audio'))); wake = off(ok);
  const go = () => au.play().catch(e => { if (e.name === 'NotAllowedError') off(no)(e); });
  if (from) { au.onloadedmetadata = () => { au.onloadedmetadata = null; if (from < au.duration) au.currentTime = from; go(); }; au.load(); } else { au.onloadedmetadata = null; go(); }
}).then(() => { if (me !== run) throw 0; });
// কারির ফাইল আয়াত ধরে আলাদা, বিসমিল্লাহ আছে শুধু ১:১-এ। তাই সূরার শুরুতে সেটিই আগে বাজে; ফাতিহায় সেটি নিজেই আয়াত, আর তাওবায় বিসমিল্লাহ নেই
const BASMALA = { s: 0, v: 0 }, opens = x => !x.v && x.s !== 0 && x.s !== 8 && !HAS[P.q]?.includes(x.s + 1);
/* ---------- কোন শব্দ চলছে ---------- */
let cur = null, beat = 0, lit = [];
const lost = () => { cur = null; lit.forEach(e => e.classList.remove('now')); lit = []; glow(); };
// আয়াতের শব্দগুলো পর্দায় কোন কোন ঘরে: [শব্দের ক্রম (۞ বাদে)] -> [ঘর]
function tokens(k, root = mus ? U.txt : U.txt.querySelector(`[data-at="${U.xs.indexOf(list[at])}"]`)) {
  const out = []; if (!root) return out; if (!mus && mode === 'hifz') { root.querySelectorAll('.tw').forEach(e => { if (e.textContent !== '۞') out.push([e]); }); return out; }
  const W_ = root.querySelectorAll(`[data-i][data-k="${k}"]`); if (W_.length) { W_.forEach(e => { for (let i = 0; i < +e.dataset.n; i++) out[+e.dataset.i + i] = [e]; }); return out; }
  const E = [...U.txt.querySelectorAll(`.mp [data-k="${k}"]`)]; if (!E.length) return out; let g = 0; for (const c of M.cells(...k.split(':').map(Number))) { if (c.t && c.t !== '۞') out.push(E.slice(g, g + c.u)); g += c.u; } return out;
}
// বাংলা ঘরে: বড় হলে শব্দটি রঙিন হয় ও চোখের সামনে থাকে; ছোট হলে লম্বা অর্থ পড়ার সঙ্গে সঙ্গে নামে। আঙুলে সরালে ৬ সেকেন্ড টানাটানি নয়
function inBn(C, a, b) {
  const W_ = [...U.bl.querySelectorAll(`[data-i][data-k="${C.k}"]`)].slice(a, b + 1), free_ = performance.now() > (U.bq || 0), B = U.bl, go = y => { if (free_ && Math.abs(y - B.scrollTop) > 12) B.scrollTo({ top: Math.max(0, y), behavior: calm() }); };
  if (U.bn.classList.contains('tall')) { const e = W_[0], o = B.getBoundingClientRect(), y = e?.getBoundingClientRect(); if (y && (y.bottom > o.bottom - 12 || y.top < o.top)) go(B.scrollTop + y.top - o.top - 40); }
  else { const e = B.querySelector(`button[data-k="${C.k}"]`), more = e ? e.offsetHeight - B.clientHeight + 12 : 0; if (more > 0) { const line = parseFloat(getComputedStyle(e).lineHeight) || 28; go(e.offsetTop - 7 + Math.round(more * Math.min(1, a / Math.max(1, C.T.length - 1)) / line) * line); } }
  return W_;
}
function light(a, b) {
  const C = cur; if (C.a === a && C.b === b && lit[0]?.isConnected) return; if (!C.W?.[0]?.[0]?.isConnected) C.W = tokens(C.k); const was = lit[0], L = C.W.slice(a, b + 1).flat().filter(Boolean); C.a = a; C.b = b;
  if (U.bl && P.b && !aya()) L.push(...inBn(C, a, b));
  lit.forEach(e => L.includes(e) || e.classList.remove('now')); L.forEach(e => e.classList.add('now')); lit = L; if (!mus) glow(list[at], a, b, lowOf()); const e = L[0], B = e?.closest('.ayw,.mwb'); if (!B || !was?.isConnected || was === e) return;
  const o = B.getBoundingClientRect(), y = x => x.getBoundingClientRect(); if (y(was).bottom <= o.bottom && y(was).top >= o.top - 8 && y(e).bottom > o.bottom - 8) B.scrollTo({ top: B.scrollTop + y(e).top - o.top - o.height * .22, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); // লম্বা আয়াতে পড়া পর্দা ছাড়ালে সঙ্গে নামে; নিজে সরিয়ে দেখলে টানাটানি নয়
}
const tick = () => { beat = 0; if (!cur || !playing || !box) return; if (!au.paused) { const T = cur.T, n = au.currentTime * 100 + 2; let b = -1; while (b + 1 < T.length && T[b + 1] <= n) b++; if (b >= 0) { let a = b; while (a && T[a - 1] === T[b]) a--; light(a, b); } } beat = requestAnimationFrame(tick); };
const follow = async (x, me) => { lost(); const T = await S.times(P.q, x.s, x.v); if (!T || me !== run || list[at] !== x) return; lost(); cur = { k: keyOf(x), T, a: -1, b: -1 }; beat ||= requestAnimationFrame(tick); };
/* ---------- বারবার: কয়েক আয়াত একসাথে ---------- */
let loop = null; const inf = n => n ? num(n) : '∞', times = n => n ? t('tiTimes').replace('#', num(n)) : t('rpInf');
const loopFace = () => { if (!U.lp) return; U.lp.hidden = !loop; if (loop) U.lp.replaceChildren(icon('loop'), h('span', {}, `${t('rpAyah')} ${num(loop.a.v + 1)}${loop.b !== loop.a ? '–' + num(loop.b.v + 1) : ''}, ${loop.n === 1 ? times(1) : `${t('rpRound')} ${num(loop.k)}/${inf(loop.n)}`}`), icon('x')); requestAnimationFrame(refit); };
const unloop = () => { if (loop) { loop = null; loopFace(); } };
function endLoop() { const x = list[at]; unloop(); if (!x) return; if (!mus) { list = U.xs; at = list.indexOf(x); cards(); return; } free = true; list = aya() ? whole(x.s) : M.ayahs(M.pageOf(x.s, x.v)); at = Math.max(0, list.findIndex(y => y.s === x.s && y.v === x.v)); if (playing) say(''); }
function range(L, a, b, n) { stop(); loop = { a: L[a], b: L[b], n, k: 1 }; list = L.slice(a, b + 1); at = 0; loopFace(); pan(false); play(0); }
async function play(from) {
  Chalu.take('quran', ACT); S.hush(); lost(); unlock(); const me = ++run; wake?.(); playing = true; held = false; at = from; face(); mark();
  try {
    for (; at < list.length; at++) {
      mark(); say(t('tiLoad')); if (opens(list[at]) && !(loop?.k > 1)) { const b = await blobOf(BASMALA); if (me !== run) return; say(''); await sound(b, me, FROM[P.q]); say(t('tiLoad')); }
      const b = await blobOf(list[at]); if (me !== run) return; if (list[at + 1]) blobOf(list[at + 1]).catch(() => {});
      const x = list[at]; for (let k = 1; !P.n || k <= P.n; k++) { // বারবার শোনার সংখ্যা মাঝপথে বদলালেও মানে
        say(P.n !== 1 ? `${num(k)}/${inf(P.n)}` : ''); follow(x, me); await sound(b, me);
        if (mode === 'mashq') { say(t('tiTurn')); await until((au.duration || 4) / P.r * 1300 + 700, me); } else if (!P.n || k < P.n) await until(500, me);
      }
    }
    if (loop) { if (!loop.n || loop.k < loop.n) { loop.k++; loopFace(); await until(700, me); play(0); return; } loop.k = 1; loopFace(); }
    else if (aya()) { const s = list[0].s + 1; if (free && s < 114) { list = whole(s); at = 0; await showAya(s, 0, true); if (me !== run) return; return play(0); } }
    else if (mus && free && page < M.PAGES) { await go(page + 1, true); if (me !== run) return; list = M.ayahs(page); return play(0); }
    at = 0;
  } catch (e) { if (me !== run) return; if (e) say(t(navigator.onLine ? 'tiFail' : 'tiNet')); else return; playing = false; lost(); face(); mark(); return; }
  lost(); playing = false; say(''); face(); mark();
}
function toggle() {
  if (!playing) return play(at);
  if (held) { S.hush(); held = false; if (au.src === url && !au.ended) { au.play().catch(() => {}); face(); } else play(at); return; }
  if (!au.paused) { held = true; au.pause(); face(); return; }
  run++; wake?.(); playing = false; lost(); say(''); face(); mark(); // মশকের বিরতিতে চাপলে থামে
}
const again = () => { if (playing && !held) play(at); else { run++; wake?.(); au.pause(); playing = held = false; lost(); say(''); face(); mark(); } };

/* ---------- হিফজ ---------- */
let cover = () => false;
const veil = f => { cover = f; if (!mus) return U.txt.querySelectorAll('.ta').forEach(a => a.querySelectorAll('.tw').forEach((w, i) => w.classList.toggle('hid', f(i)))); const n = {}, S = inSel(); U.txt.querySelectorAll('.tw').forEach(w => { const k = w.dataset.k; n[k] = (n[k] ?? -1) + 1; w.classList.toggle('hid', (free || S.has(k)) && f(n[k])); }); };
const keyOf = x => x.s + ':' + x.v, inSel = () => new Set(sel.map(keyOf));
function touchWords(txt) {
  let act = null, last = null; const word = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.tw');
  const put = w => { if (!w || w === last || !txt.contains(w)) return; last = w; act ??= !w.classList.contains('hid'); w.classList.toggle('hid', act); };
  let sx, sy, first; txt.addEventListener('pointerdown', e => { if (mode !== 'hifz' || e.button) return; act = last = null; sx = e.clientX; sy = e.clientY; first = word(e); });
  txt.addEventListener('pointermove', e => { if (mode !== 'hifz' || sx == null || !(e.buttons & 1)) return; if (last == null && Math.abs(e.clientX - sx) < 8 && Math.abs(e.clientY - sy) < 8) return; put(first); put(word(e)); });
  txt.addEventListener('pointerup', e => { if (mode === 'hifz' && sx != null && last == null) put(word(e)); sx = null; }); txt.addEventListener('pointercancel', () => { sx = null; });
}
function setMode(m) {
  if (mus && m !== mode && playing) { run++; wake?.(); au.pause(); playing = held = false; say(''); face(); }
  mode = m; U.draw?.(); box.lastChild.dataset.mode = m; U.seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.m === m))); U.hide.hidden = m !== 'hifz'; if (m === 'hifz') veil(() => true); else veil(() => false);
  if (mus && P.a && page && (m === 'hifz') === !!U.txt.querySelector('.ayw')) { const x = here(); viewFace(); go(page, false, x); } else if (mus && P.w && page && (m === 'hifz') === !!U.txt.querySelector('.mwb')) go(page, true);
  mkFace(); U.tip.textContent = t(m === 'hifz' ? 'tiTipH' : m === 'mashq' ? 'tiTipM' : 'tiTipL'); U.tip.hidden = mus || m === 'hear'; if (!playing) U.txt.scrollTop = 0; again();
}
function parts() {
  const li = { bn: 1, en: 2, ar: 3 }[lang()] || 1, pick = (id, label, opts, val, f) => h('select', { id, 'aria-label': label, onchange: e => { f(e.target.value); keep(); again(); } }, opts.map(function one([v, l, d]) { return Array.isArray(l) ? h('optgroup', { label: v }, l.map(one)) : h('option', { value: String(v), selected: String(v) === String(val), disabled: !!d }, l); }));
  U.seg = h('div', { class: 'seg', role: 'group' }, [['hear', 'tiHear'], ['mashq', 'tiMashq'], ['hifz', 'tiHifz']].map(([m, k]) => h('button', { type: 'button', 'data-m': m, 'aria-pressed': String(m === 'hear'), onclick: () => setMode(m) }, t(k))));
  U.hide = h('div', { class: 'thide', hidden: true }, [['tiAll', () => true], ['tiFirst', i => i > 0], ['tiNone', () => false]].map(([k, f]) => h('button', { type: 'button', class: 'plain', onclick: () => { veil(f); pan(false); } }, t(k))));
  U.play = h('button', { type: 'button', class: 'tplay', onclick: () => { toggle(); if (playing && !held) { pan(false); U.shut?.(); } } }); U.say = h('span', { class: 'tsay', role: 'status' }); U.tip = h('p', { class: 'ttip', hidden: true });
  const lab = (k, e) => h('label', {}, h('span', {}, t(k)), e), sum = () => { U.sum.textContent = [QARI.find(q => q[0] === P.q)[li + 1], P.n !== 1 && times(P.n), P.r < 1 && t(P.r > .8 ? 'tiR2' : 'tiR3')].filter(Boolean).join(', '); };
  U.sum = h('span', {}); U.set = h('div', { class: 'tset', hidden: true }, lab('tiQari', pick('ti-q', t('tiQari'), [...GROUPS.map(([k, l]) => [t(k), l.map(q => [q[0], q[li + 1] + (S.timed(q[0]) ? ` (${t('rpWord')})` : '')])]), ['src', t('tiSrc'), 1]], P.q, v => { P.q = v; sum(); })), lab('tiR', pick('ti-r', t('tiR'), [[1, t('tiR1')], [.85, t('tiR2')], [.7, t('tiR3')]], P.r, v => { P.r = +v; sum(); })));
  return { lab, sum };
}
// বারবার শোনার ঘর। মুসহাফে চলতি সূরার আয়াত থেকে বাছা, নোটে নোটের আয়াত থেকে
function repeatBox() {
  const N = [1, 3, 5, 10, 0], nseg = (id, get, set, k) => { const e = h('div', { class: 'seg', role: 'group', 'aria-label': t(k), 'data-rp': id }, N.map(n => h('button', { type: 'button', 'data-n': n, 'aria-label': times(n), 'aria-pressed': String(n === get()), onclick: () => { set(n); e.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.n === n))); } }, inf(n)))); return e; };
  let rs = -1, rn = 5, L = []; const A = h('select', { id: 'rp-a', 'aria-label': t('rpFrom'), onchange: () => { if (+B.value < +A.value) B.value = A.value; } }), B = h('select', { id: 'rp-b', 'aria-label': t('rpTo'), onchange: () => { if (+B.value < +A.value) A.value = B.value; } }), sura = h('span', {});
  const fill = l => { L = l; for (const e of [A, B]) e.replaceChildren(...L.map((x, i) => h('option', { value: String(i) }, L[0].s === L.at(-1).s ? num(x.v + 1) : `${num(x.s + 1)}:${num(x.v + 1)}`))); };
  U.rpAt = () => { if (loop) return; if (!mus) { fill(U.xs); A.value = '0'; B.value = String(L.length - 1); return; } const x = here(); if (x.s !== rs) { rs = x.s; fill(whole(rs)); sura.textContent = Av.named(rs); } A.value = String(x.v); B.value = String(Math.min(L.length - 1, x.v + 4)); };
  return h('div', { class: 'mrp' }, h('h4', {}, icon('loop'), t('rpT')), h('p', {}, t('rpOne')), nseg('one', () => P.n, n => { P.n = n; keep(); again(); }, 'rpOne'), (mus || U.xs.length > 1) && [h('p', {}, t('rpMany'), ' ', sura), h('div', { class: 'mrr' }, A, h('span', {}, t('rpTill')), B), nseg('many', () => rn, n => { rn = n; }, 'rpMany'), h('button', { type: 'button', class: 'main', onclick: () => { U.shut?.(); range(L, +A.value, +B.value, rn); } }, icon('play'), t('rpGo'))]);
}
/* ---------- নোটের আয়াত: নোট ছেড়ে কোথাও যায় না ---------- */
// src: নোটের যে উদ্ধৃতিতে চাপ পড়েছে (সেখানেও চলতি শব্দ রঙিন হয়, লেখা না ছুঁয়ে); i: কোন আয়াতে চাপ
export function noteSheet(xs, src, i = 0, put) { // put(ঘর, বন্ধ হলে কী): নোটের ভেতরে বসানো; না থাকলে নিচ থেকে ওঠা জানালা (আয়াতের লিঙ্ক)
  close(); mus = false; const inl = !!put, KW = inl ? 'nw' : 'aw', KB = inl ? 'nb' : 'ab'; U = { xs, src, inl }; sel = []; free = false; list = xs; at = i; mode = 'hear'; cover = () => false; const many = xs.length > 1;
  U.txt = h('div', { class: 'ayw nty', onclick: tapWord }); touchWords(U.txt); holds(U.txt); const { lab } = parts();
  const on = { play: i => { const x = xs[i]; if (playing && list[at] === x) return toggle(); if (!list.includes(x)) { unloop(); list = xs; } play(list.indexOf(x)); }, tafsir: i => Tf.open(xs[i].s, xs[i].v), copy: i => copyOf(xs[i]), share: i => shareOf(xs[i]) };
  let bm = false; U.draw = () => {
    lost(); if (mode === 'hifz') { U.txt.className = 'ttxt'; U.txt.dir = 'rtl'; U.txt.replaceChildren(...xs.map((x, i) => h('p', { class: 'ta', lang: 'ar', 'data-at': i }, chunks(x.ar).flatMap(w => [h('span', { class: 'tw' }, w), ' ']), h('span', { class: 'tn' }, AN(x.v + 1))))); }
    else if (inl && !P.nw && !P.nb) { U.txt.className = 'ayw nty'; U.txt.replaceChildren(); }
    else { U.txt.className = 'ayw nty'; U.txt.dir = lang() === 'ar' ? 'rtl' : 'ltr'; U.txt.replaceChildren(...xs.map((x, i) => h('article', { class: 'avx', 'data-at': i }, Av.guts(x, i, { words: P[KW], bn: P[KB], on: bm ? { ...on, mark: flipOf } : on, marked: Hf.marked })))); }
    cards(); if (playing && cur) { cur.W = null; cur.a = cur.b = -1; }
  };
  const flipOf = async i => { const x = xs[i]; try { const y = await Hf.flip(x.s, x.v); U.txt.querySelector(`[data-at="${i}"] .avm`)?.setAttribute('aria-pressed', String(y)); toast(t(y ? 'avMarked' : 'avUnmark')); } catch (e) { toast(String(e.message)); } };
  const step = d => { S.hush(); if (held) stop(); const i = at + d; if (i < 0 || i >= list.length) return; if (playing) return play(i); at = i; mark(); };
  // উপরের তিন চিপ: শব্দার্থ, বাংলা অর্থ, বারবার; কারি ও বাকি সব সেটিংসে
  const flag = (ic, k, l, key) => { const e = h('button', { type: 'button', class: 'ntc', 'data-c': key, 'aria-label': t(l), 'aria-pressed': String(P[key]), onclick: () => { P[key] = !P[key]; keep(); e.setAttribute('aria-pressed', String(P[key])); if (mode === 'hifz') setMode('hear'); U.draw(); if (P[key] && key === KW) words(); } }, icon(ic), h('span', {}, t(k))); return e; };
  const drawer = (e, el, f) => { el.hidden = !el.hidden; for (const [b, x] of [[rep, U.rp], [gear, U.set]]) { if (x !== el) x.hidden = true; b.setAttribute('aria-expanded', String(!x.hidden)); } if (!el.hidden) f?.(); };
  const rep = h('button', { type: 'button', class: 'ntc', 'data-c': 'rep', 'aria-expanded': 'false', onclick: () => drawer(rep, U.rp, U.rpAt) }, icon('loop'), h('span', {}, t('rpChip'))), gear = btn('settings', t('settings'), () => drawer(gear, U.set), { class: 'ib tgear', 'aria-expanded': 'false' });
  U.shut = () => { for (const [b, x] of [[rep, U.rp], [gear, U.set]]) { x.hidden = true; b.setAttribute('aria-expanded', 'false'); } };
  U.lp = h('button', { type: 'button', class: 'mlp', hidden: true, title: t('rpStop'), onclick: endLoop }); U.rp = repeatBox(); U.rp.hidden = true;
  U.set.prepend(U.seg); U.set.append(h('button', { type: 'button', class: 'plain ntm', onclick: () => mushaf(xs, null, true) }, icon('mushaf'), h('span', {}, t('ntMus'))), h('p', { class: 'mcredit' }, t('wbSrc'), ' ', t('rpSrc')));
  if (many) { U.pr = btn('chevu', t('tiPrev'), () => step(-1), { class: 'ib tprev' }); U.ne = btn('chevd', t('tiNext'), () => step(1), { class: 'ib tnext' }); }
  const words = () => W.load().then(() => { if (box && !mus && U.xs === xs && P[KW] && mode !== 'hifz') { U.draw(); mark(); } }).catch(() => toast(t('wbNet')));
  if (inl) {
    const nt = (e, k) => { e.classList.remove('ib'); e.classList.add('ntc'); e.append(h('span', {}, t(k))); return e; };
    box = h('div', { id: 'tilabox', class: 'nt inl', onmousedown: e => { if (!e.target.closest('select')) e.preventDefault(); } }, // লেখার জায়গা থেকে মনোযোগ সরে না, কীবোর্ডও ওঠে না
      h('section', { id: 'tilawat', 'data-mode': 'hear', 'aria-label': t('tiT') }, h('div', { class: 'ntb' }, U.play, flag('mbWb', 'wbBtn', 'wbMode', KW), flag('mbBn', 'bnBtn', 'bnMode', KB), rep, nt(gear, 'settings'), nt(btn('x', t('close'), close), 'ntOff')), U.say, U.lp, U.txt, U.hide, U.tip, U.rp, U.set));
    U.off = put(box, () => { if (box && U.xs === xs && !box.isConnected) close(); }); U.draw(); face(); mark(); addEventListener('keydown', esc, true); trace(src, xs, lowOf); if (P.nw) words(); M.load().then(() => Hf.ready()).then(() => { if (box && !mus && U.xs === xs) { bm = true; if (mode !== 'hifz') { U.draw(); mark(); } } }).catch(() => {});
    return play(at);
  }
  box = h('div', { id: 'tilabox', class: 'nt' }, h('div', { class: 'tscrim', onclick: close }), h('section', { id: 'tilawat', 'data-mode': 'hear', 'aria-label': t('tiT') }, h('header', {}, h('strong', {}, title(xs[0].s, xs[0].v, xs.at(-1).s === xs[0].s ? xs.at(-1).v : xs[0].v)), gear, btn('x', t('close'), close)), h('div', { class: 'ntb' }, flag('mbWb', 'wbBtn', 'wbMode', KW), flag('mbBn', 'bnBtn', 'bnMode', KB), rep), U.txt, U.hide, U.tip, U.rp, U.set,
    h('footer', {}, U.say, U.lp, h('div', { class: 'tctl' }, many ? U.pr : h('i', { class: 'ib' }), U.play, many ? U.ne : h('i', { class: 'ib' })))));
  document.getElementById('toasts')?.replaceChildren(); document.body.append(box); document.body.classList.add('tila'); U.draw(); face(); mark(); addEventListener('keydown', esc, true);
  const pg = innerWidth >= 760 && src?.closest('#page')?.getBoundingClientRect(); if (pg?.width > 340) Object.assign(box.lastChild.style, { left: pg.left + 'px', right: innerWidth - pg.right + 'px' }); // বড় পর্দায় ঘরটি নোটের কলামেই
  if (src) trace(src, xs, () => box?.lastChild.getBoundingClientRect().top); if (P[KW]) words(); M.load().then(() => Hf.ready()).then(() => { if (box && !mus && U.xs === xs) { bm = true; if (mode !== 'hifz') { U.draw(); mark(); } } }).catch(() => {});
}
const copyOf = async x => { try { await navigator.clipboard.writeText(textOf(x.s, x.v)); toast(t('copied')); } catch (e) { toast(String(e.message)); } };
const shareOf = x => Card.open(Q.verse(x.s, x.v));
/* ---------- মুসহাফের পাতা ---------- */
const shine = () => { if (aya()) { if (playing) U.av?.cur(-1); const x = playing && list[at], S = free ? null : inSel(); if (!U.av) return; if (x && x.s !== U.av.s) { showAya(x.s, x.v, true); return; } U.av.shine(x ? x.v : -1, S); if (x) { U.av.to(x.v, true); seat(x.s, x.v); } return; } const S = free ? null : inSel(), on = playing && list[at] ? keyOf(list[at]) : ''; if (on) { const p = M.pageOf(list[at].s, list[at].v); if (p !== page) { go(p, true); return; } } U.txt.querySelectorAll('[data-k]').forEach(e => { e.classList.toggle('on', e.dataset.k === on); e.classList.toggle('sel', !!S?.has(e.dataset.k)); }); rows(); const now = on && U.txt.querySelector('.mwb .on'), B = now && now.closest('.mwb'); if (B) { const y = now.closest('.avx').offsetTop; if (y < B.scrollTop || y > B.scrollTop + B.clientHeight * .7) B.scrollTo({ top: Math.max(0, y - 10), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); } nowBn(); };
/* ---------- বাংলা অর্থ: নিচের ঘরে পুরো পাতার অর্থ, চলতি আয়াত রঙিন; আয়াতে চাপ ধরে রাখলে শুধু সেটির ---------- */
const nowBn = () => { if (!P.b || !U.bl) return; const k = list[at] ? keyOf(list[at]) : ''; let hit = null; U.bl.querySelectorAll('button[data-k]').forEach(e => { const on = e.dataset.k === k; e.classList.toggle('on', on); if (on) hit = e; }); if (hit) U.bl.scrollTo({ top: Math.max(0, hit.offsetTop - 7), behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
// ঘরের আরবি হুবহু পাতার হরফে (একই ফন্ট, একই লেখা), প্রতি শব্দ আলাদা; পাতার হরফ না থাকলে (শব্দার্থের পর্দা) হাফস হরফে
function arOf(x) {
  const k = keyOf(x), T = U.txt.querySelector('.mp') ? tokens(k, U.txt) : [], end = U.txt.querySelector(`.mp .tn[data-k="${k}"]`); if (!T.length || !end) return h('q', { lang: 'ar', dir: 'rtl' }, Av.split(x.ar.replace(/^۞\s*/, ''), k), ' ', h('span', { class: 'qnm' }, AN(x.v + 1)));
  return h('q', { class: 'qgl', dir: 'rtl', style: `font-family:${end.closest('.ml').style.fontFamily}` }, h('span', { class: 'sr', lang: 'ar' }, x.ar), T.flatMap((E, i) => [h('span', { class: 'awd', 'aria-hidden': 'true', 'data-k': k, 'data-i': i, 'data-n': 1 }, E.map(e => e.textContent).join('')), ' ']), h('span', { class: 'qnm', 'aria-hidden': 'true' }, end.textContent));
}
// বাংলা ঘরের উপরের হাতল: টেনে বড়-ছোট; একেবারে উপরে টানলে বা একবার চাপলে পুরো পর্দা, তখন আরবি-বাংলা একসাথে
function grip() {
  const LOW = 90; let y = null, h0 = 0, room = 0, moved = false, wait = 0; const g = h('div', { class: 'mgrip', role: 'separator', tabindex: '0', 'aria-orientation': 'horizontal', 'aria-label': t('bnSize'), title: t('bnSize') }, h('i'));
  const whole = on => { if (on !== U.bn.classList.contains('tall')) { U.bn.classList.toggle('tall', on); if (cur) { cur.a = cur.b = -1; } }; }, fitSoon = () => { wait ||= requestAnimationFrame(() => { wait = 0; refit(); }); };
  const size = v => { const top = Math.min(room - 150, innerHeight * .7), all = v > top + 30; whole(all); if (!all) { P.bh = Math.round(Math.max(LOW, Math.min(top, v))); U.bn.style.height = P.bh + 'px'; } fitSoon(); };
  const start = () => { h0 = U.bn.offsetHeight; room = U.txt.offsetHeight + h0; }, done = () => { keep(); setTimeout(() => { refit(); nowBn(); }, 320); }, flip = () => { whole(!U.bn.classList.contains('tall')); done(); };
  g.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); y = e.clientY; moved = false; start(); try { g.setPointerCapture(e.pointerId); } catch {} });
  g.addEventListener('pointermove', e => { if (y == null) return; if (!moved && Math.abs(e.clientY - y) < 5) return; moved = true; U.bn.classList.add('drag'); size(h0 + y - e.clientY); });
  const end = e => { if (y == null) return; y = null; U.bn.classList.remove('drag'); if (moved) done(); else if (e.type === 'pointerup') flip(); }; g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  g.addEventListener('keydown', e => { const d = { ArrowUp: 40, ArrowDown: -40 }[e.key]; if (!d && e.key !== 'Enter' && e.key !== ' ') return; e.preventDefault(); e.stopPropagation(); if (!d) return flip(); start(); size(h0 + d); done(); }); return g;
}
const fillBn = () => { if (!U.bn) return; if (aya()) { U.bn.hidden = true; U.bb.setAttribute('aria-pressed', String(P.ab)); return; } U.bn.hidden = !P.b; U.bb.setAttribute('aria-pressed', String(!!P.b)); if (!P.b || !page) return; U.bl.replaceChildren(...M.ayahs(page).flatMap((x, i) => [(!i || !x.v) && h('h4', {}, 'সূরা ' + Q.nameOf(x.s)), h('button', { type: 'button', lang: 'bn', 'data-k': keyOf(x), onclick: e => { const w = e.target.closest('[data-i]'); w ? hear(keyOf(x), +w.dataset.i, [w]) : tapKey(keyOf(x)); } }, arOf(x), h('span', { class: 'bnt' }, h('b', {}, num(x.v + 1)), x.bn))]).filter(Boolean), h('p', {}, t('bnSrc'))); U.bl.scrollTop = 0; nowBn(); };
function meaning(k, el) {
  const [s, v] = k.split(':').map(Number), x = Q.verse(s, v);
  const G = gloss(k, el);
  const d = sheet(title(s, v, v), h('div', { class: 'mean' }, h('p', { class: 'aya', dir: 'rtl', lang: 'ar' }, x.ar), G[0], h('p', { class: 'ayb', lang: 'bn' }, x.bn), G[1], h('p', { class: 'aysrc' }, t('bnSrc')), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => { d.close(); Tf.open(s, v); } }, t('tfT')), h('button', { type: 'button', class: 'plain', onclick: () => copyOf(x) }, t('bnCopy')), h('button', { type: 'button', class: 'plain', onclick: () => { d.close(); shareOf(x); } }, t('avShare')), h('button', { type: 'button', class: 'main', onclick: () => { d.close(); tapKey(k); } }, t('tiPlay')))));
}
function holds(el) { // আয়াতে আধা সেকেন্ড চাপ ধরে রাখা
  let T, x, y; const off = () => clearTimeout(T);
  el.addEventListener('pointerdown', e => { off(); const w = e.target.closest('[data-k]'), k = w?.dataset.k; if (!k || e.button || mode === 'hifz') return; x = e.clientX; y = e.clientY; T = setTimeout(() => { swiped = true; navigator.vibrate?.(12); meaning(k, w); setTimeout(() => { swiped = false; }, 700); }, 480); });
  el.addEventListener('pointermove', e => { if (Math.abs(e.clientX - x) > 9 || Math.abs(e.clientY - y) > 9) off(); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, off); el.addEventListener('contextmenu', e => e.preventDefault());
}
/* ---------- শব্দে শব্দে: পাতার প্রতিটি শব্দের নিচে বাংলা ---------- */
const wordy = () => P.w && mode !== 'hifz', AN = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
async function sheetOf(p) {
  try { await W.load(); } catch { toast(t('wbNet')); P.w = false; keep(); wbFace(); return M.draw(p); }
  // প্রতি আয়াত আলাদা ঘর, "আয়াত ধরে" পর্দার মতোই বোতামসহ
  const X = M.ayahs(p), rtl = lang() === 'ar', out = h('div', { class: 'mwb', 'data-p': p, dir: rtl ? 'rtl' : 'ltr' }), on = {
    play: x => { if (playing && list[at] && keyOf(list[at]) === keyOf(x)) return toggle(); tapKey(keyOf(x)); }, copy: copyOf, share: shareOf, tafsir: x => Tf.open(x.s, x.v), note: x => { stop(); noting = { s: x.s, v: x.v }; leave(); },
    mark: async x => { try { const y = await Hf.flip(x.s, x.v); out.querySelector(`[data-ak="${keyOf(x)}"] .avm`)?.setAttribute('aria-pressed', String(y)); toast(t(y ? 'avMarked' : 'avUnmark')); } catch (e) { toast(String(e.message)); } } };
  await Hf.ready().catch(() => {});
  X.forEach((x, i) => { if (!x.v) out.append(Av.crown(x.s)); else if (!i) out.append(h('h4', {}, Av.named(x.s))); const e = h('article', { class: 'avx', 'data-ak': keyOf(x) }, Av.guts(x, x, { words: true, bn: false, on, marked: Hf.marked })); const n = e.querySelector('.wbn:last-child'); if (n) n.dataset.k = keyOf(x); out.append(e); });
  out.append(h('p', { class: 'wbs', dir: 'auto' }, t('wbSrc'))); return out;
}
const wbFace = () => U.wb?.setAttribute('aria-pressed', String(!!(aya() ? P.aw : P.w)));
// চাপ দেওয়া শব্দটি আয়াতের কততম
const nth = (k, el) => tokens(k, el.closest('[data-at]') || U.txt).findIndex(a => a?.includes(el));
function gloss(k, el) { // আয়াতের অর্থের ঘরে শব্দগুলো; যেটিতে চাপ ছিল সেটি রঙিন। এখানেও শব্দে চাপলে আওয়াজ
  const [s, v] = k.split(':').map(Number), out = h('div', { class: 'wbl', dir: 'rtl' }), one = h('div', { class: 'wb1', dir: 'rtl' }), at = el ? nth(k, el) : -1;
  const cell = (w, hit) => h('span', { class: 'wbc' + (hit ? ' hit' : ''), role: 'button', tabindex: '0', onclick: e => hear(k, w.i, [e.currentTarget]) }, h('b', { lang: 'ar' }, w.t), h('i', { lang: 'bn', dir: 'ltr' }, w.b));
  W.load().then(() => { const L = W.words(s, v); if (!L) return; const hit = w => at >= w.i && at < w.i + w.n; out.append(...L.map(w => cell(w, hit(w)))); const H = L.find(hit); if (H) one.append(cell(H, true)); }).catch(() => {}); return [one, out];
}
let turn = 0;
/* ---------- আয়াত ধরে (ayat.js) ---------- */
const aya = () => mus && P.a && mode !== 'hifz', whole = s => Array.from({ length: Q.count(s) }, (_, v) => Q.verse(s, v)); // হিফজে শব্দ ঢাকতে ছাপা পাতাই লাগে
const stop = () => { run++; wake?.(); au.pause(); S.hush(); lost(); playing = held = false; say(''); face(); };
let later = 0, spot = [0, 0]; const seat = (s, v) => { spot = [s, v]; page = M.pageOf(s, v); if (free) { P.p = page; P.at = [s, v]; clearTimeout(later); later = setTimeout(keep, 300); } U.pg.value = page; U.su.value = String(s); U.ju.value = String(M.juzOf(page)); ends(); };
const textOf = (s, v) => Card.textOf(Q.verse(s, v));
async function showAya(s, v, auto) {
  if (!auto && held) stop(); const me = ++turn; let words = P.aw; if (words) try { await W.load(); } catch { words = false; if (!auto) toast(t('wbNet')); } if (me !== turn || !aya() || !box) return;
  const key = [s, words, P.ab].join(); if (U.av?.key !== key || !U.av.el.isConnected) {
    U.av = Av.sheet(s, { words, bn: P.ab, marked: Hf.marked, on: {
      play: v => { if (playing && list[at]?.s === s && list[at].v === v) return toggle(); tapKey(s + ':' + v); }, sura: a => { stop(); showAya(a, 0); }, tafsir: v => Tf.open(s, v), top: v => { if (playing) return; U.av?.cur(-1); if (free && !loop) at = v; seat(s, v); },
      mark: async v => { try { const y = await Hf.flip(s, v); U.av?.s === s && U.av.flip(v, y); toast(t(y ? 'avMarked' : 'avUnmark')); } catch (e) { toast(String(e.message)); } }, copy: v => copyOf({ s, v }), share: v => shareOf({ s, v }), note: v => { stop(); noting = { s, v }; leave(); } } }); U.av.key = key; U.txt.replaceChildren(U.av.el); }
  if (!auto && !playing) { unloop(); const i = sel.findIndex(x => x.s === s && x.v === v); free = i < 0; list = free ? whole(s) : sel; at = free ? v : i; }
  seat(s, v); if (!playing) U.av.to(v); fillBn(); wbFace(); shine(); face();
}
const here = () => list[at] && (aya() || M.pageOf(list[at].s, list[at].v) === page) ? list[at] : M.ayahs(page)[0];
function setView(a) { const x = here(); stop(); unloop(); P.a = a; keep(); viewFace(); pan(false); go(M.pageOf(x.s, x.v), false, x); }
const viewFace = () => { box?.classList.toggle('aya', aya()); U.vw.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.v === 'aya') === aya()))); wbFace(); };
const leave = () => history.state?.m ? history.back() : away();
const turnBy = d => aya() ? (stop(), showAya(Math.max(0, Math.min(113, (U.av?.s ?? 0) + d)), 0)) : go(page + d);
// পৃষ্ঠা, পারা, সূরা বা শব্দ দিয়ে যাওয়া। খুঁজে পাওয়া আয়াতটি একটুক্ষণ রঙিন থাকে
function jao() {
  pan(false); Jao.open({ page, go: async x => { stop(); unloop(); await go(x.page, false, { s: x.s, v: x.v }); const i = list.findIndex(y => y.s === x.s && y.v === x.v); if (i >= 0) at = i; if (!x.hit) return; if (aya()) return U.av?.cur(x.v); const E = U.txt.querySelectorAll(`[data-k="${x.s}:${x.v}"]`); E.forEach(e => e.classList.add('hit')); E[0]?.closest('.mwb') && E[0].scrollIntoView({ block: 'center' }); setTimeout(() => E.forEach(e => e.classList.remove('hit')), 4000); } });
}
// নিচের দুই ধারের বোতাম: পাতা দেখার সময় পাতা; আয়াত ধরে পড়লে বা তিলাওয়াত চললে আয়াত
const byA = () => aya() || playing && !held;
function ends() { if (U.hd) U.hd.textContent = `${Q.nameOf(M.ayahs(page || 1)[0].s)}, ${t('onPage').replace('#', num(page || 1))}`;
  if (!U.nx || !page) return; const a = byA(); if (U.nx.dataset.a !== String(+a)) { U.nx.dataset.a = +a; for (const [b, ic, l, w] of [[U.nx, a ? 'chevd' : 'chevl', a ? 'tiNext' : 'muNext'], [U.pv, a ? 'chevu' : 'chevr', a ? 'tiPrev' : 'muPrev']]) { b.replaceChildren(icon(ic), h('span', {}, t(a ? 'rpAyah' : 'muPage'))); b.setAttribute('aria-label', t(l)); b.title = t(l); } }
  const x = list[at]; U.nx.disabled = a ? !!x && x.s === 113 && x.v === Q.count(113) - 1 : page === M.PAGES; U.pv.disabled = a ? !!x && !x.s && !x.v : page === 1;
}
// চললে সেই আয়াত থেকে পড়ে; থেমে থাকলে শুধু সেখানে যায়
function step(d) {
  S.hush(); if (held) stop(); let i = at + d, x = list[at]; if (!x) return;
  if (i < 0 || i >= list.length) {
    if (loop) i = i < 0 ? 0 : list.length - 1;
    else { free = true; const s = x.v + d < 0 ? x.s - 1 : x.v + d >= Q.count(x.s) ? x.s + 1 : x.s; if (s < 0 || s > 113) return; const v = s === x.s ? x.v + d : d > 0 ? 0 : Q.count(s) - 1; list = aya() ? whole(s) : M.ayahs(M.pageOf(s, v)); i = list.findIndex(y => y.s === s && y.v === v); }
  }
  if (playing) { at = i; return play(i); } at = i; x = list[i]; showAya(x.s, x.v, true).then(() => U.av?.cur(x.v));
}
const side = d => byA() ? step(d) : turnBy(d);
async function go(p, auto, x) { // পাতা ওল্টানো; x: ঠিক কোন আয়াত (আয়াত ধরে পড়ার সময়)
  if (aya()) { x ||= M.ayahs(Math.max(1, Math.min(M.PAGES, p)))[0]; return showAya(x.s, x.v, auto); } U.av = null;
  if (!auto && held) { run++; wake?.(); playing = held = false; say(''); face(); } // থামিয়ে পাতা বদলালে নতুন করে শুরু
  p = Math.max(1, Math.min(M.PAGES, p)); const me = ++turn, dir = p > page ? 1 : -1, first = !page; page = p; P.p = p; if (free) keep(); U.pg.value = p; U.su.value = String(M.ayahs(p)[0].s); U.ju.value = String(M.juzOf(p)); ends();
  const slow = setTimeout(() => { if (me === turn && box) { U.txt.replaceChildren(h('p', { class: 'mwait' }, t('tiLoad'))); } }, 250); let el;
  try { el = wordy() ? await sheetOf(p) : await M.draw(p); } catch { clearTimeout(slow); if (me !== turn || !box) return; const xs = sel.length ? sel : M.ayahs(p); U.txt.replaceChildren(h('div', { class: 'mwait' }, h('p', {}, t('muNet')), h('div', { class: 'acts' }, h('button', { type: 'button', class: 'plain', onclick: () => noteSheet(xs) }, t('muText')), h('button', { type: 'button', class: 'main', onclick: () => go(p) }, t('muRetry'))))); return; }
  clearTimeout(slow); if (me !== turn || !box) return; if (!first) el.classList.add(dir > 0 ? 'fwd' : 'bwd'); U.txt.replaceChildren(el); M.fit(el);
  if (!auto && !playing) { unloop(); const here = sel.map((x, i) => [M.pageOf(x.s, x.v), i]).find(x => x[0] === p); free = !here; list = here ? sel : M.ayahs(p); at = here ? here[1] : 0; }
  if (mode === 'hifz') veil(cover); fillBn(); shine(); for (const q of [p + 1, p - 1]) if (q >= 1 && q <= M.PAGES && !navigator.connection?.saveData) M.font(q).catch(() => {});
}
// শব্দে চাপ: শুধু সেই শব্দ। আয়াতের নম্বরে চাপ: সেখান থেকে তিলাওয়াত
function tapWord(e) {
  if (mus && !swiped && e.target.closest('.mt,.mn,.avh .avpl')) return jao(); // পাতার উপরের নাম বা নিচের নম্বর
  if (mus && !aya() && !U.set.hidden) { U.set.hidden = true; box.querySelector('.tgear')?.setAttribute('aria-expanded', 'false'); return; }
  const w = e.target.closest('[data-k]'); if (!w || mode === 'hifz' || swiped) return; const k = w.dataset.k, W_ = tokens(k, w.closest('[data-at]') || U.txt), i = W_.findIndex(a => a?.includes(w));
  if (i >= 0) { const a = w.closest('[data-at]'), j = a ? list.indexOf(U.xs[+a.dataset.at]) : -1; if (j >= 0 && !playing) at = j; hear(k, i, W_[i]); } else if (mus && !aya()) tapKey(k);
}
async function hear(k, i, els) {
  const [s, v] = k.split(':').map(Number), same = list[at] && keyOf(list[at]) === k; if (playing) { if (same && (held || !au.paused)) { if (!held) { held = true; au.pause(); face(); } } else stop(); }
  if (!same) { const j = list.findIndex(x => keyOf(x) === k); if (j >= 0) at = j; else if (free && !loop) { list = aya() ? whole(s) : M.ayahs(page); at = Math.max(0, list.findIndex(x => keyOf(x) === k)); } ends(); mark(); } else if (!mus) mark();
  const p = S.say(s, v, W.files(s, v, i)); els.forEach(e => e.classList.add('hear')); try { await p; } catch { toast(t(navigator.onLine ? 'rpNo' : 'tiNet')); } els.forEach(e => e.classList.remove('hear'));
}
function tapKey(k) {
  if (!mus) { let j = list.findIndex(x => keyOf(x) === k); if (j < 0) { unloop(); list = U.xs; j = list.findIndex(x => keyOf(x) === k); } return play(Math.max(0, j)); }
  if (loop) { const j = list.findIndex(x => keyOf(x) === k); if (j >= 0) return play(j); unloop(); }
  const i = sel.findIndex(x => keyOf(x) === k);
  if (i >= 0) { free = false; list = sel; play(i); } else { free = true; list = aya() ? whole(+k.split(':')[0]) : M.ayahs(page); const j = list.findIndex(x => keyOf(x) === k); if (j < 0) { const [s, v] = k.split(':').map(Number); return go(M.pageOf(s, v), true).then(() => { list = M.ayahs(page); play(Math.max(0, list.findIndex(x => keyOf(x) === k))); }); } play(j); }
}
let swiped = false;
function swipes(el) { // ডানে টানলে পরের পাতা, ছাপা মুসহাফের মতো; হিফজে টান শব্দ ঢাকে, তাই তখন বোতাম
  let x = null, y; el.addEventListener('pointerdown', e => { swiped = false; if (mode === 'hifz' || e.button || aya()) return; x = e.clientX; y = e.clientY; });
  el.addEventListener('pointerup', e => { if (x == null) return; const dx = e.clientX - x, dy = e.clientY - y; x = null; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) { swiped = true; go(page + (dx > 0 ? 1 : -1)); setTimeout(() => { swiped = false; }, 60); } }); el.addEventListener('pointercancel', () => { x = null; });
}
const mkFace = () => { if (!U.mk) return; const k = mode === 'hifz' ? 'hfOk' : Hf.active() ? 'khMark' : ''; U.mk.hidden = !k; if (k) U.mk.replaceChildren(icon('tick'), h('span', {}, t(k))); requestAnimationFrame(refit); }; // নিচের সারি বাড়লে-কমলে পাতার মাপ বদলায়
export const hifzMode = () => { if (box && mus) setMode('hifz'); };
export async function mushaf(xs, from, push) { // xs: রঙিন করার আয়াত; খালি হলে from {s, v} থেকে, তা-ও না থাকলে শেষ পড়া পাতা
  if (matchMedia('(pointer:coarse)').matches) full(true);
  try { await M.load(); } catch { if (xs?.length) return noteSheet(xs); full(false); toast(t('ayahNet')); return; }
  close(true); mus = true; U = {}; sel = xs || []; free = !sel.length; list = sel; at = 0; mode = 'hear'; page = 0; cover = () => false;
  const { lab } = parts(), jump = (p, x) => { pan(false); unloop(); if (playing) { run++; wake?.(); au.pause(); playing = held = false; say(''); face(); } go(p, false, x); };
  U.txt = h('div', { class: 'ttxt pgbox', onclick: tapWord }); touchWords(U.txt); swipes(U.txt); holds(U.txt);
  U.bl = h('div', { class: 'mbl' }); for (const n of ['pointerdown', 'wheel', 'touchmove']) U.bl.addEventListener(n, () => { U.bq = performance.now() + 6000; }, { passive: true }); U.bn = h('div', { class: 'mbn', hidden: true, style: P.bh ? `height:${P.bh}px` : null }, grip(), U.bl);
  U.bb = h('button', { type: 'button', class: 'bnb', 'aria-pressed': 'false', 'aria-label': t('bnMode'), onclick: () => { if (aya()) { P.ab = !P.ab; keep(); const [s, v] = spot; return showAya(s, v, true).then(() => U.av?.to(v)); } P.b = !P.b; const p = P.p; if (!free) P.p = P0; keep(); P.p = p; fillBn(); pan(false); requestAnimationFrame(refit); } }, icon('mbBn'), h('span', {}, t('bnBtn'))); const P0 = P.p;
  U.wb = h('button', { type: 'button', class: 'bnb wbb', 'aria-label': t('wbMode'), onclick: () => { if (aya()) { P.aw = !P.aw; keep(); const [s, v] = spot; return showAya(s, v, true).then(() => U.av?.to(v)); } P.w = !P.w; const p = P.p; if (!free) P.p = P0; keep(); P.p = p; wbFace(); pan(false); go(page, true); } }, icon('mbWb'), h('span', {}, t('wbBtn'))); wbFace();
  U.su = h('select', { id: 'mu-s', onchange: e => jump(M.pageOf(+e.target.value, 0), { s: +e.target.value, v: 0 }) }, Array.from({ length: 114 }, (_, i) => h('option', { value: String(i) }, `${num(i + 1)}. ${lang() === 'ar' ? Q.arName(i) : lang() === 'en' ? Q.enName(i) : Q.nameOf(i)}`)));
  U.ju = h('select', { id: 'mu-j', onchange: e => { const [s, v] = M.juzAt(+e.target.value); jump(M.juzPage(+e.target.value), { s, v }); } }, Array.from({ length: 30 }, (_, i) => h('option', { value: String(i + 1) }, num(i + 1)))); U.pg = h('input', { id: 'mu-p', type: 'number', inputmode: 'numeric', min: '1', max: String(M.PAGES), onchange: e => { const p = parseInt(e.target.value, 10); if (p >= 1 && p <= M.PAGES) jump(p); else e.target.value = page; } });
  U.set.prepend(lab('muSura', U.su), lab('muPage', U.pg), lab('muJuz', U.ju)); U.set.append(h('p', { class: 'mcredit' }, t('muSrc'), ' ', t('rpSrc')));
  const shut = () => { pan(false); leave(); }, gear = btn('settings', t('settings'), () => { U.set.hidden = !U.set.hidden; gear.setAttribute('aria-expanded', String(!U.set.hidden)); }, { 'aria-expanded': 'false', class: 'ib tgear' }); U.gear = gear;
  U.mk = h('button', { type: 'button', class: 'mkb', hidden: true, onclick: () => { const m = mode === 'hifz' ? 'hifz' : 'khatm'; Hf.mark(page, m); pan(false); if (m === 'khatm' && page < M.PAGES && !playing) go(page + 1); } }); mkFace();
  U.nx = btn('chevl', t('muNext'), () => side(1)); U.pv = btn('chevr', t('muPrev'), () => side(-1));
  U.tf = h('button', { type: 'button', class: 'tfo', onclick: () => { const x = here(); pan(false); Tf.open(x.s, x.v); } }, icon('mbTf'), h('span', {}, t('tfT')));
  U.vw = h('div', { class: 'seg vws', role: 'group' }, [['page', 'mushaf', 'vwPage'], ['aya', 'rows', 'vwAya']].map(([k, ic, l]) => h('button', { type: 'button', 'data-v': k, onclick: () => setView(k === 'aya') }, icon(ic), h('span', {}, t(l)))));
  const zoom = d => { P.z = Math.min(1.7, Math.max(.7, Math.round((P.z + d) * 10) / 10)); keep(); box.style.setProperty('--az', P.z); if (U.av) U.av.to(spot[1]); }; U.zm = h('div', { class: 'avz', role: 'group', 'aria-label': t('vwSize') }, h('span', {}, t('vwSize')), btn('zoomout', t('smaller'), () => zoom(-.1)), btn('zoomin', t('bigger'), () => zoom(.1)));
  U.go = h('button', { type: 'button', class: 'mgo', onclick: () => jao() }, icon('search'), h('span', {}, t('jaoB'))); U.where = h('strong', { class: 'mwhere' }); U.fab = h('button', { type: 'button', class: 'mfab', 'aria-label': t('muAll'), title: t('muAll'), 'aria-expanded': 'false', onclick: () => pan(!paned()) }, icon('mbMore'), h('span', {}, t('muMore')));
  U.lp = h('button', { type: 'button', class: 'mlp', hidden: true, title: t('rpStop'), onclick: endLoop }); U.rp = repeatBox();
  U.pan = h('div', { class: 'mpan', role: 'group', 'aria-label': t('muAll') }, h('div', { class: 'mptop' }, h('button', { type: 'button', class: 'mexit', onclick: shut }, icon('back'), h('span', {}, t('muExit'))), U.where, gear), U.go, U.vw, U.zm, U.seg, U.rp, U.set); U.pan.inert = true;
  box = h('div', { id: 'tilabox', class: 'mus' }, h('div', { class: 'tscrim', onclick: shut }), h('section', { id: 'tilawat', 'data-mode': 'hear', 'aria-label': t('mushaf') }, h('div', { class: 'mhead' }, h('button', { type: 'button', class: 'mback', onclick: shut }, icon('back'), h('span', {}, t('back'))), U.hd = h('strong', {})), U.txt, U.bn, h('div', { class: 'mdock' }, U.say, U.hide, U.mk, U.lp, h('div', { class: 'mbar', dir: 'ltr' }, U.nx, U.bb, U.wb, U.play, U.tf, U.fab, U.pv)), h('div', { class: 'mveil', onclick: () => pan(false) }), U.pan));
  document.getElementById('toasts')?.replaceChildren(); document.body.append(box); document.body.classList.add('tila'); face(); addEventListener('keydown', esc, true); addEventListener('keydown', keys, true); addEventListener('resize', refit);
  box.style.setProperty('--az', P.z); viewFace();
  if (!xs || push) try { history.pushState({ m: 1 }, ''); } catch {}
  try { if (!localStorage.getItem('ilm-word-hint')) { localStorage.setItem('ilm-word-hint', '1'); toast(t('bnHint'), null, null, 7000); } } catch {}
  const x0 = sel[0] || from || (P.at && P.at[0] < 114 && P.at[1] < Q.count(P.at[0]) && M.pageOf(...P.at) === P.p ? { s: P.at[0], v: P.at[1] } : null); await go(x0 ? M.pageOf(x0.s, x0.v) : P.p, false, x0);
  if (from && !playing) at = Math.max(0, list.findIndex(x => x.s === from.s && x.v === from.v)), nowBn(); // সূরা পাতার মাঝখানে শুরু হলে তিলাওয়াতও সেখান থেকেই
}
const refit = () => { const e = box && mus && U.txt.querySelector('.mp'); if (e) M.fit(e); }, keys = e => { if (!box || !mus || tiny || /^(INPUT|SELECT)$/.test(e.target.tagName)) return; if (e.key === 'ArrowLeft') aya() ? step(1) : turnBy(1); else if (e.key === 'ArrowRight') aya() ? step(-1) : turnBy(-1); else if (e.key === ' ' && !e.target.closest('button,.mgrip')) toggle(); else return; e.preventDefault(); e.stopPropagation(); };
// একই আয়াতে আবার চাপলে থামে বা চলে; একই ঘরের অন্য আয়াতে চাপলে সেখান থেকে
function tapped(xs, b, i, put) {
  if (box && U.inl && U.src === b && U.xs.length === xs.length) { along(); const x = U.xs[i]; if (list[at] === x) return toggle(); if (!list.includes(x)) { unloop(); list = U.xs; } return play(list.indexOf(x)); }
  noteSheet(xs, b, i, put);
}
const under = b => b.nextElementSibling?.matches('.aym') ? b.nextElementSibling : b; // আয়াতের নিচে অর্থ থাকলে তারও নিচে
// নোটের আয়াতে চাপ। ফোনে কীবোর্ড উঠতে দেওয়া হয় না; লেখা চলতে থাকলে কিছু বাজে না, স্বাভাবিক কাজই হয়
let nth_ = 0;
export function listen(view) {
  let wrote = 0; const bq = e => { const b = e.target.closest?.('blockquote'); return b && view.dom.contains(b) && !e.target.closest('.cite,a,#tilabox') && /[\u0621-\u064a]/.test(b.textContent) ? b : null; };
  const touch = matchMedia('(pointer:coarse)'), writing = () => touch.matches ? view.hasFocus() && document.body.classList.contains('kb') : Date.now() - wrote < 5000;
  view.dom.addEventListener('beforeinput', () => { wrote = Date.now(); }, true);
  view.dom.addEventListener('mousedown', e => { if (e.button === 0 && touch.matches && !writing() && bq(e)?.textContent.includes('﴿')) { e.preventDefault(); e.stopPropagation(); if (view.hasFocus()) view.dom.blur(); } }, true);
  view.dom.addEventListener('click', async e => {
    const b = bq(e); if (!b || writing() || !getSelection().isCollapsed && view.hasFocus()) return; let text = '', note = ''; try { const n = view.state.doc.resolve(view.posAtDOM(b, 0)); for (let d = n.depth; d >= 0; d--) if (n.node(d).type.name === 'blockquote') { n.node(d).descendants(x => { if (x.isText) text += x.text; else if (x.type.name === 'cite') note ||= x.attrs.note || ''; else if (x.isTextblock) text += ' '; }); break; } } catch { return; }
    if (!text) return; if (text.includes('﴿')) unlock(); try { await Q.load(); } catch { if (text.includes('﴿')) toast(t('ayahNet')); return; } const xs = refs(text, note); if (!xs.length || isOpen() || view.isDestroyed || !b.isConnected) return;
    tapped(xs, b, hitOf(b, xs, e), (dom, gone) => {
      const u = under(b), $p = view.state.doc.resolve(view.posAtDOM(u, 0)); let d = $p.depth; while (d > 1 && view.nodeDOM($p.before(d)) !== u) d--;
      view.dispatch(view.state.tr.setMeta(underKey, { pos: $p.after(d), dom, key: 'tila' + ++nth_, gone: () => queueMicrotask(gone) }));
      return () => { if (!view.isDestroyed && underKey.getState(view.state)?.find().length) view.dispatch(view.state.tr.setMeta(underKey, null)); };
    });
  });
}
// পড়ার পর্দার আয়াতে চাপ: একই সারি, পড়া ছেড়ে কোথাও যায় না
export function listenPage(root) {
  root.addEventListener('click', async e => {
    const b = e.target.closest('.ayq'); if (!b || isOpen() || !getSelection().isCollapsed) return; const c = b.cloneNode(true); c.querySelectorAll('.cite').forEach(x => x.remove()); unlock();
    try { await Q.load(); } catch { return toast(t('ayahNet')); } const xs = refs([...c.querySelectorAll('p')].map(p => p.textContent).join(' ') || c.textContent, b.dataset.ref || ''); if (!xs.length || isOpen() || !b.isConnected) return;
    tapped(xs, b, hitOf(b, xs, e), dom => { under(b).after(dom); });
  });
}
// আয়াতের লিঙ্ক দিয়ে ঢুকলে: সেই আয়াত নিয়ে ঘরটি খোলে, সেখান থেকেই শোনা, তাফসির, শেয়ার বা মুসহাফ
export async function fromLink(path) { try { await Q.load(); } catch { toast(t('ayahNet')); return false; } const xs = Card.parse(path); if (!xs) { toast(t('avNo')); return false; } if (box) close(); noteSheet(xs); return true; }
export function hint() { try { if (localStorage.getItem('ilm-tila-hint')) return; localStorage.setItem('ilm-tila-hint', '1'); } catch {} toast(t('tiHint'), null, null, 7000); }

// সকাল ও বিকালের যিক্‌রের পাতা। দুই জায়গায় একই জিনিস: notes.ilmchat.com/zikr (আলাদা হালকা পাতা) আর অ্যাপের ভেতরে।
// Shadow DOM-এ থাকে, তাই অ্যাপের সাজ এখানে বা এখানকার সাজ অ্যাপে মেশে না। আওয়াজ: zikr-awaz ক্যাশে, একবার শুনলে নেট ছাড়াও বাজে।
import { A, S, W, VOICE, SEG, HISN, NOE } from './zikr-lekha.js';
import { M, BISM, UDH } from './zikr-madani.js';
import { D, CH, F, CHECKED } from './dua-lekha.js';
import { DM } from './dua-madani.js';
import * as Chalu from './chalu.js';
import css from './zikr.css';
const NAME = { m: 'সকালের যিক্‌র', e: 'বিকালের যিক্‌র', d: 'সারা দিনের যিক্‌র' }, DAY = { m: 1, e: 1, d: 1 }, HOST = 'https://notes.ilmchat.com/zikr';
Object.assign(A, D); Object.assign(M, DM); for (const [k, n, , ids] of CH) { NAME[k] = n; S[k] = ids; }
// একই দোয়া অন্য অধ্যায়ে এলে সেখানকার কথা, সূত্র ও গোনা আলাদা হতে পারে
const item = (k, i) => { const z = A[S[k][i]], x = F[k + ':' + S[k][i]]; return x ? { ...z, fm: null, fe: null, ...x } : z; };
const num = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), pick = (v, k) => Array.isArray(v) ? v[k === 'e' ? 1 : 0] : v;
// ওয়াকফ চিহ্ন ও আয়াত নম্বর আগের শব্দের সঙ্গে থাকে
export const words = s => { const o = []; for (const t of s.split(/\s+/)) { if (/^[ۚؕۖۗ]+$/.test(t) || t[0] === '﴿' || /^[٠-٩]+$/.test(t)) o[o.length - 1] += '\u00a0' + t; else if (t) o.push(t); } return o; };
const h = (tag, at, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(at || {})) if (v == null || v === false) continue; else if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k === 'html') e.innerHTML = v; else e.setAttribute(k, v === true ? '' : v); e.append(...kids.flat(9).filter(x => x != null && x !== false)); return e; };
const svg = (d, b = '0 0 24 24') => h('span', { class: 'ic', 'aria-hidden': 'true', html: `<svg viewBox="${b}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>` });
const IC = { back: '<path d="m15 18-6-6 6-6"/>', next: '<path d="m9 18 6-6-6-6"/>', list: '<path d="M4 6h16M4 12h11M4 18h7"/>', play: '<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14" stroke-width="3.4"/>', tick: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', share: '<path d="M12 15V4M8 7.5 12 3.5l4 4M5 13v6h14v-6"/>', gear: '<path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/>', down: '<path d="M12 4v11M8 11.5l4 4 4-4M5 20h14"/>', x: '<path d="M6 6l12 12M18 6 6 18"/>' };
const ico = k => svg(IC[k]);
// ﷺ চিহ্নটি বাংলা হরফের মাপে ঝাপসা দেখায়, তাই আরবি হরফে বড় করে
const sal = s => s.split('ﷺ').flatMap((x, i) => i ? [h('span', { class: 'sw' }, 'ﷺ'), x] : [x]);

/* ---------- যা মনে থাকে: পছন্দ, আর আজ কতটুকু পড়া হলো ---------- */
const P = { z: 1, w: false, sc: 'u', th: 'auto', day: '', done: {} }; try { Object.assign(P, JSON.parse(localStorage.getItem('zikr') || '{}')); } catch {}
const keep = () => { try { localStorage.setItem('zikr', JSON.stringify(P)); } catch {} };
// দিন বদলায় রাত ৩টায়, যাতে রাত ১২টার পরে পড়লেও বিকালের গোনা হারায় না
const today = () => { const d = new Date(Date.now() - 3 * 36e5); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
const fresh = () => { if (P.day !== today()) { P.day = today(); P.done = {}; keep(); } };
const got = (k, i) => P.done[k + i] || 0, need = (k, i) => item(k, i).n, full = (k, i) => got(k, i) >= need(k, i), count = k => S[k].filter((_, i) => full(k, i)).length;
export const slot = (d = new Date()) => { const x = d.getHours(); return x >= 3 && x < 12 ? 'm' : x >= 15 || x < 3 ? 'e' : ''; };
export function brief() { fresh(); const k = slot(); return k && { k, name: NAME[k], n: count(k), of: S[k].length }; } // অ্যাপের শুরুর পাতার কার্ড

/* ---------- আওয়াজ ---------- */
const three = n => String(n).padStart(3, '0'), fileOf = (s, v) => `/api/tilawat/rifai/${three(s)}${three(v)}.mp3`;
// বাকি দোয়াগুলো একটিই রেকর্ড থেকে: ফাইল কাটা হয় না, শুধু কোথা থেকে কোথায় বাজবে তা জানা থাকে
const REC = '/api/zikr/hisn-027.mp3', rec = (id, k) => k === 'e' && NOE.includes(id) ? null : (k === 'e' && HISN[id + '_e']) || HISN[id] || null;
const track = (id, k) => { const v = VOICE[id]; if (!v) { const r = rec(id, k); if (!r) return null; let n = 0; const at = r.map(d => n += d), to = at.pop(); return [{ u: REC, w: 0, at, to, live: true }]; } const [s, a, b, bis] = v, L = bis ? [{ u: fileOf(1, 1), w: 0, at: null }] : []; let w = 0; for (let i = a; i <= b; i++) { let n = 0; const at = SEG[`${s}:${i}`].map(d => n += d); L.push({ u: fileOf(s, i), w, at }); w += at.length; } return L; };
export const files = () => [...new Set([...Object.keys(VOICE).flatMap(id => track(id).map(x => x.u)), REC])];
// বড় ফাইল ফোনে না থাকলে সোজা সার্ভার থেকে বাজে (শুধু দরকারি অংশ আসে), আর প্রথমবার শোনার পর চুপচাপ ফোনে নামে
let coming = null; const have_ = async u => { try { return !!await (await caches.open('zikr-awaz')).match(u); } catch { return false; } };
const bring = u => { if (coming || navigator.connection?.saveData) return; coming = blob(u).catch(() => {}).finally(() => { coming = null; }); };
async function blob(u) { let c = null; try { c = await caches.open('zikr-awaz'); const m = await c.match(u); if (m) return await m.blob(); } catch {} const r = await fetch(u); if (!r.ok) throw new Error('audio'); const b = await r.blob(); if (!b.size) throw new Error('audio'); try { await c?.put(u, new Response(b, { headers: { 'content-type': 'audio/mpeg' } })); } catch {} return b; }
const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
let roll = false; // একটানা শোনা: এটি শেষ হলে নিজেই পরেরটি
let au = null, run = 0, url = '', open_ = false, end = null;
function hush() { run++; au?.pause(); end?.(); end = null; }
async function part(x, me, from, to, tick) { // একটি ফাইল, বা তার একটি শব্দ
  const far = x.live && !await have_(x.u), b = far ? null : await blob(x.u); if (me !== run) return; if (url) URL.revokeObjectURL(url); url = ''; au.src = far ? x.u : url = URL.createObjectURL(b);
  await new Promise((ok, no) => { let raf = 0; const stop = () => { cancelAnimationFrame(raf); au.ontimeupdate = au.onended = au.onerror = au.onloadedmetadata = null; end = null; ok(); }; end = stop; au.onended = stop; au.onerror = () => { cancelAnimationFrame(raf); no(new Error('audio')); };
    if (far) au.addEventListener('playing', () => setTimeout(() => bring(x.u), 1500), { once: true });
    if (to) au.ontimeupdate = () => { if (au.currentTime >= to) { au.pause(); stop(); } }; // পর্দা নিভলে rAF থামে, এটি থামে না
    const beat = () => { const t = au.currentTime; if (to && t >= to) { au.pause(); return stop(); } tick?.(t * 100 + 2); raf = requestAnimationFrame(beat); };
    au.onloadedmetadata = () => { if (from) au.currentTime = from; au.play().then(beat, e => e.name === 'NotAllowedError' && no(e)); }; });
}
const ACT = { on: () => !!U.on, toggle: () => { if (!host) return; if (U.on) { roll = false; hush(); U.play(false); } else playAll(); }, next: () => host && at[0] === 'read' && step(1), prev: () => host && at[0] === 'read' && step(-1), stop: () => { if (!host) return; roll = false; hush(); U.play?.(false); } };
function ready() { Chalu.take('zikr', ACT); au ||= new Audio(); if (!open_) { open_ = true; au.src = SILENT; au.play().catch(() => {}); } } // iPhone: চাপের ভেতরেই একবার চালু করতে হয়

/* ---------- ছবি: সূর্য, চাঁদ, পানিতে আলো ---------- */
const water = (x, w = 88) => [0, 9, 18, 26, 34, 42].map((y, i) => { const a = [0, 30, 6, 40, 18, 54][i], l = [w + 12, w - 20, w - 6, w - 40, w - 28, w - 60][i]; return `<path d="M${x - w / 2 + a - 6} ${100 + 11 + y}h${Math.max(18, l - a / 2)}"/>`; }).join('');
const scene = k => h('span', { class: 'scn', 'aria-hidden': 'true', html: `<svg viewBox="0 0 356 160" preserveAspectRatio="xMidYMid slice"><g stroke="currentColor" stroke-width="1.8" fill="none"><path d="M0 100h356"/>${water(266)}</g>${k === 'm' ? '<path class="sun" d="M226 100a40 40 0 0 1 80 0z" fill="currentColor"/>' : '<path class="moon" d="M272 22a26 26 0 1 0 20 40 22 22 0 0 1-20-40z" fill="currentColor"/>'}</svg>` });

/* ---------- পর্দা ---------- */
let host = null, root = null, box = null, own = null, at = ['home'], unlisten = null;
export const isOpen = () => !!host;
export function close() { if (!host) return; hush(); Chalu.off('zikr'); wakeOff(); host.remove(); host = root = box = null; unlisten?.(); const f = own?.done; own = null; document.documentElement.classList.remove('zikr-on'); f?.(); }
// পেছনের বোতাম: পড়া থেকে সূচি, সূচি থেকে বাইরে। প্রতিটি ধাপ history-তে একটি করে
export function pop() { const u = [...root.querySelectorAll('.sht')].at(-1); if (u) { u.remove(); const f = after; after = null; f?.(); return; } if (at[0] === 'home') return close(); show(['home']); }
let after = null; // জানালা বন্ধ হওয়ার পর যা করার
const push = () => { try { history.pushState({ z: 1 }, ''); } catch {} }, leave = () => history.state?.z ? history.back() : at[0] === 'home' ? own?.solo || close() : show(['home']);
export function target() { const m = /^#([a-z]+)(?:-(\d+))?$/.exec(location.hash); return m && S[m[1]] && (!m[2] || S[m[1]][m[2] - 1]) ? m[2] ? [m[1], m[2] - 1] : [m[1]] : null; } // #m-5 = সকালের ৫ নম্বর, #e = বিকাল
export function open({ into = document.body, solo = false, done, go } = {}) {
  if (host) return; fresh(); own = { solo, done }; host = h('div', { id: 'zikr', role: solo ? null : 'dialog', 'aria-modal': solo ? null : 'true', 'aria-label': 'সকাল ও বিকালের যিক্‌র' }); root = host.attachShadow({ mode: 'open' }); box = h('div', { class: 'z' }); root.append(h('style', { html: css }), box); swipe(); into.append(host); document.documentElement.classList.add('zikr-on'); face();
  const kd = e => { if (root.querySelector('.sht')) { if (e.key === 'Escape') leave(); return; } if (e.key === 'Escape' && !(solo && at[0] === 'home')) { e.preventDefault(); e.stopPropagation(); leave(); } else if (at[0] === 'read') { if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); else if (e.key === ' ' && !root.activeElement?.closest?.('button')) { e.preventDefault(); tap(); } } };
  addEventListener('keydown', kd, true); const pp = solo ? () => { if (root.querySelector('.sht')) return pop(); const x = target(); if (x) show(['read', x[0], x[1] ?? next(x[0])]); else if (at[0] !== 'home') show(['home']); } : null;
  // আলাদা পাতায় ঠিকানাই বলে কোথায় (আগে-পিছে, বা অন্য যিক্‌রের লিঙ্কে চাপলে)
  if (pp) addEventListener('popstate', pp); unlisten = () => { removeEventListener('keydown', kd, true); if (pp) removeEventListener('popstate', pp); };
  if (!solo) push(); show(['home']); if (go && S[go[0]]?.[go[1]]) read(go[0], go[1]); else if (go && S[go[0]]) read(go[0], next(go[0]));
}
const dark = matchMedia('(prefers-color-scheme:dark)'), THEME = { auto: ['ফোনের মতো'], light: ['সাদা', '#ffffff', '#111111'], kagoj: ['কাগজ', '#faf3e0', '#33270f'], sobuj: ['সবুজ', '#eef5ee', '#0d3b2c'], rat: ['নীল রাত', '#0e1626', '#e9eefb'], dark: ['কালো', '#0c0c0c', '#f2f2f2'] }, face = () => { if (!box) return; const th = P.th !== 'auto' && THEME[P.th] ? P.th : dark.matches ? 'dark' : 'light'; box.dataset.th = th; box.style.setProperty('--z', P.z); box.dataset.sc = P.sc; if (own.solo) document.querySelector('meta[name=theme-color]')?.setAttribute('content', THEME[th][1]); }; dark.addEventListener?.('change', face);
let lock = null; const wakeOn = async () => { try { lock ||= await navigator.wakeLock?.request('screen'); lock?.addEventListener('release', () => { lock = null; }); } catch {} }, wakeOff = () => { lock?.release().catch(() => {}); lock = null; }; // পড়ার সময় পর্দা নেভে না
const toast = s => { root.querySelector('.tst')?.remove(); const e = h('p', { class: 'tst', role: 'status' }, s); box.append(e); setTimeout(() => e.remove(), 2600); };
const next = k => { const i = S[k].findIndex((_, i) => !full(k, i)); return i < 0 ? 0 : i; };
const read = (k, i) => { push(); show(['read', k, i]); };
function show(v) { roll = false; hush(); at = v; if (own.solo) try { history.replaceState(history.state, '', v[0] === 'read' ? `#${v[1]}-${v[2] + 1}` : location.pathname + location.search); } catch {} box.replaceChildren(...{ home, read: page, end: fin, text }[v[0]](...v.slice(1))); box.scrollTop = 0; box.dataset.at = v[0]; if (v[0] === 'read') { fit(); hint(); } if (v[0] !== 'read') { U.on = false; Chalu.off('zikr'); } v[0] === 'read' ? wakeOn() : wakeOff(); }
const ib = (k, l, f, c = '') => h('button', { type: 'button', class: 'ib ' + c, 'aria-label': l, title: l, onclick: f }, ico(k));

function home() {
  const now = slot(), L = now === 'e' ? ['e', 'm'] : ['m', 'e'], card = k => { const n = count(k), of = S[k].length; return h('button', { type: 'button', class: 'big ' + k, 'data-k': k, onclick: () => read(k, next(k)) }, scene(k), h('span', { class: 'bt' }, h('strong', {}, NAME[k]), h('small', {}, n === of ? 'আজ পড়া হয়েছে, আলহামদুলিল্লাহ' : n ? `${num(of)}টির মধ্যে ${num(n)}টি পড়েছেন` : `${num(of)}টি যিক্‌র`)), now === k && n < of ? h('b', { class: 'now' }, 'এখন সময়') : null, h('i', { class: 'pr', style: `--p:${n / of}` })); };
  const row = (a, b, f, k) => h('button', { type: 'button', 'data-r': k, onclick: f }, h('strong', {}, a), h('small', {}, b), ico('next'));
  return [h('header', { class: 'top' }, own.solo ? h('span') : ib('x', 'বন্ধ', leave), h('span', { class: 'gap' }), ib('gear', 'সেটিংস', setup, 'gear')),
    h('main', { class: 'home' }, h('p', { class: 'ay', lang: 'ar', dir: 'rtl' }, P.sc === 'u' ? UDH : 'فَاذْكُرُوْنِيْۤ اَذْكُرْكُمْ'), h('p', { class: 'aym' }, 'তোমরা আমাকে স্মরণ করো, আমিও তোমাদের স্মরণ করব', h('small', {}, 'সূরা আল-বাকারাহ ২:১৫২')),
      h('h1', {}, 'সকাল ও বিকালের ', h('em', {}, 'যিক্‌র')), L.map(card),
      h('nav', { class: 'rows' }, row(NAME.d, count('d') === 2 ? 'আজ পড়া হয়েছে' : 'দুটি যিক্‌র, একশ বার করে', () => read('d', next('d')), 'd')), h('h2', { class: 'hh' }, 'দৈনন্দিন দো‘আ'), h('nav', { class: 'rows', 'aria-label': 'দৈনন্দিন দো‘আ' }, CH.map(([k, n, about, ids]) => row(n, `${num(ids.length)}টি: ${about}`, () => read(k, 0), k))),
      h('h2', { class: 'hh' }, 'জেনে নিন'), h('nav', { class: 'rows' }, row('সন্ধ্যা নামলে করণীয়', 'হাদীসের পাঁচটি আদব', () => words_('adab'), 'adab'), row('কীভাবে পড়বেন', 'সময়, ফযীলত ও উচ্চারণের চিহ্ন', () => words_('how'), 'how'), row('সূত্র ও বাছাইয়ের নিয়ম', 'কোনটি নেই এবং কেন', () => words_('src'), 'src')),
      h('footer', {}, h('button', { type: 'button', class: 'pill', onclick: () => share(`সকাল ও বিকালের যিক্‌র: আরবি, অর্থ, উচ্চারণ ও শব্দে শব্দে। সহীহ ও হাসান হাদীস থেকে।\n${HOST}`) }, ico('share'), 'অন্যকে পাঠান'), h('p', {}, 'সংকলক', h('strong', {}, 'আজহারুল ইসলাম')), own.solo ? h('a', { href: '/', class: 'app' }, 'ইলম দফতর: নোট, কুরআন ও হিসাবের অ্যাপ') : null))];
}
const words_ = k => { push(); show(['text', k]); };

let U = {};
function page(k, i) {
  const id = S[k][i], z = item(k, i), hasW = !!W[id], n = S[k].length, ar = pick(z.ar, k), G = hasW ? pick(W[id], k).split(';').map(x => x.split('=')) : null, L = track(id, k), f = (k === 'e' ? z.fe : z.fm) || z.f; U = { k, i, id, z };
  const tw = i => L && playWord(i), W_ = t => { const m = /^(.*?)\u00a0(﴿.*﴾|[٠-٩]+)$/.exec(t); return [m ? m[1] : t, m ? h('small', {}, m[2]) : null]; };
  const seg = !hasW ? null : h('div', { class: 'seg', role: 'group', 'aria-label': 'পড়ার ধরন' }, [[false, 'পুরো', 'পুরো দোয়া'], [true, 'শব্দে', 'শব্দে শব্দে']].map(([v, l, full]) => h('button', { type: 'button', 'aria-label': full, 'aria-pressed': String(P.w === v), onclick: () => { if (P.w === v) return; roll = false; P.w = v; keep(); const y = box.scrollTop; hush(); U.play?.(false); seg.querySelectorAll('button').forEach((b, q) => b.setAttribute('aria-pressed', String(!!q === v))); body.replaceChildren(...draw()); fit(); box.scrollTop = Math.min(y, 150); } }, l)));
  const draw = () => { const T = words(P.sc === 'u' ? pick(M[id], k) : ar); return P.w && hasW ? [h('div', { class: 'wg' }, T.map((t, j) => h(L ? 'button' : 'div', { type: L ? 'button' : null, class: 'wc', 'data-i': j, onclick: L ? () => tw(j) : null }, h('b', { lang: 'ar', dir: 'rtl' }, W_(t.replace(/[،:]/g, ''))), h('span', {}, sal(G[j][0])), h('i', {}, G[j][1]))))]
    : [h('div', { class: 'ar', lang: 'ar', dir: 'rtl' }, z.pa ? h('p', { class: 'bis' }, P.sc === 'u' ? BISM : z.pa) : null, h('p', {}, T.flatMap((t, j) => [h('span', { class: 'w', 'data-i': j, onclick: L ? () => tw(j) : null }, W_(t)), ' ']))),
      h('section', { class: 'mn', 'aria-label': 'অর্থ' }, h('p', {}, sal(pick(z.bn, k)))), h('section', {}, h('h3', {}, 'উচ্চারণ'), h('p', { class: 'tr' }, pick(z.tr, k).replace(/-(?=[^\s-])/g, '-\u2060')))]; };
  const body = h('div', { class: 'bd' }); body.append(...draw()); U.redraw = () => { roll = false; hush(); U.play?.(false); body.replaceChildren(...draw()); };
  const pb = L ? h('button', { type: 'button', class: 'ply', title: 'শেষ পর্যন্ত একটানা শুনুন', onclick: () => { if (U.on) { roll = false; hush(); U.play(false); } else playAll(); } }) : null; U.play = on => { U.on = on; Chalu.show('zikr', pick(z.t, k), NAME[k]); if (!on) lit(-1); if (pb) { pb.replaceChildren(ico(on ? 'pause' : 'play'), h('span', { class: 'sr' }, on ? 'থামান' : 'শুনুন')); pb.setAttribute('aria-pressed', String(on)); } }; U.play(false);
  const C = 2 * Math.PI * 38, cn = U.cn = h('button', { type: 'button', class: 'cnt', onclick: tap }), dc = () => { const g = Math.min(got(k, i), z.n), ok = g >= z.n; cn.classList.toggle('ok', ok); cn.setAttribute('aria-label', ok ? 'পড়া হয়েছে' : `${num(z.n)} বারের মধ্যে ${num(g)} বার। পড়া হলে চাপুন`); cn.innerHTML = `<svg viewBox="0 0 84 84" aria-hidden="true"><circle cx="42" cy="42" r="38"/><circle cx="42" cy="42" r="38" class="p" stroke-dasharray="${C * g / z.n} ${C}"/></svg>`; cn.append(h('span', {}, ok ? ico('tick') : z.n === 1 ? h('b', { class: 'one' }, 'পড়েছি') : [h('b', {}, num(g)), h('small', {}, '/' + num(z.n))])); }; U.dc = dc; dc();
  return [h('header', { class: 'top rd' }, ib('back', 'সূচিপত্র', leave), h('span', { class: 'sec' }, h('span', {}, NAME[k]), h('b', {}, `${num(i + 1)}/${num(n)}`)), ib('share', 'এই যিক্‌রটি পাঠান', () => share(`${pick(z.t, k)} (${num(z.n)} বার)\n\n${ar}\n\nঅর্থ: ${pick(z.bn, k)}\n\n${z.g}: ${z.s}\n${HOST}#${k}-${i + 1}`)), h('button', { type: 'button', class: 'ib aa', 'aria-label': 'লেখার আকার ও রং', title: 'লেখার আকার ও রং', onclick: looks }, 'Aa'), ib('list', 'তালিকা', () => toc(k))),
    h('i', { class: 'way', 'aria-hidden': 'true', style: `--p:${(i + 1) / n}` }), h('main', { class: 'zk' }, h('div', { class: 'hd' }, h('div', { class: 'ttl' }, h('h2', {}, pick(z.t, k).split(' ').flatMap(x => [h('span', { class: 'nw' }, x), ' ']).slice(0, -1)), z.n > 1 ? h('small', {}, num(z.n) + ' বার') : null), pb, seg), z.pre ? h('p', { class: 'pre' }, z.pre) : null, body,
      h('section', { class: 'fz' }, h('h3', {}, 'হাদীসের কথা'), h('p', {}, sal(f)), h('p', { class: 'src' }, h('b', {}, z.g), z.s)), h('p', { class: 'cr' }, D[id] ? 'এ দোয়ার আওয়াজ এখনো যোগ হয়নি।' : !L ? 'এ দোয়ার বিকালের শব্দগুলো রেকর্ডে নেই, তাই আওয়াজ দেওয়া হয়নি।' : L[0].live ? ['আওয়াজ: হামাদ আদ-দুরাইহিম, হিসনুল মুসলিম। সূত্র: ', h('a', { href: 'https://islamhouse.com/ar/audios/263352', target: '_blank', rel: 'noopener' }, 'islamhouse.com')] : 'তিলাওয়াত: শাইখ হানি আর-রিফাই'), !CHECKED && D[id] ? h('p', { class: 'cr nt' }, 'বাংলা অর্থ ও উচ্চারণ: ইলম দফতর। আলেমের যাচাই এখনো বাকি, ভুল পেলে জানাবেন।') : null),
    h('footer', { class: 'bar' }, h('button', { type: 'button', class: 'nb', disabled: !i, onclick: () => step(-1) }, ico('back'), 'আগের'), cn, h('button', { type: 'button', class: 'nb nx', onclick: () => step(1) }, i === n - 1 ? 'শেষ' : 'পরের', ico('next')))];
}
// এক পাতায় আরবি ও অর্থ: সবচেয়ে বড় যে মাপে দুটোই পর্দায় ধরে। খুব লম্বা হলে পড়ার মতো মাপেই থাকে, বাকিটুকু স্ক্রল
function fit() {
  const p = root?.querySelector('.ar'), mn = root?.querySelector('.mn'), bar = root?.querySelector('.bar'); if (!p || !mn) return; const u = P.sc === 'u', lo = (u ? 23 : 21) * P.z, hi = (u ? 37 : 35) * P.z, easy = (u ? 26 : 25) * P.z, wide = Math.min(innerWidth, 640) / 14;
  const top = box.scrollTop, room = () => mn.getBoundingClientRect().bottom + top <= bar.getBoundingClientRect().top + 14, put = f => { p.style.setProperty('--f', f + 'px'); p.classList.toggle('mid', f > 31 * P.z); return room(); };
  box.classList.remove('tight'); for (const t of [0, 1]) { box.classList.toggle('tight', !!t); let f = Math.min(hi, wide * P.z + 9); while (f > lo && !put(f)) f -= .5; if (put(Math.max(f, lo))) return; } box.classList.remove('tight'); put(easy);
}
document.fonts?.addEventListener?.('loadingdone', () => { if (host && at[0] === 'read' && !box.scrollTop) fit(); }); addEventListener('resize', () => { if (host && at[0] === 'read') fit(); });
// টানা শোনার মধ্যে পরেরটিতে গেলে সেটিও বাজে
const step = d => { const { k, i } = U, j = i + d, r = roll; if (j < 0) return; clearTimeout(U.t); show(j >= S[k].length ? ['end', k] : ['read', k, j]); if (r && at[0] === 'read') { roll = true; playOne(); } };
// ডানে-বামে টেনে আগের-পরেরটি। পাতা আঙুলের সঙ্গে সরে; ওপর-নিচের স্ক্রল আগের মতোই
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(hover:none),(pointer:coarse)');
const hint = () => { if (P.hint || !touch.matches) return; P.hint = 1; keep(); toast('পরের যিক্‌রে যেতে পাতাটি বাঁ দিকে টানুন, আগেরটিতে ডান দিকে'); };
function swipe() {
  let s = null; const el = () => box.querySelector('main'), back = m => { const f = m.style.transform; m.style.transform = ''; if (!calm()) m.animate([{ transform: f }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
  box.addEventListener('touchstart', e => { s = null; if (e.touches.length > 1 || !['read', 'end'].includes(at[0]) || root.querySelector('.sht')) return; const t = e.touches[0]; s = { x: t.clientX, y: t.clientY, t: performance.now(), d: 0, on: 0 }; }, { passive: true });
  box.addEventListener('touchmove', e => { if (!s) return; if (e.touches.length > 1) { if (s.on) back(el()); s = null; return; } const t = e.touches[0], dx = t.clientX - s.x, dy = t.clientY - s.y; if (!s.on) { if (Math.abs(dy) > 12 && Math.abs(dy) >= Math.abs(dx)) { s = null; return; } if (Math.abs(dx) < 12 || Math.abs(dx) < 1.3 * Math.abs(dy)) return; s.on = 1; } const wall = dx > 0 ? at[0] === 'read' && !U.i : at[0] === 'end'; s.d = dx; el().style.transform = `translateX(${wall ? dx / 5 : dx}px)`; s.wall = wall; }, { passive: true });
  const up = e => { const q = s; s = null; if (!q?.on) return; const m = el(), fast = Math.abs(q.d) / (performance.now() - q.t) > .45; if (e.type === 'touchcancel' || q.wall || Math.abs(q.d) < (fast ? 32 : innerWidth * .24)) return back(m);
    const dir = q.d < 0 ? 1 : -1, w = innerWidth, me = at, go = () => { if (at !== me) return; if (at[0] === 'end') show(['read', at[1], S[at[1]].length - 1]); else step(dir); if (!calm()) el().animate([{ transform: `translateX(${dir * w * .45}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 210, easing: 'cubic-bezier(.2,.8,.2,1)' }); };
    if (calm()) return go(); m.animate([{ transform: m.style.transform, opacity: 1 }, { transform: `translateX(${-dir * w}px)`, opacity: .3 }], { duration: 130, easing: 'ease-in', fill: 'forwards' }).onfinish = go; };
  box.addEventListener('touchend', up); box.addEventListener('touchcancel', up);
}
function tap() { const { k, i, z } = U; if (full(k, i)) return step(1); P.done[k + i] = got(k, i) + 1; keep(); U.dc(); const ok = full(k, i); try { navigator.vibrate?.(ok ? [18, 60, 28] : 12); } catch {} U.cn.classList.remove('hit'); void U.cn.offsetWidth; U.cn.classList.add('hit'); if (ok) { const me = at; U.t = setTimeout(() => { if (at === me) step(1); }, z.n === 1 ? 420 : 700); } }
// তালিকায় যেসব শব্দের সময় আলাদা করা নেই (যেমন قل هو) সেগুলো একসঙ্গে রঙিন হয়, একসঙ্গে বাজে
const mates = (x, q) => x.at.flatMap((t, i) => t === x.at[q] ? [x.w + i] : []);
const lit = (j, all = [j]) => { box?.querySelectorAll('[data-i].on').forEach(e => e.classList.remove('on')); if (j < 0) return; const e = box.querySelector(`[data-i="${j}"]`); if (!e) return; for (const i of all) box.querySelector(`[data-i="${i}"]`)?.classList.add('on'); const r = e.getBoundingClientRect(), low = innerHeight - 130; if (r.bottom > low || r.top < 70) box.scrollBy({ top: r.top - innerHeight * .4, behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); };
const fail = e => { roll = false; U.play(false); if (e) toast(navigator.onLine ? 'আওয়াজ আসেনি, আবার চাপুন' : 'নেট নেই। একবার শোনা থাকলে নেট ছাড়াও বাজে'); };
const playAll = () => { roll = true; playOne(); }, rest = ms => new Promise(r => setTimeout(r, ms));
// একটি যিক্‌র যতবার পড়ার, ততবার বাজে (আগে কয়েকবার পড়া থাকলে বাকিটুকু), প্রতিবারে গোনাও এগোয়; তারপর পরেরটি
async function playOne() {
  ready(); hush(); const me = run, { k, i, id, z } = U, L = track(id, k); if (!L) { toast('এটির আওয়াজ নেই, নিজে পড়ে নিন। পরেরটি আসছে'); await rest(3200); if (me === run && roll) step(1); return; }
  U.play(true); try {
    for (let n = Math.max(1, z.n - got(k, i)); n > 0 && me === run; n--) {
      for (const x of L) { let was = -1; await part(x, me, x.live ? x.at[0] / 100 : 0, x.live ? x.to / 100 : 0, t => { if (!x.at) return; let b = 0; while (b + 1 < x.at.length && x.at[b + 1] <= t) b++; if (b !== was) { was = b; lit(x.w + b, mates(x, b)); } }); if (me !== run) return; }
      if (!full(k, i)) { P.done[k + i] = got(k, i) + 1; keep(); U.dc(); } await rest(n > 1 ? 350 : 800);
    }
    if (me !== run) return; if (roll && (DAY[k] || S[k][i + 1] && track(S[k][i + 1], k))) step(1); else { roll = false; U.play(false); }
  } catch (e) { if (me === run) fail(e); }
}
async function playWord(j) { roll = false; ready(); hush(); U.play(false); const me = run, x = track(U.id, U.k).find(y => y.at && j >= y.w && j < y.w + y.at.length), q = j - x.w; lit(j, mates(x, q)); try { await part(x, me, Math.max(0, x.at[q] / 100 - .02), (x.at.find(t => t > x.at[q]) ?? x.to ?? 0) / 100); if (me === run) lit(-1); } catch (e) { if (me === run) fail(e); } }

function fin(k) {
  const left = S[k].length - count(k); return [h('header', { class: 'top' }, ib('back', 'সূচিপত্র', leave)), h('main', { class: 'fin ' + k }, scene(k), h('h2', {}, left ? 'আরেকটু বাকি' : 'আলহামদুলিল্লাহ'), h('p', {}, !DAY[k] ? `“${NAME[k]}” অধ্যায়ের ${left ? num(left) + 'টি এখনো পড়া হয়নি।' : 'দো‘আগুলো পড়া হলো। আল্লাহ কবুল করুন।'}` : left ? `${NAME[k]}ের ${num(left)}টি এখনো পড়া হয়নি।` : `${NAME[k]} আজকের মতো শেষ। আল্লাহ কবুল করুন।`),
    left ? h('button', { type: 'button', class: 'pill main', onclick: () => show(['read', k, next(k)]) }, 'বাকিগুলো পড়ি') : null, h('button', { type: 'button', class: 'pill' + (left ? '' : ' main'), onclick: () => share(`${DAY[k] ? `আমি আজ ${NAME[k]} পড়েছি। আপনিও পড়ুন` : `দো‘আ: ${NAME[k]}`}: আরবি, অর্থ ও উচ্চারণসহ।\n${HOST}#${k}`) }, ico('share'), 'প্রিয়জনকে মনে করিয়ে দিন'), h('button', { type: 'button', class: 'pill', onclick: leave }, 'সূচিপত্র'))];
}
const sheet = (title, ...kids) => { push(); const s = h('div', { class: 'sht', onclick: e => { if (e.target === s) leave(); } }, h('div', { class: 'in', role: 'dialog', 'aria-label': title }, h('header', {}, h('h2', {}, title), ib('x', 'বন্ধ', leave)), kids)); box.append(s); s.querySelector('button').focus({ preventScroll: true }); return s; };
function toc(k) { sheet(NAME[k], h('ol', {}, S[k].map((id, i) => h('li', {}, h('button', { type: 'button', class: full(k, i) ? 'ok' : '', 'aria-current': i === U.i ? 'true' : null, onclick: () => { after = () => show(['read', k, i]); leave(); } }, h('i', {}, full(k, i) ? ico('tick') : num(i + 1)), h('b', {}, pick(A[id].t, k)), h('small', {}, num(item(k, i).n) + ' বার')))))); }
// বাছাইয়ের সারি; পড়ার পাতায় খুললে পেছনের লেখা সঙ্গে সঙ্গে বদলায়
const LOOKS = () => {
  const seg = (l, k, o) => h('div', { class: 'set' }, h('h3', {}, l), h('div', { class: 'seg' }, o.map(([v, t]) => h('button', { type: 'button', 'aria-pressed': String(P[k] === v), onclick: e => { P[k] = v; keep(); face(); if (at[0] === 'read') { if (k === 'sc') U.redraw(); fit(); } else if (k === 'sc') after = () => show(at); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, t))));
  return [seg('লেখার আকার', 'z', [[.88, 'ছোট'], [1, 'মাঝারি'], [1.18, 'বড়'], [1.36, 'আরও বড়']]), h('div', { class: 'set' }, h('h3', {}, 'থিম'), h('div', { class: 'ths' }, Object.entries(THEME).map(([v, [t, bg, ink]]) => h('button', { type: 'button', 'data-v': v, 'aria-pressed': String(P.th === v), onclick: e => { P.th = v; keep(); face(); for (const b of e.currentTarget.parentNode.children) b.setAttribute('aria-pressed', String(b === e.currentTarget)); } }, h('i', { 'aria-hidden': 'true', lang: 'ar', style: bg ? `background:${bg};color:${ink}` : 'background:linear-gradient(115deg,#fff 50%,#0c0c0c 50%)' }, bg ? 'ق' : ''), h('span', {}, t))))), seg('আরবি লেখার ধরন', 'sc', [['u', 'মদিনা মুসহাফ'], ['n', 'নূরানী']])];
};
const looks = () => sheet('লেখা ও রং', LOOKS()).classList.add('lk');
function setup() {
  const off = h('button', { type: 'button', class: 'pill' }, ico('down'), h('span', {}, 'আওয়াজও ফোনে রাখুন')), say = off.lastChild, have = async () => { try { const c = await caches.open('zikr-awaz'); return (await Promise.all(files().map(u => c.match(u)))).every(Boolean); } catch { return false; } };
  const okd = () => { off.disabled = true; say.textContent = 'আওয়াজ ফোনে আছে'; off.firstChild.replaceWith(ico('tick')); }; have().then(y => y && okd()); off.onclick = async () => { off.disabled = true; let n = 0; const F = files(); try { for (const u of F) { say.textContent = `নামছে ${num(++n)}/${num(F.length)}`; await blob(u); } okd(); } catch { off.disabled = false; say.textContent = 'আটকে গেছে, আবার চাপুন'; } };
  const R = remind?.();
  sheet('সেটিংস', LOOKS(), h('div', { class: 'set' }, h('h3', {}, 'নেট ছাড়া'), h('p', {}, 'সব লেখা নেট ছাড়াই পড়া যায়। আওয়াজও রাখতে চাইলে একবার চাপুন, প্রায় ৭ MB।'), off), R || null, h('div', { class: 'set' }, h('h3', {}, 'আবার শুরু'), h('button', { type: 'button', class: 'pill', onclick: () => { P.done = {}; keep(); after = () => show(at[0] === 'read' ? at : ['home']); leave(); } }, 'আজকের গোনা মুছে দিন')));
}
let remind = null; export const setRemind = f => { remind = f; }; // অ্যাপে মনে করানোর ঘর (app.js দেয়)
async function share(s) { const N = window.IlmApp; try { if (N?.openUrl) return void N.openUrl('https://wa.me/?text=' + encodeURIComponent(s)); if (navigator.share) return void await navigator.share({ text: s }); await navigator.clipboard.writeText(s); toast('লেখা ও লিঙ্ক কপি হয়েছে'); } catch (e) { if (e.name !== 'AbortError') toast('পাঠানো যায়নি'); } }

/* ---------- লেখার পাতা ---------- */
const T_ = {
  adab: ['সন্ধ্যা নামলে করণীয়', `<p class="lead">নবীজি ﷺ সন্ধ্যায় এই কাজগুলো করতে বলেছেন।</p><ol><li>শিশুদের ঘরে আগলে রাখুন। কারণ তখন শয়তানেরা ছড়িয়ে পড়ে। রাতের কিছু সময় পার হলে ছেড়ে দিন।</li><li>আল্লাহর নাম নিয়ে দরজা বন্ধ করুন। শয়তান বন্ধ দরজা খোলে না।</li><li>আল্লাহর নাম নিয়ে পানির পাত্রের মুখ বেঁধে বা বন্ধ করে রাখুন।</li><li>আল্লাহর নাম নিয়ে খাবারের বাসন ঢেকে রাখুন। ঢাকনা না থাকলে ওপরে সামান্য কিছু রেখে দিন।</li><li>ঘুমানোর আগে প্রদীপ বা খোলা আগুন নিভিয়ে দিন।</li></ol><p class="src"><b>সহীহ</b>বুখারী ৫৬২৩; মুসলিম ২০১২</p>`],
  how: ['কীভাবে পড়বেন', `<h3>সময়</h3><p>সকালের যিক্‌র ফজরের পর থেকে সূর্য ওঠা পর্যন্ত, আর বিকালের যিক্‌র আসরের পর থেকে সূর্য ডোবা পর্যন্ত পড়া সবচেয়ে ভালো। ওই সময়ে না পারলে পরে সুযোগমতো পড়ে নিন।</p><h3>ফযীলত</h3><p>নবীজি ﷺ বলেছেন, যে তার রবের যিক্‌র করে আর যে করে না, তাদের তুলনা জীবিত ও মৃতের মতো। <small>বুখারী ৬৪০৭</small></p><p>ফজরের পর সূর্য ওঠা পর্যন্ত এবং আসরের পর সূর্য ডোবা পর্যন্ত যিক্‌রকারীদের সঙ্গে বসা তাঁর কাছে চারজন দাস মুক্ত করার চেয়ে প্রিয় ছিল। <small>আবূ দাউদ ৩৬৬৭, হাসান</small></p><h3>উচ্চারণের চিহ্ন</h3><dl><dt>-</dt><dd>এক আলিফ টান, যেমন <b>লা-</b></dd><dt>ী ূ</dt><dd>টেনে পড়তে হবে, যেমন <b>নূর</b></dd><dt>‘</dt><dd>‘আইন, গলার মাঝখান থেকে</dd><dt>ক্ব দ্ব ত্ব</dt><dd>ق ض ط, মোটা আওয়াজে</dd></dl><h3>শব্দে শব্দে</h3><p>প্রতিটি শব্দের নিচে আগে অর্থ, তারপর উচ্চারণ। ডান দিক থেকে বাঁ দিকে পড়ুন। উচ্চারণ দেওয়া হয়েছে শব্দটি আলাদা পড়লে যেমন হয়। একটানা পড়ার সময় শব্দ জুড়ে যায়।</p><p class="note">বাংলা অক্ষরে আরবির সঠিক উচ্চারণ পুরোপুরি লেখা যায় না। আরবি দেখে পড়ুন, আর একজন ভালো ক্বারীর কাছে শুনে মিলিয়ে নিন।</p>`],
  src: ['সূত্র ও বাছাইয়ের নিয়ম', `<p>এই সংকলনের মূল ভিত্তি হলো শাইখ সাঈদ ইবন আলী আল-কাহত্বানীর <b>হিসনুল মুসলিম</b> কিতাবের সকাল-সন্ধ্যার অধ্যায়। সেখান থেকে শুধু সহীহ ও হাসান হাদীসের যিক্‌র রাখা হয়েছে। মান নির্ধারণে মূলত শাইখ আলবানীর মত অনুসরণ করা হয়েছে।</p><h3>যেগুলো রাখা হয়নি</h3><p>নিচের বর্ণনাগুলো দুর্বল, কিংবা এগুলোর মান নিয়ে আলিমদের মতভেদ আছে। কয়েকটিকে কোনো কোনো আলিম হাসানও বলেছেন। সতর্কতার জন্য রাখা হয়নি:</p><ul><li>আল্লা-হুম্মা ইন্নী আসবাহতু উশহিদুকা <small>আবূ দাউদ ৫০৬৯</small></li><li>আল্লা-হুম্মা মা- আসবাহা বী মিন নি‘মাহ <small>আবূ দাউদ ৫০৭৩</small></li><li>হাসবিয়াল্লা-হ, সাতবার <small>আবূ দাউদ ৫০৮১</small></li><li>আসবাহনা- … রাব্বিল ‘আ-লামীন <small>আবূ দাউদ ৫০৮৪</small></li><li>আল্লা-হুম্মা আজিরনী মিনান না-র <small>আবূ দাউদ ৫০৭৯</small></li><li>সূরা হাশরের শেষ তিন আয়াতের বিশেষ ফযীলত <small>তিরমিযী ২৯২২</small></li><li>সকাল-সন্ধ্যায় দশবার দরূদের বিশেষ ফযীলত <small>তাবারানী</small></li></ul><p class="note">দরূদ পড়া নিজেই বড় ইবাদত, যেকোনো সময় বেশি করে পড়ুন। এখানে শুধু নির্দিষ্ট সংখ্যার বর্ণনাটির কথা বলা হয়েছে।</p><h3>তিলাওয়াত</h3><p>কুরআনের অংশ মাহমুদ খলিল আল-হুসারির কণ্ঠে, everyayah.com থেকে।</p><p>কোনো ভুল চোখে পড়লে জানান: <a href="mailto:support@ilmchat.com">support@ilmchat.com</a>। আল্লাহ এই কাজ কবুল করুন।</p>`] };
const text = k => [h('header', { class: 'top' }, ib('back', 'সূচিপত্র', leave)), h('main', { class: 'txt' }, h('h2', {}, T_[k][0]), h('div', { html: T_[k][1].replaceAll('ﷺ', '<span class="sw">ﷺ</span>') }))];

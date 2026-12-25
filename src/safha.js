// শুধু কুরআন: পুরো পর্দাজুড়ে এক পাতা, আর কিছু নয়। একবার চাপলে ছোট বার আসে (বন্ধ, সূরা, পাতা), নিজেই চলে যায়।
// লেখা quran-2.json (KFGQPC), হরফ fonts/hafs.woff2 (বিনা মূল্যে বিতরণের অনুমতি আছে), সারি মদিনা মুসহাফের। পাতাভিত্তিক হরফ (/api/mushaf) এখানে লাগে না, তাই নেট ছাড়াও সব পাতা খোলে।
import * as Q from './quran.js';
import * as M from './mushaf.js';
import * as N from './native.js';
import { t, num, lang } from './i18n.js';
import { h, btn, toast } from './ui.js';
import { frame, plate } from './tazhib.js';
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]), MAX = 604, KEY = 'ilm-safha';
export const last = () => { try { const p = +localStorage.getItem(KEY) | 0; return p >= 1 && p <= MAX ? p : 1; } catch { return 1; } };
const save = p => { try { localStorage.setItem(KEY, p); } catch {} };

/* ---------- পাতাটি ---------- */
const row = r => r.h != null ? h('div', { class: 'sfl sfh' }, h('span', {}, 'سُورَةُ ' + Q.arName(r.h))) : h('div', { class: 'sfl' + (r.c ? ' sfc' : '') + (r.b ? ' sfb' : '') }, h('div', { class: 'sfi' }, r.w.map(x => h('span', { class: x.n ? 'sfn' : null }, x.n ? AR(x.n) : x.t))));
function draw(p) {
  const L = M.lines(p); return h('div', { class: 'sfp' + (p < 3 ? ' sfo' : ''), 'data-p': p }, h('div', { class: 'sfk' }, h('div', { class: 'sfg', dir: 'rtl', 'aria-hidden': 'true' }, L.map(row))),
    h('div', { class: 'sr', lang: 'ar', dir: 'rtl' }, L.map(r => r.h != null ? 'سورة ' + Q.arName(r.h) : r.w.map(x => x.n ? AR(x.n) : x.t).join(' ')).join(' ')));
}
// ছাপাখানার নিয়মে সারি ভরা: ছোট সারির হরফ সামান্য চওড়া, লম্বা সারির সামান্য চাপা, যাতে সব সারিতে শব্দের ফাঁক প্রায় সমান থাকে। লেখা বা হরফের ফাইল বদলায় না, শুধু দেখানোর মাপ।
const WIDE = 1.13, SLIM = .87, GAP = .17;
function fit(el) {
  const R = [...el.querySelectorAll('.sfl:not(.sfh)')]; for (const r of R) { r.style.fontSize = ''; const b = r.firstChild.style; b.width = b.transform = ''; } if (!R.length) return; const px = parseFloat(getComputedStyle(R[0]).fontSize), box_ = R[0].firstChild.clientWidth;
  const T = R.map(r => [...r.firstChild.children].reduce((a, e) => a + e.getBoundingClientRect().width, 0) + (r.classList.contains('sfc') ? .25 : GAP) * px * (r.firstChild.children.length - 1));
  R.forEach((r, i) => { const mid = r.classList.contains('sfc'), want = (box_ - 1) / T[i]; let k = Math.max(SLIM, Math.min(mid ? 1 : WIDE, want)); const z = Math.min(mid ? 1 : 1.07, want / k); if (Math.abs(z - 1) > .004) r.style.fontSize = px * z + 'px'; const b = r.firstChild.style; if (Math.abs(k - 1) > .004) { b.width = 100 / k + '%'; b.transform = `scaleX(${k.toFixed(4)})`; } });
}
// পাতার মাপ থেকে ফ্রেম: সারি আরামদায়ক উচ্চতায় থাকে, লম্বা ফোনের বাড়তি জায়গাটুকু উপর-নিচের অলংকরণে যায়
function dress() {
  const H = box.clientHeight, W = Math.round(Math.min(box.clientWidth, H * .565)), C = getComputedStyle(box), P = { field: C.getPropertyValue('--f').trim(), gold: C.getPropertyValue('--fg').trim(), paper: C.getPropertyValue('--p').trim() }, S = box.style, px = (k, v) => S.setProperty(k, v + 'px');
  const land = matchMedia('(max-height:560px) and (orientation:landscape)').matches; box.classList.toggle('land', land); if (land) { const w = Math.min(760, box.clientWidth); px('--w', w); px('--fs', Math.min(w * .058, 42)); S.setProperty('--plate', plate(Math.round(w * .88), Math.round(w * .095), P)); return; }
  const s = Math.round(Math.max(10, Math.min(24, W * .034))), pad = Math.round(Math.max(5, W * .015)), fs = Math.min((W - 2 * s - 2 * pad - 4) / 14.7, (H - 2 * s - 2 * pad) / 15 / 1.86), row = Math.min(fs * 2.06, (H - 2 * s - 2 * pad) / 15), b = Math.round((H - 15 * row - 2 * pad) / 2), b2 = Math.round(Math.max(b, H * .125)), s2 = Math.round(s * 1.5);
  px('--w', W); px('--s', s); px('--b', b); px('--pad', pad); px('--fs', fs); px('--b2', b2); px('--s2', s2); px('--fs2', Math.min(W * .066, (H - 2 * b2) / 8 / 2.1)); S.setProperty('--fr', frame(W, H, s, b, P)); S.setProperty('--fr2', frame(W, H, s2, b2, P)); S.setProperty('--plate', plate(W - 2 * (s + pad) - 4, Math.round(row * .88), P));
}

/* ---------- পর্দা ---------- */
let box = null, rail, bar, page = 1, U = {}, hideT = 0, lock = null, busy = false;
export const isOpen = () => !!box;
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const awake = async () => { try { if (box && !document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch {} };
const full = on => { if (N.app) { try { if (typeof N.app.full === 'function') N.call('full', on); } catch {} return; } // ব্রাউজার: iPhone-এ এই সুবিধা নেই, তখন যতটুকু জায়গা আছে পুরোটাই পাতা
  try { on ? document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}) : document.fullscreenElement && document.exitFullscreen().catch(() => {}); } catch {} };
export function close() {
  if (!box) return; clearTimeout(hideT); box.remove(); box = null; document.body.classList.remove('safha'); removeEventListener('keydown', keys, true); removeEventListener('resize', refit); document.removeEventListener('visibilitychange', awake); try { lock?.release(); } catch {} lock = null; full(false); dispatchEvent(new Event('ilm-read'));
}
const shut = () => history.state?.sf ? history.back() : close();
const refit = () => requestAnimationFrame(() => { if (box) { rail.style.transition = 'none'; dress(); for (const e of rail.querySelectorAll('.sfp')) fit(e); } });
function show(on = !box.classList.contains('bar'), ms = 4500) { clearTimeout(hideT); box.classList.toggle('bar', on); bar.inert = !on; if (on) hideT = setTimeout(() => { if (box && !bar.contains(document.activeElement?.matches?.('select,input') ? document.activeElement : null)) show(false); }, ms); }
// তিনটি পাতা পাশাপাশি: পরেরটি বাঁয়ে, আগেরটি ডানে, ছাপা মুসহাফের মতো। আঙুলের সঙ্গে সঙ্গে সরে।
function set(p) {
  page = Math.max(1, Math.min(MAX, p)); save(page); const slot = (q, k) => { const e = q >= 1 && q <= MAX ? draw(q) : h('div', { class: 'sfp' }); e.classList.add(k); if (k !== 'cur') e.setAttribute('aria-hidden', 'true'); return e; };
  rail.style.transition = 'none'; rail.style.transform = ''; rail.replaceChildren(slot(page + 1, 'nxt'), slot(page, 'cur'), slot(page - 1, 'prv')); for (const e of rail.children) fit(e); tell();
}
function tell() { U.su.value = String(M.lines(page).find(r => r.h != null)?.h ?? M.ayahs(page)[0].s); U.pg.value = page; U.no.textContent = t('onPage').replace('#', num(page)); U.pg.setAttribute('aria-valuetext', U.no.textContent); }
function turn(d) { // d: +১ পরের, -১ আগের, ০ জায়গায় ফেরা
  if (busy) return; const to = page + d; if (to < 1 || to > MAX) d = 0; const w = box.clientWidth; if (calm()) { if (d) set(page + d); else rail.style.transform = ''; return; }
  busy = true; rail.style.transition = 'transform .28s cubic-bezier(.22,.7,.25,1)'; rail.style.transform = `translateX(${d * w}px)`; let done = false; const end = () => { if (done) return; done = true; busy = false; if (!box) return; if (d) set(to); else { rail.style.transition = 'none'; rail.style.transform = ''; } }; rail.addEventListener('transitionend', end, { once: true }); setTimeout(end, 360);
}
function touch(el) {
  let x = null, y, T, go = 0; const drop = () => { x = null; go = 0; };
  el.addEventListener('pointerdown', e => { if (e.button || busy || !e.isPrimary) return; x = e.clientX; y = e.clientY; T = e.timeStamp; go = 0; });
  el.addEventListener('pointermove', e => { if (x == null) return; const dx = e.clientX - x, dy = e.clientY - y; if (!go) { if (Math.abs(dx) < 9 && Math.abs(dy) < 9) return; if (Math.abs(dy) > Math.abs(dx)) { go = 2; return; } go = 1; try { el.setPointerCapture(e.pointerId); } catch {} show(false); } if (go === 1) { const edge = dx > 0 ? page === MAX : page === 1; rail.style.transition = 'none'; rail.style.transform = `translateX(${edge ? dx * .22 : dx}px)`; } });
  el.addEventListener('pointerup', e => { if (x == null) return; const dx = e.clientX - x, v = Math.abs(dx) / Math.max(1, e.timeStamp - T), g = go; drop(); if (g === 1) turn(Math.abs(dx) > box.clientWidth * .24 || v > .35 && Math.abs(dx) > 28 ? Math.sign(dx) : 0); else if (!g) show(); });
  el.addEventListener('pointercancel', () => { const g = go; drop(); if (g === 1) turn(0); }); el.addEventListener('contextmenu', e => e.preventDefault());
}
const keys = e => { if (!box) return; const k = e.key; if (k === 'Escape') shut(); else if (/^(INPUT|SELECT)$/.test(e.target.tagName)) return; else if (k === 'ArrowLeft' || k === 'PageDown') turn(1); else if (k === 'ArrowRight' || k === 'PageUp') turn(-1); else if (k === ' ') { if (e.target.tagName === 'BUTTON') return; show(); } else return; e.preventDefault(); e.stopPropagation(); };

export async function open(p = last()) {
  if (box) return; full(true); // আঙুলের চাপের ভেতরেই ডাকতে হয়, পরে ডাকলে ব্রাউজার মানে না
  try { await M.load(); await document.fonts.load('24px "Q Hafs"', 'بِسۡمِ ١'); if (!document.fonts.check('24px "Q Hafs"', 'بِسۡمِ')) throw 0; } catch { full(false); toast(t('ayahNet')); return; }
  if (box) return; rail = h('div', { class: 'sfr' });
  U.su = h('select', { id: 'sf-s', 'aria-label': t('muSura'), onchange: e => { const v = e.target.value; set(M.pageOf(+v, 0)); U.su.value = v; e.target.blur(); show(true, 1600); } }, Array.from({ length: 114 }, (_, i) => h('option', { value: String(i) }, `${num(i + 1)}. ${lang() === 'ar' ? Q.arName(i) : lang() === 'en' ? Q.enName(i) : Q.nameOf(i)}`)));
  U.no = h('output', { class: 'sfno' }); U.pg = h('input', { id: 'sf-p', type: 'range', dir: 'rtl', min: '1', max: String(MAX), step: '1', 'aria-label': t('muPage'), oninput: e => { U.no.textContent = t('onPage').replace('#', num(+e.target.value)); show(true); }, onchange: e => { set(+e.target.value); e.target.blur(); show(true, 1600); } });
  bar = h('div', { class: 'sfbar' }, h('div', { class: 'sft' }, btn('x', t('close'), shut), U.su, U.no), h('div', { class: 'sfd' }, U.pg));
  box = h('section', { id: 'safha', 'aria-label': t('sfT') }, rail, bar); touch(rail); document.getElementById('toasts')?.replaceChildren(); document.body.append(box); document.body.classList.add('safha');
  addEventListener('keydown', keys, true); addEventListener('resize', refit); document.addEventListener('visibilitychange', awake); awake(); try { history.pushState({ sf: 1 }, ''); } catch {}
  dress(); set(p); show(false); try { if (!localStorage.getItem('ilm-sf-hint')) { localStorage.setItem('ilm-sf-hint', '1'); show(true, 3200); } } catch {}
}
// কুরআনের পাতার প্রথম কার্ড
export const card = () => h('button', { type: 'button', class: 'sfcard', onclick: () => open() }, h('i', { lang: 'ar', dir: 'rtl', 'aria-hidden': 'true' }, 'ٱقۡرَأۡ بِٱسۡمِ رَبِّكَ'), h('span', {}, h('strong', {}, t('sfT')), h('small', {}, last() > 1 ? t('mFrom').replace('#', num(last())) : t('sfW'))));

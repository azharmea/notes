// "আয়াত ধরে" পড়ার পর্দা: পুরো সূরা একটানা, প্রতি আয়াতে আরবি, শব্দার্থ, অনুবাদ আর কাজের বোতাম। চালানো ও মনে রাখা tilawat.js-এর কাজ।
// লম্বা সূরায় ফোন যাতে না আটকায়: আগে শুধু চোখের সামনের আয়াতগুলো আঁকা হয়, বাকিগুলো একটু একটু করে।
import * as Q from './quran.js';
import * as M from './mushaf.js';
import * as W from './wbw.js';
import { t, num, lang } from './i18n.js';
import { h, icon } from './ui.js';
import { plate } from './tazhib.js';
const AN = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// লেখা হুবহু, শুধু প্রতি শব্দ আলাদা ঘরে, যাতে চাপ দেওয়া ও রঙিন করা যায়
export const split = (ar, k) => { let i = 0; return ar.split(/(\s+)/).map(w => !w.trim() || w === '۞' ? w : h('span', { class: 'awd', 'data-k': k, 'data-i': i++, 'data-n': 1 }, w)); };
export const named = s => lang() === 'ar' ? 'سورة ' + Q.arName(s) : lang() === 'en' ? 'Surah ' + Q.enName(s) : 'সূরা ' + Q.nameOf(s);
const b = (ic, k, v, f, cls) => h('button', { type: 'button', class: cls || null, 'aria-label': t(k), title: t(k), onclick: e => f(v, e.currentTarget) }, icon(ic));
// আয়াতের পাশের বোতাম: চললে থামানোর চিহ্ন
export const playFace = (el, y) => { const e = el?.querySelector('.avp'), l = t(y ? 'tiPause' : 'tiPlay'); if (!e || e.title === l) return; e.replaceChildren(icon(y ? 'pause' : 'play')); e.title = l; e.setAttribute('aria-label', l); };
// এক আয়াতের ভেতরের সব: বোতাম, আরবি (শব্দার্থসহ), অনুবাদ। v: বোতাম চাপলে on-কে যা দেওয়া হয়; on.mark বা on.note না থাকলে সে বোতাম নেই
export function guts(x, v, { words, bn, on, marked }) {
  const L = words && W.words(x.s, x.v), k = `${x.s}:${x.v}`, mk = on.mark && b('pin2', 'avMark', v, on.mark, 'avm'); if (mk) mk.setAttribute('aria-pressed', String(marked(x.s, x.v)));
  return [h('div', { class: 'avt' }, h('b', {}, `${num(x.s + 1)}:${num(x.v + 1)}`), b('play', 'tiPlay', v, on.play, 'avp'), h('i'), mk || '', b('copy', 'bnCopy', v, on.copy), b('sharebox', 'avShare', v, on.share)),
      L ? h('p', { class: 'wba', dir: 'rtl' }, x.ar.startsWith('۞') && h('span', { class: 'wbn', lang: 'ar' }, '۞'), L.map(w => h('span', { class: 'wbc', 'data-k': k, 'data-i': w.i, 'data-n': w.n }, h('b', { lang: 'ar' }, w.t), h('i', { lang: 'bn', dir: 'ltr' }, w.b))), h('span', { class: 'wbn' }, AN(x.v + 1))) : h('p', { class: 'ava', dir: 'rtl', lang: 'ar' }, split(x.ar, k), ' ', h('span', { class: 'tn' }, AN(x.v + 1))),
      bn && h('p', { class: 'avb', lang: 'bn' }, x.bn), h('div', { class: 'avf' }, h('button', { type: 'button', class: 'avtf', onclick: () => on.tafsir(v) }, icon('mbTf'), h('span', {}, t('tfT'))), on.note && h('button', { type: 'button', onclick: () => on.note(v) }, icon('notebook'), h('span', {}, t('avNote'))))].filter(Boolean);
}
// সূরার মাথা: কালো-সোনালি ফলক, নাম, আয়াতসংখ্যা, বিসমিল্লাহ
export const crown = s => h('div', { class: 'avh' }, h('div', { class: 'avpl', style: `background-image:${plate(560, 74, { field: '#0b0b0c' })}` }, h('span', { lang: 'ar', dir: 'rtl' }, 'سُورَةُ ' + Q.arName(s))), h('p', {}, [lang() !== 'ar' && named(s), t('ayahs').replace('#', num(Q.count(s))), `${t('muJuz')} ${num(M.juzOf(M.pageOf(s, 0)))}`].filter(Boolean).join(', ')), s !== 0 && s !== 8 && h('p', { class: 'avbs', dir: 'rtl', lang: 'ar' }, Q.verse(0, 0).ar));
// on: {play, mark, copy, share, note, tafsir}(v), top(v) পর্দার উপরের আয়াত বদলালে, sura(s) পাশের সূরা; marked(s, v)
export function sheet(s, { words, bn, on, marked }) {
  const n = Q.count(s), done = new Uint8Array(n), X = Array.from({ length: n }, (_, v) => h('article', { class: 'avx wait', 'data-k': `${s}:${v}` }));
  let live = -1, on_ = false; const pf = v => v >= 0 && playFace(X[v], v === live && on_);
  const fill = v => {
    if (done[v]) return; done[v] = 1; const x = Q.verse(s, v), e = X[v];
    e.classList.remove('wait'); e.append(...guts(x, v, { words, bn, on, marked })); pf(v);
  };
  const side = (d, k) => { const a = s + d; return a >= 0 && a < 114 && h('button', { type: 'button', class: 'plain', onclick: () => on.sura(a) }, h('small', {}, t(k)), h('span', {}, named(a))); };
  const head = crown(s);
  const el = h('div', { class: 'ayw', tabindex: '-1' }, head, X, h('div', { class: 'avend' }, side(-1, 'avPrev'), side(1, 'avNext')), h('p', { class: 'wbs', dir: 'auto' }, bn ? t('bnSrc') : '', ' ', words ? t('wbSrc') : ''));
  let quiet = 0, last = -1, tick = 0;
  // পর্দার উপরে থাকা আয়াত ভরলে উচ্চতা বাড়ে; সঙ্গে সঙ্গে ততটুকু সরিয়ে নেওয়া হয়, যাতে পড়ার জায়গা না নড়ে
  const some = L => { const h0 = el.scrollHeight, up = L.length && X[L[0]].offsetTop < el.scrollTop; for (const v of L) fill(v); if (up) { quiet = performance.now() + 200; el.scrollTop += el.scrollHeight - h0; } };
  let job = 0; const rest = v => { clearTimeout(job); const go = () => { if (!el.isConnected) return; const L = []; for (let i = v; i < n && L.length < 8; i++) if (!done[i]) L.push(i); if (!L.length) for (let i = v; i >= 0 && L.length < 8; i--) if (!done[i]) L.unshift(i); if (!L.length) return; some(L); job = setTimeout(go, 24); }; job = setTimeout(go, 60); };
  const topOf = () => { const y = el.scrollTop + 70; let a = 0, z = n - 1; while (a < z) { const m = (a + z + 1) >> 1; if (X[m].offsetTop <= y) a = m; else z = m - 1; } return a; };
  el.addEventListener('scroll', () => { if (tick) return; tick = requestAnimationFrame(() => { tick = 0; if (!el.isConnected) return; const v = topOf(); /* সূরা বদলে গেলে পুরনো পর্দার খবর নয় */ for (let i = v; i < n && X[i].offsetTop < el.scrollTop + el.clientHeight * 2; i++) fill(i); if (performance.now() < quiet || v === last) return; last = v; on.top(v); }); }, { passive: true });
  return { el, s, to(v, soft) {
    for (let i = v; i < Math.min(n, v + 6); i++) if (!done[i]) some([i]); quiet = performance.now() + (soft ? 900 : 350); last = v;
    const e = X[v], y = v ? e.offsetTop - 6 : 0, seen = e.offsetTop >= el.scrollTop - 4 && e.offsetTop + Math.min(e.offsetHeight, el.clientHeight * .6) <= el.scrollTop + el.clientHeight; if (!(soft && seen)) el.scrollTo({ top: y, behavior: soft && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'auto' }); rest(v);
  }, shine(v, S) { X.forEach((e, i) => { e.classList.toggle('on', i === v); e.classList.toggle('sel', !!S?.has(`${s}:${i}`)); }); }, cur(v) { X.forEach((e, i) => e.classList.toggle('cur', i === v)); }, live(v, y) { const o = live; live = v; on_ = y; if (o !== v) pf(o); pf(v); }, flip(v, y) { X[v].querySelector('.avm')?.setAttribute('aria-pressed', String(y)); } };
}

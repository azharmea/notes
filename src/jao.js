// "যান": পৃষ্ঠা, পারা বা সূরা বেছে, কিংবা তিন ভাষার যেকোনোটিতে লিখে খুঁজে সরাসরি যাওয়া। মুসহাফ, "শুধু কুরআন" ও সূচি তিন জায়গায় একই।
import * as Q from './quran.js';
import * as M from './mushaf.js';
import { t, num, lang } from './i18n.js';
import { h, icon, sheet } from './ui.js';
import { foldText, words } from './search.js';
export const nameOf = s => lang() === 'ar' ? 'سورة ' + Q.arName(s) : lang() === 'en' ? Q.enName(s) : Q.nameOf(s);
const onPg = p => t('onPage').replace('#', num(p));
const about = p => { const X = M.ayahs(p), a = X[0], z = X.at(-1); return `${nameOf(a.s)} ${num(a.v + 1)}${a.s === z.s ? (z.v > a.v ? '-' + num(z.v + 1) : '') : ` – ${nameOf(z.s)} ${num(z.v + 1)}`}`; };
const row = (ic, a, b, ar, f, on) => h('button', { type: 'button', class: 'sura', 'aria-current': on ? 'true' : null, onclick: f }, ic, h('span', {}, h('strong', {}, a), h('small', {}, b)), ar && h('em', { lang: 'ar', dir: 'rtl' }, ar)), no = n => h('i', { class: 'sno' }, h('b', {}, num(n)));
// লেখা থেকে পাতা ও পারার সারি। go({ page, s, v })
export function placeRows(q, go) {
  const { at, only } = Q.placeOf(q); return { only: only && at.length > 0, rows: at.map(x => {
    if (x.page) { const a = M.ayahs(x.page)[0]; return row(h('i', { class: 'jic' }, icon('hashp')), `${t('muPage')} ${num(x.page)}`, `${about(x.page)}, ${t('muJuz')} ${num(M.juzOf(x.page))}`, null, () => go({ page: x.page, s: a.s, v: a.v })); }
    const [s, v] = M.juzAt(x.juz), p = M.juzPage(x.juz); return row(h('i', { class: 'jic' }, icon('book')), `${t('muJuz')} ${num(x.juz)}`, `${nameOf(s)} ${num(v + 1)}, ${onPg(p)}`, null, () => go({ page: p, s, v })); }) };
}
// ইংরেজি শব্দ হলে অনুবাদটি নামিয়ে আবার আঁকা
export const english = (q, again) => { if (!Q.latin(q) || Q.hasEn() || Q.placeOf(q).at.length) return false; Q.loadEn().then(again, () => {}); return true; };
// মেলা শব্দ পুরোটা রঙিন (অর্ধেক শব্দ কাটলে বাংলা কার ভেঙে যায়); মিল অনেক ভেতরে থাকলে সেখান থেকে দেখানো
export function shown(text, q) {
  const S = words(foldText(q)).filter(w => w.length > 1).map(Q.stem), W = text.split(/\s+/), hit = W.map(w => words(foldText(w)).some(x => S.some(k => k.length > 1 && (x === k || Q.stem(x) === k || k.length > 2 && x.startsWith(k))))), i = hit.indexOf(true), from = i > 7 ? i - 2 : 0;
  return [from ? '… ' : '', ...W.slice(from).flatMap((w, j) => [j ? ' ' : '', hit[from + j] ? h('mark', {}, w) : w])].filter(Boolean);
}
export const sense = (x, r, q) => r.en ? h('span', { class: 'vb', lang: 'en', dir: 'ltr' }, shown(Q.enText(x.s, x.v), q)) : lang() === 'ar' ? null : h('span', { class: 'vb', lang: 'bn' }, shown(x.bn, q));
export const suraRow = (s, now, go) => { const p = M.pageOf(s, 0), end = s < 113 ? M.pageOf(s, Q.count(s) - 1) : M.PAGES; return row(no(s + 1), nameOf(s), t('ayahs').replace('#', num(Q.count(s))) + ', ' + onPg(p), lang() === 'ar' ? null : Q.arName(s), () => go({ page: p, s, v: 0 }), now > 1 && now >= p && now <= end); };
export const juzRow = (j, now, go) => { const [s, v] = M.juzAt(j), p = M.juzPage(j); return row(no(j), `${t('muJuz')} ${num(j)}`, `${nameOf(s)} ${num(v + 1)}, ${onPg(p)}`, null, () => go({ page: p, s, v }), now > 1 && M.juzOf(now) === j); };
// ৬০৪ পাতা, পারা ধরে ভাগ করা
export const pageGrid = (now, go) => h('div', { class: 'pgs', onclick: e => { const p = +e.target.closest('[data-p]')?.dataset.p; if (p) { const a = M.ayahs(p)[0]; go({ page: p, s: a.s, v: a.v }); } } }, Array.from({ length: 30 }, (_, i) => { const a = M.juzPage(i + 1), z = i < 29 ? M.juzPage(i + 2) : M.PAGES + 1; return h('section', {}, h('h4', {}, `${t('muJuz')} ${num(i + 1)}`, h('small', {}, nameOf(M.juzAt(i + 1)[0]))), h('div', {}, Array.from({ length: z - a }, (_, k) => h('button', { type: 'button', 'data-p': a + k, 'aria-label': `${t('muPage')} ${num(a + k)}`, 'aria-current': a + k === now ? 'true' : null }, num(a + k))))); }));
let tab = 'page';
export function open({ page = 1, go: done }) {
  const box = h('div', { class: 'jaol' }), q = h('input', { type: 'search', id: 'jao-q', placeholder: t('jaoQ'), 'aria-label': t('jaoQ'), autocomplete: 'off', enterkeyhint: 'go' }), go = x => { d.close(); done(x); };
  const seg = h('div', { class: 'seg', role: 'group' }, [['page', 'muPage'], ['juz', 'muJuz'], ['sura', 'muSura']].map(([k, l]) => h('button', { type: 'button', 'data-j': k, onclick: () => { tab = k; q.value = ''; draw(); } }, t(l))));
  const near = () => requestAnimationFrame(() => { const e = box.querySelector('[aria-current]'); if (e) box.scrollTop = Math.max(0, e.offsetTop - box.clientHeight * .35); });
  function draw() {
    const w = q.value.trim(); seg.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(!w && b.dataset.j === tab))); box.scrollTop = 0;
    if (!w) { box.replaceChildren(...(tab === 'page' ? [pageGrid(page, go)] : tab === 'juz' ? Array.from({ length: 30 }, (_, i) => juzRow(i + 1, page, go)) : Array.from({ length: 114 }, (_, s) => suraRow(s, page, go)))); near(); return; }
    const P = placeRows(w, go), wait = english(w, () => q.value.trim() === w && draw()), out = [...P.rows]; if (!P.only) for (const r of Q.find(w, 30)) { if (r.why === 'whole') { out.push(suraRow(r.s, 0, go)); continue; } const x = Q.verse(r.s, r.v); out.push(h('button', { type: 'button', class: 'sura vr', onclick: () => go({ page: M.pageOf(r.s, r.v), s: r.s, v: r.v, hit: true }) }, h('span', {}, h('small', {}, `${nameOf(r.s)} ${num(r.v + 1)}${r.to > r.v ? '-' + num(r.to + 1) : ''}, ${onPg(M.pageOf(r.s, r.v))}`), h('q', { lang: 'ar', dir: 'rtl', class: x.ar.length > 130 ? 'long' : null }, x.ar.replace(/^۞\s*/, '')), sense(x, r, w)))); }
    if (out.some(e => e.querySelector?.('[lang=en]'))) out.push(h('p', { class: 'wbs' }, t('enSrc'))); box.replaceChildren(...(out.length ? out : [h('p', { class: 'none' }, t(wait ? 'tiLoad' : 'jaoNo'))]));
  }
  let T; q.addEventListener('input', () => { clearTimeout(T); T = setTimeout(draw, 160); }); q.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); d.close(); return; } if (e.key !== 'Enter') return; e.preventDefault(); clearTimeout(T); draw(); if (q.value.trim()) box.querySelector('button')?.click(); });
  const d = sheet(t('jaoT'), h('div', { class: 'jao' }, h('div', { class: 'jaoq' }, icon('search'), q), seg, box)); d.classList.add('jaod'); q.blur(); draw(); return d;
}

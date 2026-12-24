// মদিনা মুসহাফের পাতা (১৪৪১ হি. ছাপা): ৬০৪ পাতা, প্রতি পাতায় ১৫ সারি, প্রতিটি শব্দ ছাপার জায়গাতেই।
// গঠন static/mushaf-1.json (বানায় data/make-mushaf.py), অক্ষর পাতাভিত্তিক ফন্ট থেকে (/api/mushaf/<পাতা>.woff2)।
import * as Q from './quran.js';
import { h } from './ui.js';
let M = null, job = null, start = [], order = [];
export const load = () => job ??= Promise.all([Q.load(), fetch('mushaf-1.json').then(r => { if (!r.ok) throw new Error('mushaf'); return r.json(); })]).then(([, d]) => use(d)).catch(e => { job = null; throw e; });
export function use(d) { M = d; order = []; d.n.forEach((s, i) => s.forEach((_, j) => order.push([i, j]))); const at = new Map(order.map(([s, v], i) => [s * 1000 + v, i])); start = d.p.map(p => at.get((p[0] - 1) * 1000 + p[1] - 1)); M.at = at; }
// পাতার প্রথম আয়াত আগের পাতা থেকে চলে আসতে পারে না: ছাপায় প্রতিটি পাতা আয়াত শেষ করেই শেষ হয়
export const PAGES = 604;
export const pageOf = (s, v) => { const n = M.at.get(s * 1000 + v); let a = 0, b = PAGES - 1; while (a < b) { const m = (a + b + 1) >> 1; if (start[m] <= n) a = m; else b = m - 1; } return a + 1; };
export const ayahs = p => order.slice(start[p - 1], start[p] ?? order.length).map(([s, v]) => Q.verse(s, v));
const JUZ = [[1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]];
export const juzAt = j => [JUZ[j - 1][0] - 1, JUZ[j - 1][1] - 1];
export const juzPage = j => pageOf(JUZ[j - 1][0] - 1, JUZ[j - 1][1] - 1);
export const juzOf = p => { const last = ayahs(p)[0]; let j = 1; for (let i = 0; i < 30; i++) if (JUZ[i][0] - 1 < last.s || JUZ[i][0] - 1 === last.s && JUZ[i][1] - 1 <= last.v) j = i + 1; return j; };

const got = new Map();
export function font(p) { // একবার নামলে ডিভাইসেই থাকে
  if (!got.has(p)) got.set(p, (async () => {
    const u = `/api/mushaf/${p}.woff2`; let b = null, c = null; try { c = await caches.open('ilm-mushaf'); b = await (await c.match(u))?.arrayBuffer(); } catch {}
    if (!b) { const r = await fetch(u); if (!r.ok) throw new Error('font'); b = await r.arrayBuffer(); try { await c?.put(u, new Response(b)); } catch {} }
    const f = new FontFace('mp' + p, b); await f.load(); document.fonts.add(f);
  })().catch(e => { got.delete(p); throw e; }));
  return got.get(p);
}
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// পাতাটি আঁকে। প্রতিটি শব্দ .tw, আয়াতের নম্বর .tn; data-k = "সূরা:আয়াত" (০ থেকে)
export async function draw(p) {
  const [s0, v0, L, Z, codes] = M.p[p - 1], bis = L.includes('b'); await Promise.all([font(p), bis && font(1)]);
  const skip = new Set(Z.filter(z => z < 0).map(z => -z)), mark = new Set(Z.filter(z => z >= 0)); let g = 0, s = s0 - 1, v = v0 - 1, k = 0;
  const glyph = i => String.fromCharCode(codes ? codes[i] : 0xfc41 + i);
  const next = () => { while (skip.has(g)) g++; let t = glyph(g++); if (!codes) while (mark.has(g) || skip.has(g)) { if (mark.has(g)) t += glyph(g); g++; } return t; }; // ওয়াকফের চিহ্ন আগের শব্দের সাথে থাকে
  const rows = L.map(n => {
    if (n === 'h') { const x = k ? null : s; return h('div', { class: 'ml mh' }, h('span', {}, 'سُورَةُ ' + Q.arName(x))); }
    if (n === 'b') return h('div', { class: 'ml mc mb', style: 'font-family:mp1' }, [0, 1, 2, 3].map(i => h('span', {}, String.fromCharCode(0xfc41 + i))));
    const row = h('div', { class: 'ml' + (n < 0 ? ' mc' : ''), style: `font-family:mp${p}` });
    for (let i = Math.abs(n); i--;) { const all = M.n[s][v], rub = !k && Q.verse(s, v).ar.startsWith('۞'), end = k === all - 1; row.append(h('span', { class: rub ? 'mr' : end ? 'tn' : 'tw', 'data-k': s + ':' + v }, next())); if (++k === all) { k = 0; if (++v >= Q.count(s)) { v = 0; s = Math.min(113, s + 1); } } }
    return row;
  });
  const last = ayahs(p), names = [...new Set(last.map(x => x.s))].map(x => Q.arName(x));
  return h('div', { class: 'mp' + (p < 3 ? ' mo' : ''), 'data-p': p }, h('div', { class: 'mt', lang: 'ar', dir: 'rtl' }, h('span', {}, 'سورة ' + names[0]), h('span', {}, 'الجزء ' + AR(juzOf(p)))),
    h('div', { class: 'mg', dir: 'rtl', 'aria-hidden': 'true' }, rows), h('div', { class: 'mn' }, AR(p)), h('div', { class: 'sr', lang: 'ar', dir: 'rtl' }, last.map(x => x.ar + ' ' + AR(x.v + 1)).join(' ')));
}
export function fit(el) { for (const r of el.querySelectorAll('.ml:not(.mh)')) { r.style.fontSize = ''; const w = r.scrollWidth, c = r.clientWidth; if (w > c + 1) r.style.fontSize = (c / w) * .995 + 'em'; } } // কয়েকটি সারি সামান্য চওড়া

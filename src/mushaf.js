// মদিনা মুসহাফের পাতা (১৪৪১ হি. ছাপা): ৬০৪ পাতা, প্রতি পাতায় ১৫ সারি, প্রতিটি শব্দ ছাপার জায়গাতেই।
// গঠন static/mushaf-1.json (বানায় data/make-mushaf.py), অক্ষর পাতাভিত্তিক ফন্ট থেকে (/api/mushaf/<পাতা>.woff2)।
import * as Q from './quran.js';
import { h } from './ui.js';
let M = null, job = null, start = [], order = [];
/* ---------- কোন মুসহাফ: mad মদিনা, ip15 হাফেজি (কুদরতউল্লাহ), ip16 তাজ কোম্পানি ---------- */
// ip15/ip16 একই লেখা ও একই হরফ (static/ip, বানায় data/make-ip.py), শুধু সারি আলাদা। পাতার লেখা সাধারণ ইউনিকোড, মদিনারটি পাতাভিত্তিক হরফ।
let ED = 'mad', IP = null, ipJob = null, ipStart = {}; export const edition = () => ED;
const loadIp = () => ipJob ??= Promise.all([Q.load(), keep('/ip/ip-1.json').then(b => JSON.parse(new TextDecoder().decode(b))), keep('/ip/ip-1.woff2').then(async b => { const f = new FontFace('Q Nas', b); await f.load(); document.fonts.add(f); })]).then(([, d]) => { useIp(d); }).catch(e => { ipJob = null; throw e; });
export function useIp(d) { IP = d; for (const s of d.t) for (let i = 0; i < s.length; i++) s[i] = s[i].split('|'); const n = d.t.flatMap(s => s.map(x => x.length)); for (const k in d.e) { let a = 0, w = 0; ipStart[k] = d.e[k].map(r => { const o = [a, w]; for (const x of r) if (typeof x === 'number') { w += Math.abs(x); while (a < n.length && w >= n[a]) w -= n[a++]; } return o; }); } }
async function keep(u) { // একবার নামলে ডিভাইসেই থাকে, নেট ছাড়াও চলে
  let c = null, b = null; try { c = await caches.open('ilm-mushaf'); b = await (await c.match(u))?.arrayBuffer(); } catch {} if (b) return b;
  const r = await fetch(u); if (!r.ok) throw new Error('mushaf'); b = await r.arrayBuffer(); try { await c?.put(u, new Response(b)); } catch {} return b;
}
export async function pickEd(k) { if (k !== 'mad') await loadIp(); await load(); ED = k; PAGES = k === 'mad' ? 604 : IP.e[k].length; start = k === 'mad' ? madStart : ipStart[k].map(x => x[0] + (x[1] ? 1 : 0)); JUZ = k === 'mad' ? MAD : IP.j; }
export const load = () => job ??= Promise.all([Q.load(), fetch('mushaf-1.json').then(r => { if (!r.ok) throw new Error('mushaf'); return r.json(); })]).then(([, d]) => use(d)).catch(e => { job = null; throw e; });
export function use(d) { M = d; order = []; d.n.forEach((s, i) => s.forEach((_, j) => order.push([i, j]))); const at = new Map(order.map(([s, v], i) => [s * 1000 + v, i])); madStart = start = d.p.map(p => at.get((p[0] - 1) * 1000 + p[1] - 1)); M.at = at; }
// পাতার প্রথম আয়াত আগের পাতা থেকে চলে আসতে পারে না: ছাপায় প্রতিটি পাতা আয়াত শেষ করেই শেষ হয়
export let PAGES = 604; let madStart = [];
export const pageOf = (s, v) => { const n = M.at.get(s * 1000 + v); let a = 0, b = PAGES - 1; while (a < b) { const m = (a + b + 1) >> 1; if (start[m] <= n) a = m; else b = m - 1; } return a + 1; };
export const ayahs = p => { const l = order.slice(start[p - 1], start[p] ?? order.length); return (l.length ? l : [order[start[p - 1] - 1]]).map(([s, v]) => Q.verse(s, v)); }; // পাতায় যেগুলো শুরু; তাজ ছাপায় আয়াত পরের পাতায় গড়াতে পারে
const MAD = [[1, 1], [2, 142], [2, 253], [3, 93], [4, 24], [4, 148], [5, 82], [6, 111], [7, 88], [8, 41], [9, 93], [11, 6], [12, 53], [15, 1], [17, 1], [18, 75], [21, 1], [23, 1], [25, 21], [27, 56], [29, 46], [33, 31], [36, 28], [39, 32], [41, 47], [46, 1], [51, 31], [58, 1], [67, 1], [78, 1]]; let JUZ = MAD;
export const idx = (s, v) => M.at.get(s * 1000 + v), pos = i => ({ s: order[i][0], v: order[i][1] }), at = i => Q.verse(...order[i]);
export const range = p => [Math.min(start[p - 1], order.length - 1), Math.max(start[p - 1], (start[p] ?? order.length) - 1)]; // পাতায় শুরু হওয়া প্রথম ও শেষ আয়াতের ক্রম
export const juzAt = j => [JUZ[j - 1][0] - 1, JUZ[j - 1][1] - 1];
export const juzPage = j => pageOf(JUZ[j - 1][0] - 1, JUZ[j - 1][1] - 1);
export const juzOf = p => { const last = ayahs(p)[0]; let j = 1; for (let i = 0; i < 30; i++) if (JUZ[i][0] - 1 < last.s || JUZ[i][0] - 1 === last.s && JUZ[i][1] - 1 <= last.v) j = i + 1; return j; };

// পাতার সারি সাধারণ ইউনিকোড লেখায় (safha.js)। পাতাভিত্তিক হরফে ۞ ও ۩ আলাদা ঘর, আর এই পাঁচ আয়াতে জোড়া শব্দ দুই ঘর।
const PAIR = { 14006: 0, 26019: 4, 35021: 0, 36163: 0, 40046: 23 };
export function cells(s, v) { // আয়াতের শব্দ; n: ছাপার কয় ঘর
  const o = Q.verse(s, v).ar.replace('۞', '۞ ').split(/\s+/).map((x, i) => ({ t: x, u: x.endsWith('۩') && x.length > 1 ? 2 : 1 })); const k = PAIR[s * 1000 + v]; if (k != null) o[k].u = 2; o.push({ n: v + 1, u: 1 }); return o;
}
export function lines(p) {
  const [s0, v0, L] = M.p[p - 1]; let s = s0 - 1, v = v0 - 1, W = cells(s, v), k = 0;
  return L.map(n => {
    if (n === 'h') return { h: s }; if (n === 'b') return { b: 1, c: 1, w: cells(0, 0).slice(0, -1) }; const w = [];
    for (let i = Math.abs(n); i > 0;) { const x = W[k++]; i -= x.u; if (i < 0) throw new Error('row ' + p); w.push(x); if (k === W.length) { k = 0; if (++v >= Q.count(s)) { v = 0; s = Math.min(113, s + 1); } W = cells(s, v); } }
    return { c: n < 0 ? 1 : 0, w };
  });
}
const got = new Map();
export function font(p) { // একবার নামলে ডিভাইসেই থাকে
  if (ED !== 'mad') return loadIp();
  if (!got.has(p)) got.set(p, (async () => {
    const u = `/api/mushaf/${p}.woff2`; let b = null, c = null; try { c = await caches.open('ilm-mushaf'); b = await (await c.match(u))?.arrayBuffer(); } catch {}
    if (!b) { const r = await fetch(u); if (!r.ok) throw new Error('font'); b = await r.arrayBuffer(); try { await c?.put(u, new Response(b)); } catch {} }
    const f = new FontFace('mp' + p, b); await f.load(); document.fonts.add(f);
  })().catch(e => { got.delete(p); throw e; }));
  return got.get(p);
}
const AR = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
// পাতাটি আঁকে। প্রতিটি শব্দ .tw, আয়াতের নম্বর .tn; data-k = "সূরা:আয়াত" (০ থেকে)
const shell = (p, rows, last) => { const names = [...new Set(last.map(x => x.s))].map(x => Q.arName(x)); return h('div', { class: 'mp' + (p < 3 ? ' mo' : '') + (ED === 'mad' ? '' : ' ip ' + ED), 'data-p': p }, h('div', { class: 'mt', lang: 'ar', dir: 'rtl' }, h('span', {}, 'سورة ' + names[0]), h('span', {}, (ED === 'mad' ? 'الجزء ' : 'پارہ ') + AR(juzOf(p)))),
  h('div', { class: 'mg', dir: 'rtl', 'aria-hidden': 'true' }, rows), h('div', { class: 'mn' }, AR(p)), h('div', { class: 'sr', lang: 'ar', dir: 'rtl' }, last.map(x => x.ar + ' ' + AR(x.v + 1)).join(' '))); };
async function drawIp(p) {
  await loadIp(); let [a, w] = ipStart[ED][p - 1];
  return shell(p, IP.e[ED][p - 1].map((n, i, L) => {
    if (n === 'h') { const s = order[a][1] === 0 && !w ? order[a][0] : order[a][0] + 1; return h('div', { class: 'ml mh' }, h('span', {}, 'سُورَةُ ' + Q.arName(s))); }
    if (n === 'b') return h('div', { class: 'ml mc mb' }, IP.t[0][0].slice(0, 4).map(x => h('span', {}, x)));
    const row = h('div', { class: 'ml' + (n < 0 || p < 3 ? ' mc' : '') });
    for (let k = Math.abs(n); k--;) { const [s, v] = order[a], W = IP.t[s][v], end = w === W.length - 1; row.append(h('span', { class: end ? 'tn' : 'tw' + (W[w].includes(' ') ? ' wq' : ''), 'data-k': s + ':' + v }, W[w])); if (++w === W.length) { w = 0; a++; } }
    return row;
  }), ayahs(p));
}
export async function draw(p) {
  if (ED !== 'mad') return drawIp(p);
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
  return shell(p, rows, ayahs(p));
}
// চওড়া সারি মাপমতো ছোট করা। হাফেজি-তাজে পাশাপাশি সারি যেন ছোট-বড় না লাগে: ৪%-এর বেশি ছোট হলে পুরো পাতাই একটু ছোট হয়
export function fit(el) {
  const rows = [...el.querySelectorAll('.ml:not(.mh)')]; for (const r of rows) r.style.fontSize = '';
  // ওয়াকফের চিহ্ন সারির বাইরে ঝোলে, তাই হাফেজিতে মাপ ধরা হয় শব্দের ঘর থেকে, কালি থেকে নয়
  const ip = el.classList.contains('ip'), wide = r => ip ? [...r.children].reduce((a, e) => a + e.offsetWidth, 0) + parseFloat(getComputedStyle(r).columnGap) * (r.children.length - 1) : r.scrollWidth, px = r => parseFloat(getComputedStyle(r).fontSize);
  const need = rows.map(r => { const w = wide(r), c = r.clientWidth; return w > c + 1 ? c / w * .995 : 1; }), low = ip ? Math.min(1, Math.min(...need) + .04) : 1;
  rows.forEach((r, i) => { const k = Math.min(need[i], low); if (k < 1) r.style.fontSize = px(r) * k + 'px'; });
}

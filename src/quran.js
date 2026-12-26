// কুরআনের আয়াত খোঁজা: নম্বর, সূরার নাম, বাংলা অর্থের অংশ বা আরবির অংশ দিয়ে। নেট ছাড়াও চলে।
// এখানে কোনো AI নেই: যা দেখানো হয় তা হুবহু static/quran-2.json থেকে।
import { foldText, words, distance } from './search.js';

let Q = null, IX = null, job = null;
export const load = () => job ??= fetch('quran-2.json').then(r => { if (!r.ok) throw new Error('quran'); return r.json(); }).then(d => { use(d); return d; }).catch(e => { job = null; throw e; });
const AR = /[\u0600-\u06ff]/, BN = /[\u0980-\u09ff]/;
// বাংলা শব্দের শেষের বিভক্তি বাদ: "সালাতের", "সালাতকে" → "সালাত" (fold-এর পরের রূপে)
const TAIL = /(সমুহের|সমুহে|সমুহ|গুলোকে|গুলোর|গুলো|গুলি|দেরকে|দের|কেই|কে|তেই|তে|েরই|ের|েই|ে|রা|টির|টি|টা|র|ও|ই)$/;
export function stem(w) { if (/^[a-z]/.test(w)) { const x = w.replace(/(ing|ed|es|s|ly)$/, ''); return x.length > 2 ? x : w; } if (!BN.test(w)) return w.replace(/^(وال|بال|فال|كال|لل|ال)(?=.{3})/, ''); const s = w.replace(TAIL, ''); return s.length >= 3 ? s : w; }
// মানুষ যা বলে আর অনুবাদে যা আছে
const TWIN = [['নামাজ', 'নামায', 'সালাত', 'সলাত', 'ছালাত'], ['রোজা', 'রোযা', 'সিয়াম', 'সাওম', 'সওম'], ['বেহেশত', 'বেহেস্ত', 'জান্নাত'], ['দোজখ', 'দোযখ', 'নরক', 'জাহান্নাম'], ['ধৈর্য', 'সবর', 'ধৈর্যশীল', 'ছবর'], ['আকাশ', 'আসমান'], ['পৃথিবী', 'জমিন', 'যমীন', 'দুনিয়া'], ['পিতামাতা', 'বাবামা', 'মাতাপিতা', 'পিতা', 'মাতা'], ['মা', 'মাতা'], ['বাবা', 'পিতা'], ['স্বামী', 'স্ত্রী'], ['দান', 'সদকা', 'সাদাকাহ', 'ব্যয়'], ['নবী', 'রাসূল', 'রসুল'], ['ফেরেশতা', 'ফিরিশতা', 'ফেরেস্তা'], ['বই', 'কিতাব', 'গ্রন্থ'], ['প্রভু', 'রব', 'পালনকর্তা', 'প্রতিপালক'], ['মাবুদ', 'উপাস্য', 'ইলাহ'], ['ইবাদত', 'ইবাদাত', 'এবাদত', 'উপাসনা'], ['মাফ', 'ক্ষমা'], ['গুনাহ', 'গোনাহ', 'পাপ'], ['পানি', 'জল'], ['কোরআন', 'কুরআন', 'কুরান'], ['দোয়া', 'দুআ', 'ডাক', 'আহ্বান'], ['কষ্ট', 'কঠিন', 'দুঃখ'], ['সহজ', 'স্বস্তি'], ['সৃষ্টি', 'বানানো'], ['শয়তান', 'ইবলিস'], ['জ্ঞান', 'ইলম', 'জ্ঞানী'], ['সুদ', 'রিবা'], ['ব্যবসা', 'বেচাকেনা', 'ক্রয়বিক্রয়'], ['হজ', 'হজ্জ', 'হজ্ব'], ['যাকাত', 'জাকাত'], ['বিশ্বাস', 'ঈমান'], ['বিশ্বাসী', 'মুমিন'], ['আল্লাহভীতি', 'তাকওয়া', 'মুত্তাকী'], ['স্মরণ', 'জিকির', 'যিকির'], ['ভাই', 'ভ্রাতা'], ['নিশ্চয়ই', 'নিশ্চয়'], ['রজ্জু', 'রশি', 'দড়ি'], ['ফরজ', 'ফরয', 'বিধান'], ['বৃদ্ধি', 'সমৃদ্ধ', 'বাড়াও'], ['আঁকড়ে', 'ধারণ', 'ধর', 'দৃঢ়ভাবে'], ['জিনা', 'যিনা', 'ব্যভিচার'], ['ভরসা', 'তাওয়াক্কুল', 'নির্ভর'], ['অন্তর', 'মন', 'হৃদয়', 'দিল'], ['শান্তি', 'প্রশান্ত', 'প্রশান্তি'], ['রহমত', 'অনুগ্রহ', 'দয়া', 'করুণা'], ['বান্দা', 'দাস', 'বান্দাগণ'], ['বোঝা', 'দায়িত্ব', 'সাধ্য', 'সাধ্যাতীত'], ['দরুদ', 'সালাত', 'প্রশংসা'], ['মৃত্যু', 'মরণ', 'মারা'], ['নারী', 'মহিলা', 'স্ত্রীলোক'], ['এতিম', 'ইয়াতীম', 'ইয়াতিম'], ['রিজিক', 'রিযিক', 'রিযক']];
const twins = new Map(); for (const g of TWIN) { const k = [...new Set(g.map(x => stem(foldText(x))))]; for (const w of k) twins.set(w, [...new Set([...(twins.get(w) || []), ...k])]); }
const FILL = new Set('থেকে পর্যন্ত হতে পুরা পুরো পুরোটা সম্পূর্ণ সব to from full whole all সুরা সুরার সুরাহ আয়াত আয়াতের আয়াতটি নম্বর নং নাম্বার নাম্বারের দাও দিন দেন দেখাও বসাও আনো এনে খোঁজো অর্থ বাংলা আরবি আরবী কুরআন কুরআনের কোরআন কোরআনের এর টি যে এই সেই থেকে পর্যন্ত سوره ايه الايه surah sura ayah ayat verse number no'.split(' ').map(x => foldText(x)));

export function use(d) {
  Q = d; IX = { list: [], bn: [], ar: [], df: new Map(), names: [] };
  d.a.forEach((s, i) => s.forEach((_, j) => {
    IX.list.push([i, j]); const b = foldText(d.b[i][j]), a = foldText(d.k[i][j]); IX.bn.push(b); IX.ar.push(a);
    for (const w of new Set([...words(b), ...words(a)].map(stem))) IX.df.set(w, (IX.df.get(w) || 0) + 1);
  }));
  IX.sets = IX.list.map((_, n) => new Set([...words(IX.bn[n]), ...words(IX.ar[n])].map(stem)));
  d.s.forEach((n, i) => { const all = new Set(n.map(bare)); if (AR.test(n[0])) all.add(bare('ال' + n[0])); IX.names.push([...all]); });
}
const bare = x => foldText(x.toLowerCase()).replace(/^(আল|আত|আন|আস|আর|আদ|আয|আজ|আছ|al|an|at|as|ar|ad|az|ash)[-\s]+/, '').replace(/^ال/, '').replace(/[^\p{L}\p{M}\p{N}]/gu, '');
export const nameOf = s => Q.s[s][1];
export const arName = s => Q.s[s][0];
export const enName = s => { const x = Q.s[s].find(y => /^[a-z]/.test(y)); return x[0].toUpperCase() + x.slice(1); };
export const verse = (s, v) => ({ s, v, ar: Q.a[s][v], bn: Q.b[s][v] });
export const count = s => Q.a[s].length;
/* ---------- ইংরেজি অনুবাদ: শুধু ইংরেজি শব্দে খুঁজলে তবেই নামে ---------- */
let enJob = null; export const latin = q => /[a-z]{3}/i.test(q) && !BN.test(q) && !AR.test(q);
export const loadEn = () => enJob ??= fetch('quran-en-1.json').then(r => { if (!r.ok) throw new Error('quran'); return r.json(); }).then(useEn).catch(e => { enJob = null; throw e; });
export const hasEn = () => !!IX?.en;
export function useEn(d) { Q.e = d; const en = IX.list.map(([s, v]) => foldText(enText(s, v))), sets = en.map(x => new Set(words(x).map(stem))), df = new Map(); for (const s of sets) for (const w of s) df.set(w, (df.get(w) || 0) + 1); IX.en = { src: en, sets, df }; }
export const enText = (s, v) => (Q.e?.[s][v] || '').replace(/\[\d+\]/g, ''); // টীকার নম্বর বাদে হুবহু
/* ---------- পাতা ও পারা: "পৃষ্ঠা ৫০", "জুজ ৩০", "page 50", "juz 30", "صفحة ٥٠", "الجزء ٣٠" ---------- */
const F = s => new Set(s.split(' ').map(x => foldText(x))), PG = F('পৃষ্ঠা পৃষ্টা পৃষ্ঠ পিষ্ঠা পাতা পেজ পেইজ page pages pg صفحة ورقة'), JZ = F('পারা জুজ জুজু জুযু জোজ জোজো জুস juz juzz juzu joz para parah sipara siparah جزء جز پاره'), PG1 = F('p ص');
const NUMW = 'এক দুই তিন চার পাঁচ ছয় সাত আট নয় দশ এগারো বারো তেরো চৌদ্দ পনেরো ষোলো সতেরো আঠারো উনিশ বিশ একুশ বাইশ তেইশ চব্বিশ পঁচিশ ছাব্বিশ সাতাশ আটাশ উনত্রিশ ত্রিশ'.split(' ').map(x => foldText(x)), ORD = 'প্রথম দ্বিতীয় তৃতীয় চতুর্থ পঞ্চম ষষ্ঠ সপ্তম অষ্টম নবম দশম'.split(' ').map(x => foldText(x));
// ফেরত { at: [{page}|{juz}], only }; only: কথাটি স্পষ্টই পাতা বা পারা, তাই আর কিছু খুঁজতে হবে না
export function placeOf(q) {
  const f = foldText(q.toLowerCase()).replace(/(\d)(?=[^\d\s])|([^\d\s])(?=\d)/g, '$1$2 ').trim(), W = words(f); if (/আম\s?পারা|আম্মা\s?পারা|juz\s?amma|جز\s?عم/.test(f)) return { at: [{ juz: 30 }], only: true };
  const is = (S, w) => { const x = w.replace(/^ال/, ''); return S.has(w) || S.has(x) || BN.test(w) && [...S].some(k => k.length > 2 && w.startsWith(k) && w.length <= k.length + 2); };
  let n = null, many = 0, pg = 0, jz = 0, weak = 0, other = 0; for (const w of W) { const i = /^\d+$/.test(w) ? +w : NUMW.indexOf(w) + 1 || ORD.indexOf(w) + 1; if (i) { n ??= i; many++; } else if (is(PG, w)) pg = 1; else if (is(JZ, w)) jz = 1; else if (PG1.has(w)) weak = 1; else if (!FILL.has(w)) other = 1; }
  if (n == null || many !== 1 || other || !/\d/.test(f) && !pg && !jz) return { at: [], only: false }; const P = n >= 1 && n <= 604 ? [{ page: n }] : [], J = n >= 1 && n <= 30 ? [{ juz: n }] : [];
  if (pg && !jz) return { at: P, only: true }; if (jz && !pg) return { at: J, only: true }; if (weak) return { at: P, only: false }; return W.length === 1 ? { at: [...P, ...J], only: false } : { at: [], only: false };
}
function surahOf(text) { // নাম হুবহু, না হলে এক-দুই অক্ষরের ভুল
  const t = bare(text); if (t.length < 2) return -1;
  let i = IX.names.findIndex(n => n.includes(t)); if (i >= 0) return i;
  if (t.length < 4) return -1; let best = -1, low = t.length < 6 ? 1.5 : 2.5; IX.names.forEach((n, k) => { for (const x of n) { const d = distance(t, x, 2); if (d < low) { low = d; best = k; } } }); return best;
}
const KNOWN = [[/আয়াতুল\s*কুরসি|ايه\s*الكرسي|ayatul\s*kursi/, 1, 254, 254], [/সুরা?\s*বাকারার?\s*শেষ\s*(দুই|২|2)/, 1, 284, 285]].map(([r, ...x]) => [new RegExp(foldText(r.source.replace(/\\s/g, '\u0001')).replace(/\u0001/g, '\\s'), 'u'), ...x]);

// ফেরত: [{s, v, to?, why}]; why: 'num' (নম্বর দিয়ে), 'phrase' (হুবহু অংশ), 'near' (কাছাকাছি)
export function find(q, max = 25) {
  const f = foldText(q.toLowerCase().replace(/([\d০-৯])\s*ঃ\s*(?=[\d০-৯])/g, '$1:').replace(/শূরা|শুরা/g, 'shura')).trim(); if (!f) return []; // "শূরা" ভাঁজ করলে "সূরা" হয়ে যায়, তাই আলাদা
  for (const [r, s, a, b] of KNOWN) if (r.test(f)) return [{ s, v: a, to: b, why: 'num' }];
  const nums = (f.match(/\d+/g) || []).map(Number);
  const one = (s, v, to) => s >= 0 && s < 114 && v >= 1 && v <= count(s) ? [{ s, v: v - 1, to: Math.min(Math.max(to || v, v), count(s)) - 1, why: 'num' }] : null;
  const whole = s => [{ s, v: 0, to: count(s) - 1, why: 'whole' }, ...Array.from({ length: Math.min(count(s), max) }, (_, v) => ({ s, v, why: 'name' }))];
  const rest = words(f.replace(/\d+/g, ' ')).filter(w => !FILL.has(w));
  if (!rest.length && nums.length) { // শুধু নম্বর: 1 | 2:255 | 1:1-7 | 1.1-1.7 | ১ নম্বর সূরার ১ থেকে ৭ | 1:6-2:3
    const [s, v, x, y] = nums; if (s < 1 || s > 114 || nums.length > 4) return []; if (v == null) return whole(s - 1);
    if (y == null) return one(s - 1, v, x) || []; if (x === s) return one(s - 1, v, y) || []; if (x < s || x > Math.min(114, s + 4)) return [];
    const out = []; for (let k = s; k <= x; k++) out.push(...(one(k - 1, k === s ? v : 1, k === x ? y : count(k - 1)) || [])); return out;
  }
  if (rest.length && rest.length <= 4) {
    const s = surahOf(rest.map(w => w).join(' ')), s2 = s < 0 ? surahOf(rest.join(' ').replace(/(র|ের|ে)$/, '')) : s;
    if (s2 >= 0) { if (nums.length) { const r = nums.length > 2 ? one(s2, nums.at(-3) === s2 + 1 || nums.length > 3 ? nums[1] : nums[0], nums.at(-1)) : one(s2, nums[0], nums[1]); if (r) return r; } else if (rest.length <= 2 && (exactName(rest, s2) || /সুরা|سوره|sura/.test(f))) return whole(s2).concat(text(f, 5)); }
  }
  return text(f, max);
}
const exactName = (rest, s) => IX.names[s].includes(bare(rest.join(' ')));
function text(f, max) {
  const ar = AR.test(f) && !BN.test(f), E = !ar && !BN.test(f) && IX.en, src = ar ? IX.ar : E ? E.src : IX.bn, sets = E ? E.sets : IX.sets, df = E ? E.df : IX.df, raw = words(f), flat = raw.join(' '), n = src.length, N = Math.log(n + 1);
  const ws = [...new Set(raw.map(stem))].filter(w => w.length > 1), alt = ws.map(w => twins.get(w) || [w]); if (!ws.length) return [];
  // ভুল বানান: ভাণ্ডারে না থাকা শব্দের কাছাকাছি শব্দ
  ws.forEach((w, i) => { if (alt[i].some(x => df.has(x)) || w.length < 4) return; const near = []; for (const x of df.keys()) if (distance(w, x, w.length < 7 ? 1 : 2) <= (w.length < 7 ? 1 : 2)) near.push(x); if (near.length) alt[i] = near; });
  const weight = alt.map(a => { const d = Math.max(...a.map(x => df.get(x) || 0)); return d ? Math.max(.15, 1 - Math.log(d + 1) / N) : .9; }), all = weight.reduce((x, y) => x + y, 0), out = [];
  for (let i = 0; i < n; i++) {
    let got = 0, hit = 0; for (let k = 0; k < alt.length; k++) if (alt[k].some(x => sets[i].has(x))) { got += weight[k]; hit++; }
    if (!hit) continue; const t = src[i].replace(/[^\p{L}\p{M}\p{N}]+/gu, ' '), ph = flat.length > 3 && (' ' + t + ' ').includes(' ' + flat) ? 1 : 0;
    const share = got / all; if (!ph && (share < .45 || ws.length > 2 && hit < 2)) continue;
    out.push([ph * 2 + share + .12 / Math.sqrt(1 + t.length / 60), i, ph || share > .97]);
  }
  return out.sort((a, b) => b[0] - a[0] || a[1] - b[1]).slice(0, max).map(([, i, ok]) => ({ s: IX.list[i][0], v: IX.list[i][1], why: ok ? 'phrase' : 'near', ...(E && { en: true }) }));
}
